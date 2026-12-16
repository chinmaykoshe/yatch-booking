import { useState, useEffect, useRef } from 'react';
import { heroScenes } from '../data/charterData.js';

const TOTAL_FRAMES = 80;
const HERO_LOOP_COUNT = 17; // Frames 001..017 are pure top-down aerial bow (before dissolve)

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

  // Preload all 75 frames (first 15 prioritized for instant hero boomerang) & render canvas loop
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

    const drawCoverImage = (img, alpha = 1) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = canvas.clientWidth || window.innerWidth;
      const ch = canvas.clientHeight || window.innerHeight;
      const targetW = Math.round(cw * dpr);
      const targetH = Math.round(ch * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const scale = Math.max(targetW / iw, targetH / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (targetW - dw) * 0.5;
      const dy = (targetH - dh) * 0.5;

      ctx.globalAlpha = alpha;
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.globalAlpha = 1;
    };

    const drawCoverFrame = (idx, nextIdx = -1, blend = 0) => {
      const img = getLoadedFrame(idx);
      if (!img) return;
      drawCoverImage(img, 1);
      if (nextIdx >= 0 && blend > 0.01) {
        const nextImg = getLoadedFrame(nextIdx);
        if (nextImg && nextImg !== img) {
          drawCoverImage(nextImg, blend);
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

    // Priority batch: frames 0..14 for the hero loop
    for (let i = 0; i < HERO_LOOP_COUNT; i++) {
      loadFrame(i, (loadedIdx) => {
        if (loadedIdx === 0 && lastDrawnIdxRef.current === -1) {
          drawCoverFrame(0);
        }
      });
    }

    // Remaining scroll voyage frames 15..74
    const restTimer = setTimeout(() => {
      for (let i = HERO_LOOP_COUNT; i < TOTAL_FRAMES; i++) {
        loadFrame(i);
      }
    }, 120);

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

    // Gentle ocean pace (~6.25 FPS, ~2.7s per 17-frame hero loop) with smooth cross-fading
    const frameIntervalMs = 160;
    const scrollDamping = 0.065; // Cinematic inertia so scroll transitions glide slowly
    let rafId;
    const t0 = performance.now();

    const tick = (now) => {
      rafId = requestAnimationFrame(tick);
      if (!isVisible) return;

      const targetP = progressRef.current;
      const prevSmooth = smoothProgressRef.current;
      const diff = targetP - prevSmooth;
      const p = Math.abs(diff) < 0.0004 ? targetP : prevSmooth + diff * scrollDamping;
      smoothProgressRef.current = p;

      if (p <= 0.015 && targetP <= 0.015) {
        if (reducedMotion) {
          if (lastDrawnIdxRef.current !== 0) {
            drawCoverFrame(0);
            lastDrawnBlendRef.current = 0;
          }
        } else {
          const exactFrame = ((now - t0) / frameIntervalMs) % HERO_LOOP_COUNT;
          const idx = Math.floor(exactFrame);
          const nextIdx = (idx + 1) % HERO_LOOP_COUNT;
          const blend = exactFrame - idx;
          drawCoverFrame(idx, nextIdx, blend);
          lastDrawnBlendRef.current = blend;
        }
      } else {
        const t = Math.min(1, Math.max(0, (p - 0.015) / (1 - 0.015)));
        const exactScrollFrame = (HERO_LOOP_COUNT - 1) + t * (TOTAL_FRAMES - HERO_LOOP_COUNT);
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
