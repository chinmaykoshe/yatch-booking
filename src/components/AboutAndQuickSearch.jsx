import { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { packages } from '../data/charterData.js';
import { formatINR } from '../utils/whatsapp.js';
import { createEnvironmentTexture, createSailingYacht } from '../utils/yacht3d.js';

export default function AboutAndQuickSearch({
  booking,
  onGoToBooking
}) {
  const total = packages[booking.pkg].price + (booking.champagne ? 500 : 0);

  const canvasHostRef = useRef(null);
  const targetOrbitRef = useRef({ yaw: Math.PI * 0.5, pitch: 0.12, dist: 19.5, autoRotate: true });
  const [viewMode, setViewMode] = useState('side');
  const [webglReady, setWebglReady] = useState(true);
  const [showDetails, setShowDetails] = useState(false);

  const setPresetAngle = (mode) => {
    setViewMode(mode);
    if (mode === 'side') {
      targetOrbitRef.current = { yaw: Math.PI * 0.5, pitch: 0.12, dist: 19.5, autoRotate: false };
    } else if (mode === 'bow') {
      targetOrbitRef.current = { yaw: 0.34, pitch: 0.18, dist: 17.5, autoRotate: false };
    } else if (mode === 'top') {
      targetOrbitRef.current = { yaw: 0.0, pitch: 1.42, dist: 18.0, autoRotate: false };
    }
  };

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) {
      setWebglReady(false);
      return;
    }

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setWebglReady(false);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(host.clientWidth || 500, host.clientHeight || 360);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.environment = createEnvironmentTexture(renderer, 'studio');
    const camera = new THREE.PerspectiveCamera(34, (host.clientWidth || 500) / (host.clientHeight || 360), 0.1, 100);

    // Crisp studio lighting matching the white yacht profile reference
    const ambient = new THREE.HemisphereLight(0xffffff, 0xcad6e2, 0.95);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
    keyLight.position.set(10, 18, 12);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xd9e8f5, 0.55);
    rimLight.position.set(-12, 8, -10);
    scene.add(rimLight);

    const yacht = createSailingYacht({ withSailsOpen: false, showKeel: false });
    yacht.position.y = -2.2;
    scene.add(yacht);

    // Soft studio reflection shadow disc beneath hull
    const shadowGeo = new THREE.PlaneGeometry(13, 6.2);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 128;
    const sctx = shadowCanvas.getContext('2d');
    const grad = sctx.createRadialGradient(128, 64, 8, 128, 64, 120);
    grad.addColorStop(0, 'rgba(10, 28, 48, 0.20)');
    grad.addColorStop(1, 'rgba(10, 28, 48, 0)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 256, 128);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowPlane = new THREE.Mesh(
      shadowGeo,
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    );
    shadowPlane.rotation.y = Math.PI * 0.5;
    shadowPlane.position.y = -3.15;
    scene.add(shadowPlane);

    let curYaw = Math.PI * 0.5;
    let curPitch = 0.12;
    let curDist = 19.5;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onDown = (e) => {
      dragging = true;
      targetOrbitRef.current.autoRotate = false;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onMove = (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      targetOrbitRef.current.yaw -= dx * 0.01;
      targetOrbitRef.current.pitch = Math.max(0.05, Math.min(1.42, targetOrbitRef.current.pitch + dy * 0.008));
    };
    const onUp = () => { dragging = false; };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const onResize = () => {
      if (!host) return;
      const w = host.clientWidth || 320;
      const h = host.clientHeight || 280;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', onResize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    if (ro) ro.observe(host);

    let isVisible = true;
    const io = new IntersectionObserver((entries) => {
      isVisible = entries[0]?.isIntersecting ?? true;
    }, { rootMargin: '150px' });
    io.observe(host);

    let rafId;
    const t0 = performance.now();
    const animate = (now) => {
      rafId = requestAnimationFrame(animate);
      if (!isVisible) return;
      const t = (now - t0) * 0.001;
      const tgt = targetOrbitRef.current;
      if (tgt.autoRotate) {
        tgt.yaw = Math.PI * 0.5 + Math.sin(t * 0.45) * 0.35;
      }

      curYaw += (tgt.yaw - curYaw) * 0.08;
      curPitch += (tgt.pitch - curPitch) * 0.08;
      curDist += (tgt.dist - curDist) * 0.08;

      yacht.position.y = -2.2 + Math.sin(t * 1.4) * 0.06;
      yacht.rotation.z = Math.sin(t * 1.1) * 0.015;

      const lookY = 2.6;
      camera.position.x = Math.sin(curYaw) * Math.cos(curPitch) * curDist;
      camera.position.z = Math.cos(curYaw) * Math.cos(curPitch) * curDist;
      camera.position.y = lookY + Math.sin(curPitch) * curDist;
      camera.lookAt(0, lookY, 0);

      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      io.disconnect();
      if (ro) ro.disconnect();
      cancelAnimationFrame(rafId);
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, []);

  return (
    <section className="quick-about-band">
      <div className="container">
        {/* Slim Single-Line Charter Pill Bar (Uncluttered) */}
        <div className="compact-charter-bar">
          <div className="ccb-meta">
            <span><strong>{packages[booking.pkg].shortName}</strong> • {booking.slot} • {booking.guests} Guests</span>
          </div>
          <div className="ccb-actions">
            <a href="#packages" className="ccb-link">Packages <span className="chev-r">›</span></a>
            <button type="button" className="ccb-cta" onClick={onGoToBooking}>
              {formatINR(total)}/- • Reserve <span className="chev-r">›</span>
            </button>
          </div>
        </div>

        {/* Frosted Architectural About Split with Interactive 3D Yacht Model */}
        <div className="about-split-card">
          <div className="about-copy-col">
            <span className="eyebrow-dot">SEA WAVE SAILING CLUB</span>
            <h2 className="editorial-heading">
              Private deep-sea sails off Gateway of India.
            </h2>

            <div className="about-badges-row">
              <div className="about-stat">
                <strong>2 Hrs</strong>
                <span>Deep-Sea Sail</span>
              </div>
              <div className="about-stat">
                <strong>2–6</strong>
                <span>Private Group</span>
              </div>
              <div className="about-stat">
                <strong>Jetty 5</strong>
                <span>Opp. Taj Hotel</span>
              </div>
            </div>

            <button
              type="button"
              className={`arrow-disclosure-btn ${showDetails ? 'is-open' : ''}`}
              aria-expanded={showDetails}
              onClick={() => setShowDetails((v) => !v)}
            >
              <span>Charter Details</span>
              <span className="chev-glyph" aria-hidden="true">›</span>
            </button>

            {showDetails && (
              <div className="disclosure-body">
                <p className="editorial-body">
                  Tailored for birthdays, anniversaries & proposals with custom deck styling, Bluetooth speaker audio, and licensed private crew.
                </p>
              </div>
            )}

            <div className="about-btn-row">
              <a href="#voyage-cinema" className="btn-navy-solid">3D Voyage ›</a>
              <button type="button" className="btn-outline-subtle" onClick={onGoToBooking}>Book Form ›</button>
            </div>
          </div>

          {/* Interactive 3D Sailing Yacht Model Stage */}
          <div className="about-yacht-3d-wrap">
            <div className="yacht-3d-topbar">
              <span className="y3d-badge">3D YACHT</span>
              <div className="y3d-presets" role="group" aria-label="3D Yacht Camera Angles">
                {[
                  { id: 'side', label: 'Side' },
                  { id: 'bow', label: 'Bow' },
                  { id: 'top', label: 'Top' }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={viewMode === opt.id ? 'active' : ''}
                    onClick={() => setPresetAngle(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {webglReady ? (
              <div ref={canvasHostRef} className="yacht-3d-canvas-host" aria-label="Interactive 3D white sailing yacht model"></div>
            ) : (
              <div className="about-yacht-profile">
                <img src="./assets/yacht-side-profile.jpg" alt="Sleek white private sailing yacht side profile" />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
