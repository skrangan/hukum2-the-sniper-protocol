import * as THREE from 'three';

export interface MaterialTextureSet {
  map: THREE.CanvasTexture;
  bumpMap?: THREE.CanvasTexture;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function makeBumpFromNoise(w = 256, h = 256, strength = 60, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(w, h);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const v = 128 + Math.floor((Math.random() - 0.5) * strength);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 3, 3);
  }
  const bumpMap = new THREE.CanvasTexture(c);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeatX, repeatY);
  return bumpMap;
}

export function createAsphaltTexture(repeatX = 12, repeatY = 12): MaterialTextureSet {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#232730';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 3600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 28 + Math.floor(Math.random() * 38);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.strokeStyle = 'rgba(12,14,20,0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 254, 254);

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap: makeBumpFromNoise(256, 256, 75, repeatX, repeatY) };
}

export function createSandTexture(repeatX = 10, repeatY = 10): MaterialTextureSet {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#8b6f4e';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 3400; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const tone = 110 + Math.floor(Math.random() * 45);
    ctx.fillStyle = `rgb(${tone + 18}, ${tone - 2}, ${tone - 30})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap: makeBumpFromNoise(256, 256, 55, repeatX, repeatY) };
}

export function createCobblestoneTexture(repeatX = 10, repeatY = 10): MaterialTextureSet {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#3b332d';
  ctx.fillRect(0, 0, 256, 256);

  const cols = 6;
  const rows = 8;
  const bw = 256 / cols;
  const bh = 256 / rows;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (bw / 2);
    for (let col = -1; col <= cols; col++) {
      const shade = 65 + Math.floor(Math.random() * 28);
      ctx.fillStyle = `rgb(${shade + 12}, ${shade + 4}, ${shade - 4})`;
      ctx.fillRect(col * bw + offset + 2, r * bh + 2, bw - 4, bh - 4);
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap: makeBumpFromNoise(256, 256, 85, repeatX, repeatY) };
}

export function createStuccoTexture(baseHex: string, repeatX = 2, repeatY = 2): MaterialTextureSet {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.09)';
    ctx.fillRect(x, y, 3, 3);
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap: makeBumpFromNoise(256, 256, 45, repeatX, repeatY) };
}

export function createWoodPlankTexture(repeatX = 4, repeatY = 8): MaterialTextureSet {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#5c4033';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 32) {
    const tone = 75 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgb(${tone + 18}, ${tone - 5}, ${tone - 22})`;
    ctx.fillRect(0, y + 1, 256, 30);
    ctx.fillStyle = 'rgba(20,10,5,0.5)';
    ctx.fillRect(0, y, 256, 2);
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap: makeBumpFromNoise(256, 256, 65, repeatX, repeatY) };
}

export function createCorrugatedTinTexture(repeatX = 3, repeatY = 2): MaterialTextureSet {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = '#475569';
    ctx.fillRect(x, 0, 8, 256);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(x + 8, 0, 8, 256);
  }

  // Rust weathering patches
  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = 'rgba(146, 64, 14, 0.25)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 12, 8);
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.colorSpace = THREE.SRGBColorSpace;
  return { map };
}

export function createAwningStripeTexture(c1 = '#dc2626', c2 = '#fef3c7', repeatX = 4): MaterialTextureSet {
  const [c, ctx] = makeCanvas(128, 128);
  for (let x = 0; x < 128; x += 32) {
    ctx.fillStyle = (x / 32) % 2 === 0 ? c1 : c2;
    ctx.fillRect(x, 0, 32, 128);
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, 1);
  map.colorSpace = THREE.SRGBColorSpace;
  return { map };
}

export function createVeshtiTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#fefce8';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle vertical pleats
  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = 'rgba(202, 138, 4, 0.08)';
    ctx.fillRect(x, 0, 4, 256);
  }

  // Signature Kanchipuram gold zari bottom border
  ctx.fillStyle = '#d97706';
  ctx.fillRect(0, 206, 256, 8);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 214, 256, 24);
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(0, 238, 256, 8);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSilkSareeTexture(base = '#7f1d1d', border = '#facc15'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 24) {
    ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
    ctx.fillRect(0, y, 256, 3);
  }

  ctx.fillStyle = border;
  ctx.fillRect(0, 204, 256, 30);
  ctx.fillStyle = '#b45309';
  ctx.fillRect(0, 234, 256, 12);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBloodShirtTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 256);

  // Linen weave
  for (let y = 0; y < 256; y += 8) {
    ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.fillRect(0, y, 256, 2);
  }

  // Stylized movie teaser blood spatters across shoulder & hem
  const spatters = [
    [45, 70, 18], [58, 86, 11], [190, 145, 22], [176, 168, 13], [115, 200, 15], [75, 190, 9]
  ];
  ctx.fillStyle = 'rgba(153, 27, 27, 0.72)';
  spatters.forEach(([x, y, r]) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
