import { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  createEnvironmentTexture,
  createSailingYacht,
  getFoamTexture,
  getOceanColorTexture,
  getOceanNormalTexture,
  getSkyDomeTexture
} from '../utils/yacht3d.js';

const VOYAGE_PHASES = [
  {
    id: 0,
    step: '01 / 03',
    badge: 'PHASE 01 — TOP-DOWN ASCENT',
    title: 'Ascending Straight North Into Open Sea',
    desc: 'Overhead aerial view as your yacht cuts upward through deep turquoise swells from Jetty No. 5.',
    dist: '0.4 NM',
    spd: '6.8 kt',
    cam: 'TOP-DOWN ↑'
  },
  {
    id: 1,
    step: '02 / 03',
    badge: 'PHASE 02 — SIDE BEAM ENTRY',
    title: 'Gliding Across the Golden Horizon',
    desc: 'The camera orbits down to waterline level as the yacht sweeps across the sea from right to left.',
    dist: '1.5 NM',
    spd: '8.4 kt',
    cam: '← SIDE BEAM'
  },
  {
    id: 2,
    step: '03 / 03',
    badge: 'PHASE 03 — BOW FRONT FACE',
    title: 'Arriving Head-On Beneath Twilight Lights',
    desc: 'Sweep around to meet the V-bow head-on as warm deck celebration lights glow into harbour dusk.',
    dist: '2.6 NM',
    spd: '5.5 kt',
    cam: 'BOW FRONT ↓'
  }
];

export default function ScrollVoyageSection() {
  const trackRef = useRef(null);
  const canvasHostRef = useRef(null);
  const progressRef = useRef(0);

  const [progress, setProgress] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [showNotes, setShowNotes] = useState(false);

  progressRef.current = progress;

  // Scroll maps 360vh runway -> 0..1 continuous progress
  useEffect(() => {
    let rafId = null;
    const onScroll = () => {
      if (autoPlay || !trackRef.current) return;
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
  }, [autoPlay]);

  // Auto-play voyage film loop
  useEffect(() => {
    if (!autoPlay) return;
    let last = performance.now();
    let rafId;
    const tick = (now) => {
      const dt = (now - last) * 0.001;
      last = now;
      setProgress((p) => {
        const next = p + dt * 0.095;
        return next >= 1 ? 0 : next;
      });
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [autoPlay]);

  // Real-time Three.js 3-Phase Ocean & Camera Choreography
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(host.clientWidth || 1280, host.clientHeight || 720);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const fogColor = new THREE.Color(0x7aa4b5);
    scene.background = fogColor.clone();
    scene.fog = new THREE.FogExp2(0x7aa4b5, 0.0155);
    scene.environment = createEnvironmentTexture(renderer, 'sea');

    const camera = new THREE.PerspectiveCamera(42, (host.clientWidth || 1280) / (host.clientHeight || 720), 0.1, 240);

    // Photorealistic Multi-Source Sunlight & Sky Bounce
    const hemi = new THREE.HemisphereLight(0xe4f5ff, 0x093542, 0.92);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff1d6, 1.9);
    sun.position.set(22, 24, 18);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 90;
    sun.shadow.camera.left = -16;
    sun.shadow.camera.right = 16;
    sun.shadow.camera.top = 16;
    sun.shadow.camera.bottom = -16;
    scene.add(sun);

    // Atmospheric Painted Horizon Sky Dome (seamless mist & sunlight transition)
    const skyGeo = new THREE.SphereGeometry(145, 24, 16);
    const skyMat = new THREE.MeshBasicMaterial({
      map: getSkyDomeTexture(),
      color: 0xffffff,
      side: THREE.BackSide,
      fog: false
    });
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyDome);

    // Organic Multi-Octave fBm Coastal Sea Surface (Zero Repeating Checkerboard Grid!)
    const oceanNormalTex = getOceanNormalTexture();
    const oceanColorTex = getOceanColorTexture();
    const oceanGeo = new THREE.PlaneGeometry(210, 210, 56, 56);
    oceanGeo.rotateX(-Math.PI / 2);
    const basePos = Float32Array.from(oceanGeo.attributes.position.array);
    const oceanMat = new THREE.MeshStandardMaterial({
      map: oceanColorTex,
      color: 0x0d5c6e,
      normalMap: oceanNormalTex,
      normalScale: new THREE.Vector2(0.58, 0.58),
      roughness: 0.25,
      metalness: 0.15,
      envMapIntensity: 0.95,
      flatShading: false
    });
    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.receiveShadow = true;
    scene.add(oceanMesh);

    // 3D Sailing Yacht moving through the textured water
    const yacht = createSailingYacht({
      withSailsOpen: true,
      withCelebrationLights: true
    });
    scene.add(yacht);

    // Organic Lacy Seafoam Plume Particles along Hull & Stern Wake (No Flat White Circles!)
    const foamTex = getFoamTexture();
    const wakeCount = 96;
    const wakeGroup = new THREE.Group();
    const wakeGeo = new THREE.PlaneGeometry(1.15, 1.15);
    wakeGeo.rotateX(-Math.PI / 2);
    const wakeItems = [];
    for (let i = 0; i < wakeCount; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: foamTex,
        color: 0xf4fcff,
        transparent: true,
        opacity: 0.55,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(wakeGeo, mat);
      const frac = i / wakeCount;
      const side = i % 3 === 0 ? -1 : i % 3 === 1 ? 1 : 0;
      wakeItems.push({ mesh, frac, side, jitter: Math.sin(i * 3.7) * 0.42, rot: i * 1.1 });
      wakeGroup.add(mesh);
    }
    yacht.add(wakeGroup);

    const smoothstep = (a, b, x) => {
      const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const lerp = (a, b, t) => a + (b - a) * t;

    const onResize = () => {
      if (!host) return;
      const w = host.clientWidth || 1280;
      const h = host.clientHeight || 720;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const colorDayBg = new THREE.Color(0x6995a6);
    const colorDaySky = new THREE.Color(0xcce4ee);
    const colorDayWater = new THREE.Color(0x0d5c6e);
    const colorSunsetBg = new THREE.Color(0xb88f78);
    const colorSunsetSky = new THREE.Color(0xf6cba8);
    const colorSunsetWater = new THREE.Color(0x164a58);
    const colorDuskBg = new THREE.Color(0x0d1f3a);
    const colorDuskSky = new THREE.Color(0x2d4872);
    const colorDuskWater = new THREE.Color(0x09243d);
    const tmpBg = new THREE.Color();
    const tmpSky = new THREE.Color();
    const tmpWater = new THREE.Color();

    let isVisible = true;
    const io = new IntersectionObserver((entries) => {
      isVisible = entries[0]?.isIntersecting ?? true;
    }, { rootMargin: '200px' });
    if (trackRef.current) io.observe(trackRef.current);

    let rafId;
    const t0 = performance.now();

    const animate = (now) => {
      rafId = requestAnimationFrame(animate);
      if (!isVisible) return;
      const elapsed = (now - t0) * 0.001;
      const p = progressRef.current;

      // Animate 3D Ocean Swells + Micro-Ripple Normal & Color Scroll
      oceanNormalTex.offset.y = -(elapsed * 0.032 + p * 0.65);
      oceanNormalTex.offset.x = Math.sin(elapsed * 0.14) * 0.04;
      oceanColorTex.offset.copy(oceanNormalTex.offset);
      const posArr = oceanGeo.attributes.position.array;
      const waveScroll = p * 26 + elapsed * 1.15;
      for (let i = 0; i < posArr.length; i += 3) {
        const bx = basePos[i];
        const bz = basePos[i + 2];
        posArr[i + 1] =
          Math.sin(bx * 0.24 + waveScroll * 0.7) * 0.2 +
          Math.cos(bz * 0.2 + waveScroll * 0.95) * 0.22;
      }
      oceanGeo.attributes.position.needsUpdate = true;
      oceanGeo.computeVertexNormals();

      // Animate organic lacy stern & flank V-wake foam streaming backward
      wakeItems.forEach((w) => {
        const animF = (w.frac + elapsed * 0.62) % 1;
        const distBack = 3.8 + animF * 13.5;
        const spread = w.side === 0 ? w.jitter * (1 + animF * 1.4) : w.side * (1.1 + animF * 3.8) + w.jitter * 0.4;
        w.mesh.position.set(spread, 0.1, -distBack);
        w.mesh.rotation.y = w.rot + elapsed * 0.25;
        const s = 0.75 + animF * 2.1;
        w.mesh.scale.set(s, s, s);
        w.mesh.material.opacity = (1 - animF) * 0.58;
      });

      // Gentle buoyant hull roll & pitch on waves
      yacht.position.set(0, Math.sin(elapsed * 1.6) * 0.09, 0);
      yacht.rotation.z = Math.sin(elapsed * 1.25) * 0.032;
      yacht.rotation.x = Math.cos(elapsed * 1.45) * 0.018;

      // --- 3-PHASE CHOREOGRAPHED CAMERA & BOAT MOTION ---
      // Phase 1 (0.00 -> 0.34): Top-Down Aerial, Boat moves UP (^ / |)
      // Phase 2 (0.34 -> 0.70): Orbit down to Side Profile, Boat enters & glides Right -> Left (<-- boat --)
      // Phase 3 (0.70 -> 1.00): Orbit ahead to Front Bow Face, Boat sails head-on (| \/ boat front face)
      const tToSide = smoothstep(0.28, 0.44, p);
      const tToFront = smoothstep(0.64, 0.80, p);

      const p1Local = Math.min(1, p / 0.34);
      const p2Local = Math.max(0, Math.min(1, (p - 0.34) / 0.36));
      const p3Local = Math.max(0, Math.min(1, (p - 0.70) / 0.30));

      const lookX_p1 = 0;
      const lookZ_p1 = lerp(-3.6, 3.6, p1Local);
      const lookY_p1 = 0.6;

      const lookX_p2 = 0;
      const lookZ_p2 = lerp(6.8, -5.0, p2Local);
      const lookY_p2 = 2.6;

      const lookX_p3 = 0;
      const lookZ_p3 = lerp(2.2, 0.4, p3Local);
      const lookY_p3 = 2.2;

      const lookX = lerp(lerp(lookX_p1, lookX_p2, tToSide), lookX_p3, tToFront);
      const lookY = lerp(lerp(lookY_p1, lookY_p2, tToSide), lookY_p3, tToFront);
      const lookZ = lerp(lerp(lookZ_p1, lookZ_p2, tToSide), lookZ_p3, tToFront);

      const cam1 = { x: 0.01, y: 24.5, z: lookZ_p1 - 0.25 };
      const cam2 = { x: 18.5, y: 3.1, z: lookZ_p2 * 0.35 };
      const cam3 = { x: 0.0, y: 2.8, z: lerp(22.0, 12.6, p3Local) };

      const cx = lerp(lerp(cam1.x, cam2.x, tToSide), cam3.x, tToFront);
      const cy = lerp(lerp(cam1.y, cam2.y, tToSide), cam3.y, tToFront);
      const cz = lerp(lerp(cam1.z, cam2.z, tToSide), cam3.z, tToFront);

      camera.position.set(cx, cy, cz);

      const upY = smoothstep(0.26, 0.42, p);
      const upZ = 1 - upY;
      camera.up.set(0, Math.max(0.001, upY), upZ).normalize();
      camera.lookAt(lookX, lookY, lookZ);

      // Atmospheric lighting evolution (Morning Haze -> Golden Hour Sunset -> Twilight Indigo)
      if (p < 0.62) {
        const k = smoothstep(0.28, 0.62, p);
        tmpBg.copy(colorDayBg).lerp(colorSunsetBg, k);
        tmpSky.copy(colorDaySky).lerp(colorSunsetSky, k);
        tmpWater.copy(colorDayWater).lerp(colorSunsetWater, k);
        sun.color.setHex(0xfff1d6).lerp(new THREE.Color(0xffb463), k);
        sun.position.set(lerp(22, -16, k), lerp(24, 9, k), lerp(18, -26, k));
        sun.intensity = 1.9;
      } else {
        const k = smoothstep(0.62, 0.92, p);
        tmpBg.copy(colorSunsetBg).lerp(colorDuskBg, k);
        tmpSky.copy(colorSunsetSky).lerp(colorDuskSky, k);
        tmpWater.copy(colorSunsetWater).lerp(colorDuskWater, k);
        sun.color.setHex(0xffb463).lerp(new THREE.Color(0x6e95d8), k);
        sun.intensity = lerp(1.9, 0.95, k);
      }
      scene.background.copy(tmpBg);
      scene.fog.color.copy(tmpBg);
      skyDome.material.color.copy(tmpSky);
      oceanMat.color.copy(tmpWater);

      // Turn on warm celebration deck fairy lights during Phase 3 twilight bow arrival!
      const cGroup = yacht.userData.celebrationGroup;
      if (cGroup) {
        const glow = smoothstep(0.66, 0.84, p);
        cGroup.visible = glow > 0.05;
        if (cGroup.userData.deckLight) {
          cGroup.userData.deckLight.intensity = glow * 2.2;
        }
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      io.disconnect();
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, []);

  const phaseIdx = progress < 0.34 ? 0 : progress < 0.70 ? 1 : 2;
  const activePhase = VOYAGE_PHASES[phaseIdx];

  return (
    <section id="voyage-cinema" className="voyage-runway" ref={trackRef}>
      <div className="voyage-sticky-stage">
        {/* Real-Time 3D Multi-Camera Voyage Canvas */}
        <div ref={canvasHostRef} className="voyage-seq-canvas" aria-label="3D multi-camera scroll yacht animation"></div>
        <div className="voyage-scrim-overlay" aria-hidden="true"></div>

        {/* Uncluttered Stage Overlay HUD */}
        <div className="container voyage-hud-layout">
          <div className="voyage-top-wrap">
            <div className="voyage-top-hud">
              <div className="voyage-chapter-badge">
                <strong>{activePhase.step} • {activePhase.cam}</strong>
              </div>

              <button
                type="button"
                className={`voyage-play-btn ${autoPlay ? 'is-playing' : ''}`}
                onClick={() => setAutoPlay((v) => !v)}
              >
                <span>{autoPlay ? 'Pause' : 'Play ›'}</span>
              </button>
            </div>

            <div className="voyage-center-story">
              <h2 className="voyage-stage-title">{activePhase.title}</h2>
              <button
                type="button"
                className={`arrow-disclosure-btn dark ${showNotes ? 'is-open' : ''}`}
                aria-expanded={showNotes}
                onClick={() => setShowNotes((v) => !v)}
              >
                <span>Route Note</span>
                <span className="chev-glyph" aria-hidden="true">›</span>
              </button>
              {showNotes && <p className="voyage-stage-desc">{activePhase.desc}</p>}
            </div>
          </div>

          <div className="voyage-bottom-scrubber">
            <div className="voyage-milestones voyage-milestones-3">
              {VOYAGE_PHASES.map((ph, idx) => (
                <button
                  key={ph.id}
                  type="button"
                  className={`milestone-btn ${idx === phaseIdx ? 'active' : ''}`}
                  onClick={() => {
                    setAutoPlay(false);
                    setProgress(idx === 0 ? 0.14 : idx === 1 ? 0.52 : 0.88);
                  }}
                >
                  <span className="m-step">{ph.step}</span>
                  <span className="m-label">{ph.cam}</span>
                </button>
              ))}
            </div>

            <div className="voyage-slider-wrap">
              <label htmlFor="voyageScrubber" className="sr-only">Scrub 3D Yacht Voyage Camera</label>
              <input
                id="voyageScrubber"
                type="range"
                min="0"
                max="100"
                value={Math.round(progress * 100)}
                onChange={(e) => {
                  setAutoPlay(false);
                  setProgress(Number(e.target.value) / 100);
                }}
              />
              <span className="scrub-percent">{Math.round(progress * 100)}% Voyage</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
