import { useState, useEffect, useRef } from 'react';
import { heroScenes } from '../data/charterData.js';

const TOTAL_FRAMES = 80;

const VOYAGE_TITLES = [
  'Out Into Open Emerald Waters',
  'Golden Hour Across the Arabian Sea',
  'Twilight Beneath the Taj & Gateway'
];

function getFrameUrl(index) {
  const num = String(index + 1).padStart(3, '0');
  return `./assets/voyage-sailing/frame-${num}.jpg`;
}

export default function ScrollVoyageSection({ onGoToBooking }) {
  const trackRef = useRef(null);
  const canvasRef = useRef(null);
  const framesRef = useRef(new Array(TOTAL_FRAMES).fill(null));
  const progressRef = useRef(0);
  const smoothProgressRef = useRef(0);
  const lastDrawnIdxRef = useRef(-1);
  const lastDrawnBlendRef = useRef(-1);

  const [progress, setProgress] = useState(0);
  const [sceneIndex, setSceneIndex] = useState(0);
  const current = heroScenes[sceneIndex];

  progressRef.current = progress;

  // Cycle editorial hero lockup titles while in hero view
  useEffect(() => {
    const timer = setInterval(() => {
      setSceneIndex((i) => (i + 1) % heroScenes.length);
    }, 5500);
    return () => clearInterval(timer);
  }, []);

  // Scroll maps runway -> 0..1 continuous progress
  useEffect(() => {
    let rafId = null;
    const onScroll = () => {
      if (!trackRef.current) return;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const rect = trackRef.current.getBoundingClientRect();
        const scrollable = rect.height - window.innerHeight;
        if (scrollable <= 0) return;
        const p = Math.min(1, Math.max(0, -rect.top / scrollable));
        setProgress(p);
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  // Preload frames + scan frame-001.jpg for a water-only mask + render hero waves & scroll voyage
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const getLoadedFrame = (idx) => {
      const imgs = framesRef.current;
      let img = imgs[idx];
      if (!img || !img.complete || img.naturalWidth === 0) {
        for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
          const prev = imgs[idx - offset];
          if (prev && prev.complete && prev.naturalWidth > 0) {
            img = prev;
            break;
          }
          const next = imgs[idx + offset];
          if (next && next.complete && next.naturalWidth > 0) {
            img = next;
            break;
          }
        }
      }
      return img && img.complete && img.naturalWidth > 0 ? img : null;
    };

    const drawCoverSource = (src, alpha = 1) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = canvas.clientWidth || window.innerWidth;
      const ch = canvas.clientHeight || window.innerHeight;
      const targetW = Math.round(cw * dpr);
      const targetH = Math.round(ch * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const iw = src.naturalWidth || src.width;
      const ih = src.naturalHeight || src.height;
      if (!iw || !ih) return;

      const scale = Math.max(targetW / iw, targetH / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (targetW - dw) * 0.5;
      const dy = (targetH - dh) * 0.5;

      ctx.globalAlpha = alpha;
      ctx.drawImage(src, dx, dy, dw, dh);
      ctx.globalAlpha = 1;
    };

    const drawCoverFrame = (idx, nextIdx = -1, blend = 0) => {
      const img = getLoadedFrame(idx);
      if (!img) return;
      drawCoverSource(img, 1);
      if (nextIdx >= 0 && blend > 0.01) {
        const nextImg = getLoadedFrame(nextIdx);
        if (nextImg && nextImg !== img) {
          drawCoverSource(nextImg, blend);
        }
      }
      lastDrawnIdxRef.current = idx;
    };

    const loadFrame = (idx, onReady) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        framesRef.current[idx] = img;
        if (onReady) onReady(idx);
      };
      img.src = getFrameUrl(idx);
    };

    // Scan frame-001.jpg pixels to build a feathered water-only mask excluding the yacht V-hull
    let waterMaskCanvas = null;
    let waveLayerCanvas = null;
    const MASK_W = 320;
    const MASK_H = 180;

    const buildWaterMaskFromFrame0 = (img0) => {
      if (!img0 || !img0.complete || img0.naturalWidth === 0) return;

      const scan = document.createElement('canvas');
      scan.width = MASK_W;
      scan.height = MASK_H;
      const sctx = scan.getContext('2d');
      sctx.drawImage(img0, 0, 0, MASK_W, MASK_H);
      const imgData = sctx.getImageData(0, 0, MASK_W, MASK_H);
      const d = imgData.data;

      // Pixel classifier matched to frame-001.jpg deep ocean (R~1-10, G~40-75, B~45-80)
      const isDeepWater = (idx) => {
        const p = idx * 4;
        const r = d[p];
        const g = d[p + 1];
        const b = d[p + 2];
        return r < 68 && g < 118 && b < 128 && b >= r + 10;
      };

      // BFS flood-fill from top, left, and right edges to find connected ocean outside the yacht
      const isOcean = new Uint8Array(MASK_W * MASK_H);
      const queue = new Int32Array(MASK_W * MASK_H);
      let head = 0;
      let tail = 0;

      const trySeed = (idx) => {
        if (!isOcean[idx] && isDeepWater(idx)) {
          isOcean[idx] = 1;
          queue[tail++] = idx;
        }
      };

      for (let x = 0; x < MASK_W; x++) trySeed(x);
      for (let y = 0; y < MASK_H; y++) {
        trySeed(y * MASK_W);
        trySeed(y * MASK_W + (MASK_W - 1));
      }

      while (head < tail) {
        const cur = queue[head++];
        const cx = cur % MASK_W;
        const cy = (cur - cx) / MASK_W;
        if (cx > 0) trySeed(cur - 1);
        if (cx < MASK_W - 1) trySeed(cur + 1);
        if (cy > 0) trySeed(cur - MASK_W);
        if (cy < MASK_H - 1) trySeed(cur + MASK_W);
      }

      // Hard-exclude the central V-shape yacht hull & immediate bow wake
      for (let y = 0; y < MASK_H; y++) {
        const ny = y / MASK_H;
        for (let x = 0; x < MASK_W; x++) {
          const nx = x / MASK_W;
          const idx = y * MASK_W + x;

          let inHullV = false;
          if (ny >= 0.37) {
            const vT = (ny - 0.37) / 0.63;
            const halfW = 0.025 + Math.pow(vT, 0.78) * 0.145;
            if (Math.abs(nx - 0.503) < halfW) {
              inHullV = true;
            }
          }

          const p = idx * 4;
          if (inHullV) {
            d[p + 3] = 0;
          } else if (isOcean[idx]) {
            d[p] = 255; d[p + 1] = 255; d[p + 2] = 255; d[p + 3] = 255;
          } else {
            // Allow isolated sunlit ocean glints far from hull, mute dense hull-side foam
            const nearHull = ny >= 0.40 && Math.abs(nx - 0.503) < 0.22;
            d[p] = 255; d[p + 1] = 255; d[p + 2] = 255;
            d[p + 3] = nearHull ? 40 : 220;
          }
        }
      }
      sctx.putImageData(imgData, 0, 0);

      // Softly feather the mask edge so waves blend seamlessly at the wake perimeter
      const feathered = document.createElement('canvas');
      feathered.width = MASK_W;
      feathered.height = MASK_H;
      const fctx = feathered.getContext('2d');
      fctx.filter = 'blur(3.5px)';
      fctx.drawImage(scan, 0, 0);
      fctx.filter = 'none';
      waterMaskCanvas = feathered;

      waveLayerCanvas = document.createElement('canvas');
      waveLayerCanvas.width = 640;
      waveLayerCanvas.height = 360;
    };

    // Priority load frame 001 for instant hero display + water mask scan
    loadFrame(0, () => {
      buildWaterMaskFromFrame0(framesRef.current[0]);
      if (lastDrawnIdxRef.current === -1) {
        drawCoverFrame(0);
      }
    });

    // Preload remaining scroll voyage frames 002..080
    const restTimer = setTimeout(() => {
      for (let i = 1; i < TOTAL_FRAMES; i++) {
        loadFrame(i);
      }
    }, 100);

    let isVisible = true;
    const io = new IntersectionObserver((entries) => {
      isVisible = entries[0]?.isIntersecting ?? true;
    }, { rootMargin: '200px' });
    if (trackRef.current) io.observe(trackRef.current);

    const onResize = () => {
      if (lastDrawnIdxRef.current >= 0) {
        drawCoverFrame(lastDrawnIdxRef.current);
      }
    };
    window.addEventListener('resize', onResize);

    // Organic curved wavelets & sunlit sparkles strictly confined to the scanned ocean mask
    const ripples = Array.from({ length: 34 }, (_, i) => ({
      x: (i * 0.37) % 1,
      y: (i * 0.29) % 1,
      w: 22 + (i % 5) * 14,
      speed: 0.042 + (i % 4) * 0.014,
      alpha: 0.08 + (i % 3) * 0.045,
      phase: i * 1.17
    }));

    const glints = Array.from({ length: 24 }, (_, i) => {
      const onRight = i % 3 !== 0;
      const x = onRight ? 0.66 + ((i * 0.13) % 0.31) : 0.04 + ((i * 0.11) % 0.28);
      const y = 0.08 + ((i * 0.19) % 0.84);
      return {
        x,
        y,
        r: 2.2 + (i % 3) * 1.6,
        speed: 0.032 + (i % 3) * 0.01,
        phase: i * 1.7
      };
    });

    const drawHeroWaves = (dt, elapsed, waveAlpha) => {
      if (waveAlpha <= 0.01 || !waterMaskCanvas || !waveLayerCanvas) return;

      const lw = waveLayerCanvas.width;
      const lh = waveLayerCanvas.height;
      const lctx = waveLayerCanvas.getContext('2d');
      lctx.clearRect(0, 0, lw, lh);

      // 1. Subtle diagonal coastal swell bands drifting aft
      lctx.save();
      lctx.translate(lw * 0.5, lh * 0.5);
      lctx.rotate(-0.26);
      for (let i = 0; i < 5; i++) {
        const y = (((i / 5 + elapsed * 0.038) % 1.3) - 0.65) * (lh * 1.3);
        const band = lctx.createLinearGradient(0, y - 34, 0, y + 34);
        band.addColorStop(0, 'rgba(130, 232, 245, 0)');
        band.addColorStop(0.5, `rgba(145, 240, 250, ${(0.065 * waveAlpha).toFixed(3)})`);
        band.addColorStop(1, 'rgba(130, 232, 245, 0)');
        lctx.fillStyle = band;
        lctx.fillRect(-lw, y - 34, lw * 2, 68);
      }
      lctx.restore();

      // 2. Curved organic wavelets flowing downward around the hull
      lctx.lineCap = 'round';
      ripples.forEach((rp) => {
        rp.y = (rp.y + dt * rp.speed) % 1.1;
        const cx = rp.x * lw + Math.sin(elapsed * 0.85 + rp.phase) * 8;
        const cy = rp.y * lh - 12;
        lctx.strokeStyle = `rgba(210, 248, 255, ${(rp.alpha * waveAlpha).toFixed(3)})`;
        lctx.lineWidth = 1.2;
        lctx.beginPath();
        lctx.moveTo(cx - rp.w * 0.5, cy);
        lctx.quadraticCurveTo(cx, cy + Math.sin(elapsed * 1.6 + rp.phase) * 2.5, cx + rp.w * 0.5, cy);
        lctx.stroke();
      });

      // 3. Twinkling sunlit water sparkles on the ocean surface
      glints.forEach((gl) => {
        gl.y = (gl.y + dt * gl.speed) % 1.04;
        const gx = gl.x * lw + Math.sin(elapsed * 0.7 + gl.phase) * 4;
        const gy = gl.y * lh - 6;
        const pulse = Math.max(0, Math.sin(elapsed * 2.4 + gl.phase));
        const a = (0.08 + pulse * 0.32) * waveAlpha;
        const gGrad = lctx.createRadialGradient(gx, gy, 0, gx, gy, gl.r * 2.6);
        gGrad.addColorStop(0, `rgba(245, 255, 255, ${a.toFixed(3)})`);
        gGrad.addColorStop(0.45, `rgba(175, 242, 250, ${(a * 0.4).toFixed(3)})`);
        gGrad.addColorStop(1, 'rgba(175, 242, 250, 0)');
        lctx.fillStyle = gGrad;
        lctx.beginPath();
        lctx.arc(gx, gy, gl.r * 2.6, 0, Math.PI * 2);
        lctx.fill();
      });

      // 4. Gentle pulsing bow-wake mist curving cleanly outside the V-flanks
      const wakePulse = 0.5 + 0.5 * Math.sin(elapsed * 1.8);
      [-1, 1].forEach((side) => {
        const wGrad = lctx.createLinearGradient(lw * 0.5, lh * 0.42, lw * 0.5, lh);
        wGrad.addColorStop(0, `rgba(235, 252, 255, ${(0.04 + wakePulse * 0.05) * waveAlpha})`);
        wGrad.addColorStop(1, 'rgba(200, 245, 255, 0)');
        lctx.strokeStyle = wGrad;
        lctx.lineWidth = 8;
        lctx.beginPath();
        lctx.moveTo(lw * (0.503 + side * 0.032), lh * 0.42);
        lctx.quadraticCurveTo(
          lw * (0.503 + side * 0.145),
          lh * 0.72,
          lw * (0.503 + side * 0.195),
          lh
        );
        lctx.stroke();
      });

      // Clip strictly to the scanned deep-ocean pixels (0% overlap on the V-hull!)
      lctx.globalCompositeOperation = 'destination-in';
      lctx.drawImage(waterMaskCanvas, 0, 0, lw, lh);
      lctx.globalCompositeOperation = 'source-over';

      // Composite onto main canvas with identical cover transform as frame-001.jpg
      drawCoverSource(waveLayerCanvas, 1);
    };

    const scrollDamping = 0.065; // Cinematic inertia so scroll transitions glide slowly
    let rafId;
    let last = performance.now();
    const t0 = last;

    const tick = (now) => {
      rafId = requestAnimationFrame(tick);
      if (!isVisible) {
        last = now;
        return;
      }

      const dt = Math.min(0.05, (now - last) * 0.001);
      last = now;
      const elapsed = (now - t0) * 0.001;

      const targetP = progressRef.current;
      const prevSmooth = smoothProgressRef.current;
      const diff = targetP - prevSmooth;
      const p = Math.abs(diff) < 0.0004 ? targetP : prevSmooth + diff * scrollDamping;
      smoothProgressRef.current = p;

      if (p <= 0.015 && targetP <= 0.015) {
        drawCoverFrame(0);
        lastDrawnBlendRef.current = 0;
        if (!reducedMotion) {
          drawHeroWaves(dt, elapsed, 1);
        }
      } else {
        const t = Math.min(1, Math.max(0, (p - 0.015) / (1 - 0.015)));
        const exactScrollFrame = t * (TOTAL_FRAMES - 1);
        const idx = Math.min(TOTAL_FRAMES - 1, Math.floor(exactScrollFrame));
        const nextIdx = Math.min(TOTAL_FRAMES - 1, idx + 1);
        const blend = exactScrollFrame - idx;
        if (
          idx !== lastDrawnIdxRef.current ||
          Math.abs(blend - lastDrawnBlendRef.current) > 0.02
        ) {
          drawCoverFrame(idx, nextIdx, blend);
          lastDrawnBlendRef.current = blend;
        }
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      clearTimeout(restTimer);
      io.disconnect();
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const heroFade = Math.max(0, 1 - progress / 0.14);
  const heroShiftY = -Math.min(1, progress / 0.16) * 28;
  const storyFade = progress <= 0.16 ? 0 : Math.min(1, (progress - 0.16) / 0.12);
  const stageIdx = progress < 0.25 ? 0 : progress < 0.72 ? 1 : 2;

  return (
    <section id="hero" className="voyage-runway" ref={trackRef}>
      <div id="voyage-cinema" className="voyage-anchor" aria-hidden="true"></div>

      <div className="voyage-sticky-stage">
        <canvas
          ref={canvasRef}
          className="voyage-seq-canvas"
          aria-label="Sea Wave Sailing Club yacht sailing voyage"
        ></canvas>
        <div className="voyage-scrim-overlay" aria-hidden="true"></div>

        {/* Clean Scroll Voyage Stage Title Only (Appears as hero fades out on scroll) */}
        {storyFade > 0.02 && (
          <div
            className="container voyage-story-overlay"
            style={{ opacity: storyFade }}
            aria-hidden={storyFade < 0.2}
          >
            <h2 key={stageIdx} className="voyage-stage-title">
              {VOYAGE_TITLES[stageIdx]}
            </h2>
          </div>
        )}

        {/* Clean Minimalist Hero Text Only (Fades out smoothly on scroll) */}
        <div
          className="voyage-hero-overlay"
          style={{
            opacity: heroFade,
            transform: `translate3d(0, ${heroShiftY.toFixed(1)}px, 0)`,
            pointerEvents: heroFade > 0.08 ? 'auto' : 'none'
          }}
        >
          <div className="container ocean-hero-minimal">
            <div className="hero-svd-stack">
              <span className="hero-svd-kicker">{current.kicker}</span>
              <h1 className="hero-svd-title">{current.title}</h1>
            </div>
          </div>

          <div className="container ocean-hero-footer">
            <button type="button" className="hero-micro-cta" onClick={onGoToBooking}>
              <span>Reserve From ₹3,500</span>
              <span className="arrow-glyph" aria-hidden="true">›</span>
            </button>

            <div className="hero-scroll-cue" aria-hidden="true">
              <span>Scroll to Sail</span>
              <i className="hsc-line"></i>
            </div>

            <div className="hero-svd-dots" role="tablist" aria-label="Hero slide indicator">
              {heroScenes.map((scene, idx) => (
                <button
                  key={scene.id}
                  type="button"
                  className={`svd-dot ${idx === sceneIndex ? 'active' : ''}`}
                  onClick={() => setSceneIndex(idx)}
                  aria-label={scene.label}
                  aria-selected={idx === sceneIndex}
                ></button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
