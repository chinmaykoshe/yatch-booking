import * as THREE from 'three';

const texCache = {};

export function getTeakDeckTexture() {
  if (texCache.teak) return texCache.teak;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#b4824c';
  ctx.fillRect(0, 0, 512, 512);

  const plankW = 32;
  for (let x = 0; x < 512; x += plankW) {
    const shade = 0.88 + Math.sin(x * 0.43) * 0.1 + ((x * 13) % 7) * 0.015;
    const r = Math.min(255, Math.round(182 * shade));
    const g = Math.min(255, Math.round(132 * shade));
    const b = Math.min(255, Math.round(78 * shade));
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(x + 2, 0, plankW - 3, 512);

    // Fine longitudinal timber grain streaks
    ctx.strokeStyle = 'rgba(85, 50, 18, 0.14)';
    ctx.lineWidth = 1;
    for (let k = 0; k < 5; k++) {
      const gx = x + 4 + ((k * 6 + x) % (plankW - 8));
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx + Math.sin(k + x) * 2, 512);
      ctx.stroke();
    }

    // Dark caulking seam between teak planks
    ctx.fillStyle = '#2c2218';
    ctx.fillRect(x, 0, 2, 512);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.2, 1.2);
  tex.encoding = THREE.sRGBEncoding;
  texCache.teak = tex;
  return tex;
}

export function getSailTexture() {
  if (texCache.sail) return texCache.sail;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#fcfaf4');
  grad.addColorStop(0.5, '#f6f2e9');
  grad.addColorStop(1, '#eee8dc');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle sail panel seams & batten ribs
  ctx.strokeStyle = 'rgba(130, 125, 115, 0.18)';
  ctx.lineWidth = 1.5;
  for (let y = 32; y < 512; y += 54) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(256, y - 8, 512, y + 6);
    ctx.stroke();
  }

  // Subtle weave grain
  ctx.fillStyle = 'rgba(0,0,0,0.015)';
  for (let i = 0; i < 4000; i++) {
    ctx.fillRect((i * 73) % 512, (i * 197) % 512, 2, 1);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.encoding = THREE.sRGBEncoding;
  texCache.sail = tex;
  return tex;
}

function hash2(ix, iy, period) {
  const wx = ((ix % period) + period) % period;
  const wy = ((iy % period) + period) % period;
  let n = (wx * 374761393 + wy * 668265263) ^ 0x5bf03635;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

function tileNoise(u, v, period) {
  const fx = u * period;
  const fy = v * period;
  const ix = Math.floor(fx);
  const iy = Math.floor(fy);
  const tx = fx - ix;
  const ty = fy - iy;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const a = hash2(ix, iy, period);
  const b = hash2(ix + 1, iy, period);
  const c = hash2(ix, iy + 1, period);
  const d = hash2(ix + 1, iy + 1, period);
  return (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy;
}

function oceanFbm(u, v) {
  return (
    tileNoise(u * 1.0, v * 1.6, 8) * 0.42 +
    tileNoise(u * 1.2 + 0.17, v * 2.1 + 0.31, 16) * 0.28 +
    tileNoise(u * 1.5 + 0.43, v * 2.4 + 0.11, 32) * 0.18 +
    tileNoise(u + 0.71, v * 1.8 + 0.59, 64) * 0.12
  );
}

export function getOceanNormalTexture() {
  if (texCache.oceanNormal) return texCache.oceanNormal;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;

  const heights = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      heights[y * size + x] = oceanFbm(x / size, y / size);
    }
  }

  const strength = 5.2;
  for (let y = 0; y < size; y++) {
    const ym = ((y - 1 + size) % size) * size;
    const yp = ((y + 1) % size) * size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dhdx = (heights[y * size + xp] - heights[y * size + xm]) * strength;
      const dhdy = (heights[yp + x] - heights[ym + x]) * strength;
      let nx = -dhdx;
      let ny = -dhdy;
      let nz = 1.0;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx /= len; ny /= len; nz /= len;
      const p = (y * size + x) * 4;
      d[p] = Math.round((nx * 0.5 + 0.5) * 255);
      d[p + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      d[p + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      d[p + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 9);
  texCache.oceanNormal = tex;
  return tex;
}

export function getOceanColorTexture() {
  if (texCache.oceanColor) return texCache.oceanColor;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const f = oceanFbm(x / size, y / size);
      const shade = 0.72 + f * 0.52;
      const p = (y * size + x) * 4;
      d[p] = Math.min(255, Math.round(145 * shade));
      d[p + 1] = Math.min(255, Math.round(215 * shade));
      d[p + 2] = Math.min(255, Math.round(225 * shade));
      d[p + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 9);
  tex.encoding = THREE.sRGBEncoding;
  texCache.oceanColor = tex;
  return tex;
}

export function getSkyDomeTexture() {
  if (texCache.skyDome) return texCache.skyDome;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#4d738a');
  grad.addColorStop(0.28, '#8eb1c2');
  grad.addColorStop(0.46, '#e7d5be');
  grad.addColorStop(0.51, '#d8c8b6');
  grad.addColorStop(0.6, '#133a47');
  grad.addColorStop(1, '#07222d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle soft atmospheric sun glow just above the horizon
  const sun = ctx.createRadialGradient(180, 118, 4, 180, 118, 120);
  sun.addColorStop(0, 'rgba(255, 245, 224, 0.85)');
  sun.addColorStop(0.4, 'rgba(255, 212, 165, 0.35)');
  sun.addColorStop(1, 'rgba(255, 212, 165, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, 512, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  texCache.skyDome = tex;
  return tex;
}

export function getFoamTexture() {
  if (texCache.foam) return texCache.foam;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');

  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.88)');
  grad.addColorStop(0.45, 'rgba(220, 246, 255, 0.42)');
  grad.addColorStop(0.8, 'rgba(180, 232, 248, 0.12)');
  grad.addColorStop(1, 'rgba(180, 232, 248, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  // Organic lacy bubbles inside foam patch
  for (let i = 0; i < 42; i++) {
    const ang = i * 2.4;
    const rad = 8 + (i % 9) * 4.5;
    const bx = 64 + Math.cos(ang) * rad;
    const by = 64 + Math.sin(ang) * rad;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.45)' : 'rgba(9, 72, 89, 0.18)';
    ctx.beginPath();
    ctx.arc(bx, by, 2.2 + (i % 4), 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  texCache.foam = tex;
  return tex;
}

export function createEnvironmentTexture(renderer, preset = 'sea') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 0, 256);
  if (preset === 'studio') {
    g.addColorStop(0, '#eef4fb');
    g.addColorStop(0.45, '#ffffff');
    g.addColorStop(0.55, '#dfe7f0');
    g.addColorStop(1, '#c5d3e0');
  } else {
    g.addColorStop(0, '#164d68');
    g.addColorStop(0.32, '#6eb0c8');
    g.addColorStop(0.48, '#fbe4c4');
    g.addColorStop(0.54, '#246674');
    g.addColorStop(1, '#072432');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  // Warm sun highlight spot for glossy Fresnel & wave glitter
  const sunGrad = ctx.createRadialGradient(340, 114, 4, 340, 114, 88);
  sunGrad.addColorStop(0, preset === 'studio' ? 'rgba(255,255,255,0.9)' : 'rgba(255, 244, 210, 0.95)');
  sunGrad.addColorStop(0.35, preset === 'studio' ? 'rgba(255,255,255,0.3)' : 'rgba(255, 206, 140, 0.35)');
  sunGrad.addColorStop(1, 'rgba(255, 220, 160, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, 512, 256);

  const eqTex = new THREE.CanvasTexture(c);
  eqTex.mapping = THREE.EquirectangularReflectionMapping;
  eqTex.encoding = THREE.sRGBEncoding;

  if (renderer && THREE.PMREMGenerator) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromEquirectangular(eqTex);
    eqTex.dispose();
    pmrem.dispose();
    return envRT.texture;
  }
  return eqTex;
}

function buildHullGeometry(length, halfBeam, draft, freeboard) {
  const uSegs = 44;
  const vSegs = 20;
  const positions = [];
  const uvs = [];
  const indices = [];

  const getHalfWidth = (t) => {
    if (t < 0.14) return halfBeam * (0.76 + (t / 0.14) * 0.22);
    if (t < 0.44) return halfBeam * (0.98 + Math.sin(((t - 0.14) / 0.3) * Math.PI * 0.5) * 0.02);
    const bowT = (t - 0.44) / 0.56;
    return halfBeam * Math.pow(Math.max(0, 1 - Math.pow(bowT, 1.52)), 0.86);
  };

  const getSheerY = (t) => freeboard * (0.85 + Math.pow(t, 1.85) * 0.36);

  const getKeelY = (t) => {
    if (t > 0.72) {
      const bt = (t - 0.72) / 0.28;
      return -draft * (1 - Math.pow(bt, 1.5)) + bt * 0.26;
    }
    return -draft * (0.64 + Math.sin(t * 2.2) * 0.36);
  };

  for (let iu = 0; iu <= uSegs; iu++) {
    const t = iu / uSegs;
    const z = (t - 0.5) * length;
    const hw = getHalfWidth(t);
    const sheerY = getSheerY(t);
    const keelY = getKeelY(t);

    for (let iv = 0; iv <= vSegs; iv++) {
      const s = (iv / vSegs) * 2 - 1;
      const absS = Math.abs(s);
      const sign = s < 0 ? -1 : 1;

      const x = sign * hw * Math.pow(absS, 0.72);
      const y = keelY + (sheerY - keelY) * Math.pow(absS, 1.38);

      positions.push(x, y, z);
      uvs.push(t, iv / vSegs);
    }
  }

  const row = vSegs + 1;
  for (let iu = 0; iu < uSegs; iu++) {
    for (let iv = 0; iv < vSegs; iv++) {
      const a = iu * row + iv;
      const b = (iu + 1) * row + iv;
      const c = (iu + 1) * row + (iv + 1);
      const d = iu * row + (iv + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return { geo, getHalfWidth, getSheerY };
}

export function createSailingYacht(options = {}) {
  const { withSailsOpen = false, withCelebrationLights = false, showKeel = true } = options;
  const root = new THREE.Group();

  const L = 10.6;
  const halfBeam = 1.5;
  const draft = 0.58;
  const freeboard = 0.88;

  const { geo: hullGeo, getHalfWidth, getSheerY } = buildHullGeometry(L, halfBeam, draft, freeboard);

  const hullMat = new THREE.MeshStandardMaterial({
    color: 0xf7f8fa,
    roughness: 0.14,
    metalness: 0.08,
    envMapIntensity: 1.3,
    side: THREE.DoubleSide
  });
  const hullMesh = new THREE.Mesh(hullGeo, hullMat);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  root.add(hullMesh);

  // Transom stern plate + teak swim platform step
  const sternWidth = getHalfWidth(0) * 2;
  const sternHeight = getSheerY(0) + draft * 0.65;
  const transom = new THREE.Mesh(
    new THREE.BoxGeometry(sternWidth * 0.96, sternHeight * 0.72, 0.16),
    hullMat
  );
  transom.position.set(0, freeboard * 0.34, -L * 0.495);
  root.add(transom);

  // Deep Navy Sheer Cove Stripes + Bootstripe Waterline
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0x071d38, roughness: 0.22, metalness: 0.15 });
  [-1, 1].forEach((side) => {
    const pts = [];
    const wlPts = [];
    for (let i = 0; i <= 26; i++) {
      const t = i / 26;
      const z = (t - 0.5) * L;
      pts.push(new THREE.Vector3(side * (getHalfWidth(t) + 0.015), getSheerY(t) - 0.14, z));
      wlPts.push(new THREE.Vector3(side * (getHalfWidth(t) * 0.82 + 0.01), 0.06, z));
    }
    root.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.024, 6, false), stripeMat));
    root.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wlPts), 28, 0.018, 6, false), stripeMat));
  });

  // Real Planked Teak Deck Texture
  const deckShape = new THREE.Shape();
  deckShape.moveTo(-getHalfWidth(0) * 0.95, -L * 0.49);
  for (let i = 1; i <= 26; i++) {
    const t = i / 26;
    deckShape.lineTo(-getHalfWidth(t) * 0.96, (t - 0.5) * L);
  }
  for (let i = 26; i >= 0; i--) {
    const t = i / 26;
    deckShape.lineTo(getHalfWidth(t) * 0.96, (t - 0.5) * L);
  }
  deckShape.closePath();

  const teakGeo = new THREE.ExtrudeGeometry(deckShape, { depth: 0.06, bevelEnabled: false });
  teakGeo.rotateX(Math.PI / 2);
  const teakMat = new THREE.MeshStandardMaterial({
    map: getTeakDeckTexture(),
    roughness: 0.62,
    metalness: 0.04,
    envMapIntensity: 0.75
  });
  const teakDeck = new THREE.Mesh(teakGeo, teakMat);
  teakDeck.position.set(0, freeboard * 0.88, 0);
  teakDeck.receiveShadow = true;
  root.add(teakDeck);

  // Fin Keel & Rudder Blade underwater
  if (showKeel) {
    const keelMat = new THREE.MeshStandardMaterial({ color: 0x091d2e, roughness: 0.35 });
    const keel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, 1.65), keelMat);
    keel.position.set(0, -1.05, 0.15);
    root.add(keel);

    const rudder = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.52), keelMat);
    rudder.position.set(0, -0.68, -L * 0.42);
    root.add(rudder);
  }

  // Beveled Sculpted Aerodynamic Coachroof Cabin (replaces harsh box)
  const cabinShape = new THREE.Shape();
  cabinShape.moveTo(-0.92, -1.75);
  cabinShape.quadraticCurveTo(-0.96, 0.55, -0.64, 2.05);
  cabinShape.quadraticCurveTo(0, 2.48, 0.64, 2.05);
  cabinShape.quadraticCurveTo(0.96, 0.55, 0.92, -1.75);
  cabinShape.closePath();

  const cabinGeo = new THREE.ExtrudeGeometry(cabinShape, {
    depth: 0.36,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 4
  });
  cabinGeo.rotateX(-Math.PI / 2);
  const cabinMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.14,
    metalness: 0.08,
    envMapIntensity: 1.35
  });
  const cabin = new THREE.Mesh(cabinGeo, cabinMat);
  cabin.position.set(0, freeboard - 0.02, 0.72);
  cabin.castShadow = true;
  cabin.receiveShadow = true;
  root.add(cabin);

  // Reflective Obsidian Tinted Panoramic Coachroof Glass + Hull Windows
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0x091521,
    roughness: 0.04,
    metalness: 0.9,
    envMapIntensity: 1.8
  });
  [-1, 1].forEach((side) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.15, 2.75), windowMat);
    strip.position.set(side * 0.92, freeboard + 0.19, 0.7);
    root.add(strip);

    // Sleek Dark Flush Hull Portlights along the topsides
    const hullWin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 1.35), windowMat);
    hullWin.position.set(side * (getHalfWidth(0.58) * 0.96), freeboard * 0.55, 0.55);
    root.add(hullWin);
  });

  // Foredeck Cream Lounge Cushions & Flush Hatches
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0xf4eee2, roughness: 0.78 });
  const bowPad = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.08, 1.48), cushionMat);
  bowPad.position.set(0, freeboard + 0.42, 1.85);
  bowPad.castShadow = true;
  root.add(bowPad);

  const hatch = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.04, 0.54), windowMat);
  hatch.position.set(0, freeboard + 0.42, 0.72);
  root.add(hatch);

  // Aft Cockpit Lounge Benches & Rich Oiled Teak Table
  [-1, 1].forEach((side) => {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 2.25), cushionMat);
    bench.position.set(side * 0.92, freeboard + 0.14, -2.55);
    bench.castShadow = true;
    root.add(bench);
  });
  const table = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.07, 1.25),
    new THREE.MeshStandardMaterial({ map: getTeakDeckTexture(), roughness: 0.42 })
  );
  table.position.set(0, freeboard + 0.28, -2.55);
  table.castShadow = true;
  root.add(table);

  // Twin Stainless Helms & Pedestals + Radar Binnacles
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xe6edf4,
    roughness: 0.14,
    metalness: 0.92,
    envMapIntensity: 1.7
  });
  [-0.64, 0.64].forEach((hx) => {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.55, 14), hullMat);
    ped.position.set(hx, freeboard + 0.26, -3.95);
    root.add(ped);

    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.024, 10, 28), metalMat);
    wheel.position.set(hx, freeboard + 0.5, -4.02);
    root.add(wheel);
  });

  // Bow Anchor Sprit & Stainless Stanchion Guardrails
  const bowSprit = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.68), metalMat);
  bowSprit.position.set(0, getSheerY(0.98) + 0.02, L * 0.51);
  root.add(bowSprit);

  const railPts = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    const z = (t - 0.5) * L * 0.94;
    const x = getHalfWidth(t) * 0.92;
    const y = getSheerY(t) + 0.34;
    railPts.push({ x, y, z });
  }
  [-1, 1].forEach((side) => {
    const curvePts = railPts.map((p) => new THREE.Vector3(side * p.x, p.y, p.z));
    const railCurve = new THREE.CatmullRomCurve3(curvePts);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(railCurve, 24, 0.015, 6, false), metalMat));
    for (let i = 0; i < railPts.length; i += 3) {
      const p = railPts[i];
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.38, 6), metalMat);
      post.position.set(side * p.x, p.y - 0.19, p.z);
      root.add(post);
    }
  });

  // Brushed Alloy Tapered Mast, Spreaders, Boom & Forestay Roller
  const mastHeight = 9.5;
  const mastZ = 0.65;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.088, mastHeight, 16), metalMat);
  mast.position.set(0, freeboard + 0.36 + mastHeight * 0.5, mastZ);
  mast.castShadow = true;
  root.add(mast);

  [4.4, 7.1].forEach((sy, idx) => {
    const span = idx === 0 ? 1.8 : 1.25;
    const spreader = new THREE.Mesh(new THREE.BoxGeometry(span, 0.04, 0.06), metalMat);
    spreader.position.set(0, freeboard + sy, mastZ);
    root.add(spreader);
  });

  const boomLen = 4.35;
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, boomLen, 12), metalMat);
  boom.rotation.x = Math.PI / 2;
  boom.position.set(0, freeboard + 1.48, mastZ - boomLen * 0.48);
  root.add(boom);

  const stayMat = new THREE.MeshStandardMaterial({ color: 0xc5d0da, roughness: 0.3, metalness: 0.85 });
  const mastTop = new THREE.Vector3(0, freeboard + 0.32 + mastHeight, mastZ);
  const anchors = [
    new THREE.Vector3(0, getSheerY(0.98) + 0.08, L * 0.52),
    new THREE.Vector3(0, getSheerY(0.02) + 0.1, -L * 0.48),
    new THREE.Vector3(-halfBeam * 0.9, freeboard, mastZ - 0.25),
    new THREE.Vector3(halfBeam * 0.9, freeboard, mastZ - 0.25)
  ];
  anchors.forEach((pt) => {
    const curve = new THREE.LineCurve3(mastTop, pt);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 2, 0.011, 4, false), stayMat));
  });

  // Subtle Waterline Bow Spray Collar hugging port & starboard chines (grounds hull physically in water)
  const collarMat = new THREE.MeshBasicMaterial({
    color: 0xe6f8ff,
    transparent: true,
    opacity: 0.42
  });
  [-1, 1].forEach((side) => {
    const collarPts = [];
    for (let i = 3; i <= 26; i++) {
      const t = i / 26;
      const z = (t - 0.5) * L;
      const x = side * (getHalfWidth(t) * 0.86 + 0.07);
      collarPts.push(new THREE.Vector3(x, 0.09, z));
    }
    root.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(collarPts), 22, 0.048, 5, false), collarMat));
  });

  // Woven Sun-Translucent Canvas Sail Material
  const sailMat = new THREE.MeshStandardMaterial({
    map: getSailTexture(),
    color: 0xfbf8f1,
    roughness: 0.72,
    metalness: 0.01,
    emissive: 0x3b3328,
    emissiveIntensity: 0.05,
    side: THREE.DoubleSide
  });

  if (withSailsOpen) {
    const mainShape = new THREE.Shape();
    mainShape.moveTo(0, 0);
    mainShape.lineTo(0, 7.6);
    mainShape.lineTo(-3.95, 0.06);
    mainShape.closePath();
    const mainGeo = new THREE.ShapeGeometry(mainShape, 16);
    const mPos = mainGeo.attributes.position;
    for (let i = 0; i < mPos.count; i++) {
      const px = mPos.getX(i);
      const py = mPos.getY(i);
      const camber = Math.sin((py / 7.6) * Math.PI) * Math.sin((-px / 3.95) * Math.PI) * 0.52;
      mPos.setZ(i, camber);
    }
    mainGeo.computeVertexNormals();
    mainGeo.rotateY(Math.PI / 2);
    const mainsail = new THREE.Mesh(mainGeo, sailMat);
    mainsail.position.set(0, freeboard + 1.54, mastZ - 0.06);
    mainsail.castShadow = true;
    root.add(mainsail);

    const jibShape = new THREE.Shape();
    jibShape.moveTo(0, 0);
    jibShape.lineTo(0, 7.25);
    jibShape.lineTo(3.85, -0.25);
    jibShape.closePath();
    const jibGeo = new THREE.ShapeGeometry(jibShape, 14);
    const jPos = jibGeo.attributes.position;
    for (let i = 0; i < jPos.count; i++) {
      const px = jPos.getX(i);
      const py = jPos.getY(i);
      const camber = Math.sin((py / 7.25) * Math.PI) * Math.sin((px / 3.85) * Math.PI) * 0.42;
      jPos.setZ(i, camber);
    }
    jibGeo.computeVertexNormals();
    jibGeo.rotateY(Math.PI / 2);
    const jib = new THREE.Mesh(jibGeo, sailMat);
    jib.position.set(0, freeboard + 1.25, mastZ + 0.16);
    jib.castShadow = true;
    root.add(jib);
  } else {
    const furled = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, boomLen * 0.94, 14), sailMat);
    furled.rotation.x = Math.PI / 2;
    furled.position.set(0, freeboard + 1.63, mastZ - boomLen * 0.47);
    root.add(furled);
  }

  // Warm Amber Celebration Deck Bulbs & Point Light (Twilight Phase)
  let celebrationGroup = null;
  if (withCelebrationLights) {
    celebrationGroup = new THREE.Group();
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd27d });
    for (let i = 0; i <= 10; i++) {
      const f = i / 10;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), bulbMat);
      b.position.set(0, freeboard + 1.5 + f * 3.8, mastZ - (1 - f) * 3.6);
      celebrationGroup.add(b);
    }
    const deckLight = new THREE.PointLight(0xffb84d, 0, 11);
    deckLight.position.set(0, freeboard + 1.35, -2.2);
    celebrationGroup.add(deckLight);
    celebrationGroup.userData.deckLight = deckLight;
    celebrationGroup.visible = false;
    root.add(celebrationGroup);
  }

  root.userData.celebrationGroup = celebrationGroup;
  return root;
}
