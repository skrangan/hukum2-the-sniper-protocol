import * as THREE from 'three';
import { TigerOutfit } from '../../data/campaignData';
import {
  createBloodShirtTexture,
  createSilkSareeTexture,
  createVeshtiTexture
} from './ProceduralTextures';

export type CharacterAnimMode =
  | 'idle'
  | 'swagger_walk'
  | 'run'
  | 'crouch'
  | 'slash1'
  | 'slash2'
  | 'slash3'
  | 'specs_flip'
  | 'cigar_toss'
  | 'collar_flick'
  | 'aim'
  | 'vault'
  | 'windup'
  | 'hit';

export interface HumanRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  forearmL: THREE.Group;
  forearmR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  glassesGroup?: THREE.Group;
  glassesHomePos?: THREE.Vector3;
  macheteGroup?: THREE.Group;
  slashArcMesh?: THREE.Mesh;
  pistolGroup?: THREE.Group;
  cigarMesh?: THREE.Mesh;
  meshes: THREE.Mesh[];
  animState: CharacterAnimMode;
  animTime: number;
  baseScaleY: number;
}

export function createTacticalBadge(text: string, hexColor: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = 'rgba(9, 9, 11, 0.88)';
  ctx.beginPath();
  ctx.roundRect(12, 12, 488, 72, 22);
  ctx.fill();

  ctx.strokeStyle = hexColor;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(12, 12, 488, 72, 22);
  ctx.stroke();

  const label = text.toUpperCase();
  let fontSize = 34;
  ctx.font = `bold ${fontSize}px system-ui, -apple-system, sans-serif`;
  while (fontSize > 20 && ctx.measureText(label).width > 452) {
    fontSize -= 2;
    ctx.font = `bold ${fontSize}px system-ui, -apple-system, sans-serif`;
  }
  ctx.fillStyle = '#fefce8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 49);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.95, 0.37, 1);
  return sprite;
}

function registerCastShadow(root: THREE.Object3D, collect: THREE.Mesh[]) {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.castShadow = true;
      m.receiveShadow = true;
      collect.push(m);
    }
  });
}

function buildGoldAviators(): THREE.Group {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.92, roughness: 0.14 });
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0x09090b,
    metalness: 0.95,
    roughness: 0.08
  });

  for (const lx of [-0.072, 0.072]) {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.048, 0.022, 14), lensMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(lx, 0, 0);
    g.add(lens);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.008, 8, 18), goldMat);
    rim.position.set(lx, 0, 0.006);
    g.add(rim);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.012, 0.012), goldMat);
  bridge.position.set(0, 0.022, 0.01);
  g.add(bridge);
  return g;
}

/**
 * Heroic 3D Superstar Rajinikanth ("Tiger" Muthuvel Pandian)
 * Supports 3 iconic movie outfits: shack_white, veshti_market, jailer_jacket.
 */
export function createTigerCharacter(outfit: TigerOutfit): HumanRig {
  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = 0.94;
  root.add(hips);

  const torso = new THREE.Group();
  hips.add(torso);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xb97a4f, roughness: 0.54 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.72 });
  const beardMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.68 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.92, roughness: 0.16 });
  const whiteShirtTex = outfit === 'shack_white' ? createBloodShirtTexture() : null;

  const isJacket = outfit === 'jailer_jacket';
  const isVeshti = outfit === 'veshti_market';

  const topMat = isJacket
    ? new THREE.MeshStandardMaterial({ color: 0x364135, roughness: 0.6 }) // Tihar Jailer safari jacket
    : new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        map: whiteShirtTex || undefined,
        roughness: 0.45
      });
  const innerShirtMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.5 });

  // Signature subtle gold Superstar ground halo ring
  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.56, 32),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.03;
  root.add(auraRing);

  // Pelvis
  const pelvisMat = isVeshti
    ? new THREE.MeshStandardMaterial({ map: createVeshtiTexture(), roughness: 0.65 })
    : new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.22, 0.22, 16), pelvisMat);
  pelvis.scale.set(1.1, 1, 0.76);
  pelvis.position.y = 0.04;
  hips.add(pelvis);

  // Chest / Linen Shirt or Jailer Jacket
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.21, 0.62, 16), topMat);
  chest.scale.set(1.16, 1, 0.74);
  chest.position.y = 0.44;
  torso.add(chest);

  // Open shirt placket + gold chain + collar lapels (for iconic collar flip!)
  const placket = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.06), isJacket ? innerShirtMat : skinMat);
  placket.position.set(0, 0.54, 0.16);
  torso.add(placket);

  for (const side of [-1, 1]) {
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.07), topMat);
    collar.position.set(side * 0.095, 0.72, 0.11);
    collar.rotation.z = side * 0.26;
    collar.rotation.x = 0.22;
    torso.add(collar);
  }

  const goldChain = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.015, 8, 20), goldMat);
  goldChain.rotation.x = Math.PI / 2.2;
  goldChain.position.set(0, 0.68, 0.06);
  torso.add(goldChain);

  // Head + Silver Swept Hair + Groomed Beard + Gold Aviators
  const head = new THREE.Group();
  head.position.set(0, 0.84, 0.02);
  torso.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 0.14, 12), skinMat);
  neck.position.y = -0.02;
  head.add(neck);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.175, 20, 20), skinMat);
  skull.scale.set(0.92, 1.08, 0.96);
  skull.position.y = 0.14;
  head.add(skull);

  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.186, 18, 18, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCrown.position.set(0, 0.17, -0.02);
  hairCrown.rotation.x = -0.18;
  head.add(hairCrown);

  // Side-swept temple hair streaks
  const templeL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.11, 0.12), beardMat);
  templeL.position.set(-0.15, 0.16, -0.01);
  const templeR = templeL.clone();
  templeR.position.x = 0.15;
  head.add(templeL, templeR);

  // Groomed silver mustache & Jailer beard
  const beard = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.16, 14), beardMat);
  beard.position.set(0, 0.035, 0.065);
  beard.scale.set(0.95, 1, 0.88);
  head.add(beard);

  const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.04, 0.07), beardMat);
  mustache.position.set(0, 0.095, 0.155);
  head.add(mustache);

  // Articulated 24K Gold Aviators
  const glassesGroup = buildGoldAviators();
  const glassesHomePos = new THREE.Vector3(0, 0.16, 0.168);
  glassesGroup.position.copy(glassesHomePos);
  head.add(glassesGroup);

  // Lit Cigar in mouth (subtle ember glow!)
  const cigarMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.016, 0.13, 8),
    new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.8 })
  );
  const emberTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.018, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xf97316 })
  );
  emberTip.position.y = 0.068;
  cigarMesh.add(emberTip);
  cigarMesh.rotation.x = Math.PI / 2.3;
  cigarMesh.rotation.z = -0.25;
  cigarMesh.position.set(0.055, 0.07, 0.21);
  head.add(cigarMesh);

  // Arms + Rolled Shirt Cuffs + Gold Watch + Rudraksha + Silenced Pistol (L) + Curved Aruval Machete (R)
  const armL = new THREE.Group();
  armL.position.set(-0.31, 0.68, 0);
  torso.add(armL);
  const upperArmL = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.3, 12), topMat);
  upperArmL.position.y = -0.14;
  armL.add(upperArmL);

  const forearmL = new THREE.Group();
  forearmL.position.set(0, -0.28, 0);
  armL.add(forearmL);
  const fMeshL = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.052, 0.28, 12), skinMat);
  fMeshL.position.y = -0.13;
  const watch = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.014, 8, 14), goldMat);
  watch.rotation.x = Math.PI / 2;
  watch.position.y = -0.23;
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 10), skinMat);
  handL.position.y = -0.29;
  forearmL.add(fMeshL, watch, handL);

  // Silenced Pistol in left hand
  const pistolGroup = new THREE.Group();
  const slide = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.06, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.85, roughness: 0.25 })
  );
  slide.position.set(0, -0.31, 0.09);
  const suppressor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.16, 10),
    new THREE.MeshStandardMaterial({ color: 0x09090b, metalness: 0.9, roughness: 0.2 })
  );
  suppressor.rotation.x = Math.PI / 2;
  suppressor.position.set(0, -0.31, 0.25);
  pistolGroup.add(slide, suppressor);
  forearmL.add(pistolGroup);

  // Right Arm + Rudraksha + Iconic Curved Aruval Machete + Glowing Slash Arc
  const armR = new THREE.Group();
  armR.position.set(0.31, 0.68, 0);
  torso.add(armR);
  const upperArmR = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.3, 12), topMat);
  upperArmR.position.y = -0.14;
  armR.add(upperArmR);

  const forearmR = new THREE.Group();
  forearmR.position.set(0, -0.28, 0);
  armR.add(forearmR);
  const fMeshR = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.052, 0.28, 12), skinMat);
  fMeshR.position.y = -0.13;
  const rudraksha = new THREE.Mesh(
    new THREE.TorusGeometry(0.062, 0.015, 8, 14),
    new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.85 })
  );
  rudraksha.rotation.x = Math.PI / 2;
  rudraksha.position.y = -0.23;
  const handR = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 10), skinMat);
  handR.position.y = -0.29;
  forearmR.add(fMeshR, rudraksha, handR);

  const macheteGroup = new THREE.Group();
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.024, 0.18, 8),
    new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.7 })
  );
  handle.rotation.x = Math.PI / 2;
  handle.position.set(0, -0.31, 0.08);
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 0.11, 0.56),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.16 })
  );
  blade.position.set(0, -0.28, 0.42);
  const bladeTip = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 0.14, 0.16),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.94, roughness: 0.15 })
  );
  bladeTip.position.set(0, -0.24, 0.7);
  bladeTip.rotation.x = -0.35;
  macheteGroup.add(handle, blade, bladeTip);
  forearmR.add(macheteGroup);

  // Glowing golden slash arc ribbon attached to torso (flashes on Aruval swing!)
  const slashArcMesh = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.055, 8, 28, Math.PI * 0.72),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide
    })
  );
  slashArcMesh.rotation.x = Math.PI / 2;
  slashArcMesh.rotation.z = -Math.PI * 0.36;
  slashArcMesh.position.set(0, 0.38, 0.35);
  torso.add(slashArcMesh);

  // Legs (Veshti wrap vs Tailored Dark Trousers)
  const legL = new THREE.Group();
  legL.position.set(-0.13, 0, 0);
  const legR = new THREE.Group();
  legR.position.set(0.13, 0, 0);
  hips.add(legL, legR);

  const sandalMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.7 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5 });

  if (isVeshti) {
    // Rich pleated silk Veshti skirt + visible striding feet below
    const veshtiSkirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.31, 0.78, 20),
      new THREE.MeshStandardMaterial({ map: createVeshtiTexture(), roughness: 0.62 })
    );
    veshtiSkirt.position.y = -0.36;
    hips.add(veshtiSkirt);

    for (const [grp, xOff] of [
      [legL, 0],
      [legR, 0]
    ] as [THREE.Group, number][]) {
      const ankle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.24, 10), skinMat);
      ankle.position.set(xOff, -0.78, 0);
      const sandal = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.25), sandalMat);
      sandal.position.set(xOff, -0.9, 0.05);
      grp.add(ankle, sandal);
    }
  } else {
    const pantMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65 });
    for (const grp of [legL, legR]) {
      const legCol = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.075, 0.84, 12), pantMat);
      legCol.position.y = -0.44;
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.27), bootMat);
      shoe.position.set(0, -0.88, 0.05);
      grp.add(legCol, shoe);
    }
  }

  // Subtle floating callsign badge above Tiger
  const badge = createTacticalBadge('TIGER PANDIAN', '#facc15');
  badge.position.set(0, 2.38, 0);
  root.add(badge);

  const meshes: THREE.Mesh[] = [];
  registerCastShadow(root, meshes);

  return {
    root,
    hips,
    torso,
    head,
    armL,
    armR,
    forearmL,
    forearmR,
    legL,
    legR,
    glassesGroup,
    glassesHomePos,
    macheteGroup,
    slashArcMesh,
    pistolGroup,
    cigarMesh,
    meshes,
    animState: 'idle',
    animTime: 0,
    baseScaleY: 1.04
  };
}

/**
 * 3D Viji Pandian (Kanchipuram Maroon & Gold Silk Saree, Malli Poo Hair Bun, Basket + Vision Cone)
 */
export function createVijiCharacter(): { root: THREE.Group; visionCone: THREE.Mesh } {
  const root = new THREE.Group();
  const sareeMat = new THREE.MeshStandardMaterial({ map: createSilkSareeTexture(), roughness: 0.5 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc68b59, roughness: 0.58 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.2 });

  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.38, 1.05, 18), sareeMat);
  skirt.position.y = 0.525;
  root.add(skirt);

  const blouse = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.2, 0.45, 16),
    new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.55 })
  );
  blouse.position.y = 1.24;
  root.add(blouse);

  const pallu = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.62, 0.3), sareeMat);
  pallu.position.set(-0.06, 1.15, 0.02);
  pallu.rotation.z = 0.22;
  root.add(pallu);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 18), skinMat);
  head.position.y = 1.62;
  root.add(head);

  const bun = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 14, 14),
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.7 })
  );
  bun.position.set(0, 1.63, -0.14);
  const jasmine = new THREE.Mesh(
    new THREE.TorusGeometry(0.1, 0.025, 8, 14),
    new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.5 })
  );
  jasmine.position.set(0, 1.63, -0.18);
  root.add(bun, jasmine);

  // Market Basket
  const basket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.11, 0.22, 12),
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 })
  );
  basket.position.set(0.32, 0.96, 0.14);
  root.add(basket);

  const bangle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 12), goldMat);
  bangle.position.set(0.32, 1.09, 0.14);
  root.add(bangle);

  // Ground Vision Cone facing local +Z
  const coneGeo = new THREE.CircleGeometry(11, 28, Math.PI * 0.32, Math.PI * 0.36);
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const visionCone = new THREE.Mesh(coneGeo, coneMat);
  visionCone.rotation.x = -Math.PI / 2;
  visionCone.position.y = 0.05;
  root.add(visionCone);

  const badge = createTacticalBadge('VIJI PANDIAN (FAMILY)', '#fb7185');
  badge.position.set(0, 2.2, 0);
  root.add(badge);

  const dummy: THREE.Mesh[] = [];
  registerCastShadow(root, dummy);

  return { root, visionCone };
}

/**
 * Cast allies: Narasimha (Shiva Rajkumar), Mathew (Mohanlal), Vimal, Moorthy Sir
 */
export function createAllyCharacter(kind: 'vimal' | 'moorthy' | 'narasimha' | 'mathew'): HumanRig {
  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = 0.92;
  root.add(hips);
  const torso = new THREE.Group();
  hips.add(torso);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc28558, roughness: 0.56 });
  const darkHair = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.72 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.18 });

  const coatHex =
    kind === 'narasimha'
      ? 0x111827 // black leather jacket
      : kind === 'mathew'
      ? 0x6b3e26 // vintage brown blazer
      : kind === 'vimal'
      ? 0x0ea5e9 // tropical sky-teal shirt
      : 0xf8fafc; // Moorthy politician white shirt

  const topMat = new THREE.MeshStandardMaterial({
    color: coatHex,
    roughness: kind === 'narasimha' ? 0.32 : 0.55
  });
  const legHex = kind === 'vimal' ? 0x1e293b : kind === 'moorthy' ? 0xfefce8 : 0x0f172a;
  const pantMat = new THREE.MeshStandardMaterial({ color: legHex, roughness: 0.65 });

  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.2, 14), pantMat);
  pelvis.scale.set(1.06, 1, 0.76);
  hips.add(pelvis);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.6, 14), topMat);
  chest.scale.set(1.14, 1, 0.74);
  chest.position.y = 0.43;
  torso.add(chest);

  if (kind === 'moorthy') {
    const chain = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 8, 16), goldMat);
    chain.rotation.x = Math.PI / 2.2;
    chain.position.set(0, 0.68, 0.06);
    torso.add(chain);
  }

  const head = new THREE.Group();
  head.position.set(0, 0.82, 0.02);
  torso.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 16), skinMat);
  skull.position.y = 0.14;
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
    darkHair
  );
  hair.position.set(0, 0.17, -0.02);
  head.add(skull, hair);

  if (kind === 'narasimha' || kind === 'mathew') {
    const shades = buildGoldAviators();
    shades.position.set(0, 0.16, 0.16);
    head.add(shades);

    const cigar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.015, 0.12, 8),
      new THREE.MeshStandardMaterial({ color: 0x451a03 })
    );
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
    tip.position.y = 0.064;
    cigar.add(tip);
    cigar.rotation.x = Math.PI / 2.3;
    cigar.position.set(0.05, 0.07, 0.2);
    head.add(cigar);
  }

  const armL = new THREE.Group();
  armL.position.set(-0.29, 0.66, 0);
  torso.add(armL);
  const armR = new THREE.Group();
  armR.position.set(0.29, 0.66, 0);
  torso.add(armR);
  const forearmL = new THREE.Group();
  forearmL.position.y = -0.26;
  armL.add(forearmL);
  const forearmR = new THREE.Group();
  forearmR.position.y = -0.26;
  armR.add(forearmR);

  for (const [upper, fore] of [
    [armL, forearmL],
    [armR, forearmR]
  ]) {
    const uMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.06, 0.28, 10), topMat);
    uMesh.position.y = -0.13;
    const fMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.26, 10), skinMat);
    fMesh.position.y = -0.13;
    upper.add(uMesh);
    fore.add(fMesh);
  }

  const legL = new THREE.Group();
  legL.position.set(-0.12, 0, 0);
  const legR = new THREE.Group();
  legR.position.set(0.12, 0, 0);
  hips.add(legL, legR);
  for (const grp of [legL, legR]) {
    const lMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.07, 0.82, 10), pantMat);
    lMesh.position.y = -0.43;
    grp.add(lMesh);
  }

  const label =
    kind === 'narasimha'
      ? 'NARASIMHA (SHIVA RAJKUMAR)'
      : kind === 'mathew'
      ? 'MATHEW (MOHANLAL)'
      : kind === 'vimal'
      ? 'VIMAL (TAXI)'
      : 'MOORTHY SIR';
  const colorHex = kind === 'narasimha' || kind === 'mathew' ? '#38bdf8' : '#34d399';
  const badge = createTacticalBadge(label, colorHex);
  badge.position.set(0, 2.32, 0);
  root.add(badge);

  const meshes: THREE.Mesh[] = [];
  registerCastShadow(root, meshes);

  return {
    root,
    hips,
    torso,
    head,
    armL,
    armR,
    forearmL,
    forearmR,
    legL,
    legR,
    meshes,
    animState: 'idle',
    animTime: 0,
    baseScaleY: 1.02
  };
}

/**
 * Distinct Cartel Thugs, Rooftop Counter-Snipers, Captain Raju, Dileep, Bodhi, Kantha, Chakri
 */
export function createEnemyCharacter(
  kind: 'thug' | 'sniper' | 'raju' | 'dileep' | 'bodhi' | 'kantha' | 'chakri',
  badgeText?: string
): HumanRig {
  const isBoss = kind === 'raju' || kind === 'dileep' || kind === 'bodhi';
  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = 0.92;
  root.add(hips);
  const torso = new THREE.Group();
  hips.add(torso);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xb97a4f, roughness: 0.58 });
  const darkHair = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.72 });

  const outfitHex =
    kind === 'bodhi'
      ? 0xbe123c // flamboyant crimson Goa boss shirt
      : kind === 'dileep'
      ? 0x18181b // black silk kurta
      : kind === 'raju'
      ? 0x7c2d12 // maroon sleeveless vest / leather
      : kind === 'kantha'
      ? 0x881337 // crimson-black strategist saree
      : kind === 'chakri'
      ? 0x334155 // patriarch executive coat
      : kind === 'sniper'
      ? 0x064e3b // sniper tactical coat
      : 0x991b1b; // cartel enforcer crimson shirt

  const isKantha = kind === 'kantha';
  const topMat = new THREE.MeshStandardMaterial({
    color: isKantha ? 0x111827 : outfitHex,
    roughness: 0.55
  });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.65 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.88, roughness: 0.22 });

  if (isKantha) {
    const sareeMat = new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.48 });
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.36, 1.02, 18), sareeMat);
    skirt.position.y = -0.36;
    hips.add(skirt);

    const goldHem = new THREE.Mesh(new THREE.CylinderGeometry(0.355, 0.37, 0.14, 18), goldMat);
    goldHem.position.y = -0.82;
    hips.add(goldHem);

    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.19, 0.54, 16), topMat);
    chest.scale.set(1.02, 1, 0.72);
    chest.position.y = 0.4;
    torso.add(chest);

    const pallu = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.64, 0.26), sareeMat);
    pallu.position.set(-0.07, 0.36, 0.02);
    pallu.rotation.z = 0.24;
    torso.add(pallu);

    const necklace = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.016, 8, 20), goldMat);
    necklace.rotation.x = Math.PI / 2.2;
    necklace.position.set(0, 0.68, 0.05);
    torso.add(necklace);
  } else {
    const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.2, 12), legMat);
    hips.add(pelvis);

    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.6, 12), topMat);
    chest.scale.set(isBoss ? 1.24 : 1.1, 1, 0.76);
    chest.position.y = 0.43;
    torso.add(chest);
  }

  const head = new THREE.Group();
  head.position.set(0, isKantha ? 0.76 : 0.82, 0.02);
  torso.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(isKantha ? 0.16 : 0.17, 16, 16), skinMat);
  skull.position.y = 0.14;
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(isKantha ? 0.17 : 0.18, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.54),
    darkHair
  );
  hair.position.set(0, 0.17, -0.02);
  head.add(skull, hair);

  if (isKantha) {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), darkHair);
    bun.position.set(0, 0.14, -0.15);
    const bindi = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x991b1b })
    );
    bindi.position.set(0, 0.185, 0.158);
    head.add(bun, bindi);
  }

  if (kind === 'bodhi') {
    const shades = buildGoldAviators();
    shades.position.set(0, 0.16, 0.16);
    head.add(shades);
  }

  const armL = new THREE.Group();
  armL.position.set(isKantha ? -0.24 : -0.3, isKantha ? 0.61 : 0.66, 0);
  torso.add(armL);
  const armR = new THREE.Group();
  armR.position.set(isKantha ? 0.24 : 0.3, isKantha ? 0.61 : 0.66, 0);
  torso.add(armR);
  const forearmL = new THREE.Group();
  forearmL.position.y = -0.26;
  armL.add(forearmL);
  const forearmR = new THREE.Group();
  forearmR.position.y = -0.26;
  armR.add(forearmR);

  for (const [upper, fore] of [
    [armL, forearmL],
    [armR, forearmR]
  ]) {
    const uMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(isKantha ? 0.056 : 0.07, isKantha ? 0.05 : 0.062, 0.28, 10),
      topMat
    );
    uMesh.position.y = -0.13;
    const fMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(isKantha ? 0.046 : 0.056, isKantha ? 0.04 : 0.048, 0.26, 10),
      skinMat
    );
    fMesh.position.y = -0.13;
    upper.add(uMesh);
    fore.add(fMesh);
  }

  // Weapon held in right hand (strategist Kantha & unarmed NPCs do not carry a thug weapon)
  if (!isKantha) {
    const weaponColor = isBoss ? 0xfacc15 : kind === 'sniper' ? 0x10b981 : 0x94a3b8;
    const weaponLen = kind === 'sniper' ? 0.92 : isBoss ? 0.68 : 0.52;
    const weapon = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.08, weaponLen),
      new THREE.MeshStandardMaterial({ color: weaponColor, metalness: 0.85, roughness: 0.2 })
    );
    weapon.position.set(0, -0.28, weaponLen * 0.45);
    forearmR.add(weapon);
  }

  const legL = new THREE.Group();
  legL.position.set(-0.12, 0, 0);
  const legR = new THREE.Group();
  legR.position.set(0.12, 0, 0);
  hips.add(legL, legR);
  if (!isKantha) {
    for (const grp of [legL, legR]) {
      const lMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.072, 0.82, 10), legMat);
      lMesh.position.y = -0.43;
      grp.add(lMesh);
    }
  }

  if (badgeText) {
    const badge = createTacticalBadge(badgeText, isBoss ? '#ef4444' : isKantha ? '#f43f5e' : '#f59e0b');
    badge.position.set(0, 2.38, 0);
    root.add(badge);
  }

  const meshes: THREE.Mesh[] = [];
  registerCastShadow(root, meshes);

  return {
    root,
    hips,
    torso,
    head,
    armL,
    armR,
    forearmL,
    forearmR,
    legL,
    legR,
    meshes,
    animState: 'idle',
    animTime: 0,
    baseScaleY: isBoss ? 1.12 : 1.0
  };
}

/**
 * Procedural Rajinikanth mass & combat animation mixer
 */
export function animateHumanoid(
  rig: HumanRig,
  mode: CharacterAnimMode,
  delta: number,
  oneShotProgress = 0
): void {
  if (rig.animState !== mode) {
    rig.animState = mode;
    rig.animTime = 0;
  } else {
    rig.animTime += delta;
  }

  const t = rig.animTime;

  // Reset baseline transforms cleanly
  rig.hips.position.y = 0.94;
  rig.hips.rotation.set(0, 0, 0);
  rig.torso.rotation.set(0, 0, 0);
  rig.head.rotation.set(0, 0, 0);
  rig.armL.rotation.set(0, 0, 0.14);
  rig.armR.rotation.set(0, 0, -0.14);
  rig.forearmL.rotation.set(-0.18, 0, 0);
  rig.forearmR.rotation.set(-0.18, 0, 0);
  rig.legL.rotation.set(0, 0, 0);
  rig.legR.rotation.set(0, 0, 0);

  if (rig.glassesGroup && rig.glassesHomePos) {
    rig.glassesGroup.position.copy(rig.glassesHomePos);
    rig.glassesGroup.rotation.set(0, 0, 0);
  }
  if (rig.slashArcMesh) {
    (rig.slashArcMesh.material as THREE.MeshBasicMaterial).opacity = 0;
  }

  if (mode === 'idle') {
    rig.hips.position.y = 0.94 + Math.sin(t * 2.2) * 0.015;
    rig.armL.rotation.z = 0.16 + Math.sin(t * 2.2) * 0.03;
    rig.armR.rotation.z = -0.16 - Math.sin(t * 2.2) * 0.03;
    return;
  }

  if (mode === 'swagger_walk') {
    // Classic Superstar Rajini confident shoulder-roll stride
    const cyc = t * 5.8;
    rig.hips.position.y = 0.94 + Math.abs(Math.sin(cyc)) * 0.045;
    rig.hips.rotation.y = Math.sin(cyc) * 0.09;
    rig.torso.rotation.z = Math.sin(cyc) * 0.06;
    rig.legL.rotation.x = Math.sin(cyc) * 0.45;
    rig.legR.rotation.x = -Math.sin(cyc) * 0.45;
    rig.armL.rotation.x = -Math.sin(cyc) * 0.5;
    rig.armR.rotation.x = Math.sin(cyc) * 0.35;
    return;
  }

  if (mode === 'run') {
    const cyc = t * 10.5;
    rig.hips.position.y = 0.91 + Math.abs(Math.sin(cyc)) * 0.07;
    rig.torso.rotation.x = 0.18;
    rig.legL.rotation.x = Math.sin(cyc) * 0.85;
    rig.legR.rotation.x = -Math.sin(cyc) * 0.85;
    rig.armL.rotation.x = -Math.sin(cyc) * 0.8;
    rig.armR.rotation.x = Math.sin(cyc) * 0.65;
    rig.forearmL.rotation.x = -0.65;
    rig.forearmR.rotation.x = -0.55;
    return;
  }

  if (mode === 'crouch') {
    const cyc = t * 5.5;
    rig.hips.position.y = 0.72;
    rig.torso.rotation.x = 0.34;
    rig.legL.rotation.x = -0.45 + Math.sin(cyc) * 0.22;
    rig.legR.rotation.x = -0.45 - Math.sin(cyc) * 0.22;
    rig.armR.rotation.x = -0.35;
    return;
  }

  if (mode === 'aim') {
    rig.torso.rotation.y = 0.28;
    rig.armL.rotation.set(-1.35, 0.2, 0.05);
    rig.forearmL.rotation.set(-0.2, 0, 0);
    rig.armR.rotation.set(-0.25, 0, -0.2);
    return;
  }

  if (mode === 'vault') {
    rig.hips.position.y = 1.05;
    rig.torso.rotation.x = 0.42;
    rig.armL.rotation.x = -1.2;
    rig.armR.rotation.x = -1.1;
    rig.legL.rotation.x = -0.75;
    rig.legR.rotation.x = 0.35;
    return;
  }

  if (mode === 'windup') {
    rig.armR.rotation.set(-2.35, 0, -0.38);
    rig.torso.rotation.y = -0.45;
    return;
  }

  if (mode === 'slash1' || mode === 'slash2' || mode === 'slash3') {
    const p = Math.min(1, oneShotProgress > 0 ? oneShotProgress : t / 0.32);
    const swing = Math.sin(p * Math.PI);
    const dir = mode === 'slash2' ? -1 : 1;
    const scaleBoost = mode === 'slash3' ? 1.35 : 1.0;

    rig.torso.rotation.y = dir * (0.9 * p - 0.45);
    rig.torso.rotation.x = mode === 'slash3' ? 0.32 * swing : 0.16 * swing;
    rig.armR.rotation.set(-1.35 * swing - 0.35, dir * (1.2 - p * 2.4), -0.6 * dir);
    rig.forearmR.rotation.set(-0.25, 0, 0);
    if (rig.slashArcMesh) {
      (rig.slashArcMesh.material as THREE.MeshBasicMaterial).opacity = swing * 0.92;
      rig.slashArcMesh.rotation.y = dir * (p * 1.4 - 0.7);
      rig.slashArcMesh.scale.setScalar(scaleBoost);
    }
    return;
  }

  if (mode === 'specs_flip') {
    // 360-degree Rajinikanth Aviator Flip!
    const p = Math.min(1, oneShotProgress > 0 ? oneShotProgress : t / 1.1);
    rig.armR.rotation.set(-2.15 * Math.sin(Math.min(1, p * 1.6) * Math.PI), 0, -0.22);
    rig.forearmR.rotation.set(-1.1, 0, 0);
    rig.head.rotation.x = -0.15 * Math.sin(p * Math.PI);
    if (rig.glassesGroup && rig.glassesHomePos) {
      const arc = Math.sin(p * Math.PI);
      rig.glassesGroup.position.set(
        rig.glassesHomePos.x + 0.16 * Math.sin(p * Math.PI * 2),
        rig.glassesHomePos.y + 0.46 * arc,
        rig.glassesHomePos.z + 0.28 * arc
      );
      rig.glassesGroup.rotation.x = p * Math.PI * 4;
      rig.glassesGroup.rotation.z = p * Math.PI * 2;
    }
    return;
  }

  if (mode === 'cigar_toss') {
    const p = Math.min(1, oneShotProgress > 0 ? oneShotProgress : t / 0.38);
    rig.armL.rotation.set(-2.2 + p * 2.5, 0, 0.2);
    rig.torso.rotation.x = 0.18 * Math.sin(p * Math.PI);
    return;
  }

  if (mode === 'collar_flick') {
    // Signature Superstar Rajini one-hand collar flick!
    const osc = Math.sin(t * 7.5);
    rig.torso.rotation.z = -0.07;
    rig.head.rotation.y = 0.25;
    rig.armR.rotation.set(-1.85, -0.35 + osc * 0.25, -0.3);
    rig.forearmR.rotation.set(-1.35, 0, 0);
  }
}
