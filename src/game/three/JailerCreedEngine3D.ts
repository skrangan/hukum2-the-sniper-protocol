import * as THREE from 'three';
import { GLTFLoader, GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { JAILER_SEQUENCES, SequenceConfig, DialogueBeat } from '../../data/campaignData';
import { assetUrl } from '../../utils/assets';
import { soundManager } from '../audio/SoundManager';
import {
  createAsphaltTexture,
  createCobblestoneTexture,
  createStuccoTexture,
  createWoodPlankTexture
} from './ProceduralTextures';

export type StealthState = 'HIDDEN' | 'UNSEEN' | 'SUSPICIOUS' | 'COMBAT';

export interface CreedEngineState {
  seqId: number;
  phase: 'BRIEFING' | 'PLAYING' | 'HUKUM_OVERDRIVE' | 'VICTORY' | 'FAILED';
  score: number;
  composure: number;
  hukumCharge: number;
  vijiSuspicion: number;
  stealthState: StealthState;
  crouching: boolean;
  onRooftop: boolean;
  tigerInstinct: boolean;
  aiming: boolean;
  pointerLocked: boolean;
  aliveEnemies: number;
  totalEnemies: number;
  sabotageDone: number;
  sabotageTotal: number;
  bossHp: number;
  bossName?: string;
  contextAction: {
    key: 'E' | 'F' | 'SPACE';
    label: string;
    tone: 'gold' | 'crimson' | 'cyan' | 'emerald';
  } | null;
  targetLockKind: 'none' | 'head' | 'body' | 'boss';
  headshots: number;
  assassinations: number;
  parries: number;
  shotsFired: number;
  shotsHit: number;
  allyCooldownSec: number;
  allyReady: boolean;
  sniperThreatActive: boolean;
}

export interface MissionSummary {
  actId: number;
  victory: boolean;
  score: number;
  stars: number;
  clearTimeMs: number;
  headshots: number;
  assassinations: number;
  parries: number;
  accuracy: number;
  reason?: string;
}

interface CharacterRig {
  root: THREE.Group;
  model: THREE.Object3D;
  mixer: THREE.AnimationMixer | null;
  actions: {
    idle?: THREE.AnimationAction;
    walk?: THREE.AnimationAction;
    run?: THREE.AnimationAction;
  };
  currentAnim: 'idle' | 'walk' | 'run';
  meshes: THREE.Mesh[];
}

interface EnemyAgent {
  id: number;
  rig: CharacterRig;
  headHitbox: THREE.Mesh;
  bodyHitbox: THREE.Mesh;
  isSniper: boolean;
  isBoss: boolean;
  hp: number;
  maxHp: number;
  alive: boolean;
  alerted: boolean;
  awareness: number; // 0..100
  speed: number;
  patrolWaypoints: THREE.Vector3[];
  wpIdx: number;
  lurePos: THREE.Vector3 | null;
  lureTimer: number;
  attackCooldown: number;
  windupTimer: number; // > 0 means Counter-Parry [F] window!
  windupRing?: THREE.Mesh;
  sniperLock: number;
  laserLine?: THREE.Line;
  ragdollVel: THREE.Vector3;
  ragdollRot: THREE.Vector3;
}

interface PlatformBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  topY: number;
  solidHeight: number;
  climbable: boolean;
  mesh: THREE.Mesh;
}

interface FoliagePatch {
  pos: THREE.Vector3;
  radius: number;
  meshes: THREE.Mesh[];
}

interface SabotageNode {
  id: string;
  label: string;
  pos: THREE.Vector3;
  done: boolean;
  group: THREE.Group;
  beacon: THREE.Mesh;
}

interface ProjectileBolt {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  damage: number;
  life: number;
}

interface SparkParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
}

export class JailerCreedEngine3D {
  private container: HTMLElement;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer;
  private bloomPass: UnrealBloomPass;
  private clock: THREE.Clock;
  private animId: number | null = null;
  private inputBlocked = false;

  private arenaGroup: THREE.Group = new THREE.Group();
  private tigerRig!: CharacterRig;
  private tigerVelY = 0;
  private tigerOnGround = true;
  private leapTarget: THREE.Vector3 | null = null;
  private cameraYaw = 0; // 0 means camera sits +Z looking toward -Z
  private cameraPitch = 0.24;
  private cameraShake = 0;
  private isDraggingOrbit = false;
  private lastDragPos = { x: 0, y: 0 };

  private baseSoldierGltf: GLTF | null = null;
  private modelLoadPromise: Promise<void>;

  private ambientLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private instinctLight!: THREE.PointLight;
  private rainPoints: THREE.Points | null = null;

  private vijiGroup: THREE.Group | null = null;
  private vijiCone: THREE.Mesh | null = null;
  private vijiAngle = Math.PI * 0.5;
  private vijiTimer = 0;

  private escapeJetGroup: THREE.Group | null = null;

  private platforms: PlatformBox[] = [];
  private foliage: FoliagePatch[] = [];
  private sabotageNodes: SabotageNode[] = [];
  private enemies: EnemyAgent[] = [];
  private projectiles: ProjectileBolt[] = [];
  private particles: SparkParticle[] = [];
  private rings: { mesh: THREE.Mesh; life: number; maxScale: number }[] = [];
  private activeTimeouts: number[] = [];

  private keys = { w: false, s: false, a: false, d: false };
  private touchVector = { x: 0, z: 0 };
  private footstepTimer = 0;
  private meleeCooldown = 0;
  private regenTimer = 0;
  private hukumTimer = 0;
  private hitStopTimer = 0;
  private startTimeMs = 0;
  private lastNotifyTime = 0;
  private nextEnemyId = 1;
  private twistShown = false;
  private isDisposed = false;

  private currentSeq: SequenceConfig = JAILER_SEQUENCES[0];
  public state: CreedEngineState;

  public onStateUpdate?: (state: CreedEngineState) => void;
  public onDialogueBeat?: (beat: DialogueBeat, durationMs?: number) => void;
  public onFloatingEvent?: (text: string, tone?: 'gold' | 'crimson' | 'emerald' | 'cyan') => void;
  public onMissionEnd?: (summary: MissionSummary) => void;

  constructor(container: HTMLElement) {
    this.container = container;
    this.clock = new THREE.Clock();
    this.scene = new THREE.Scene();

    const w = Math.max(container.clientWidth, 320);
    const h = Math.max(container.clientHeight, 240);
    this.camera = new THREE.PerspectiveCamera(52, w / h, 0.1, 250);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    container.appendChild(this.renderer.domElement);

    // Post-Processing: RenderPass + subtle UnrealBloomPass
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.35, 0.45, 0.86);
    this.composer.addPass(this.bloomPass);

    this.state = this.createInitialState(1);

    this.initLights();
    this.scene.add(this.arenaGroup);
    this.tigerRig = this.createPlaceholderRig(0xf5f5dc, 0x1e293b);
    this.scene.add(this.tigerRig.root);

    this.modelLoadPromise = this.preloadSoldierModel();
    this.bindEvents();
    this.loadSequence(1, false);
    this.startLoop();
  }

  private async preloadSoldierModel() {
    const loader = new GLTFLoader();
    try {
      this.baseSoldierGltf = await loader.loadAsync(assetUrl('assets/models/Soldier.glb'));
    } catch (err) {
      console.warn('Could not load Soldier.glb, using fallback rigs:', err);
    }
  }

  private createInitialState(seqId: number): CreedEngineState {
    const seq = JAILER_SEQUENCES.find((s) => s.id === seqId) || JAILER_SEQUENCES[0];
    return {
      seqId,
      phase: 'BRIEFING',
      score: 0,
      composure: 100,
      hukumCharge: 35,
      vijiSuspicion: 0,
      stealthState: 'UNSEEN',
      crouching: false,
      onRooftop: false,
      tigerInstinct: false,
      aiming: false,
      pointerLocked: false,
      aliveEnemies: seq.enemyCount,
      totalEnemies: seq.enemyCount,
      sabotageDone: 0,
      sabotageTotal: seq.id === 4 ? 2 : seq.id === 3 ? 2 : 1,
      bossHp: seq.bossName ? 100 : 0,
      bossName: seq.bossName,
      contextAction: null,
      targetLockKind: 'none',
      headshots: 0,
      assassinations: 0,
      parries: 0,
      shotsFired: 0,
      shotsHit: 0,
      allyCooldownSec: 0,
      allyReady: Boolean(seq.allyName),
      sniperThreatActive: false
    };
  }

  private initLights() {
    this.ambientLight = new THREE.HemisphereLight(0xffe8c8, 0x1e293b, 0.95);
    this.scene.add(this.ambientLight);

    this.sunLight = new THREE.DirectionalLight(0xffd29d, 2.2);
    this.sunLight.position.set(22, 32, 18);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    const d = 34;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.scene.add(this.sunLight);

    this.instinctLight = new THREE.PointLight(0x38bdf8, 0, 18);
    this.instinctLight.position.set(0, 3, 0);
    this.scene.add(this.instinctLight);
  }

  private createPlaceholderRig(shirtHex: number, pantsHex: number, scale: number = 1): CharacterRig {
    const root = new THREE.Group();
    root.scale.setScalar(scale);

    const model = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.85, 0.34),
      new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.6 })
    );
    body.position.y = 1.15;
    body.castShadow = true;

    const legs = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.2, 0.72, 8),
      new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.75 })
    );
    legs.position.y = 0.36;
    legs.castShadow = true;

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xc68652, roughness: 0.6 })
    );
    head.position.y = 1.78;
    head.castShadow = true;

    model.add(legs, body, head);
    root.add(model);
    return { root, model, mixer: null, actions: {}, currentAnim: 'idle', meshes: [body, legs, head] };
  }

  private createSkeletalRig(
    tintHex: number,
    emissiveHex: number = 0x000000,
    scale: number = 1.0,
    withAviators: boolean = false
  ): CharacterRig {
    if (!this.baseSoldierGltf) {
      return this.createPlaceholderRig(tintHex, 0x111827, scale);
    }

    const root = new THREE.Group();
    root.scale.setScalar(scale);

    const cloned = SkeletonUtils.clone(this.baseSoldierGltf.scene);
    // Soldier.glb faces -Z by default; rotate PI so local +Z is forward!
    cloned.rotation.y = Math.PI;

    const meshes: THREE.Mesh[] = [];
    cloned.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (mesh.material) {
          const clonedMat = (mesh.material as THREE.MeshStandardMaterial).clone();
          clonedMat.color.lerp(new THREE.Color(tintHex), 0.42);
          clonedMat.emissive = new THREE.Color(emissiveHex);
          clonedMat.emissiveIntensity = emissiveHex ? 0.15 : 0;
          mesh.material = clonedMat;
        }
        meshes.push(mesh);
      }
    });

    if (withAviators) {
      const specs = new THREE.Group();
      const lensMat = new THREE.MeshStandardMaterial({
        color: 0x09090b,
        metalness: 0.9,
        roughness: 0.1,
        emissive: 0x000000
      });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        metalness: 0.95,
        roughness: 0.15,
        emissive: 0xfacc15,
        emissiveIntensity: 0.35
      });
      const l1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.03), lensMat);
      l1.position.set(-0.06, 1.63, 0.18);
      const l2 = l1.clone();
      l2.position.x = 0.06;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.018, 0.025), goldMat);
      bar.position.set(0, 1.65, 0.19);
      specs.add(l1, l2, bar);
      root.add(specs);
    }

    const mixer = new THREE.AnimationMixer(cloned);
    const clips = this.baseSoldierGltf.animations;
    const idleClip = THREE.AnimationClip.findByName(clips, 'Idle') || clips[0];
    const walkClip = THREE.AnimationClip.findByName(clips, 'Walk') || clips[3] || clips[0];
    const runClip = THREE.AnimationClip.findByName(clips, 'Run') || clips[1] || walkClip;

    const actions: CharacterRig['actions'] = {};
    if (idleClip) {
      actions.idle = mixer.clipAction(idleClip);
      actions.idle.play();
    }
    if (walkClip) actions.walk = mixer.clipAction(walkClip);
    if (runClip) actions.run = mixer.clipAction(runClip);

    root.add(cloned);
    return { root, model: cloned, mixer, actions, currentAnim: 'idle', meshes };
  }

  private setRigAnimation(rig: CharacterRig, next: 'idle' | 'walk' | 'run') {
    if (!rig.mixer || rig.currentAnim === next) return;
    const prevAct = rig.actions[rig.currentAnim];
    const nextAct = rig.actions[next];
    if (!nextAct) return;

    nextAct.reset().fadeIn(0.18).play();
    if (prevAct && prevAct !== nextAct) {
      prevAct.fadeOut(0.18);
    }
    rig.currentAnim = next;
  }

  public async loadSequence(seqId: number, autoStart: boolean = false) {
    await this.modelLoadPromise;
    if (this.isDisposed) return;

    this.clearSequenceEntities();
    this.currentSeq = JAILER_SEQUENCES.find((s) => s.id === seqId) || JAILER_SEQUENCES[0];
    this.state = this.createInitialState(this.currentSeq.id);
    this.state.phase = autoStart ? 'PLAYING' : 'BRIEFING';
    this.twistShown = false;
    this.startTimeMs = Date.now();
    this.cameraYaw = 0;
    this.cameraPitch = 0.26;
    this.tigerVelY = 0;
    this.tigerOnGround = true;
    this.leapTarget = null;

    // Rebuild Tiger Rig cleanly with GLTF model + Gold Aviators
    this.scene.remove(this.tigerRig.root);
    this.tigerRig = this.createSkeletalRig(0xfef3c7, 0x000000, 1.05, true);
    this.tigerRig.root.position.set(0, 0, 14);
    this.tigerRig.root.rotation.set(0, Math.PI, 0);
    this.scene.add(this.tigerRig.root);

    this.applyAtmosphere(this.currentSeq.atmosphere);
    this.buildSequenceWorld(this.currentSeq.id);

    if (autoStart) {
      soundManager.setTheme(this.currentSeq.id === 3 ? 'carnival' : 'stealth');
      soundManager.startCinematicBgm();
      if (this.onDialogueBeat) this.onDialogueBeat(this.currentSeq.beats.intro, 6000);
    }

    this.notifyState(true);
  }

  public startMission() {
    if (this.state.phase !== 'BRIEFING') return;
    this.state.phase = 'PLAYING';
    this.startTimeMs = Date.now();
    soundManager.setTheme(this.currentSeq.id === 3 ? 'carnival' : 'stealth');
    soundManager.startCinematicBgm();
    if (this.onDialogueBeat) this.onDialogueBeat(this.currentSeq.beats.intro, 6000);
    this.requestLookLock();
    this.notifyState(true);
  }

  public requestLookLock() {
    if (document.pointerLockElement !== this.renderer.domElement) {
      this.renderer.domElement.requestPointerLock?.();
    }
  }

  private clearSequenceEntities() {
    this.activeTimeouts.forEach((id) => window.clearTimeout(id));
    this.activeTimeouts = [];

    this.enemies.forEach((e) => {
      if (e.laserLine) this.scene.remove(e.laserLine);
    });
    this.enemies = [];
    this.platforms = [];
    this.foliage = [];
    this.sabotageNodes = [];
    this.vijiGroup = null;
    this.vijiCone = null;
    this.escapeJetGroup = null;

    if (this.rainPoints) {
      this.scene.remove(this.rainPoints);
      this.rainPoints.geometry.dispose();
      this.rainPoints = null;
    }

    this.projectiles.forEach((p) => this.scene.remove(p.mesh));
    this.projectiles = [];
    this.particles.forEach((p) => this.scene.remove(p.mesh));
    this.particles = [];
    this.rings.forEach((r) => this.scene.remove(r.mesh));
    this.rings = [];
    this.arenaGroup.clear();
  }

  private applyAtmosphere(atmo: SequenceConfig['atmosphere']) {
    if (atmo === 'ghats_dusk') {
      this.scene.background = new THREE.Color(0x2a1b18);
      this.scene.fog = new THREE.FogExp2(0x2a1b18, 0.012);
      this.sunLight.color.setHex(0xffb46b);
      this.sunLight.intensity = 2.2;
      this.ambientLight.color.setHex(0xffe4c4);
    } else if (atmo === 'river_dawn') {
      this.scene.background = new THREE.Color(0x162436);
      this.scene.fog = new THREE.FogExp2(0x162436, 0.013);
      this.sunLight.color.setHex(0xbae6fd);
      this.sunLight.intensity = 1.85;
      this.ambientLight.color.setHex(0x7dd3fc);
    } else if (atmo === 'goa_resort') {
      this.scene.background = new THREE.Color(0x221024);
      this.scene.fog = new THREE.FogExp2(0x221024, 0.012);
      this.sunLight.color.setHex(0xfb7185);
      this.sunLight.intensity = 1.95;
      this.ambientLight.color.setHex(0xfde68a);
    } else {
      this.scene.background = new THREE.Color(0x131929);
      this.scene.fog = new THREE.FogExp2(0x131929, 0.011);
      this.sunLight.color.setHex(0xf97316);
      this.sunLight.intensity = 2.25;
      this.ambientLight.color.setHex(0x93c5fd);
    }
  }

  private addPlatform(
    x: number,
    yBase: number,
    z: number,
    w: number,
    h: number,
    d: number,
    texOrColor: THREE.CanvasTexture | number,
    climbable: boolean = true
  ) {
    const mat =
      typeof texOrColor === 'number'
        ? new THREE.MeshStandardMaterial({ color: texOrColor, roughness: 0.78 })
        : new THREE.MeshStandardMaterial({ map: texOrColor, roughness: 0.75 });

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, yBase + h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.arenaGroup.add(mesh);

    // Subtle rooftop climb ledge trim strip
    if (climbable && yBase + h >= 1.5) {
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.06, 0.1, d + 0.06),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.5 })
      );
      trim.position.set(x, yBase + h - 0.04, z);
      this.arenaGroup.add(trim);
    }

    this.platforms.push({
      minX: x - w / 2,
      maxX: x + w / 2,
      minZ: z - d / 2,
      maxZ: z + d / 2,
      topY: yBase + h,
      solidHeight: h,
      climbable,
      mesh
    });
  }

  private addFoliagePatch(x: number, z: number, radius: number = 2.0) {
    const meshes: THREE.Mesh[] = [];
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 });
    for (let i = 0; i < 4; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.52, 10, 10), leafMat);
      puff.position.set(x + (Math.random() - 0.5) * radius * 0.8, 0.75, z + (Math.random() - 0.5) * radius * 0.8);
      puff.scale.y = 1.25;
      puff.castShadow = true;
      this.arenaGroup.add(puff);
      meshes.push(puff);
    }
    this.foliage.push({ pos: new THREE.Vector3(x, 0, z), radius, meshes });
  }

  private addSabotageNode(id: string, label: string, pos: THREE.Vector3) {
    const group = new THREE.Group();
    group.position.copy(pos);

    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 1.05, 0.95),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.35 })
    );
    crate.position.y = 0.52;
    crate.castShadow = true;

    const beacon = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshBasicMaterial({ color: 0xf97316 })
    );
    beacon.position.y = 1.45;
    group.add(crate, beacon);
    this.arenaGroup.add(group);

    this.sabotageNodes.push({ id, label, pos: pos.clone(), done: false, group, beacon });
  }

  private spawnEnemyAgent(
    waypoints: THREE.Vector3[],
    options: { isSniper?: boolean; isBoss?: boolean; hp?: number; speed?: number; yLevel?: number } = {}
  ) {
    const id = this.nextEnemyId++;
    const isSniper = Boolean(options.isSniper);
    const isBoss = Boolean(options.isBoss);
    const tint = isBoss ? 0xdc2626 : isSniper ? 0x10b981 : 0x3f3f46;
    const emissive = isBoss ? 0x7f1d1d : isSniper ? 0x064e3b : 0x000000;
    const scale = isBoss ? 1.2 : 1.0;

    const rig = this.createSkeletalRig(tint, emissive, scale, isBoss);
    const start = waypoints[0].clone();
    if (options.yLevel !== undefined) start.y = options.yLevel;
    rig.root.position.copy(start);
    this.scene.add(rig.root);

    // Invisible crisp raycast hitboxes scaled slightly generously for smooth shooting
    const headHitbox = new THREE.Mesh(
      new THREE.SphereGeometry(0.32 * scale, 8, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    headHitbox.position.y = 1.65 * scale;
    headHitbox.userData = { hitType: isBoss ? 'boss_head' : 'enemy_head', enemyId: id };

    const bodyHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.75 * scale, 1.15 * scale, 0.55 * scale),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    bodyHitbox.position.y = 0.9 * scale;
    bodyHitbox.userData = { hitType: isBoss ? 'boss_body' : 'enemy_body', enemyId: id };

    rig.root.add(headHitbox, bodyHitbox);

    let laserLine: THREE.Line | undefined;
    if (isSniper) {
      const mat = new THREE.LineBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.7 });
      const geo = new THREE.BufferGeometry().setFromPoints([
        start.clone().add(new THREE.Vector3(0, 1.45, 0)),
        this.tigerRig.root.position.clone().add(new THREE.Vector3(0, 1.3, 0))
      ]);
      laserLine = new THREE.Line(geo, mat);
      this.scene.add(laserLine);
    }

    const windupRing = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 0.85, 24),
      new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, transparent: true, opacity: 0 })
    );
    windupRing.rotation.x = -Math.PI / 2;
    windupRing.position.y = 0.08;
    rig.root.add(windupRing);

    const maxHp = options.hp ?? (isBoss ? 320 : isSniper ? 80 : 100);
    this.enemies.push({
      id,
      rig,
      headHitbox,
      bodyHitbox,
      isSniper,
      isBoss,
      hp: maxHp,
      maxHp,
      alive: true,
      alerted: false,
      awareness: 0,
      speed: options.speed ?? (isSniper ? 0 : isBoss ? 3.2 : 2.1),
      patrolWaypoints: waypoints,
      wpIdx: 0,
      lurePos: null,
      lureTimer: 0,
      attackCooldown: 1.5,
      windupTimer: 0,
      windupRing,
      sniperLock: 0,
      laserLine,
      ragdollVel: new THREE.Vector3(),
      ragdollRot: new THREE.Vector3()
    });
  }

  private buildSequenceWorld(seqId: number) {
    const cobble = createCobblestoneTexture(14, 14).map;
    const asphalt = createAsphaltTexture(12, 12).map;
    const ochre = createStuccoTexture('#c2854c').map;
    const terracotta = createStuccoTexture('#9a3412').map;
    const wood = createWoodPlankTexture().map;

    // Ground plane
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 60),
      new THREE.MeshStandardMaterial({ map: seqId <= 2 ? cobble : asphalt, roughness: 0.88 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.arenaGroup.add(ground);

    if (seqId === 1) {
      // SEQUENCE 1: Western Ghats Foothills Market & Clocktower
      // Left & Right Two-Story Market Rooftops + Step Crates!
      this.addPlatform(-9.5, 0, 2, 6.5, 3.0, 14, ochre, true);
      this.addPlatform(-6.0, 0, 7.5, 2.2, 1.5, 2.2, wood, true); // Climbable step crate

      this.addPlatform(9.5, 0, -1, 6.5, 3.0, 15, terracotta, true);
      this.addPlatform(5.8, 0, 5.0, 2.2, 1.5, 2.2, wood, true);

      // Clocktower Overlook at North End
      this.addPlatform(0, 0, -13.5, 7.0, 3.2, 5.5, ochre, true);
      this.addPlatform(-4.2, 0, -11.5, 2.2, 1.6, 2.2, wood, true);

      // Foliage Stealth Bushes along center square
      this.addFoliagePatch(-3.5, 7.0, 2.1);
      this.addFoliagePatch(3.2, 2.5, 2.1);
      this.addFoliagePatch(-2.2, -5.5, 2.2);

      // Sabotage Node: Clocktower Jammer Signal
      this.addSabotageNode('seq1_signal', 'Clocktower Signal', new THREE.Vector3(0, 3.2, -13.0));

      // Viji Patrol & Vision Cone (Avoid open combat near her!)
      this.vijiGroup = new THREE.Group();
      this.vijiGroup.position.set(-4.5, 0, 11.5);
      const vBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.4, 1.55, 10),
        new THREE.MeshStandardMaterial({ color: 0xbe123c })
      );
      vBody.position.y = 0.78;
      const vHead = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0xc68652 })
      );
      vHead.position.y = 1.72;
      const coneGeo = new THREE.ConeGeometry(4.2, 9.0, 16, 1, true);
      coneGeo.rotateX(Math.PI / 2);
      coneGeo.translate(0, 0.25, 4.6);
      this.vijiCone = new THREE.Mesh(
        coneGeo,
        new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.2, side: THREE.DoubleSide })
      );
      this.vijiGroup.add(vBody, vHead, this.vijiCone);
      this.arenaGroup.add(this.vijiGroup);

      // 4 Patrolling Scouts + 1 Clocktower Lookout
      this.spawnEnemyAgent([new THREE.Vector3(-4, 0, 2), new THREE.Vector3(3.5, 0, 2)]);
      this.spawnEnemyAgent([new THREE.Vector3(4.5, 0, -5), new THREE.Vector3(-4.5, 0, -5)]);
      this.spawnEnemyAgent([new THREE.Vector3(-1.5, 0, -8.5), new THREE.Vector3(4.5, 0, -8.5)]);
      this.spawnEnemyAgent([new THREE.Vector3(9.5, 3.0, 2), new THREE.Vector3(9.5, 3.0, -5)], { yLevel: 3.0 });
      this.spawnEnemyAgent([new THREE.Vector3(1.5, 3.2, -13.5)], { yLevel: 3.2, isSniper: true });
    } else if (seqId === 2) {
      // SEQUENCE 2: Riverside Highway Outpost & Dileep Boss
      this.addPlatform(-9.5, 0, 3, 4.5, 3.0, 11, wood, true);
      this.addPlatform(-6.5, 0, 7.5, 2.0, 1.5, 2.0, 0x475569, true);

      // Convoy Trucks as Cover / Climbables
      this.addPlatform(-3.5, 0, 1.5, 2.4, 1.8, 5.2, 0x0f172a, true);
      this.addPlatform(4.2, 0, -1.5, 2.4, 1.8, 5.2, 0x1e293b, true);

      // Upper Wooden Outpost Deck (Boss Dileep)
      this.addPlatform(0, 0, -11.5, 13.0, 3.0, 6.5, wood, true);
      this.addPlatform(7.5, 0, -8.5, 2.2, 1.5, 2.4, 0x78350f, true);

      this.addFoliagePatch(-4.0, 8.0, 2.0);
      this.addFoliagePatch(4.0, 6.5, 2.0);

      this.addSabotageNode('seq2_fuel', 'Convoy Fuel Valve', new THREE.Vector3(-3.5, 0, -4.5));

      this.spawnEnemyAgent([new THREE.Vector3(-5.5, 0, 4), new THREE.Vector3(1.5, 0, 4)]);
      this.spawnEnemyAgent([new THREE.Vector3(5.5, 0, 3), new THREE.Vector3(0.5, 0, -3)]);
      this.spawnEnemyAgent([new THREE.Vector3(-4.5, 0, -6.5), new THREE.Vector3(3.5, 0, -6.5)]);
      this.spawnEnemyAgent([new THREE.Vector3(-9.5, 3.0, 0)], { yLevel: 3.0, isSniper: true });
      this.spawnEnemyAgent([new THREE.Vector3(-3.5, 3.0, -11.5), new THREE.Vector3(3.5, 3.0, -11.5)], { yLevel: 3.0 });

      // Boss: DILEEP on Upper Wooden Deck!
      this.spawnEnemyAgent([new THREE.Vector3(0, 3.0, -11.5)], { isBoss: true, hp: 260, yLevel: 3.0 });
    } else if (seqId === 3) {
      // SEQUENCE 3: Goa Coastal Resort — Portuguese Courtyard & Balconies
      // West & East Resort Wings + Balconies
      this.addPlatform(-10.5, 0, -2, 6.0, 3.2, 18, ochre, true);
      this.addPlatform(-6.8, 0, 6.0, 2.2, 1.6, 2.2, wood, true);

      this.addPlatform(10.5, 0, -2, 6.0, 3.2, 18, terracotta, true);
      this.addPlatform(6.8, 0, 6.0, 2.2, 1.6, 2.2, wood, true);

      // North Grand Villa Balcony
      this.addPlatform(0, 0, -13.5, 16.0, 3.2, 6.0, ochre, true);

      // Center Courtyard Gazebo Cover
      this.addPlatform(0, 0, 0, 3.2, 1.4, 3.2, 0xfef3c7, true);

      this.addFoliagePatch(-4.5, 8.5, 2.1);
      this.addFoliagePatch(4.5, 8.5, 2.1);
      this.addFoliagePatch(-5.0, -4.5, 2.0);
      this.addFoliagePatch(5.0, -4.5, 2.0);

      this.addSabotageNode('seq3_ledger1', 'Kalpak Vault Ledger West', new THREE.Vector3(-10.5, 3.2, -5.0));
      this.addSabotageNode('seq3_ledger2', 'Kalpak Vault Ledger East', new THREE.Vector3(10.5, 3.2, -5.0));

      // Ground guards & Rooftop Counter-Snipers
      this.spawnEnemyAgent([new THREE.Vector3(-4.5, 0, 4.5), new THREE.Vector3(4.5, 0, 4.5)]);
      this.spawnEnemyAgent([new THREE.Vector3(-5.0, 0, -2.5), new THREE.Vector3(-5.0, 0, -8.5)]);
      this.spawnEnemyAgent([new THREE.Vector3(5.0, 0, -2.5), new THREE.Vector3(5.0, 0, -8.5)]);
      this.spawnEnemyAgent([new THREE.Vector3(-2.5, 0, -8.5), new THREE.Vector3(2.5, 0, -8.5)]);
      this.spawnEnemyAgent([new THREE.Vector3(-10.5, 3.2, 2)], { yLevel: 3.2, isSniper: true });
      this.spawnEnemyAgent([new THREE.Vector3(10.5, 3.2, 2)], { yLevel: 3.2, isSniper: true });
      this.spawnEnemyAgent([new THREE.Vector3(-3.0, 3.2, -13.5), new THREE.Vector3(3.0, 3.2, -13.5)], { yLevel: 3.2 });
      this.spawnEnemyAgent([new THREE.Vector3(0, 3.2, -12.0)], { yLevel: 3.2, isSniper: true });
    } else {
      // SEQUENCE 4: Dabolim Airstrip Climax & Bodhi Kalpak Final Duel
      // Hangar Catwalks Left & Right
      this.addPlatform(-11.0, 0, 0, 5.0, 3.0, 18, 0x334155, true);
      this.addPlatform(-7.8, 0, 7.5, 2.2, 1.5, 2.2, wood, true);
      this.addPlatform(11.0, 0, 0, 5.0, 3.0, 18, 0x334155, true);
      this.addPlatform(7.8, 0, 7.5, 2.2, 1.5, 2.2, wood, true);

      // Runway Baggage Carts Cover
      this.addPlatform(-4.2, 0, 5.0, 2.6, 1.3, 1.8, 0xca8a04, true);
      this.addPlatform(4.2, 0, 5.0, 2.6, 1.3, 1.8, 0xca8a04, true);

      // Kalpak Escape Jet on North Tarmac
      this.escapeJetGroup = new THREE.Group();
      this.escapeJetGroup.position.set(0, 0, -12.5);
      const fuselage = new THREE.Mesh(
        new THREE.CylinderGeometry(1.15, 1.15, 10.5, 14),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.65, roughness: 0.25 })
      );
      fuselage.rotation.z = Math.PI / 2;
      fuselage.position.y = 2.0;
      const wings = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.2, 13.5),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6 })
      );
      wings.position.set(0, 1.65, 0);
      this.escapeJetGroup.add(fuselage, wings);
      this.arenaGroup.add(this.escapeJetGroup);

      // 2 Sabotage Landing Gear Clamps under the Escape Jet wings
      this.addSabotageNode('seq4_clamp1', 'Port Wheel Clamp', new THREE.Vector3(-4.0, 0, -10.0));
      this.addSabotageNode('seq4_clamp2', 'Starboard Wheel Clamp', new THREE.Vector3(4.0, 0, -10.0));

      this.addFoliagePatch(-6.5, 9.5, 2.0);
      this.addFoliagePatch(6.5, 9.5, 2.0);

      // Perimeter Guards + Hangar Snipers + Final Boss: BODHI KALPAK!
      this.spawnEnemyAgent([new THREE.Vector3(-5.0, 0, 0), new THREE.Vector3(0, 0, 0)]);
      this.spawnEnemyAgent([new THREE.Vector3(5.0, 0, -2), new THREE.Vector3(0, 0, -4)]);
      this.spawnEnemyAgent([new THREE.Vector3(-4.5, 0, -7.5), new THREE.Vector3(4.5, 0, -7.5)]);
      this.spawnEnemyAgent([new THREE.Vector3(-11.0, 3.0, -3)], { yLevel: 3.0, isSniper: true });
      this.spawnEnemyAgent([new THREE.Vector3(11.0, 3.0, -3)], { yLevel: 3.0, isSniper: true });
      this.spawnEnemyAgent([new THREE.Vector3(-1.5, 0, -10.5)]);
      this.spawnEnemyAgent([new THREE.Vector3(0, 0, -8.5)], { isBoss: true, hp: 360 });
    }
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.addEventListener('contextmenu', this.onContextMenu);
  }

  private onContextMenu = (e: MouseEvent) => e.preventDefault();

  private onPointerLockChange = () => {
    this.state.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.notifyState(true);
  };

  private onResize = () => {
    if (!this.container) return;
    const w = Math.max(this.container.clientWidth, 320);
    const h = Math.max(this.container.clientHeight, 240);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.inputBlocked) return;
    if (this.state.phase !== 'PLAYING' && this.state.phase !== 'HUKUM_OVERDRIVE') return;
    soundManager.startCinematicBgm();

    if (e.button === 2) {
      this.toggleAim();
      return;
    }

    if (e.button === 0) {
      this.isDraggingOrbit = true;
      this.lastDragPos = { x: e.clientX, y: e.clientY };
      if (!this.state.pointerLocked) {
        this.requestLookLock();
      }
      this.performPrimaryAttack();
    }
  };

  private onPointerUp = () => {
    this.isDraggingOrbit = false;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.inputBlocked) return;
    if (this.state.phase !== 'PLAYING' && this.state.phase !== 'HUKUM_OVERDRIVE') return;
    const sens = this.state.aiming ? 0.0014 : 0.0026;
    if (this.state.pointerLocked) {
      this.cameraYaw -= e.movementX * sens;
      this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + e.movementY * sens, -0.25, 0.72);
    } else if (this.isDraggingOrbit) {
      const dx = e.clientX - this.lastDragPos.x;
      const dy = e.clientY - this.lastDragPos.y;
      this.lastDragPos = { x: e.clientX, y: e.clientY };
      this.cameraYaw -= dx * sens * 1.4;
      this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + dy * sens * 1.4, -0.25, 0.72);
    }
  };

  public setInputBlocked(blocked: boolean) {
    this.inputBlocked = blocked;
    if (blocked) {
      this.keys = { w: false, a: false, s: false, d: false };
      this.isDraggingOrbit = false;
      this.touchVector = { x: 0, z: 0 };
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock();
      }
    }
  }

  private isFormElementTarget(target: EventTarget | null): boolean {
    const el = target as HTMLElement | null;
    return Boolean(
      el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)
    );
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.inputBlocked || this.isFormElementTarget(e.target)) return;
    if (this.state.phase === 'BRIEFING' && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
      this.startMission();
      return;
    }

    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        this.keys.w = true;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.keys.s = true;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        this.keys.a = true;
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.keys.d = true;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.toggleAim(true);
        break;
      case 'KeyC':
        this.state.crouching = !this.state.crouching;
        soundManager.playUiClick();
        this.notifyState(true);
        break;
      case 'Space':
        e.preventDefault();
        this.triggerParkourOrJump();
        break;
      case 'KeyE':
        this.triggerContextAction();
        break;
      case 'KeyF':
        this.triggerCounterParry();
        break;
      case 'KeyV':
        this.toggleTigerInstinct();
        break;
      case 'KeyQ':
        this.triggerWhistle();
        break;
      case 'KeyR':
        this.triggerHukumOverdrive();
        break;
      case 'Digit3':
        this.summonAllyCameo();
        break;
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    if (this.inputBlocked || this.isFormElementTarget(e.target)) return;
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        this.keys.w = false;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.keys.s = false;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        this.keys.a = false;
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.keys.d = false;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.toggleAim(false);
        break;
    }
  };

  public setTouchMoveVector(dx: number, dz: number) {
    this.touchVector.x = dx;
    this.touchVector.z = dz;
  }

  public toggleAim(explicit?: boolean) {
    if (this.state.phase !== 'PLAYING' && this.state.phase !== 'HUKUM_OVERDRIVE') return;
    const next = typeof explicit === 'boolean' ? explicit : !this.state.aiming;
    if (next !== this.state.aiming) {
      this.state.aiming = next;
      soundManager.playSniperPing();
      this.notifyState(true);
    }
  }

  public toggleTigerInstinct() {
    if (this.state.phase !== 'PLAYING' && this.state.phase !== 'HUKUM_OVERDRIVE') return;
    this.state.tigerInstinct = !this.state.tigerInstinct;
    soundManager.playEquipGear();

    if (this.state.tigerInstinct) {
      this.instinctLight.intensity = 2.8;
      this.bloomPass.strength = 0.65;
      this.enemies.forEach((e) => {
        if (!e.alive) return;
        e.rig.meshes.forEach((m) => {
          const mat = m.material as THREE.MeshStandardMaterial;
          if (mat && mat.emissive) {
            mat.emissive.setHex(e.isBoss ? 0xfacc15 : 0xef4444);
            mat.emissiveIntensity = e.isBoss ? 1.1 : 0.75;
          }
        });
      });
      this.emitFloat('TIGER INSTINCT ACTIVE', 'cyan');
    } else {
      this.instinctLight.intensity = 0;
      this.bloomPass.strength = 0.35;
      this.enemies.forEach((e) => {
        e.rig.meshes.forEach((m) => {
          const mat = m.material as THREE.MeshStandardMaterial;
          if (mat && mat.emissive) {
            mat.emissive.setHex(e.isBoss ? 0x7f1d1d : e.isSniper ? 0x064e3b : 0x000000);
            mat.emissiveIntensity = e.isBoss || e.isSniper ? 0.15 : 0;
          }
        });
      });
    }
    this.notifyState(true);
  }

  public triggerParkourOrJump() {
    if (this.state.phase !== 'PLAYING' && this.state.phase !== 'HUKUM_OVERDRIVE') return;
    const pos = this.tigerRig.root.position;
    // Check if next to a climbable elevated platform edge -> auto parkour vault!
    for (const p of this.platforms) {
      if (!p.climbable || p.topY <= pos.y + 0.3 || p.topY > pos.y + 3.6) continue;
      const dx = Math.max(p.minX - pos.x, 0, pos.x - p.maxX);
      const dz = Math.max(p.minZ - pos.z, 0, pos.z - p.maxZ);
      const edgeDist = Math.hypot(dx, dz);
      if (edgeDist < 2.2) {
        const cx = THREE.MathUtils.clamp(pos.x, p.minX + 0.6, p.maxX - 0.6);
        const cz = THREE.MathUtils.clamp(pos.z, p.minZ + 0.6, p.maxZ - 0.6);
        pos.set(cx, p.topY, cz);
        this.tigerVelY = 0;
        this.tigerOnGround = true;
        this.state.crouching = false;
        soundManager.playCoconutKick();
        this.emitFloat('PARKOUR VAULT!', 'cyan');
        this.notifyState(true);
        return;
      }
    }

    if (this.tigerOnGround) {
      this.tigerVelY = 8.4;
      this.tigerOnGround = false;
      this.state.crouching = false;
      soundManager.playFootstep();
    }
  }

  public triggerContextAction() {
    if (this.state.phase !== 'PLAYING' && this.state.phase !== 'HUKUM_OVERDRIVE') return;
    const pPos = this.tigerRig.root.position;

    // 1. Check nearby Sabotage Node
    const node = this.sabotageNodes.find((n) => !n.done && n.pos.distanceTo(pPos) < 2.8);
    if (node) {
      node.done = true;
      node.beacon.visible = false;
      this.state.sabotageDone += 1;
      this.state.score += 550;
      this.state.hukumCharge = Math.min(100, this.state.hukumCharge + 28);
      soundManager.playExplosion();
      this.spawnParticles(node.pos.clone().add(new THREE.Vector3(0, 1, 0)), 22, [0xf97316, 0xfacc15, 0xffffff], 8);
      this.spawnRing(node.pos.clone().add(new THREE.Vector3(0, 0.15, 0)), 0xf97316, 8);
      this.emitFloat(`${node.label.toUpperCase()} SABOTAGED! +550`, 'gold');

      if (!this.twistShown && this.state.sabotageDone >= this.state.sabotageTotal) {
        this.twistShown = true;
        if (this.onDialogueBeat) this.onDialogueBeat(this.currentSeq.beats.twist, 5500);
        // Sequence 4: Mathew grounds Escape Jet when both clamps sabotaged!
        if (this.currentSeq.id === 4 && this.escapeJetGroup) {
          this.escapeJetGroup.rotation.z = 0.08;
        }
      }
      this.notifyState(true);
      return;
    }

    // 2. Check Air Assassination or Silent Takedown
    const candidate = this.findAssassinationTarget();
    if (candidate) {
      const isAir = pPos.y >= candidate.rig.root.position.y + 1.4;
      if (isAir) {
        // Leap directly onto target!
        this.leapTarget = candidate.rig.root.position.clone();
        this.state.assassinations += 1;
        this.hitStopTimer = 0.08;
        this.cameraShake = 0.35;
        soundManager.playHeadshotCritical();
        this.damageEnemy(candidate, candidate.isBoss ? 145 : 999, true, 'AIR ASSASSINATION');
        this.spawnRing(candidate.rig.root.position.clone().add(new THREE.Vector3(0, 0.15, 0)), 0xfacc15, 6);
      } else {
        this.state.assassinations += 1;
        this.hitStopTimer = 0.06;
        soundManager.playSpecsClink();
        this.damageEnemy(candidate, candidate.isBoss ? 120 : 999, true, 'SILENT TAKEDOWN');
      }
      this.notifyState(true);
    }
  }

  public triggerCounterParry() {
    if (this.state.phase !== 'PLAYING' && this.state.phase !== 'HUKUM_OVERDRIVE') return;
    const pPos = this.tigerRig.root.position;
    const attacker = this.enemies.find((e) => e.alive && e.windupTimer > 0 && e.rig.root.position.distanceTo(pPos) < 3.4);
    if (attacker) {
      attacker.windupTimer = 0;
      if (attacker.windupRing) (attacker.windupRing.material as THREE.MeshBasicMaterial).opacity = 0;
      attacker.attackCooldown = 2.4;
      this.state.parries += 1;
      this.hitStopTimer = 0.08;
      this.cameraShake = 0.25;
      soundManager.playSpecsClink();
      soundManager.playHeadshotCritical();
      this.damageEnemy(attacker, attacker.isBoss ? 90 : 120, false, 'COUNTER PARRY');
      this.notifyState(true);
    } else {
      // Quick melee strike fallback when pressed near enemy
      this.performMeleeStrike();
    }
  }

  public triggerWhistle() {
    if (this.state.phase !== 'PLAYING' && this.state.phase !== 'HUKUM_OVERDRIVE') return;
    soundManager.playTempleBell();
    const pPos = this.tigerRig.root.position.clone();
    this.spawnRing(pPos.clone().add(new THREE.Vector3(0, 0.15, 0)), 0xfacc15, 11);

    // Lure closest non-combat guard
    const nearest = this.enemies
      .filter((e) => e.alive && !e.alerted && e.rig.root.position.distanceTo(pPos) < 14)
      .sort((a, b) => a.rig.root.position.distanceTo(pPos) - b.rig.root.position.distanceTo(pPos))[0];

    if (nearest) {
      nearest.lurePos = pPos;
      nearest.lureTimer = 6.0;
      this.emitFloat('GUARD LURED TO WHISTLE', 'emerald');
    } else {
      this.emitFloat('ACOUSTIC WHISTLE', 'gold');
    }
  }

  public triggerHukumOverdrive() {
    if (this.state.phase !== 'PLAYING') return;
    if (this.state.hukumCharge < 100) {
      this.emitFloat(`HUKUM CHARGING: ${Math.floor(this.state.hukumCharge)}%`, 'gold');
      soundManager.playUiClick();
      return;
    }

    this.state.hukumCharge = 0;
    this.state.phase = 'HUKUM_OVERDRIVE';
    this.hukumTimer = 5.0;
    this.cameraShake = 0.4;
    soundManager.playSpecsShakeHit(2);
    soundManager.playSpectacleFlipBassDrop();
    this.emitFloat('HUKUM OVERDRIVE!', 'gold');

    if (this.onDialogueBeat) this.onDialogueBeat(this.currentSeq.beats.hukum, 4500);

    // Synchronized sniper volley strikes up to 2 enemies!
    const targets = this.enemies.filter((e) => e.alive).slice(0, 2);
    soundManager.playSniperVolley(Math.max(1, targets.length));
    targets.forEach((e) => {
      const origin = e.rig.root.position.clone().add(new THREE.Vector3(-12, 20, -10));
      const hitPt = e.rig.root.position.clone().add(new THREE.Vector3(0, 1.5, 0));
      this.spawnBeam(origin, hitPt, 0xef4444, 700);
      this.damageEnemy(e, e.isBoss ? 110 : 999, true, 'HUKUM LOCK');
    });
    this.notifyState(true);
  }

  public summonAllyCameo() {
    if (this.state.phase !== 'PLAYING' && this.state.phase !== 'HUKUM_OVERDRIVE') return;
    if (!this.currentSeq.allyName) return;
    if (this.state.allyCooldownSec > 0) {
      this.emitFloat(`ALLY READY IN ${Math.ceil(this.state.allyCooldownSec)}s`, 'cyan');
      return;
    }

    this.state.allyCooldownSec = 18;
    this.state.allyReady = false;
    soundManager.playCameoSummon();
    this.cameraShake = 0.45;
    this.emitFloat(`${this.currentSeq.allyName.toUpperCase()} DEPLOYED!`, 'cyan');

    const pPos = this.tigerRig.root.position;
    this.spawnRing(pPos.clone().add(new THREE.Vector3(0, 0.2, 0)), 0x38bdf8, 16);

    const targets = this.enemies
      .filter((e) => e.alive)
      .sort((a, b) => a.rig.root.position.distanceTo(pPos) - b.rig.root.position.distanceTo(pPos))
      .slice(0, 3);
    targets.forEach((e) => this.damageEnemy(e, e.isBoss ? 85 : 150, false, 'ALLY STRIKE'));

    if (this.currentSeq.id === 3) {
      this.state.composure = Math.min(100, this.state.composure + 30);
    }
    this.notifyState(true);
  }

  public performPrimaryAttack() {
    if (this.state.phase !== 'PLAYING' && this.state.phase !== 'HUKUM_OVERDRIVE') return;
    if (!this.state.aiming) {
      const nearby = this.enemies.find(
        (e) => e.alive && e.rig.root.position.distanceTo(this.tigerRig.root.position) < 2.8
      );
      if (nearby) {
        this.performMeleeStrike();
        return;
      }
    }
    this.fireSilencedShot();
  }

  private performMeleeStrike() {
    if (this.meleeCooldown > 0) return;
    this.meleeCooldown = 0.45;
    const pPos = this.tigerRig.root.position;
    const victim = this.enemies
      .filter((e) => e.alive && e.rig.root.position.distanceTo(pPos) < 3.0)
      .sort((a, b) => a.rig.root.position.distanceTo(pPos) - b.rig.root.position.distanceTo(pPos))[0];

    soundManager.playCoconutKick();
    if (victim) {
      this.hitStopTimer = 0.04;
      const dmg = this.state.phase === 'HUKUM_OVERDRIVE' ? 95 : 55;
      this.damageEnemy(victim, dmg, false, 'STRIKE');
    }
  }

  public fireSilencedShot() {
    if (this.state.phase !== 'PLAYING' && this.state.phase !== 'HUKUM_OVERDRIVE') return;
    this.state.shotsFired += 1;
    soundManager.playSniperShot();

    // Act 1 Viji LOS penalty for open gunfire
    if (this.currentSeq.stealthViji && this.isTigerInVijiLOS()) {
      this.state.vijiSuspicion = Math.min(100, this.state.vijiSuspicion + 38);
      this.emitFloat('SHOT NEAR VIJI!', 'crimson');
      if (this.state.vijiSuspicion >= 100) {
        this.failMission('Viji spotted you firing openly in the market square!');
        return;
      }
    }

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    const targets: THREE.Object3D[] = [];
    this.enemies.forEach((e) => {
      if (e.alive) targets.push(e.headHitbox, e.bodyHitbox);
    });

    const hits = raycaster.intersectObjects(targets, false);
    const muzzle = this.tigerRig.root.position.clone().add(new THREE.Vector3(0, 1.45, 0));

    if (hits.length > 0) {
      const hit = hits[0];
      this.state.shotsHit += 1;
      this.spawnBeam(muzzle, hit.point, 0xfacc15, 110);
      this.spawnParticles(hit.point, 10, [0xfacc15, 0xf97316, 0xffffff], 6);

      const { hitType, enemyId } = hit.object.userData;
      const enemy = this.enemies.find((e) => e.id === enemyId && e.alive);
      if (enemy) {
        const mult = this.state.phase === 'HUKUM_OVERDRIVE' ? 1.8 : 1.0;
        if (hitType === 'enemy_head' || hitType === 'boss_head') {
          this.state.headshots += 1;
          soundManager.playHeadshotCritical();
          this.damageEnemy(enemy, Math.round((enemy.isBoss ? 95 : 160) * mult), true, 'HEADSHOT CRITICAL');
        } else {
          this.damageEnemy(enemy, Math.round((this.state.aiming ? 65 : 48) * mult), false, 'HIT');
        }
      }
    } else {
      const missPt = raycaster.ray.origin.clone().addScaledVector(raycaster.ray.direction, 45);
      this.spawnBeam(muzzle, missPt, 0x94a3b8, 90);
    }
    this.notifyState(true);
  }

  private damageEnemy(enemy: EnemyAgent, dmg: number, isCrit: boolean, label: string) {
    if (!enemy.alive) return;
    enemy.hp -= dmg;
    enemy.alerted = true;
    enemy.awareness = 100;
    enemy.sniperLock = 0;

    if (enemy.isBoss) {
      this.state.bossHp = Math.max(0, Math.round((enemy.hp / enemy.maxHp) * 100));
    }

    if (enemy.hp <= 0) {
      enemy.alive = false;
      if (enemy.laserLine) {
        this.scene.remove(enemy.laserLine);
        enemy.laserLine = undefined;
      }
      if (enemy.windupRing) enemy.windupRing.visible = false;
      enemy.ragdollVel.set((Math.random() - 0.5) * 7, 8 + Math.random() * 4, (Math.random() - 0.5) * 7);
      enemy.ragdollRot.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);

      const pts = (enemy.isBoss ? 1500 : isCrit ? 600 : 300) * (this.state.phase === 'HUKUM_OVERDRIVE' ? 2 : 1);
      this.state.score += pts;
      this.state.hukumCharge = Math.min(100, this.state.hukumCharge + (isCrit ? 32 : 20));
      this.emitFloat(`${label} +${pts}`, isCrit ? 'gold' : 'emerald');
      this.checkCompletion();
    } else {
      this.state.score += 100;
      this.state.hukumCharge = Math.min(100, this.state.hukumCharge + 10);
      this.emitFloat(`${label} (${enemy.hp} HP)`, 'cyan');
    }
  }

  private checkCompletion() {
    const alive = this.enemies.filter((e) => e.alive).length;
    this.state.aliveEnemies = alive;

    if (!this.twistShown && this.currentSeq.id === 1 && alive <= 1) {
      this.twistShown = true;
      if (this.onDialogueBeat) this.onDialogueBeat(this.currentSeq.beats.twist, 5500);
    }

    if (alive === 0) {
      this.winMission();
    }
  }

  private winMission() {
    if (this.state.phase === 'VICTORY' || this.state.phase === 'FAILED') return;
    this.state.phase = 'VICTORY';
    this.state.aiming = false;
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }

    const clearTimeMs = Date.now() - this.startTimeMs;
    const accuracy = this.state.shotsFired > 0 ? Math.round((this.state.shotsHit / this.state.shotsFired) * 100) : 100;
    this.state.score += 1200 + Math.round(this.state.composure * 12) + this.state.assassinations * 200;

    let stars = 1;
    if (this.state.composure >= 60 && clearTimeMs <= this.currentSeq.parTimeMs * 1.35) stars = 2;
    if (this.state.composure >= 75 && clearTimeMs <= this.currentSeq.parTimeMs) stars = 3;

    soundManager.playJailerThemeVictory();
    if (this.onDialogueBeat) this.onDialogueBeat(this.currentSeq.beats.victory, 6500);

    const tId = window.setTimeout(() => {
      if (this.onMissionEnd) {
        this.onMissionEnd({
          actId: this.currentSeq.id,
          victory: true,
          score: this.state.score,
          stars,
          clearTimeMs,
          headshots: this.state.headshots,
          assassinations: this.state.assassinations,
          parries: this.state.parries,
          accuracy
        });
      }
    }, 1800);
    this.activeTimeouts.push(tId);
    this.notifyState(true);
  }

  private failMission(reason: string) {
    if (this.state.phase === 'VICTORY' || this.state.phase === 'FAILED') return;
    this.state.phase = 'FAILED';
    this.state.aiming = false;
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    soundManager.playAlert();
    if (this.currentSeq.beats.busted && this.onDialogueBeat) {
      this.onDialogueBeat(this.currentSeq.beats.busted, 5000);
    }

    const accuracy = this.state.shotsFired > 0 ? Math.round((this.state.shotsHit / this.state.shotsFired) * 100) : 0;
    const tId = window.setTimeout(() => {
      if (this.onMissionEnd) {
        this.onMissionEnd({
          actId: this.currentSeq.id,
          victory: false,
          score: this.state.score,
          stars: 0,
          clearTimeMs: Date.now() - this.startTimeMs,
          headshots: this.state.headshots,
          assassinations: this.state.assassinations,
          parries: this.state.parries,
          accuracy,
          reason
        });
      }
    }, 900);
    this.activeTimeouts.push(tId);
    this.notifyState(true);
  }

  private findAssassinationTarget(): EnemyAgent | null {
    const pPos = this.tigerRig.root.position;
    let best: EnemyAgent | null = null;
    let bestDist = Infinity;

    for (const e of this.enemies) {
      if (!e.alive) continue;
      const horiz = Math.hypot(e.rig.root.position.x - pPos.x, e.rig.root.position.z - pPos.z);
      const isAir = pPos.y >= e.rig.root.position.y + 1.4 && horiz < 5.5;
      const isGroundSilent = !e.alerted && horiz < 2.8 && Math.abs(pPos.y - e.rig.root.position.y) < 1.2;
      if ((isAir || isGroundSilent) && horiz < bestDist) {
        bestDist = horiz;
        best = e;
      }
    }
    return best;
  }

  private isHiddenInFoliage(): boolean {
    const pPos = this.tigerRig.root.position;
    if (pPos.y > 0.6) return false;
    return this.foliage.some((f) => Math.hypot(pPos.x - f.pos.x, pPos.z - f.pos.z) <= f.radius);
  }

  private isTigerInVijiLOS(): boolean {
    if (!this.vijiGroup) return false;
    const toTiger = this.tigerRig.root.position.clone().sub(this.vijiGroup.position);
    toTiger.y = 0;
    if (toTiger.length() > 11) return false;
    const fwd = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.vijiAngle);
    return fwd.dot(toTiger.normalize()) > 0.6;
  }

  private spawnBeam(start: THREE.Vector3, end: THREE.Vector3, colorHex: number, durationMs: number) {
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([start, end]),
      new THREE.LineBasicMaterial({ color: colorHex })
    );
    this.scene.add(line);
    const tId = window.setTimeout(() => this.scene.remove(line), durationMs);
    this.activeTimeouts.push(tId);
  }

  private spawnParticles(pos: THREE.Vector3, count: number, colors: number[], speed: number) {
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.11 + Math.random() * 0.1, 6, 6),
        new THREE.MeshBasicMaterial({ color: colors[i % colors.length] })
      );
      mesh.position.copy(pos);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3((Math.random() - 0.5) * speed, 2 + Math.random() * speed * 0.7, (Math.random() - 0.5) * speed),
        life: 0.6 + Math.random() * 0.5
      });
    }
  }

  private spawnRing(pos: THREE.Vector3, colorHex: number, maxScale: number) {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.35, 0.7, 26),
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.copy(pos);
    this.scene.add(mesh);
    this.rings.push({ mesh, life: 0.55, maxScale });
  }

  private emitFloat(text: string, tone: 'gold' | 'crimson' | 'emerald' | 'cyan' = 'gold') {
    if (this.onFloatingEvent) this.onFloatingEvent(text, tone);
  }

  private startLoop = () => {
    const tick = () => {
      if (this.isDisposed) return;
      this.animId = requestAnimationFrame(tick);
      const rawDelta = Math.min(this.clock.getDelta(), 0.08);
      this.update(rawDelta);
      this.composer.render();
    };
    tick();
  };

  private update(rawDelta: number) {
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= rawDelta;
      return;
    }

    const isPlaying = this.state.phase === 'PLAYING' || this.state.phase === 'HUKUM_OVERDRIVE';
    const timeScale = this.state.phase === 'HUKUM_OVERDRIVE' ? 0.35 : 1.0;
    const delta = rawDelta * timeScale;

    if (this.state.phase === 'HUKUM_OVERDRIVE') {
      this.hukumTimer -= rawDelta;
      if (this.hukumTimer <= 0) {
        this.state.phase = 'PLAYING';
        soundManager.setTheme(this.currentSeq.id === 3 ? 'carnival' : 'stealth');
        this.notifyState(true);
      }
    }

    if (isPlaying) {
      this.meleeCooldown = Math.max(0, this.meleeCooldown - rawDelta);
      if (this.state.allyCooldownSec > 0) {
        this.state.allyCooldownSec = Math.max(0, this.state.allyCooldownSec - rawDelta);
        this.state.allyReady = this.state.allyCooldownSec <= 0;
      }
      this.regenTimer = Math.max(0, this.regenTimer - rawDelta);
      if (this.regenTimer <= 0 && this.state.composure < 100) {
        this.state.composure = Math.min(100, this.state.composure + 4 * rawDelta);
      }

      this.updateTigerMovement(rawDelta);
      this.updateEnemies(delta);
      this.updateViji(delta);
      this.updateProjectiles(delta);
      this.updateContextPrompt();
    }

    // Animate skeletal rigs
    if (this.tigerRig.mixer) this.tigerRig.mixer.update(rawDelta);
    this.enemies.forEach((e) => {
      if (e.rig.mixer && e.alive) e.rig.mixer.update(delta);
    });

    this.sabotageNodes.forEach((n) => {
      if (!n.done) n.beacon.rotation.y += rawDelta * 2.4;
    });

    this.updateParticles(rawDelta);
    this.updateCamera(rawDelta);
    this.instinctLight.position.copy(this.tigerRig.root.position).add(new THREE.Vector3(0, 2.5, 0));

    if (performance.now() - this.lastNotifyTime > 120) {
      this.notifyState(false);
    }
  }

  private updateTigerMovement(delta: number) {
    const pos = this.tigerRig.root.position;

    // Air Assassination Leap interpolation
    if (this.leapTarget) {
      pos.lerp(this.leapTarget, 0.28);
      if (pos.distanceTo(this.leapTarget) < 0.6) {
        pos.copy(this.leapTarget);
        this.leapTarget = null;
      }
      return;
    }

    // Camera-relative horizontal input vector
    const rawZ = (this.keys.w ? 1 : 0) - (this.keys.s ? 1 : 0) - this.touchVector.z;
    const rawX = (this.keys.d ? 1 : 0) - (this.keys.a ? 1 : 0) + this.touchVector.x;

    const fwdX = -Math.sin(this.cameraYaw);
    const fwdZ = -Math.cos(this.cameraYaw);
    const rightX = Math.cos(this.cameraYaw);
    const rightZ = -Math.sin(this.cameraYaw);

    const move = new THREE.Vector3(fwdX * rawZ + rightX * rawX, 0, fwdZ * rawZ + rightZ * rawX);
    const isMoving = move.lengthSq() > 0.01;

    if (isMoving) {
      move.normalize();
      const speed = this.state.aiming ? 2.8 : this.state.crouching ? 3.4 : 6.8;
      const nextX = THREE.MathUtils.clamp(pos.x + move.x * speed * delta, -16, 16);
      const nextZ = THREE.MathUtils.clamp(pos.z + move.z * speed * delta, -16, 17);

      // Wall collision against platforms taller than Tiger's feet + 0.6m
      let blockX = false;
      let blockZ = false;
      for (const p of this.platforms) {
        if (pos.y < p.topY - 0.6) {
          if (nextX >= p.minX - 0.35 && nextX <= p.maxX + 0.35 && pos.z >= p.minZ - 0.35 && pos.z <= p.maxZ + 0.35) blockX = true;
          if (pos.x >= p.minX - 0.35 && pos.x <= p.maxX + 0.35 && nextZ >= p.minZ - 0.35 && nextZ <= p.maxZ + 0.35) blockZ = true;
        }
      }
      if (!blockX) pos.x = nextX;
      if (!blockZ) pos.z = nextZ;

      this.tigerRig.root.rotation.y = this.state.aiming
        ? this.cameraYaw + Math.PI
        : Math.atan2(move.x, move.z);

      this.setRigAnimation(this.tigerRig, this.state.crouching || this.state.aiming ? 'walk' : 'run');
      this.footstepTimer += delta;
      if (this.footstepTimer > (this.state.crouching ? 0.55 : 0.36)) {
        this.footstepTimer = 0;
        if (!this.state.crouching) soundManager.playFootstep();
      }
    } else {
      if (this.state.aiming) {
        this.tigerRig.root.rotation.y = this.cameraYaw + Math.PI;
      }
      this.setRigAnimation(this.tigerRig, 'idle');
    }

    // Crouch scale posture
    this.tigerRig.root.scale.y = this.state.crouching ? 0.78 : 1.05;

    // Platform support height & vertical gravity
    let supportY = 0;
    for (const p of this.platforms) {
      if (pos.x >= p.minX && pos.x <= p.maxX && pos.z >= p.minZ && pos.z <= p.maxZ && pos.y >= p.topY - 0.45) {
        supportY = Math.max(supportY, p.topY);
      }
    }
    this.state.onRooftop = supportY >= 2.0;

    if (!this.tigerOnGround || pos.y > supportY) {
      this.tigerVelY -= 21 * delta;
      pos.y += this.tigerVelY * delta;
      if (pos.y <= supportY) {
        pos.y = supportY;
        this.tigerVelY = 0;
        this.tigerOnGround = true;
      }
    } else {
      pos.y = supportY;
    }
  }

  private updateEnemies(delta: number) {
    const pPos = this.tigerRig.root.position;
    const inBush = this.isHiddenInFoliage();
    let maxSuspicion = 0;
    let inCombat = false;
    let sniperThreat = false;

    for (const e of this.enemies) {
      if (!e.alive) {
        if (e.rig.root.position.y > -6) {
          e.rig.root.position.addScaledVector(e.ragdollVel, delta);
          e.ragdollVel.y -= 18 * delta;
          e.rig.root.rotation.x += e.ragdollRot.x * delta;
          e.rig.root.rotation.z += e.ragdollRot.z * delta;
        }
        continue;
      }

      const toTiger = pPos.clone().sub(e.rig.root.position);
      const horizDist = Math.hypot(toTiger.x, toTiger.z);
      const canSee = !inBush && horizDist < (this.state.crouching ? 10 : 15) && Math.abs(pPos.y - e.rig.root.position.y) < 3.5;

      // Detection meter buildup
      if (canSee && !this.currentSeq.stealthViji) {
        e.awareness = Math.min(100, e.awareness + 42 * delta);
      } else if (canSee && horizDist < 7) {
        e.awareness = Math.min(100, e.awareness + 24 * delta);
      } else if (!e.alerted) {
        e.awareness = Math.max(0, e.awareness - 15 * delta);
      }
      if (e.awareness >= 100) e.alerted = true;
      maxSuspicion = Math.max(maxSuspicion, e.awareness);
      if (e.alerted) inCombat = true;

      if (e.isSniper) {
        e.rig.root.rotation.y = Math.atan2(toTiger.x, toTiger.z);
        if (canSee) {
          sniperThreat = true;
          e.sniperLock += delta / 2.9;
          if (e.laserLine) {
            e.laserLine.visible = true;
            const attr = e.laserLine.geometry.getAttribute('position') as THREE.BufferAttribute;
            const src = e.rig.root.position.clone().add(new THREE.Vector3(0, 1.5, 0));
            const dst = pPos.clone().add(new THREE.Vector3(0, 1.2, 0));
            attr.setXYZ(0, src.x, src.y, src.z);
            attr.setXYZ(1, dst.x, dst.y, dst.z);
            attr.needsUpdate = true;
            (e.laserLine.material as THREE.LineBasicMaterial).color.setHex(e.sniperLock > 0.72 ? 0xef4444 : 0x10b981);
          }
          if (e.sniperLock >= 1) {
            e.sniperLock = 0;
            this.fireEnemyBolt(e.rig.root.position.clone().add(new THREE.Vector3(0, 1.5, 0)), 22);
          }
        } else {
          e.sniperLock = Math.max(0, e.sniperLock - delta * 0.6);
          if (e.laserLine) e.laserLine.visible = false;
        }
        continue;
      }

      // Ground & Boss Melee + Ranged Behavior
      if (e.windupTimer > 0) {
        e.windupTimer -= delta;
        if (e.windupRing) {
          (e.windupRing.material as THREE.MeshBasicMaterial).opacity = 0.85;
        }
        if (e.windupTimer <= 0) {
          if (e.windupRing) (e.windupRing.material as THREE.MeshBasicMaterial).opacity = 0;
          if (horizDist < 3.0) {
            const hitDmg = e.isBoss ? 22 : 14;
            this.state.composure = Math.max(0, this.state.composure - hitDmg);
            this.regenTimer = 3.2;
            soundManager.playIncomingHit();
            this.cameraShake = 0.28;
            if (this.state.composure <= 0) {
              this.failMission(e.isBoss ? `Overwhelmed by ${this.currentSeq.bossName || 'Boss'}!` : 'Your Composure broke in close combat!');
            }
          }
        }
        continue;
      }

      if (e.alerted && Math.abs(pPos.y - e.rig.root.position.y) < 1.8) {
        const dir = new THREE.Vector3(toTiger.x, 0, toTiger.z).normalize();
        e.rig.root.rotation.y = Math.atan2(dir.x, dir.z);
        if (horizDist > 2.1) {
          e.rig.root.position.addScaledVector(dir, e.speed * 1.25 * delta);
          this.setRigAnimation(e.rig, 'run');
        } else {
          this.setRigAnimation(e.rig, 'idle');
          e.attackCooldown -= delta;
          if (e.attackCooldown <= 0) {
            e.attackCooldown = 2.0;
            e.windupTimer = 0.78; // Counter-Parry [F] window!
          }
        }
      } else if (e.lureTimer > 0 && e.lurePos) {
        e.lureTimer -= delta;
        const toLure = new THREE.Vector3(e.lurePos.x - e.rig.root.position.x, 0, e.lurePos.z - e.rig.root.position.z);
        if (toLure.length() > 1.2) {
          const dir = toLure.normalize();
          e.rig.root.position.addScaledVector(dir, e.speed * 0.75 * delta);
          e.rig.root.rotation.y = Math.atan2(dir.x, dir.z);
          this.setRigAnimation(e.rig, 'walk');
        } else {
          this.setRigAnimation(e.rig, 'idle');
        }
      } else if (e.patrolWaypoints.length >= 2) {
        const wp = e.patrolWaypoints[e.wpIdx];
        const toWp = new THREE.Vector3(wp.x - e.rig.root.position.x, 0, wp.z - e.rig.root.position.z);
        if (toWp.length() < 0.45) {
          e.wpIdx = (e.wpIdx + 1) % e.patrolWaypoints.length;
        } else {
          const dir = toWp.normalize();
          e.rig.root.position.addScaledVector(dir, e.speed * 0.6 * delta);
          e.rig.root.rotation.y = Math.atan2(dir.x, dir.z);
          this.setRigAnimation(e.rig, 'walk');
        }
      } else {
        this.setRigAnimation(e.rig, 'idle');
      }
    }

    this.state.sniperThreatActive = sniperThreat;
    this.state.stealthState = inCombat ? 'COMBAT' : inBush ? 'HIDDEN' : maxSuspicion >= 30 ? 'SUSPICIOUS' : 'UNSEEN';
  }

  private fireEnemyBolt(origin: THREE.Vector3, damage: number) {
    const tgt = this.tigerRig.root.position.clone().add(new THREE.Vector3(0, 1.2, 0));
    const dir = tgt.sub(origin).normalize();
    const bolt = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0x34d399 })
    );
    bolt.position.copy(origin);
    this.scene.add(bolt);
    this.projectiles.push({ mesh: bolt, vel: dir.multiplyScalar(24), damage, life: 2.0 });
  }

  private updateProjectiles(delta: number) {
    const tPos = this.tigerRig.root.position.clone().add(new THREE.Vector3(0, 1.2, 0));
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const b = this.projectiles[i];
      b.mesh.position.addScaledVector(b.vel, delta);
      b.life -= delta;

      if (b.mesh.position.distanceTo(tPos) < 0.75) {
        this.state.composure = Math.max(0, this.state.composure - b.damage);
        this.regenTimer = 3.2;
        soundManager.playIncomingHit();
        this.scene.remove(b.mesh);
        this.projectiles.splice(i, 1);
        if (this.state.composure <= 0) {
          this.failMission('Hit by enemy counter-sniper fire!');
        }
        continue;
      }

      if (b.life <= 0) {
        this.scene.remove(b.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateViji(delta: number) {
    if (!this.currentSeq.stealthViji || !this.vijiGroup || !this.vijiCone) return;
    this.vijiTimer += delta;
    if (this.vijiTimer > 4.0) {
      this.vijiTimer = 0;
      this.vijiAngle = (this.vijiAngle + Math.PI * 0.45) % (Math.PI * 2);
      this.vijiGroup.rotation.y = this.vijiAngle;
    }

    if (this.isTigerInVijiLOS() && !this.isHiddenInFoliage() && this.tigerRig.root.position.y < 1.2) {
      this.state.vijiSuspicion = Math.min(100, this.state.vijiSuspicion + 8 * delta);
    } else {
      this.state.vijiSuspicion = Math.max(0, this.state.vijiSuspicion - 10 * delta);
    }
    const c = this.state.vijiSuspicion > 55 ? 0xef4444 : 0xfacc15;
    (this.vijiCone.material as THREE.MeshBasicMaterial).color.setHex(c);
  }

  private updateContextPrompt() {
    const pPos = this.tigerRig.root.position;

    // Priority 1: Counter-Parry [F]
    const parryTarget = this.enemies.find((e) => e.alive && e.windupTimer > 0 && e.rig.root.position.distanceTo(pPos) < 3.4);
    if (parryTarget) {
      this.state.contextAction = { key: 'F', label: 'COUNTER PARRY!', tone: 'crimson' };
      return;
    }

    // Priority 2: Assassination [E]
    const victim = this.findAssassinationTarget();
    if (victim) {
      const isAir = pPos.y >= victim.rig.root.position.y + 1.4;
      this.state.contextAction = {
        key: 'E',
        label: isAir ? 'AIR ASSASSINATION' : 'SILENT TAKEDOWN',
        tone: 'gold'
      };
      return;
    }

    // Priority 3: Sabotage Node [E]
    const sab = this.sabotageNodes.find((n) => !n.done && n.pos.distanceTo(pPos) < 2.8);
    if (sab) {
      this.state.contextAction = { key: 'E', label: `SABOTAGE ${sab.label.toUpperCase()}`, tone: 'gold' };
      return;
    }

    // Priority 4: Parkour Climb [SPACE]
    for (const p of this.platforms) {
      if (!p.climbable || p.topY <= pPos.y + 0.3 || p.topY > pPos.y + 3.6) continue;
      const dx = Math.max(p.minX - pPos.x, 0, pPos.x - p.maxX);
      const dz = Math.max(p.minZ - pPos.z, 0, pPos.z - p.maxZ);
      if (Math.hypot(dx, dz) < 2.2) {
        this.state.contextAction = { key: 'SPACE', label: 'CLIMB LEDGE', tone: 'cyan' };
        return;
      }
    }

    this.state.contextAction = null;

    // Update target lock reticle if aiming
    if (this.state.aiming) {
      const ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(0, 0), this.camera);
      const objs: THREE.Object3D[] = [];
      this.enemies.forEach((e) => {
        if (e.alive) objs.push(e.headHitbox, e.bodyHitbox);
      });
      const hits = ray.intersectObjects(objs, false);
      if (hits.length > 0) {
        const ht = hits[0].object.userData.hitType;
        this.state.targetLockKind = ht === 'boss_head' || ht === 'boss_body' ? 'boss' : ht === 'enemy_head' ? 'head' : 'body';
      } else {
        this.state.targetLockKind = 'none';
      }
    } else {
      this.state.targetLockKind = 'none';
    }
  }

  private updateParticles(delta: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.mesh.position.addScaledVector(p.vel, delta);
      p.vel.y -= 13 * delta;
      p.life -= delta;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= delta;
      const prog = 1 - r.life / 0.55;
      const s = 1 + prog * r.maxScale;
      r.mesh.scale.set(s, s, 1);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.85 * (1 - prog));
      if (r.life <= 0) {
        this.scene.remove(r.mesh);
        this.rings.splice(i, 1);
      }
    }
  }

  private updateCamera(delta: number) {
    this.cameraShake = Math.max(0, this.cameraShake - delta * 1.4);
    const targetFov = this.state.aiming ? 26 : 52;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov += (targetFov - this.camera.fov) * 0.2;
      this.camera.updateProjectionMatrix();
    }

    const pPos = this.tigerRig.root.position;
    const dist = this.state.aiming ? 2.5 : 6.4;
    const shoulderOffset = this.state.aiming ? 0.65 : 0.4;
    const rightX = Math.cos(this.cameraYaw) * shoulderOffset;
    const rightZ = -Math.sin(this.cameraYaw) * shoulderOffset;

    const camX = pPos.x + Math.sin(this.cameraYaw) * Math.cos(this.cameraPitch) * dist + rightX;
    const camY = Math.max(0.8, pPos.y + 1.9 + Math.sin(this.cameraPitch) * dist);
    const camZ = pPos.z + Math.cos(this.cameraYaw) * Math.cos(this.cameraPitch) * dist + rightZ;

    const shakeX = (Math.random() - 0.5) * this.cameraShake;
    const shakeY = (Math.random() - 0.5) * this.cameraShake;

    this.camera.position.lerp(new THREE.Vector3(camX + shakeX, camY + shakeY, camZ), 0.22);

    const lookAheadDist = this.state.aiming ? 18 : 6;
    const lookTarget = new THREE.Vector3(
      pPos.x - Math.sin(this.cameraYaw) * lookAheadDist + rightX,
      pPos.y + (this.state.crouching ? 1.05 : 1.55) - Math.sin(this.cameraPitch) * 3.5,
      pPos.z - Math.cos(this.cameraYaw) * lookAheadDist + rightZ
    );
    this.camera.lookAt(lookTarget);
  }

  private notifyState(force: boolean) {
    if (force || performance.now() - this.lastNotifyTime > 120) {
      this.lastNotifyTime = performance.now();
      if (this.onStateUpdate) this.onStateUpdate({ ...this.state });
    }
  }

  public destroy() {
    this.isDisposed = true;
    if (this.animId !== null) cancelAnimationFrame(this.animId);
    this.clearSequenceEntities();
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.removeEventListener('contextmenu', this.onContextMenu);
    if (this.renderer.domElement.parentElement) {
      this.renderer.domElement.parentElement.removeChild(this.renderer.domElement);
    }
    this.composer.dispose();
    this.renderer.dispose();
  }
}
