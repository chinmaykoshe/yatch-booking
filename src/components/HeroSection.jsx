import { useState, useEffect } from 'react';
import { heroScenes } from '../data/charterData.js';

export default function HeroSection({ onGoToBooking }) {
  const [sceneIndex, setSceneIndex] = useState(0);
  const current = heroScenes[sceneIndex];

  useEffect(() => {
    const timer = setInterval(() => {
      setSceneIndex((i) => (i + 1) % heroScenes.length);
    }, 5500);
    return () => clearInterval(timer);
  }, []);

  return (
    <section id="hero" className="ocean-hero">
      {/* Clean Centered Editorial Lockup in Upper Turquoise Space Above Bow */}
      <div className="container ocean-hero-minimal">
        <div className="hero-svd-stack">
          <span className="hero-svd-kicker">{current.kicker}</span>
          <h1 className="hero-svd-title">{current.title}</h1>
        </div>
      </div>

      {/* Subtle Corner Action & Dots Keeping Aerial Bow 100% Unobstructed */}
      <div className="container ocean-hero-footer">
        <button type="button" className="hero-micro-cta" onClick={onGoToBooking}>
          <span>Reserve From ₹3,500</span>
          <span className="arrow-glyph" aria-hidden="true">›</span>
        </button>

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
    </section>
  );
}
