import { useEffect, useRef } from 'react';

export default function AmbientOceanBg() {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);

  // Drive live progressive blur + subtle parallax zoom on the fixed aerial bow as content scrolls over it
  useEffect(() => {
    let rafId = null;
    const applyScroll = () => {
      rafId = null;
      const el = wrapRef.current;
      if (!el) return;
      const vh = window.innerHeight || 900;
      const p = Math.min(1, Math.max(0, window.scrollY / (vh * 0.65)));
      el.style.setProperty('--bg-blur', `${(p * 18).toFixed(2)}px`);
      el.style.setProperty('--bg-bright', (1 - p * 0.42).toFixed(3));
      el.style.setProperty('--bg-scale', (1.02 + p * 0.08).toFixed(4));
      el.style.setProperty('--bg-shift', `${(-p * 28).toFixed(1)}px`);
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(applyScroll);
    };

    applyScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  // Gentle ambient moving turquoise ocean wave caustics running continuously across the site background
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ripples = Array.from({ length: 28 }, (_, i) => ({
      x: (i * 0.37) % 1,
      y: Math.random(),
      w: 44 + (i % 5) * 28,
      speed: 0.045 + (i % 4) * 0.018,
      alpha: 0.05 + (i % 3) * 0.025,
      phase: i * 1.1
    }));

    let rafId;
    let last = performance.now();
    let t = 0;

    const draw = (now) => {
      rafId = requestAnimationFrame(draw);
      const dt = Math.min(0.05, (now - last) * 0.001);
      last = now;
      t += dt;

      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, w, h);

      // Soft downward-gliding turquoise ocean swell bands (yacht sailing upward/forward)
      for (let i = 0; i < 5; i++) {
        const y = ((i / 5 + t * 0.042) % 1.2) * (h + 120) - 60;
        const band = ctx.createLinearGradient(0, y - 55, 0, y + 55);
        band.addColorStop(0, 'rgba(130, 232, 245, 0)');
        band.addColorStop(0.5, 'rgba(130, 232, 245, 0.065)');
        band.addColorStop(1, 'rgba(130, 232, 245, 0)');
        ctx.fillStyle = band;
        ctx.fillRect(0, y - 55, w, 110);
      }

      // Delicate sunlit surface shimmer ripples drifting past the hull
      ctx.lineCap = 'round';
      ripples.forEach((rp) => {
        rp.y = (rp.y + dt * rp.speed) % 1.1;
        const cx = rp.x * w + Math.sin(t * 0.9 + rp.phase) * 14;
        const cy = rp.y * h - 20;
        ctx.strokeStyle = `rgba(210, 248, 255, ${rp.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cx - rp.w * 0.5, cy);
        ctx.quadraticCurveTo(cx, cy + Math.sin(t * 1.4 + rp.phase) * 4, cx + rp.w * 0.5, cy);
        ctx.stroke();
      });
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div ref={wrapRef} className="ambient-ocean-bg" aria-hidden="true">
      <div className="ambient-bow-stage">
        <img
          src="./assets/hero-aerial-bow.jpg"
          alt=""
          className="ambient-bow-photo"
        />
      </div>
      <canvas ref={canvasRef} className="ambient-water-canvas"></canvas>
      <div className="ambient-ocean-vignette"></div>
    </div>
  );
}
