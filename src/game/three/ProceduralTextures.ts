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

export function createAsphaltTexture(repeatX = 12, repeatY = 12): MaterialTextureSet {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#262930';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 30 + Math.floor(Math.random() * 35);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle pavement seams
  ctx.strokeStyle = 'rgba(15,18,24,0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 254, 254);

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.colorSpace = THREE.SRGBColorSpace;
  return { map };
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
  return { map };
}

export function createStuccoTexture(baseHex: string, repeatX = 2, repeatY = 2): MaterialTextureSet {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(x, y, 3, 3);
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.colorSpace = THREE.SRGBColorSpace;
  return { map };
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
  return { map };
}
