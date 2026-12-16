import { useState, useEffect, useRef } from 'react';
import { hotspots } from '../data/charterData.js';

export default function YachtMotionExplorer() {
  const [activeId, setActiveId] = useState(0);
  const [seaMode, setSeaMode] = useState('cruise');
  const [lightMode, setLightMode] = useState('day');
  const [helmAngle, setHelmAngle] = useState(0);

  const stageRef = useRef(null);
  const waveCanvasRef = useRef(null);
  const rigRef = useRef(null);
  const yachtCanvasRef = useRef(null);
  const [spriteReady, setSpriteReady] = useState(false);
  const [showCopy, setShowCopy] = useState(false);

  const motionRef = useRef({
    tx: 0,
    ty: 0,
    cx: 0,
    cy: 0,
    isDragging: false,
    seaMode: 'cruise',
    lightMode: 'day',
    helmAngle: 0,
    focusX: hotspots[0].tiltX,
    focusY: hotspots[0].tiltY
  });

  const activeSpot = hotspots[activeId];

  useEffect(() => { motionRef.current.seaMode = seaMode; }, [seaMode]);
  useEffect(() => { motionRef.current.lightMode = lightMode; }, [lightMode]);
  useEffect(() => { motionRef.current.helmAngle = helmAngle; }, [helmAngle]);
  useEffect(() => {
    motionRef.current.focusX = activeSpot.tiltX;
    motionRef.current.focusY = activeSpot.tiltY;
  }, [activeSpot]);

  // Extract clean top-down yacht hull from yacht-topdown-deck.jpg so live forward water waves flow right around it
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      const c = yachtCanvasRef.current;
      if (!c) return;
      try {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, w, h);
        const d = imgData.data;
        const isWater = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        const matchWater = (idx) => {
          const p = idx * 4;
          const r = d[p];
          const g = d[p + 1];
          const b = d[p + 2];
          return r < 96 && g < 128 && b < 138 && (b >= r - 2 || g >= r - 2);
        };

        for (let x = 0; x < w; x++) {
          const top = x;
          const bot = (h - 1) * w + x;
          if (!isWater[top] && matchWater(top)) { isWater[top] = 1; queue[tail++] = top; }
          if (!isWater[bot] && matchWater(bot)) { isWater[bot] = 1; queue[tail++] = bot; }
        }
        for (let y = 0; y < h; y++) {
          const l = y * w;
          const r = y * w + (w - 1);
          if (!isWater[l] && matchWater(l)) { isWater[l] = 1; queue[tail++] = l; }
          if (!isWater[r] && matchWater(r)) { isWater[r] = 1; queue[tail++] = r; }
        }

        while (head < tail) {
          const cur = queue[head++];
          const cx = cur % w;
          const cy = (cur - cx) / w;
          if (cx > 0) { const n = cur - 1; if (!isWater[n] && matchWater(n)) { isWater[n] = 1; queue[tail++] = n; } }
          if (cx < w - 1) { const n = cur + 1; if (!isWater[n] && matchWater(n)) { isWater[n] = 1; queue[tail++] = n; } }
          if (cy > 0) { const n = cur - w; if (!isWater[n] && matchWater(n)) { isWater[n] = 1; queue[tail++] = n; } }
          if (cy < h - 1) { const n = cur + w; if (!isWater[n] && matchWater(n)) { isWater[n] = 1; queue[tail++] = n; } }
        }

        for (let i = 0; i < w * h; i++) {
          const x = i % w;
          const y = (i - x) / w;
          if (isWater[i] || x < w * 0.25 || x > w * 0.75) {
            d[i * 4 + 3] = 0;
          } else if (x > 1 && x < w - 2 && y > 1 && y < h - 2) {
            const waterAdj = isWater[i - 1] + isWater[i + 1] + isWater[i - w] + isWater[i + w];
            if (waterAdj > 0) d[i * 4 + 3] = Math.round(255 * Math.max(0.25, 1 - waterAdj * 0.2));
          }
        }
        ctx.putImageData(imgData, 0, 0);
        setSpriteReady(true);
      } catch {
        setSpriteReady(false);
      }
    };
    img.src = './assets/yacht-topdown-deck.jpg';
  }, []);

  // Live Forward-Moving Ocean Wave + Bow Spray + Stern Wake + Yacht Surge Loop
  useEffect(() => {
    let rafId;
    let isVisible = true;
    const io = new IntersectionObserver((entries) => {
      isVisible = entries[0]?.isIntersecting ?? true;
    }, { rootMargin: '150px' });
    if (stageRef.current) io.observe(stageRef.current);

    const waveStreaks = [];
    for (let i = 0; i < 42; i++) {
      waveStreaks.push({
        x: Math.random(),
        y: Math.random(),
        width: 14 + Math.random() * 26,
        alpha: 0.09 + Math.random() * 0.14,
        speed: 0.75 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2
      });
    }

    const foamBubbles = [];
    for (let i = 0; i < 110; i++) {
      foamBubbles.push({
        frac: Math.random(),
        lane: (Math.random() - 0.5) * 2,
        jitter: (Math.random() - 0.5) * 18,
        size: 1.1 + Math.random() * 2.2
      });
    }

    let last = performance.now();
    let t = 0;

    const tick = (now) => {
      rafId = requestAnimationFrame(tick);
      if (!isVisible) { last = now; return; }
      const dt = Math.min(0.05, (now - last) * 0.001);
      last = now;

      const m = motionRef.current;
      const forwardSpeed = m.seaMode === 'calm' ? 0.34 : m.seaMode === 'cruise' ? 0.92 : 1.6;
      const waveAmp = m.seaMode === 'calm' ? 0.6 : m.seaMode === 'cruise' ? 1.55 : 2.8;
      t += dt * (0.9 + forwardSpeed * 1.1);

      const waveRoll = Math.sin(t * 1.35) * waveAmp;
      const wavePitch = Math.cos(t * 1.1) * (waveAmp * 0.65);
      const waveSurge = Math.sin(t * 1.55) * (waveAmp * 1.6);

      m.cx += (m.tx + m.focusX * 0.42 - m.cx) * 0.08;
      m.cy += (m.ty + m.focusY * 0.42 - m.cy) * 0.08;

      if (rigRef.current) {
        const rx = (m.cx + wavePitch).toFixed(2);
        const ry = (m.cy + waveRoll + m.helmAngle * 0.32).toFixed(2);
        const rz = (m.helmAngle * 0.45 + waveRoll * 0.4).toFixed(2);
        rigRef.current.style.transform = `translate3d(0, ${waveSurge.toFixed(2)}px, 0) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`;
      }

      const canvas = waveCanvasRef.current;
      if (!canvas) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, w, h);

      const grad = ctx.createLinearGradient(0, 0, 0, h);
      if (m.lightMode === 'sunset') {
        grad.addColorStop(0, '#2e2b36');
        grad.addColorStop(0.5, '#133242');
        grad.addColorStop(1, '#071824');
      } else if (m.lightMode === 'twilight') {
        grad.addColorStop(0, '#0b1e3f');
        grad.addColorStop(0.5, '#07172e');
        grad.addColorStop(1, '#030b17');
      } else {
        grad.addColorStop(0, '#084c5e');
        grad.addColorStop(0.55, '#063140');
        grad.addColorStop(1, '#031924');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const swellRgb = m.lightMode === 'sunset' ? '255, 204, 148' : m.lightMode === 'twilight' ? '145, 190, 255' : '115, 224, 238';
      const foamRgb = m.lightMode === 'sunset' ? '255, 236, 214' : '226, 248, 255';

      const numSwells = 7;
      for (let i = 0; i < numSwells; i++) {
        const yPos = ((i / numSwells + t * 0.12 * forwardSpeed) % 1.2) * (h + 120) - 60;
        const bandH = 44 + (i % 2) * 16;
        const swGrad = ctx.createLinearGradient(0, yPos - bandH, 0, yPos + bandH);
        swGrad.addColorStop(0, `rgba(${swellRgb}, 0)`);
        swGrad.addColorStop(0.5, `rgba(${swellRgb}, ${0.075 + (i % 3) * 0.02})`);
        swGrad.addColorStop(1, `rgba(${swellRgb}, 0)`);
        ctx.fillStyle = swGrad;
        ctx.beginPath();
        ctx.moveTo(0, yPos - bandH);
        for (let x = 0; x <= w; x += 24) {
          ctx.lineTo(x, yPos - bandH + Math.sin(x * 0.02 + t + i) * 7);
        }
        for (let x = w; x >= 0; x -= 24) {
          ctx.lineTo(x, yPos + bandH + Math.cos(x * 0.02 - t + i) * 7);
        }
        ctx.closePath();
        ctx.fill();
      }

      ctx.lineCap = 'round';
      waveStreaks.forEach((ws) => {
        ws.y = (ws.y + dt * 0.36 * forwardSpeed * ws.speed) % 1.15;
        const sx = ws.x * w;
        const sy = ws.y * h - 25;
        ctx.strokeStyle = `rgba(${swellRgb}, ${ws.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(sx - ws.width * 0.5, sy);
        ctx.quadraticCurveTo(sx, sy + Math.sin(t * 2 + ws.phase) * 4, sx + ws.width * 0.5, sy);
        ctx.stroke();
      });

      const cx = w * 0.5;
      const bowY = h * 0.13;
      const sternY = h * 0.83;
      const helmShift = m.helmAngle * 1.15;

      ctx.save();
      for (let layer = 0; layer < 3; layer++) {
        const pulse = (layer / 3 + t * 0.38 * forwardSpeed) % 1;
        const spreadX = w * (0.27 + pulse * 0.16);
        const alpha = (1 - pulse) * (0.14 + forwardSpeed * 0.045);

        const bowGrad = ctx.createLinearGradient(cx, bowY, cx, h);
        bowGrad.addColorStop(0, `rgba(${foamRgb}, ${(alpha * 1.4).toFixed(3)})`);
        bowGrad.addColorStop(0.55, `rgba(${swellRgb}, ${alpha.toFixed(3)})`);
        bowGrad.addColorStop(1, `rgba(${swellRgb}, 0)`);

        ctx.strokeStyle = bowGrad;
        ctx.lineWidth = 10 + pulse * 10;
        ctx.beginPath();
        ctx.moveTo(cx - 2, bowY + 10);
        ctx.bezierCurveTo(cx - w * 0.16, bowY + h * 0.18, cx - spreadX * 0.9 - helmShift * 0.35, h * 0.62, cx - spreadX * 1.35 - helmShift, h + 14);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(cx + 2, bowY + 10);
        ctx.bezierCurveTo(cx + w * 0.16, bowY + h * 0.18, cx + spreadX * 0.9 - helmShift * 0.35, h * 0.62, cx + spreadX * 1.35 - helmShift, h + 14);
        ctx.stroke();
      }
      ctx.restore();

      const sternGrad = ctx.createRadialGradient(cx, sternY + 6, 4, cx - helmShift * 0.45, sternY + h * 0.13, w * 0.32);
      sternGrad.addColorStop(0, `rgba(${foamRgb}, 0.34)`);
      sternGrad.addColorStop(0.45, `rgba(${swellRgb}, 0.16)`);
      sternGrad.addColorStop(1, `rgba(${swellRgb}, 0)`);
      ctx.fillStyle = sternGrad;
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.12, sternY);
      ctx.lineTo(cx + w * 0.12, sternY);
      ctx.lineTo(cx + w * 0.34 - helmShift, h + 10);
      ctx.lineTo(cx - w * 0.34 - helmShift, h + 10);
      ctx.closePath();
      ctx.fill();

      foamBubbles.forEach((fb) => {
        fb.frac = (fb.frac + dt * 0.88 * forwardSpeed) % 1;
        const fy = sternY + fb.frac * (h * 0.22);
        const coneWidth = 14 + fb.frac * (w * 0.24);
        const fx = cx + fb.lane * coneWidth + fb.jitter * 0.3 - helmShift * fb.frac;
        const alpha = (1 - fb.frac) * 0.42;
        ctx.fillStyle = `rgba(${foamRgb}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(fx, fy, fb.size * (0.7 + fb.frac * 0.5), 0, Math.PI * 2);
        ctx.fill();
      });
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      io.disconnect();
      cancelAnimationFrame(rafId);
    };
  }, []);

  const onPointerMove = (e) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    const mul = motionRef.current.isDragging ? 15 : 8;
    motionRef.current.ty = nx * mul;
    motionRef.current.tx = -ny * mul;
  };

  const renderIcon = (kind) => {
    switch (kind) {
      case 'bow':
        return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="9"/><polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5"/></svg>;
      case 'decor':
        return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4L12 3z"/><path d="M19 16l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2z"/></svg>;
      case 'snacks':
        return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 14h18l-2 5H5l-2-5z"/><path d="M7 14a5 5 0 0 1 10 0"/><path d="M12 6v3"/></svg>;
      case 'toast':
        return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M8 21h8"/><path d="M12 15v6"/><path d="M7 3h10l-1.5 8a3.5 3.5 0 0 1-7 0L7 3z"/></svg>;
      case 'audio':
        return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>;
      case 'crew':
        return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/></svg>;
      case 'morning':
        return <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>;
      case 'sunset':
        return <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M17 16a5 5 0 0 0-10 0"/><path d="M12 4v4M4.9 9.9l1.4 1.4M19.1 9.9l-1.4 1.4M2 16h20M5 20h14"/></svg>;
      case 'twilight':
        return <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/></svg>;
      case 'calm':
        return <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="5" r="2.5"/><path d="M12 7.5V20M5 13a7 7 0 0 0 14 0"/></svg>;
      case 'cruise':
        return <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 3v12l7-4-7-8z"/><path d="M4 18c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0"/></svg>;
      case 'swell':
        return <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M2 10c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.5 5 0"/><path d="M2 16c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.5 5 0"/></svg>;
      default:
        return null;
    }
  };

  return (
    <section id="yacht-explorer" className="explorer-section" data-light={lightMode}>
      <div className="container explorer-head">
        <span className="eyebrow-gold">ONBOARD EXPERIENCE</span>
        <h2 className="section-title-light">Interactive Deck</h2>
      </div>

      <div className="container explorer-clean-wrap">
        {/* Center Yacht Stage Over Forward-Moving Water Waves */}
        <div
          className="yacht-stage-box"
          ref={stageRef}
          onPointerMove={onPointerMove}
          onPointerDown={() => { motionRef.current.isDragging = true; }}
          onPointerUp={() => { motionRef.current.isDragging = false; }}
          onPointerLeave={() => {
            motionRef.current.isDragging = false;
            motionRef.current.tx = 0;
            motionRef.current.ty = 0;
          }}
        >
          {/* Live Forward-Moving Water Waves Canvas */}
          <canvas ref={waveCanvasRef} className="forward-water-canvas" aria-hidden="true"></canvas>

          {/* Floating 3D Motion-Controlled Yacht Sprite */}
          <div className="yacht-rig" ref={rigRef}>
            <canvas
              ref={yachtCanvasRef}
              className={`yacht-sprite-canvas ${spriteReady ? 'is-ready' : ''}`}
              aria-hidden="true"
            ></canvas>
            {!spriteReady && (
              <img
                src="./assets/yacht-topdown-deck.jpg"
                alt="Top-down view of the private Sea Wave Sailing Club yacht"
                className="yacht-topdown-photo"
              />
            )}

            {/* Clean Subtle Icon Beacon Dots (Zero Numbers!) */}
            {hotspots.map((spot) => (
              <button
                key={spot.id}
                type="button"
                className={`deck-beacon ${activeId === spot.id ? 'active' : ''}`}
                style={{ top: spot.pinPos.top, left: spot.pinPos.left }}
                aria-label={spot.title}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveId(spot.id);
                }}
              >
                <span className="beacon-core"></span>
              </button>
            ))}
          </div>
        </div>

        {/* Clean Collapsible Scenario Readout Strip BELOW Yacht */}
        <button
          type="button"
          className={`scenario-readout-strip ${showCopy ? 'is-open' : ''}`}
          role="status"
          aria-live="polite"
          aria-expanded={showCopy}
          onClick={() => setShowCopy((v) => !v)}
        >
          <span className="sr-icon">{renderIcon(activeSpot.icon)}</span>
          <div className="sr-text-col">
            <strong>{activeSpot.title}</strong>
            {showCopy && <span>{activeSpot.copy}</span>}
          </div>
          <span className="chev-glyph" aria-hidden="true">›</span>
        </button>

        {/* Clean SVG Icon Dock (Scenario Selector + Wave Speed + Slot Light + Helm) */}
        <div className="icon-dock-panel">
          <div className="scenario-icon-row" role="tablist" aria-label="Onboard Experience Scenarios">
            {hotspots.map((spot) => (
              <button
                key={spot.id}
                type="button"
                className={`scenario-icon-btn ${activeId === spot.id ? 'active' : ''}`}
                onClick={() => setActiveId(spot.id)}
                title={spot.title}
                aria-selected={activeId === spot.id}
              >
                {renderIcon(spot.icon)}
                <span>{spot.title}</span>
              </button>
            ))}
          </div>

          <div className="environment-icon-bar">
            <div className="env-group" role="group" aria-label="Forward Wave Speed">
              {[
                { id: 'calm', label: 'Calm' },
                { id: 'cruise', label: 'Sail' },
                { id: 'swell', label: 'Fast' }
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`env-icon-btn ${seaMode === m.id ? 'active' : ''}`}
                  onClick={() => setSeaMode(m.id)}
                  title={`Wave Speed: ${m.label}`}
                >
                  {renderIcon(m.id)}
                  <span>{m.label}</span>
                </button>
              ))}
            </div>

            <div className="env-helm-slider">
              <label htmlFor="helmTiltSlider" title="Steer Helm">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/></svg>
              </label>
              <input
                id="helmTiltSlider"
                type="range"
                min="-20"
                max="20"
                value={helmAngle}
                aria-label="Steer yacht angle"
                onChange={(e) => setHelmAngle(Number(e.target.value))}
              />
            </div>

            <div className="env-group" role="group" aria-label="Slot Atmosphere">
              {[
                { id: 'day', icon: 'morning', label: 'AM' },
                { id: 'sunset', icon: 'sunset', label: 'Sunset' },
                { id: 'twilight', icon: 'twilight', label: 'PM' }
              ].map((l) => (
                <button
                  key={l.id}
                  type="button"
                  className={`env-icon-btn ${lightMode === l.id ? 'active' : ''}`}
                  onClick={() => setLightMode(l.id)}
                  title={`Lighting: ${l.label}`}
                >
                  {renderIcon(l.icon)}
                  <span>{l.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
