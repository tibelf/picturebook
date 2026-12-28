import * as THREE from 'three';

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function addPaperGrain(ctx, w, h, alpha = 0.045) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  let seed = 1337;
  for (let i = 0; i < d.length; i += 4) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const n = ((seed & 255) / 255 - 0.5) * 255 * alpha;
    d[i] = Math.max(0, Math.min(255, d[i] + n));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);
}

function makeTexture(canvas, srgb = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createPaperTexture(baseHex, accentHex = null, grain = 0.05) {
  const w = 256;
  const h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);
  if (accentHex) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, baseHex);
    g.addColorStop(1, accentHex);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  addPaperGrain(ctx, w, h, grain);
  return makeTexture(c, true);
}

export function createCoverTexture() {
  const w = 768;
  const h = 1024;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // Deep dusk indigo linen background
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#323857');
  bg.addColorStop(0.55, '#272b44');
  bg.addColorStop(1, '#1d2034');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle linen weave lines
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 6) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Gold foil double border
  ctx.strokeStyle = '#d9ad5b';
  ctx.lineWidth = 4;
  ctx.strokeRect(46, 46, w - 92, h - 92);
  ctx.strokeStyle = 'rgba(217, 173, 91, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(62, 62, w - 124, h - 124);

  // Origami fold crease decoration
  ctx.strokeStyle = 'rgba(236, 198, 122, 0.18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(62, h * 0.62);
  ctx.lineTo(w * 0.5, h * 0.48);
  ctx.lineTo(w - 62, h * 0.62);
  ctx.stroke();

  // Lighthouse & brass bell emblem in gold foil
  ctx.save();
  ctx.translate(w * 0.5, h * 0.47);
  // Dusk horizon arc
  ctx.strokeStyle = '#d9ad5b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 30, 120, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();

  // Lighthouse silhouette (extinguished)
  ctx.fillStyle = '#e7c276';
  ctx.beginPath();
  ctx.moveTo(-24, 30);
  ctx.lineTo(-14, -70);
  ctx.lineTo(14, -70);
  ctx.lineTo(24, 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#272b44';
  ctx.fillRect(-13, -92, 26, 22);
  ctx.strokeStyle = '#e7c276';
  ctx.lineWidth = 3;
  ctx.strokeRect(-13, -92, 26, 22);
  ctx.fillStyle = '#e7c276';
  ctx.beginPath();
  ctx.moveTo(-18, -92);
  ctx.lineTo(0, -116);
  ctx.lineTo(18, -92);
  ctx.closePath();
  ctx.fill();

  // Small brass bell motif below horizon
  ctx.beginPath();
  ctx.moveTo(-22, 92);
  ctx.quadraticCurveTo(-18, 56, 0, 52);
  ctx.quadraticCurveTo(18, 56, 22, 92);
  ctx.lineTo(28, 102);
  ctx.lineTo(-28, 102);
  ctx.closePath();
  ctx.fillStyle = '#d9ad5b';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 106, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Title typography
  ctx.fillStyle = '#f2d38a';
  ctx.textAlign = 'center';
  ctx.font = 'bold 74px Georgia, "Songti SC", serif';
  ctx.fillText('THE FOLDED', w * 0.5, 215);

  ctx.fillStyle = 'rgba(242, 211, 138, 0.82)';
  ctx.font = '28px "PingFang SC", "Hiragino Sans GB", serif';
  ctx.fillText('熄灭的灯塔与灯笼谷铜铃', w * 0.5, 272);

  ctx.fillStyle = 'rgba(242, 211, 138, 0.65)';
  ctx.font = '22px "PingFang SC", system-ui, sans-serif';
  ctx.fillText('点击或向右翻开', w * 0.5, h - 110);

  addPaperGrain(ctx, w, h, 0.04);
  return makeTexture(c, true);
}

export function createLeftPageTexture() {
  const w = 768;
  const h = 1024;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // Warm cream cotton paper base
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#f4e7cf');
  bg.addColorStop(1, '#ebd7b7');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Coastal sea wash at front & top
  ctx.fillStyle = '#cad8d9';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.78);
  ctx.quadraticCurveTo(w * 0.45, h * 0.73, w, h * 0.82);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Contour lines for island cliff
  ctx.strokeStyle = 'rgba(138, 102, 72, 0.22)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.ellipse(w * 0.34, h * 0.52, 160 + i * 38, 110 + i * 28, -0.15, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Folded beige stone footpath from lighthouse base toward right spine edge
  ctx.fillStyle = '#dfd0b8';
  ctx.strokeStyle = '#b49a78';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w * 0.36, h * 0.57);
  ctx.quadraticCurveTo(w * 0.65, h * 0.62, w, h * 0.61);
  ctx.lineTo(w, h * 0.71);
  ctx.quadraticCurveTo(w * 0.62, h * 0.71, w * 0.32, h * 0.65);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Stepping stone crease lines
  ctx.strokeStyle = 'rgba(145, 116, 84, 0.35)';
  ctx.lineWidth = 2;
  for (let x = w * 0.42; x < w - 20; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, h * 0.61);
    ctx.lineTo(x + 12, h * 0.69);
    ctx.stroke();
  }

  // Spine shadow gradient
  const spine = ctx.createLinearGradient(w - 50, 0, w, 0);
  spine.addColorStop(0, 'rgba(65,45,30,0)');
  spine.addColorStop(1, 'rgba(65,45,30,0.16)');
  ctx.fillStyle = spine;
  ctx.fillRect(w - 50, 0, 50, h);

  addPaperGrain(ctx, w, h, 0.045);
  return makeTexture(c, true);
}

export function createRightPageTexture() {
  const w = 768;
  const h = 1024;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // Warm dusk valley cardstock
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#f3e5cb');
  bg.addColorStop(1, '#e8d2b0');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Valley courtyard stone circle
  ctx.fillStyle = '#dfcfb4';
  ctx.strokeStyle = '#b49873';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(w * 0.48, h * 0.64, 240, 145, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Connecting footpath from spine edge (x = 0) to gate courtyard
  ctx.beginPath();
  ctx.moveTo(0, h * 0.61);
  ctx.lineTo(w * 0.36, h * 0.6);
  ctx.lineTo(w * 0.36, h * 0.71);
  ctx.lineTo(0, h * 0.71);
  ctx.closePath();
  ctx.fill();

  // Subtle folded lawn & lantern shadow rings
  ctx.fillStyle = 'rgba(130, 150, 118, 0.25)';
  ctx.beginPath();
  ctx.ellipse(w * 0.78, h * 0.48, 120, 75, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Spine shadow gradient
  const spine = ctx.createLinearGradient(0, 0, 50, 0);
  spine.addColorStop(0, 'rgba(65,45,30,0.16)');
  spine.addColorStop(1, 'rgba(65,45,30,0)');
  ctx.fillStyle = spine;
  ctx.fillRect(0, 0, 50, h);

  addPaperGrain(ctx, w, h, 0.045);
  return makeTexture(c, true);
}

export function createSignFaceTexture(label, svgMarkup = null) {
  const w = 512;
  const h = 320;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // Warm ivory folded card face
  ctx.fillStyle = '#fbf3e4';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#9c7344';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  ctx.strokeStyle = 'rgba(156, 115, 68, 0.4)';
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, w - 56, h - 56);

  if (label) {
    ctx.fillStyle = '#2d293e';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 74px Georgia, "Times New Roman", serif';
    ctx.fillText(label, w * 0.5, h * 0.52);
  }

  addPaperGrain(ctx, w, h, 0.035);
  const tex = makeTexture(c, true);

  // If SVG markup is provided, asynchronously paint it onto the canvas for crisp origami icon
  if (svgMarkup && typeof Image !== 'undefined') {
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#faf2e2';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 16, 16, w - 32, h - 32);
      addPaperGrain(ctx, w, h, 0.025);
      tex.needsUpdate = true;
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgMarkup);
  }

  return tex;
}

export function createGateTimberTexture() {
  const w = 256;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#7b4c38';
  ctx.fillRect(0, 0, w, h);

  // Vertical plank grooves
  ctx.strokeStyle = '#583324';
  ctx.lineWidth = 4;
  for (let x = 32; x < w; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  // Horizontal timber braces
  ctx.fillStyle = '#683e2d';
  ctx.fillRect(0, 48, w, 28);
  ctx.fillRect(0, h - 84, w, 28);

  addPaperGrain(ctx, w, h, 0.05);
  return makeTexture(c, true);
}

export function createLighthouseStripeTexture() {
  const w = 256;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  const bands = 6;
  const bh = h / bands;
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#f4ead8' : '#c9644a';
    ctx.fillRect(0, i * bh, w, bh + 1);
  }
  addPaperGrain(ctx, w, h, 0.045);
  return makeTexture(c, true);
}

export function createMaterialLibrary() {
  return {
    creamPaper: new THREE.MeshStandardMaterial({
      map: createPaperTexture('#f5ebd8', '#ead7b8'),
      roughness: 0.88,
      metalness: 0.02,
    }),
    cliffPaper: new THREE.MeshStandardMaterial({
      map: createPaperTexture('#967c6e', '#765f54'),
      roughness: 0.9,
      metalness: 0.02,
    }),
    seaWaveFront: new THREE.MeshStandardMaterial({
      map: createPaperTexture('#5a7e8c', '#456574'),
      roughness: 0.84,
      metalness: 0.03,
    }),
    seaWaveBack: new THREE.MeshStandardMaterial({
      map: createPaperTexture('#7597a2', '#5b7c89'),
      roughness: 0.86,
      metalness: 0.02,
    }),
    valleyHill: new THREE.MeshStandardMaterial({
      map: createPaperTexture('#9d6f5d', '#6e4c4a'),
      roughness: 0.9,
      metalness: 0.02,
    }),
    duskArchBack: new THREE.MeshStandardMaterial({
      map: createPaperTexture('#d98658', '#684e73'),
      roughness: 0.88,
      metalness: 0.02,
    }),
    duskArchMid: new THREE.MeshStandardMaterial({
      map: createPaperTexture('#ebad6c', '#c97855'),
      roughness: 0.88,
      metalness: 0.02,
    }),
    gateFrame: new THREE.MeshStandardMaterial({
      map: createPaperTexture('#533834', '#3f2926'),
      roughness: 0.86,
      metalness: 0.04,
    }),
    gateTimber: new THREE.MeshStandardMaterial({
      map: createGateTimberTexture(),
      roughness: 0.85,
      metalness: 0.04,
    }),
    lighthouseBody: new THREE.MeshStandardMaterial({
      map: createLighthouseStripeTexture(),
      roughness: 0.85,
      metalness: 0.03,
    }),
    darkRoof: new THREE.MeshStandardMaterial({
      map: createPaperTexture('#3a3e54', '#292c3e'),
      roughness: 0.84,
      metalness: 0.05,
    }),
    brassBell: new THREE.MeshStandardMaterial({
      color: 0xe2b14d,
      roughness: 0.3,
      metalness: 0.78,
      emissive: new THREE.Color(0x5a3a08),
      emissiveIntensity: 0.15,
    }),
    lanternPaper: new THREE.MeshStandardMaterial({
      color: 0xffd78a,
      roughness: 0.68,
      metalness: 0.02,
      emissive: new THREE.Color(0xff9b3d),
      emissiveIntensity: 0.35,
    }),
  };
}
