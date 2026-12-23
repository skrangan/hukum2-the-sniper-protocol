import * as THREE from 'three';
import { createTacticalBadge } from './JailerCharacters3D';
import {
  createAsphaltTexture,
  createAwningStripeTexture,
  createCobblestoneTexture,
  createCorrugatedTinTexture,
  createSandTexture,
  createStuccoTexture,
  createWoodPlankTexture
} from './ProceduralTextures';

export interface PlatformBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  topY: number;
  solidHeight: number;
  climbable: boolean;
  blocksSight: boolean;
  mesh: THREE.Mesh;
}

export interface FoliagePatch {
  pos: THREE.Vector3;
  radius: number;
  meshes: THREE.Mesh[];
}

export interface SabotageNode {
  id: string;
  label: string;
  pos: THREE.Vector3;
  done: boolean;
  group: THREE.Group;
  beacon: THREE.Mesh;
  pillar: THREE.Mesh;
  markerSprite: THREE.Sprite;
}

export interface ExplosiveBarrel {
  id: string;
  pos: THREE.Vector3;
  exploded: boolean;
  mesh: THREE.Mesh;
}

export interface BuiltWorldData {
  platforms: PlatformBox[];
  foliage: FoliagePatch[];
  sabotageNodes: SabotageNode[];
  barrels: ExplosiveBarrel[];
  vijiSpawn?: THREE.Vector3;
  rickshawGroup?: THREE.Group;
  fireworksCartPos?: THREE.Vector3;
  escapeJetGroup?: THREE.Group;
  cameoVehicleGroup?: THREE.Group;
}

function addPlatform(
  arenaGroup: THREE.Group,
  platforms: PlatformBox[],
  x: number,
  yBase: number,
  z: number,
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  climbable = true,
  blocksSight = true
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, yBase + h / 2, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  arenaGroup.add(mesh);

  platforms.push({
    minX: x - w / 2,
    maxX: x + w / 2,
    minZ: z - d / 2,
    maxZ: z + d / 2,
    topY: yBase + h,
    solidHeight: h,
    climbable,
    blocksSight,
    mesh
  });
  return mesh;
}

function addFoliagePatch(
  arenaGroup: THREE.Group,
  foliage: FoliagePatch[],
  x: number,
  z: number,
  radius = 2.0
) {
  const meshes: THREE.Mesh[] = [];
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.85 });
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.5, 10, 10), leafMat);
    puff.position.set(x + (Math.random() - 0.5) * radius * 0.8, 0.72, z + (Math.random() - 0.5) * radius * 0.8);
    puff.scale.y = 1.25;
    puff.castShadow = true;
    arenaGroup.add(puff);
    meshes.push(puff);
  }
  foliage.push({ pos: new THREE.Vector3(x, 0, z), radius, meshes });
}

function addSabotageNode(
  arenaGroup: THREE.Group,
  nodes: SabotageNode[],
  id: string,
  label: string,
  pos: THREE.Vector3,
  isCoconut = false
) {
  const group = new THREE.Group();
  group.position.copy(pos);

  const propMesh = isCoconut
    ? new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 12, 12),
        new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 })
      )
    : new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 1.0, 0.9),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.35 })
      );
  propMesh.position.y = isCoconut ? 0.28 : 0.5;
  propMesh.castShadow = true;

  const beacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.3, 0),
    new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  );
  beacon.position.y = isCoconut ? 1.25 : 1.65;

  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.24, 5.8, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  pillar.position.y = 2.95;

  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.75, 1.05, 24),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.04;

  const shortTag = label.length > 22 ? label.slice(0, 22) : label;
  const markerSprite = createTacticalBadge(`[E] ${shortTag}`, '#facc15');
  markerSprite.position.set(0, isCoconut ? 2.1 : 2.55, 0);
  markerSprite.scale.set(2.5, 0.48, 1);

  group.add(propMesh, beacon, pillar, halo, markerSprite);
  arenaGroup.add(group);
  nodes.push({ id, label, pos, done: false, group, beacon, pillar, markerSprite });
}

function addFuelBarrel(
  arenaGroup: THREE.Group,
  barrels: ExplosiveBarrel[],
  id: string,
  x: number,
  z: number
) {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    metalness: 0.4,
    roughness: 0.45,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.25
  });
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.15, 14), mat);
  mesh.position.set(x, 0.58, z);
  mesh.castShadow = true;

  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.43, 0.43, 0.2, 14),
    new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  );
  mesh.add(stripe);
  arenaGroup.add(mesh);

  barrels.push({ id, pos: new THREE.Vector3(x, 0, z), exploded: false, mesh });
}

function addPalmTree(arenaGroup: THREE.Group, x: number, z: number, height = 6.2) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.28, height, 8),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 })
  );
  trunk.position.y = height / 2;
  trunk.rotation.z = (Math.random() - 0.5) * 0.14;
  trunk.castShadow = true;
  g.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.75, side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) {
    const frond = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 2.3), leafMat);
    frond.position.set(0, height - 0.1, 0);
    frond.rotation.y = (i / 6) * Math.PI * 2;
    frond.rotation.x = 0.35;
    frond.translateZ(1.05);
    g.add(frond);
  }
  arenaGroup.add(g);
}

function buildDetailedVehicle(
  colorHex: number,
  roofSignText?: string
): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.55, roughness: 0.32 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.9, roughness: 0.1 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.8 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.72, 4.2), bodyMat);
  chassis.position.y = 0.52;
  chassis.castShadow = true;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.62, 2.2), bodyMat);
  cabin.position.set(0, 1.15, -0.15);
  cabin.castShadow = true;
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.48, 2.24), glassMat);
  windshield.position.set(0, 1.15, -0.15);
  g.add(chassis, cabin, windshield);

  for (const [wx, wz] of [
    [-1.02, 1.3],
    [1.02, 1.3],
    [-1.02, -1.3],
    [1.02, -1.3]
  ]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 14), wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.36, wz);
    g.add(w);
  }

  for (const hx of [-0.7, 0.7]) {
    const headlight = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    headlight.position.set(hx, 0.58, 2.1);
    g.add(headlight);
  }

  if (roofSignText) {
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.2, 0.26),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    sign.position.set(0, 1.56, 0);
    g.add(sign);
  }

  return g;
}

function buildAutoRickshaw(): THREE.Group {
  const g = new THREE.Group();
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.8 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.85 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.55, 2.1), yellowMat);
  base.position.y = 0.48;
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.85, 1.55), canopyMat);
  canopy.position.set(0, 1.15, -0.18);
  const frontShield = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.14), yellowMat);
  frontShield.position.set(0, 0.92, 0.92);
  g.add(base, canopy, frontShield);

  for (const [wx, wz] of [
    [0, 0.95],
    [-0.68, -0.75],
    [0.68, -0.75]
  ]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 12), wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.24, wz);
    g.add(w);
  }
  return g;
}

function addStreetLamp(arenaGroup: THREE.Group, x: number, z: number, colorHex = 0xf59e0b) {
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.11, 5.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7 })
  );
  post.position.set(x, 2.6, z);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), new THREE.MeshBasicMaterial({ color: colorHex }));
  bulb.position.set(x, 5.25, z);
  const lampLight = new THREE.PointLight(colorHex, 1.4, 14);
  lampLight.position.set(x, 5.0, z);
  arenaGroup.add(post, bulb, lampLight);
}

/**
 * Builds one of the 5 iconic Jailer 2 movie worlds inside arenaGroup.
 */
export function buildActWorld(
  actId: number,
  arenaGroup: THREE.Group
): BuiltWorldData {
  const platforms: PlatformBox[] = [];
  const foliage: FoliagePatch[] = [];
  const sabotageNodes: SabotageNode[] = [];
  const barrels: ExplosiveBarrel[] = [];

  const asphaltTex = createAsphaltTexture(12, 12);
  const sandTex = createSandTexture(10, 10);
  const cobbleTex = createCobblestoneTexture(10, 10);
  const woodTex = createWoodPlankTexture(4, 6);
  const tinTex = createCorrugatedTinTexture(3, 2);
  const awningTex = createAwningStripeTexture('#dc2626', '#fef3c7', 4);
  const stuccoOchreTex = createStuccoTexture('#d97706', 2, 2);
  const stuccoTerracottaTex = createStuccoTexture('#b45309', 2, 2);

  const groundTex =
    actId === 1 ? sandTex : actId === 2 || actId === 4 ? cobbleTex : asphaltTex;
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex.map,
    bumpMap: groundTex.bumpMap,
    bumpScale: 0.06,
    roughness: 0.9
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(54, 54), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  arenaGroup.add(ground);

  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex.map, roughness: 0.78 });
  const tinMat = new THREE.MeshStandardMaterial({ map: tinTex.map, metalness: 0.45, roughness: 0.55 });
  const awningMat = new THREE.MeshStandardMaterial({ map: awningTex.map, roughness: 0.65 });
  const ochreMat = new THREE.MeshStandardMaterial({
    map: stuccoOchreTex.map,
    bumpMap: stuccoOchreTex.bumpMap,
    bumpScale: 0.04,
    roughness: 0.85
  });
  const terraMat = new THREE.MeshStandardMaterial({ map: stuccoTerracottaTex.map, roughness: 0.85 });

  let vijiSpawn: THREE.Vector3 | undefined;
  let rickshawGroup: THREE.Group | undefined;
  let fireworksCartPos: THREE.Vector3 | undefined;
  let escapeJetGroup: THREE.Group | undefined;
  let cameoVehicleGroup: THREE.Group | undefined;

  if (actId === 1) {
    // ACT 1: Stormy Beachside Shack Massacre (Jailer 2 Teaser Set)
    // West & East Bamboo Shack Halls + Climbable Corrugated Tin Roofs
    addPlatform(arenaGroup, platforms, -9.5, 0, -2.5, 5.8, 3.0, 14, tinMat, true);
    addPlatform(arenaGroup, platforms, -5.6, 0, 5.2, 2.0, 1.5, 2.0, woodMat, true);

    addPlatform(arenaGroup, platforms, 9.5, 0, -2.5, 5.8, 3.0, 14, tinMat, true);
    addPlatform(arenaGroup, platforms, 5.6, 0, 5.2, 2.0, 1.5, 2.0, woodMat, true);

    // North Shack Interior Counter & Boss Platform
    addPlatform(arenaGroup, platforms, 0, 0, -12.5, 13, 2.4, 4.5, woodMat, true);
    addPlatform(arenaGroup, platforms, 0, 0, 1.5, 3.2, 1.2, 2.6, woodMat, true);

    addPalmTree(arenaGroup, -14.5, -11);
    addPalmTree(arenaGroup, 14.5, -10);
    addPalmTree(arenaGroup, -15, 9);
    addPalmTree(arenaGroup, 15, 10);

    addFoliagePatch(arenaGroup, foliage, -4.5, 8.5, 2.0);
    addFoliagePatch(arenaGroup, foliage, 4.5, 8.5, 2.0);

    addFuelBarrel(arenaGroup, barrels, 'b1_w', -3.2, 0.5);
    addFuelBarrel(arenaGroup, barrels, 'b1_e', 3.4, -3.5);
    addFuelBarrel(arenaGroup, barrels, 'b1_n', -2.8, -8.5);

    addSabotageNode(arenaGroup, sabotageNodes, 'act1_radio', 'Syndicate Radio Crate', new THREE.Vector3(0, 2.4, -12.5));

    // Ocean shimmer behind north fence
    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(54, 18),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.7 })
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(0, 0.02, -26);
    arenaGroup.add(sea);

    addStreetLamp(arenaGroup, -6.2, -9.0, 0xf59e0b);
    addStreetLamp(arenaGroup, 6.2, -9.0, 0xf59e0b);
  } else if (actId === 2) {
    // ACT 2: Mylapore Bazaar — Temple Mandapam, Striped Shop Awnings, Rickshaw & Fireworks Chain!
    // South Indian Temple Mandapam Archway at North End
    for (const px of [-4.2, 4.2]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 6.0, 1.1), ochreMat);
      pillar.position.set(px, 3.0, -15.5);
      arenaGroup.add(pillar);
    }
    const gopuramBeam = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.6, 1.8), terraMat);
    gopuramBeam.position.set(0, 6.6, -15.5);
    arenaGroup.add(gopuramBeam);

    // West & East Market Shop Awnings (Climbable Roofs!)
    addPlatform(arenaGroup, platforms, -10.5, 0, -2, 6.2, 3.1, 18, awningMat, true);
    addPlatform(arenaGroup, platforms, -6.6, 0, 7.2, 2.1, 1.5, 2.1, woodMat, true);

    addPlatform(arenaGroup, platforms, 10.5, 0, -2, 6.2, 3.1, 18, awningMat, true);
    addPlatform(arenaGroup, platforms, 6.6, 0, 7.2, 2.1, 1.5, 2.1, woodMat, true);

    // Center Fruit/Bazaar Cover Crates
    addPlatform(arenaGroup, platforms, -2.5, 0, 2.5, 2.4, 1.25, 2.2, woodMat, true);
    addPlatform(arenaGroup, platforms, 2.5, 0, -4.5, 2.4, 1.25, 2.2, woodMat, true);

    addFoliagePatch(arenaGroup, foliage, -4.5, 9.0, 2.1);
    addFoliagePatch(arenaGroup, foliage, 4.5, 9.0, 2.1);
    addFoliagePatch(arenaGroup, foliage, -5.2, -6.0, 2.0);

    // Vimal's Premier Padmini Taxi parked East edge
    const vimalCab = buildDetailedVehicle(0x1e293b, 'TAXI');
    vimalCab.position.set(5.4, 0, 11.5);
    vimalCab.rotation.y = Math.PI * 0.72;
    arenaGroup.add(vimalCab);

    // Chain Reaction Props: Pollachi Coconut -> Auto Rickshaw -> Diwali Fireworks Cart
    addSabotageNode(arenaGroup, sabotageNodes, 'act2_coconut', 'Pollachi Coconut Chain Trap', new THREE.Vector3(-4.2, 0, 5.2), true);

    rickshawGroup = buildAutoRickshaw();
    rickshawGroup.position.set(-2.5, 0, 4.5);
    rickshawGroup.rotation.y = Math.PI * 0.55;
    arenaGroup.add(rickshawGroup);

    fireworksCartPos = new THREE.Vector3(3.8, 0, -1.5);
    const fwCart = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 1.1, 1.4),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.6 })
    );
    fwCart.position.set(fireworksCartPos.x, 0.55, fireworksCartPos.z);
    arenaGroup.add(fwCart);

    vijiSpawn = new THREE.Vector3(0.5, 0, 7.5);
    addStreetLamp(arenaGroup, -6.5, 4.0);
    addStreetLamp(arenaGroup, 6.5, -6.0);
  } else if (actId === 3) {
    // ACT 3: Attappadi Suspension Bridge — Cartel SUVs, Vimal Taxi & Moorthy Cover
    // Bridge Steel Railings + Towers
    for (const sideX of [-13.5, 13.5]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 1.4, 38),
        new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7 })
      );
      rail.position.set(sideX, 0.7, 0);
      arenaGroup.add(rail);

      const pylon = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 11, 1.4),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6 })
      );
      pylon.position.set(sideX, 5.5, -10);
      arenaGroup.add(pylon);
    }

    // Climbable Bridge Deck Container & North Watch Platform for Dileep
    addPlatform(arenaGroup, platforms, -9.0, 0, -1, 4.5, 2.8, 10, tinMat, true);
    addPlatform(arenaGroup, platforms, -5.5, 0, 4.5, 2.0, 1.4, 2.0, woodMat, true);
    addPlatform(arenaGroup, platforms, 0, 0, -13.0, 14, 3.0, 5.5, woodMat, true);

    // 2 Black Cartel SUVs blocking north lane
    for (const sx of [-4.2, 4.2]) {
      const suv = buildDetailedVehicle(0x09090b);
      suv.position.set(sx, 0, -4.5);
      suv.rotation.y = sx < 0 ? 0.35 : -0.35;
      arenaGroup.add(suv);
    }

    // Vimal Taxi at south entrance
    const vimalCab = buildDetailedVehicle(0x1e293b, 'TAXI');
    vimalCab.position.set(-4.5, 0, 12.2);
    vimalCab.rotation.y = Math.PI * 0.85;
    arenaGroup.add(vimalCab);

    addFuelBarrel(arenaGroup, barrels, 'b3_w', -1.8, -2.5);
    addFuelBarrel(arenaGroup, barrels, 'b3_e', 2.6, -6.5);
    addSabotageNode(arenaGroup, sabotageNodes, 'act3_fuel', 'Cartel SUV Fuel Valve', new THREE.Vector3(-4.2, 0, -2.0));

    addFoliagePatch(arenaGroup, foliage, 7.5, 7.0, 2.0);
    addFoliagePatch(arenaGroup, foliage, 7.5, -2.5, 2.0);

    addStreetLamp(arenaGroup, -12.5, 6, 0xf59e0b);
    addStreetLamp(arenaGroup, 12.5, 6, 0xf59e0b);
    addStreetLamp(arenaGroup, -12.5, -6, 0xf59e0b);
    addStreetLamp(arenaGroup, 12.5, -6, 0xf59e0b);
  } else if (actId === 4) {
    // ACT 4: Goa Portuguese Villa — Kantha Watching Above & Narasimha Storming Courtyard Gates
    addPlatform(arenaGroup, platforms, -10.5, 0, -2, 6.0, 3.2, 18, ochreMat, true);
    addPlatform(arenaGroup, platforms, -6.6, 0, 6.5, 2.2, 1.6, 2.2, woodMat, true);

    addPlatform(arenaGroup, platforms, 10.5, 0, -2, 6.0, 3.2, 18, terraMat, true);
    addPlatform(arenaGroup, platforms, 6.6, 0, 6.5, 2.2, 1.6, 2.2, woodMat, true);

    // North Grand Villa Balcony (where Kantha Kalpak watches)
    addPlatform(arenaGroup, platforms, 0, 0, -13.5, 16.0, 3.4, 6.0, ochreMat, true);

    // Illuminated Turquoise Pool in Center Courtyard
    const pool = new THREE.Mesh(
      new THREE.PlaneGeometry(5.5, 6.5),
      new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.72 })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.03, -2.5);
    arenaGroup.add(pool);

    addPalmTree(arenaGroup, -7.2, -13.5);
    addPalmTree(arenaGroup, 7.2, -13.5);
    addFoliagePatch(arenaGroup, foliage, -4.8, 8.5, 2.1);
    addFoliagePatch(arenaGroup, foliage, 4.8, 8.5, 2.1);
    addFoliagePatch(arenaGroup, foliage, -5.2, -6.5, 2.0);
    addFoliagePatch(arenaGroup, foliage, 5.2, -6.5, 2.0);

    addFuelBarrel(arenaGroup, barrels, 'b4_1', -3.6, 2.5);
    addFuelBarrel(arenaGroup, barrels, 'b4_2', 3.6, -5.5);

    addSabotageNode(arenaGroup, sabotageNodes, 'act4_vault1', 'Kalpak Vault Terminal West', new THREE.Vector3(-10.5, 3.2, -5.0));
    addSabotageNode(arenaGroup, sabotageNodes, 'act4_vault2', 'Kalpak Vault Terminal East', new THREE.Vector3(10.5, 3.2, -5.0));
  } else {
    // ACT 5: Dabolim Runway Sunset Climax — Escape Jet + Mathew's Vintage Sedan + Bodhi & Chakri
    // Painted yellow runway stripes
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    for (let z = -12; z <= 14; z += 5.5) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 2.6), lineMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(0, 0.02, z);
      arenaGroup.add(dash);
    }

    // West & East Hangar Catwalks
    addPlatform(arenaGroup, platforms, -11.5, 0, -2, 5.2, 3.1, 18, tinMat, true);
    addPlatform(arenaGroup, platforms, -8.0, 0, 6.2, 2.0, 1.55, 2.0, woodMat, true);

    addPlatform(arenaGroup, platforms, 11.5, 0, -2, 5.2, 3.1, 18, tinMat, true);
    addPlatform(arenaGroup, platforms, 8.0, 0, 6.2, 2.0, 1.55, 2.0, woodMat, true);

    // 3D Private Escape Jet at North Runway End
    escapeJetGroup = new THREE.Group();
    const jetWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.72, roughness: 0.24 });
    const jetGold = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.2 });

    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.95, 11.2, 18), jetWhite);
    fuselage.rotation.z = Math.PI / 2;
    fuselage.position.y = 2.15;
    fuselage.castShadow = true;
    const wings = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.18, 12.2), jetWhite);
    wings.position.set(0, 1.85, 0);
    wings.castShadow = true;
    const tail = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.4, 0.22), jetGold);
    tail.position.set(-4.8, 3.3, 0);

    for (const ez of [-2.4, 2.4]) {
      const turbine = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 1.8, 12), jetGold);
      turbine.rotation.z = Math.PI / 2;
      turbine.position.set(0.4, 1.55, ez);
      escapeJetGroup.add(turbine);
    }

    escapeJetGroup.add(fuselage, wings, tail);
    escapeJetGroup.position.set(0, 0, -14.2);
    arenaGroup.add(escapeJetGroup);

    // Mathew's Vintage Black Sedan parked offstage South-West (slides in on [3])
    cameoVehicleGroup = buildDetailedVehicle(0x09090b);
    cameoVehicleGroup.position.set(-18, 0, 6);
    cameoVehicleGroup.rotation.y = Math.PI / 2;
    cameoVehicleGroup.visible = false;
    arenaGroup.add(cameoVehicleGroup);

    addFuelBarrel(arenaGroup, barrels, 'b5_w', -5.2, -3.5);
    addFuelBarrel(arenaGroup, barrels, 'b5_e', 5.2, -3.5);

    addSabotageNode(arenaGroup, sabotageNodes, 'act5_clamp1', 'Left Jet Wheel Clamp', new THREE.Vector3(-3.6, 0, -11.0));
    addSabotageNode(arenaGroup, sabotageNodes, 'act5_clamp2', 'Right Jet Wheel Clamp', new THREE.Vector3(3.6, 0, -11.0));

    addFoliagePatch(arenaGroup, foliage, -6.5, 9.0, 2.0);
    addFoliagePatch(arenaGroup, foliage, 6.5, 9.0, 2.0);
  }

  return {
    platforms,
    foliage,
    sabotageNodes,
    barrels,
    vijiSpawn,
    rickshawGroup,
    fireworksCartPos,
    escapeJetGroup,
    cameoVehicleGroup
  };
}
