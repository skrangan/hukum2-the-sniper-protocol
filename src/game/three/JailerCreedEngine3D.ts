import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {
  ActId,
  JAILER_SEQUENCES,
  SequenceConfig,
  DialogueBeat,
  DialogueTrigger,
  PortraitKey
} from '../../data/campaignData';
import { resolveValidatedBeat } from '../../data/dialogueValidator';
import { soundManager } from '../audio/SoundManager';
import {
  HumanRig,
  CharacterAnimMode,
  createTigerCharacter,
  createVijiCharacter,
  createAllyCharacter,
  createEnemyCharacter,
  animateHumanoid
} from './JailerCharacters3D';
import {
  BuiltWorldData,
  ExplosiveBarrel,
  buildActWorld
} from './JailerWorlds3D';

interface ActDifficultyProfile {
  thugHp: number;
  sniperHp: number;
  bossHp: number;
  enemySpeed: number;
  bossSpeed: number;
  awarenessRate: number;
  sniperLockSec: number;
  sniperDamage: number;
  meleeDamage: number;
  bossDamage: number;
  attackCooldownSec: number;
  /** Enemy melee warning (windup ring) duration in seconds for this act. */
  windupSec: number;
}

const ACT_DIFFICULTY: Record<ActId, ActDifficultyProfile> = {
  1: {
    thugHp: 85,
    sniperHp: 65,
    bossHp: 210,
    enemySpeed: 2.6,
    bossSpeed: 3.9,
    awarenessRate: 30,
    sniperLockSec: 3.4,
    sniperDamage: 16,
    meleeDamage: 10,
    bossDamage: 16,
    attackCooldownSec: 2.35,
    windupSec: 1.0
  },
  2: {
    thugHp: 95,
    sniperHp: 70,
    bossHp: 240,
    enemySpeed: 2.8,
    bossSpeed: 4.1,
    awarenessRate: 36,
    sniperLockSec: 3.1,
    sniperDamage: 18,
    meleeDamage: 12,
    bossDamage: 18,
    attackCooldownSec: 2.15,
    windupSec: 0.95
  },
  3: {
    thugHp: 110,
    sniperHp: 80,
    bossHp: 270,
    enemySpeed: 3.0,
    bossSpeed: 4.35,
    awarenessRate: 44,
    sniperLockSec: 2.7,
    sniperDamage: 21,
    meleeDamage: 14,
    bossDamage: 22,
    attackCooldownSec: 1.95,
    windupSec: 0.85
  },
  4: {
    thugHp: 125,
    sniperHp: 90,
    bossHp: 320,
    enemySpeed: 3.15,
    bossSpeed: 4.5,
    awarenessRate: 50,
    sniperLockSec: 2.4,
    sniperDamage: 24,
    meleeDamage: 16,
    bossDamage: 24,
    attackCooldownSec: 1.8,
    windupSec: 0.80
  },
  5: {
    thugHp: 135,
    sniperHp: 95,
    bossHp: 380,
    enemySpeed: 3.3,
    bossSpeed: 4.75,
    awarenessRate: 55,
    sniperLockSec: 2.15,
    sniperDamage: 26,
    meleeDamage: 18,
    bossDamage: 26,
    attackCooldownSec: 1.65,
    windupSec: 0.75
  }
};

export type EnginePhase =
  | 'BRIEFING'
  | 'INTRO_WALK'
  | 'PLAYING'
  | 'HUKUM_OVERDRIVE'
  | 'CAMEO_CUTSCENE'
  | 'VICTORY'
  | 'BUSTED';

export interface RadarSnapshot {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  viji?: { x: number; z: number; angle: number };
  enemies: { x: number; z: number; isBoss: boolean; isSniper: boolean; alerted: boolean }[];
  objectives: { x: number; z: number }[];
  barrels: { x: number; z: number }[];
}

export interface CinemaBanner {
  supertitle: string;
  headline: string;
  quote: string;
  portraitKey?: PortraitKey;
}

export interface CreedEngineState {
  seqId: number;
  phase: EnginePhase;
  score: number;
  composure: number;
  hukumCharge: number;
  vijiSuspicion: number;
  stealthState: 'UNSEEN' | 'HIDDEN' | 'SUSPICIOUS' | 'COMBAT';
  crouching: boolean;
  onRooftop: boolean;
  tigerInstinct: boolean;
  aiming: boolean;
  pointerLocked: boolean;
  aliveEnemies: number;
  totalEnemies: number;
  sabotageDone: number;
  sabotageTotal: number;
  bossName?: string;
  bossHp: number;
  comboCount: number;
  comboMultiplier: number;
  comboTimerPct: number;
  maxCombo: number;
  activeObjectiveText: string;
  objectiveDistanceM: number | null;
  tutorialStep: number;
  contextAction: { key: string; label: string; tone: 'gold' | 'crimson' | 'cyan' } | null;
  targetLockKind: 'none' | 'body' | 'head' | 'boss';
  headshots: number;
  assassinations: number;
  parries: number;
  shotsFired: number;
  shotsHit: number;
  allyCooldownSec: number;
  allyReady: boolean;
  sniperThreatActive: boolean;
  letterboxActive: boolean;
  cinemaBanner: CinemaBanner | null;
  radar: RadarSnapshot;
}

export interface MissionSummary {
  actId: number;
  title: string;
  victory: boolean;
  bustedByViji?: boolean;
  reason?: string;
  score: number;
  stars: number;
  clearTimeMs: number;
  headshots: number;
  assassinations: number;
  parries: number;
  maxCombo: number;
  accuracy: number;
}

interface EnemyAgent {
  id: string;
  rig: HumanRig;
  headHitbox: THREE.Mesh;
  bodyHitbox: THREE.Mesh;
  hp: number;
  maxHp: number;
  alive: boolean;
  isBoss: boolean;
  isSniper: boolean;
  alerted: boolean;
  awareness: number;
  patrolWaypoints: THREE.Vector3[];
  wpIdx: number;
  speed: number;
  lurePos: THREE.Vector3 | null;
  lureTimer: number;
  attackCooldown: number;
  windupTimer: number;
  windupRing?: THREE.Mesh;
  visionCone?: THREE.Mesh;
  sniperLock: number;
  laserLine?: THREE.Line;
  ragdollVel: THREE.Vector3;
  ragdollRot: THREE.Vector3;
}

interface ProjectileBolt {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  damage: number;
  life: number;
}

interface ThrownCigar {
  mesh: THREE.Mesh;
  start: THREE.Vector3;
  end: THREE.Vector3;
  elapsed: number;
  duration: number;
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
  private tigerRig!: HumanRig;
  private tigerVelY = 0;
  private tigerOnGround = true;
  private vaultArc: { start: THREE.Vector3; end: THREE.Vector3; elapsed: number; duration: number } | null = null;
  private leapTarget: THREE.Vector3 | null = null;

  private cameraYaw = 0;
  private cameraPitch = 0.24;
  private cameraShake = 0;
  private isDraggingOrbit = false;
  private lastDragPos = { x: 0, y: 0 };
  private orbitPointerId: number | null = null;
  private touchTapStart: { pointerId: number; x: number; y: number; timeMs: number } | null = null;
  private readonly reducedMotionQuery: MediaQueryList | null =
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
  private reducedMotion = Boolean(this.reducedMotionQuery?.matches);
  /** Low graphics tier (mobile/coarse-pointer): no bloom pass, no shadow maps, capped pixel ratio. */
  private readonly lowGraphics =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 768);

  private ambientLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private instinctLight!: THREE.PointLight;
  private rainPoints: THREE.Points | null = null;

  private worldData: BuiltWorldData = {
    platforms: [],
    foliage: [],
    sabotageNodes: [],
    barrels: []
  };

  private vijiGroup: THREE.Group | null = null;
  private vijiCone: THREE.Mesh | null = null;
  private vijiAngle = Math.PI * 0.5;
  private vijiTimer = 0;

  private npcProps: HumanRig[] = [];
  private activeCameoAlly: HumanRig | null = null;
  private activeCameoTimer = 0;

  private enemies: EnemyAgent[] = [];
  private projectiles: ProjectileBolt[] = [];
  private thrownCigars: ThrownCigar[] = [];
  private particles: SparkParticle[] = [];
  private rings: { mesh: THREE.Mesh; life: number; maxScale: number }[] = [];
  private activeTimeouts: number[] = [];

  // CinemaScope & Cutscene Timers
  private cutsceneTimer = 0;
  private specsFlipTimer = 0;
  private comboStep = 0;
  private lastSwingTime = 0;
  private tigerActionTimer = 0;
  private tigerActionMode: CharacterAnimMode = 'idle';
  private rickshawChain: { active: boolean; elapsed: number; fireworksDone: boolean } = {
    active: false,
    elapsed: 0,
    fireworksDone: false
  };

  private currentSeq: SequenceConfig = JAILER_SEQUENCES[0];
  private startTimeMs = 0;
  private meleeCooldown = 0;
  private footstepTimer = 0;
  private hukumTimer = 0;
  private hitStopTimer = 0;
  private regenTimer = 0;
  private comboTimer = 0;
  private readonly comboWindowSec = 6.5;
  private twistShown = false;
  private progressBeatShown = false;
  private bossTauntShown = false;
  private isDisposed = false;
  private lastNotifyTime = 0;

  private keys = { w: false, a: false, s: false, d: false };
  private touchVector = { x: 0, z: 0 };

  public onStateUpdate?: (state: CreedEngineState) => void;
  public onDialogueBeat?: (beat: DialogueBeat, durationMs?: number) => void;
  public onFloatingEvent?: (text: string, tone?: 'gold' | 'crimson' | 'emerald' | 'cyan') => void;
  public onMissionEnd?: (summary: MissionSummary) => void;
  public onFatalError?: (error: Error) => void;

  public state: CreedEngineState = {
    seqId: 1,
    phase: 'BRIEFING',
    score: 0,
    composure: 100,
    hukumCharge: 40,
    vijiSuspicion: 0,
    stealthState: 'UNSEEN',
    crouching: false,
    onRooftop: false,
    tigerInstinct: false,
    aiming: false,
    pointerLocked: false,
    aliveEnemies: 6,
    totalEnemies: 6,
    sabotageDone: 0,
    sabotageTotal: 1,
    bossHp: 0,
    comboCount: 0,
    comboMultiplier: 1,
    comboTimerPct: 0,
    maxCombo: 0,
    activeObjectiveText: 'Smash Syndicate Radio Crate [E]',
    objectiveDistanceM: null,
    tutorialStep: 0,
    contextAction: null,
    targetLockKind: 'none',
    headshots: 0,
    assassinations: 0,
    parries: 0,
    shotsFired: 0,
    shotsHit: 0,
    allyCooldownSec: 0,
    allyReady: false,
    sniperThreatActive: false,
    letterboxActive: false,
    cinemaBanner: null,
    radar: { playerX: 0, playerZ: 14, playerYaw: 0, enemies: [], objectives: [], barrels: [] }
  };

  private getDifficulty(): ActDifficultyProfile {
    return ACT_DIFFICULTY[this.currentSeq.id] || ACT_DIFFICULTY[1];
  }

  private emitValidatedDialogue(trigger: DialogueTrigger, durationMs = 5800): DialogueBeat | null {
    const beat = resolveValidatedBeat(this.currentSeq, trigger);
    if (!beat) return null;
    // Dead speakers stay silent: mid-act beats (boss taunt / twist / objective
    // progress) spoken by this act's boss must not play after the boss is dead
    // (e.g. sabotage finished after the boss fight). End-of-act victory/busted
    // lines are exempt so the result dialogue always lands.
    if (
      (trigger === 'bossTaunt' || trigger === 'twist' || trigger === 'objectiveProgress') &&
      this.currentSeq.bossPortraitKey &&
      beat.speakerId === this.currentSeq.bossPortraitKey &&
      !this.enemies.some((e) => e.isBoss && e.alive)
    ) {
      return null;
    }
    if (this.onDialogueBeat) {
      this.onDialogueBeat(beat, durationMs);
    }
    return beat;
  }

  private registerComboAction(): number {
    this.state.comboCount += 1;
    this.state.maxCombo = Math.max(this.state.maxCombo, this.state.comboCount);
    this.comboTimer = this.comboWindowSec;
    this.state.comboMultiplier = Math.min(3, Number((1 + Math.floor(this.state.comboCount / 2) * 0.5).toFixed(1)));
    this.state.comboTimerPct = 100;
    return this.state.comboMultiplier;
  }

  private resetCombo() {
    if (this.state.comboCount > 0) {
      this.state.comboCount = 0;
      this.state.comboMultiplier = 1;
      this.state.comboTimerPct = 0;
      this.comboTimer = 0;
    }
  }

  private advanceTutorial(minStep: number) {
    if (this.currentSeq.id !== 1) return;
    if (this.state.tutorialStep < minStep) {
      this.state.tutorialStep = minStep;
    }
  }

  private refreshQuestGuidance() {
    const pPos = this.tigerRig?.root?.position;
    if (!pPos) return;

    const pendingNodes = this.worldData.sabotageNodes.filter((n) => !n.done);
    if (pendingNodes.length > 0) {
      const nearest = pendingNodes.sort((a, b) => a.pos.distanceTo(pPos) - b.pos.distanceTo(pPos))[0];
      const dist = Math.round(nearest.pos.distanceTo(pPos));
      const remainingSuffix =
        pendingNodes.length > 1 ? ` (${this.state.sabotageDone}/${this.state.sabotageTotal})` : '';
      this.state.activeObjectiveText = `Sabotage ${nearest.label} [E]${remainingSuffix}`;
      this.state.objectiveDistanceM = dist;
      return;
    }

    const aliveBoss = this.enemies.find((e) => e.alive && e.isBoss);
    if (aliveBoss) {
      const dist = Math.round(aliveBoss.rig.root.position.distanceTo(pPos));
      this.state.activeObjectiveText = `Defeat ${this.currentSeq.bossName || 'Act Boss'}`;
      this.state.objectiveDistanceM = dist;
      return;
    }

    const aliveHostiles = this.enemies.filter((e) => e.alive);
    if (aliveHostiles.length > 0) {
      const nearest = aliveHostiles.sort(
        (a, b) => a.rig.root.position.distanceTo(pPos) - b.rig.root.position.distanceTo(pPos)
      )[0];
      const dist = Math.round(nearest.rig.root.position.distanceTo(pPos));
      this.state.activeObjectiveText = `Eliminate remaining hostiles (${aliveHostiles.length} left)`;
      this.state.objectiveDistanceM = dist;
      return;
    }

    this.state.activeObjectiveText = 'Act objectives complete!';
    this.state.objectiveDistanceM = 0;
  }

  private checkVictoryCondition() {
    if (this.state.phase === 'VICTORY' || this.state.phase === 'BUSTED') return;
    const sabotageComplete = this.state.sabotageDone >= this.state.sabotageTotal;
    // Every hostile must actually be defeated: never auto-defeat a surviving
    // last enemy just because the boss is down.
    const combatCleared = this.state.aliveEnemies === 0;

    if (combatCleared && sabotageComplete) {
      this.state.aliveEnemies = 0;
      this.tigerActionMode = 'collar_flick';
      this.tigerActionTimer = 1.25;
      this.completeMission();
    } else if (combatCleared && !sabotageComplete) {
      this.emitFloat(`AREA CLEAR! SABOTAGE ${this.currentSeq.sabotageLabel.toUpperCase()} [E]`, 'gold');
    }
  }

  constructor(container: HTMLElement) {
    this.container = container;
    this.clock = new THREE.Clock();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b1020);
    this.scene.fog = new THREE.FogExp2(0x0b1020, 0.015);

    const w = Math.max(container.clientWidth, 320);
    const h = Math.max(container.clientHeight, 240);

    this.camera = new THREE.PerspectiveCamera(58, w / h, 0.1, 140);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.lowGraphics,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.lowGraphics ? 1.5 : 2));
    this.renderer.shadowMap.enabled = !this.lowGraphics;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.24;
    container.appendChild(this.renderer.domElement);

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.34, 0.48, 0.86);
    this.bloomPass.enabled = !this.lowGraphics;
    this.composer.addPass(this.bloomPass);
    this.reducedMotionQuery?.addEventListener?.('change', this.onReducedMotionChange);

    this.setupLights();
    this.scene.add(this.arenaGroup);

    this.tigerRig = createTigerCharacter('shack_white');
    this.tigerRig.root.position.set(0, 0, 14);
    this.scene.add(this.tigerRig.root);

    this.bindEvents();
    this.loadSequence(1, false);
    this.startLoop();
  }

  private setupLights() {
    this.ambientLight = new THREE.HemisphereLight(0xfde68a, 0x1e293b, 0.82);
    this.scene.add(this.ambientLight);

    this.sunLight = new THREE.DirectionalLight(0xffedd5, 1.9);
    this.sunLight.position.set(16, 26, 14);
    this.sunLight.castShadow = !this.lowGraphics;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 75;
    const d = 28;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.scene.add(this.sunLight);

    this.instinctLight = new THREE.PointLight(0x38bdf8, 0, 26);
    this.instinctLight.position.set(0, 4, 0);
    this.scene.add(this.instinctLight);
  }

  public loadSequence(seqId: number, autoStart = true) {
    this.clearSequenceEntities();

    const seq = JAILER_SEQUENCES.find((s) => s.id === seqId) || JAILER_SEQUENCES[0];
    this.currentSeq = seq;
    this.twistShown = false;
    this.progressBeatShown = false;
    this.bossTauntShown = false;
    this.comboTimer = 0;
    this.tigerVelY = 0;
    this.tigerOnGround = true;
    this.vaultArc = null;
    this.leapTarget = null;
    this.cameraYaw = 0;
    this.cameraPitch = 0.23;
    this.hukumTimer = 0;
    this.specsFlipTimer = 0;
    this.tigerActionTimer = 0;
    this.rickshawChain = { active: false, elapsed: 0, fireworksDone: false };

    // Swap Tiger outfit cleanly based on Movie Act!
    this.scene.remove(this.tigerRig.root);
    this.tigerRig = createTigerCharacter(seq.outfit);
    this.tigerRig.root.position.set(0, 0, 14.5);
    this.tigerRig.root.rotation.set(0, Math.PI, 0);
    this.scene.add(this.tigerRig.root);

    this.applyAtmosphere(seq.atmosphere);
    this.worldData = buildActWorld(seq.id, this.arenaGroup);
    this.populateActCastAndEnemies(seq.id);

    this.state = {
      ...this.state,
      seqId: seq.id,
      phase: autoStart ? 'INTRO_WALK' : 'BRIEFING',
      score: 0,
      composure: 100,
      hukumCharge: 40,
      vijiSuspicion: 0,
      stealthState: 'UNSEEN',
      crouching: false,
      onRooftop: false,
      tigerInstinct: false,
      aiming: false,
      aliveEnemies: this.enemies.length,
      totalEnemies: this.enemies.length,
      sabotageDone: 0,
      sabotageTotal: this.worldData.sabotageNodes.length,
      bossName: seq.bossName,
      bossHp: seq.bossName ? 100 : 0,
      comboCount: 0,
      comboMultiplier: 1,
      comboTimerPct: 0,
      maxCombo: 0,
      activeObjectiveText: `Sabotage ${seq.sabotageLabel} [E]`,
      objectiveDistanceM: null,
      tutorialStep: seq.id === 1 ? 0 : 4,
      contextAction: null,
      targetLockKind: 'none',
      headshots: 0,
      assassinations: 0,
      parries: 0,
      shotsFired: 0,
      shotsHit: 0,
      allyCooldownSec: 0,
      allyReady: Boolean(seq.allyName),
      sniperThreatActive: false,
      letterboxActive: autoStart,
      cinemaBanner: autoStart ? { ...seq.cinemaBanner } : null
    };

    this.refreshQuestGuidance();

    if (autoStart) {
      this.beginIntroWalk();
    }

    this.notifyState(true);
  }

  public startMission() {
    if (this.state.phase !== 'BRIEFING') return;
    this.beginIntroWalk();
  }

  private beginIntroWalk() {
    this.state.phase = 'INTRO_WALK';
    this.cutsceneTimer = 2.2;
    this.state.letterboxActive = true;
    this.state.cinemaBanner = { ...this.currentSeq.cinemaBanner };
    this.startTimeMs = Date.now();
    this.tigerRig.root.position.set(0, 0, 15.2);
    this.tigerRig.root.rotation.set(0, Math.PI, 0);
    soundManager.setTheme(this.currentSeq.id === 4 ? 'carnival' : 'stealth');
    soundManager.startCinematicBgm();
    this.emitValidatedDialogue('intro', 6000);
    this.notifyState(true);
  }

  private finishIntroWalk() {
    if (this.state.phase !== 'INTRO_WALK') return;
    this.state.phase = 'PLAYING';
    this.state.letterboxActive = false;
    this.state.cinemaBanner = null;
    this.requestLookLock();
    this.notifyState(true);
  }

  public requestLookLock() {
    if (this.inputBlocked) return;
    const isTouch = window.matchMedia?.('(pointer: coarse)').matches;
    if (!isTouch && this.renderer.domElement.requestPointerLock) {
      try {
        this.renderer.domElement.requestPointerLock();
      } catch {
        // Ignore gesture restrictions
      }
    }
  }

  private clearSequenceEntities() {
    this.activeTimeouts.forEach((id) => window.clearTimeout(id));
    this.activeTimeouts = [];

    while (this.arenaGroup.children.length > 0) {
      const child = this.arenaGroup.children[0];
      this.arenaGroup.remove(child);
    }

    this.enemies.forEach((e) => {
      this.scene.remove(e.rig.root);
      if (e.laserLine) this.scene.remove(e.laserLine);
    });
    this.enemies = [];

    this.npcProps.forEach((n) => this.scene.remove(n.root));
    this.npcProps = [];

    if (this.activeCameoAlly) {
      this.scene.remove(this.activeCameoAlly.root);
      this.activeCameoAlly = null;
    }
    this.activeCameoTimer = 0;

    if (this.vijiGroup) {
      this.scene.remove(this.vijiGroup);
      this.vijiGroup = null;
      this.vijiCone = null;
    }

    if (this.rainPoints) {
      this.scene.remove(this.rainPoints);
      this.rainPoints.geometry.dispose();
      this.rainPoints = null;
    }

    this.projectiles.forEach((p) => this.scene.remove(p.mesh));
    this.projectiles = [];
    this.thrownCigars.forEach((c) => this.scene.remove(c.mesh));
    this.thrownCigars = [];
    this.particles.forEach((p) => this.scene.remove(p.mesh));
    this.particles = [];
    this.rings.forEach((r) => this.scene.remove(r.mesh));
    this.rings = [];
  }

  private applyAtmosphere(atm: SequenceConfig['atmosphere']) {
    if (atm === 'shack_storm') {
      this.scene.background = new THREE.Color(0x0b1120);
      this.scene.fog = new THREE.FogExp2(0x0b1120, 0.017);
      this.ambientLight.color.setHex(0x93c5fd);
      this.ambientLight.intensity = 0.72;
      this.sunLight.color.setHex(0xfdba74);
      this.sunLight.intensity = 1.65;
      this.spawnRain(950);
    } else if (atm === 'market_dusk') {
      this.scene.background = new THREE.Color(0x2a1810);
      this.scene.fog = new THREE.FogExp2(0x2a1810, 0.013);
      this.ambientLight.color.setHex(0xfde68a);
      this.ambientLight.intensity = 0.9;
      this.sunLight.color.setHex(0xfb923c);
      this.sunLight.intensity = 2.05;
    } else if (atm === 'river_bridge') {
      this.scene.background = new THREE.Color(0x0f172a);
      this.scene.fog = new THREE.FogExp2(0x0f172a, 0.019);
      this.ambientLight.color.setHex(0x94a3b8);
      this.ambientLight.intensity = 0.72;
      this.sunLight.color.setHex(0xf59e0b);
      this.sunLight.intensity = 1.65;
      this.spawnRain(1250);
    } else if (atm === 'goa_villa') {
      this.scene.background = new THREE.Color(0x261224);
      this.scene.fog = new THREE.FogExp2(0x261224, 0.013);
      this.ambientLight.color.setHex(0xfbcfe8);
      this.ambientLight.intensity = 0.85;
      this.sunLight.color.setHex(0xf59e0b);
      this.sunLight.intensity = 1.95;
    } else {
      this.scene.background = new THREE.Color(0x3a1414);
      this.scene.fog = new THREE.FogExp2(0x3a1414, 0.012);
      this.ambientLight.color.setHex(0xfdba74);
      this.ambientLight.intensity = 0.88;
      this.sunLight.color.setHex(0xf97316);
      this.sunLight.intensity = 2.15;
    }
  }

  private onReducedMotionChange = (e: MediaQueryListEvent) => {
    this.reducedMotion = e.matches;
    if (e.matches) this.cameraShake = 0;
  };

  private spawnRain(requestedCount: number) {
    const count = this.lowGraphics ? Math.round(requestedCount * 0.4) : requestedCount;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 44;
      pos[i * 3 + 1] = Math.random() * 20;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: 0xcbd5e1, size: 0.14, transparent: true, opacity: 0.48 });
    this.rainPoints = new THREE.Points(geo, mat);
    this.scene.add(this.rainPoints);
  }

  private populateActCastAndEnemies(actId: number) {
    if (actId === 1) {
      // ACT 1: Seaside Shack Massacre + Boss Captain Raju
      this.spawnEnemyAgent([new THREE.Vector3(-4.5, 0, 2.5), new THREE.Vector3(-4.5, 0, -4.0)]);
      this.spawnEnemyAgent([new THREE.Vector3(4.5, 0, 2.5), new THREE.Vector3(4.5, 0, -4.0)]);
      this.spawnEnemyAgent([new THREE.Vector3(-3.0, 0, -7.5), new THREE.Vector3(3.0, 0, -7.5)]);
      this.spawnEnemyAgent([new THREE.Vector3(-9.5, 3.0, -2.0)], { yLevel: 3.0, isSniper: true });
      this.spawnEnemyAgent([new THREE.Vector3(9.5, 3.0, -2.0)], { yLevel: 3.0, isSniper: true });
      this.spawnEnemyAgent([new THREE.Vector3(0, 2.4, -10.5)], {
        yLevel: 2.4,
        kind: 'raju',
        badgeText: 'CAPTAIN RAJU',
        isBoss: true,
        hp: 220
      });
    } else if (actId === 2) {
      // ACT 2: Mylapore Bazaar — Viji Pandian (Family Cover), Vimal by Cab, 5 Market Scouts
      const viji = createVijiCharacter();
      viji.root.position.copy(this.worldData.vijiSpawn || new THREE.Vector3(0.5, 0, 7.5));
      viji.root.rotation.y = this.vijiAngle;
      this.vijiGroup = viji.root;
      this.vijiCone = viji.visionCone;
      this.scene.add(viji.root);

      const vimal = createAllyCharacter('vimal');
      vimal.root.position.set(4.1, 0, 12.2);
      vimal.root.rotation.y = -Math.PI * 0.65;
      this.scene.add(vimal.root);
      this.npcProps.push(vimal);

      this.spawnEnemyAgent([new THREE.Vector3(-4.5, 0, 1.5), new THREE.Vector3(-4.5, 0, -6.5)]);
      this.spawnEnemyAgent([new THREE.Vector3(4.5, 0, 0.5), new THREE.Vector3(4.5, 0, -6.5)]);
      this.spawnEnemyAgent([new THREE.Vector3(-1.5, 0, -8.5), new THREE.Vector3(2.2, 0, -8.5)]);
      this.spawnEnemyAgent([new THREE.Vector3(-10.5, 3.1, -1.5)], { yLevel: 3.1, isSniper: true });
      this.spawnEnemyAgent([new THREE.Vector3(10.5, 3.1, -3.5)], { yLevel: 3.1, isSniper: true });
    } else if (actId === 3) {
      // ACT 3: Attappadi Bridge — Vimal & Moorthy Sir ducking + 5 Convoy Fighters + Boss Dileep
      const vimal = createAllyCharacter('vimal');
      vimal.root.position.set(-5.8, 0, 13.5);
      vimal.root.rotation.y = Math.PI;
      this.scene.add(vimal.root);
      this.npcProps.push(vimal);

      const moorthy = createAllyCharacter('moorthy');
      moorthy.root.position.set(-3.2, 0, 13.8);
      moorthy.root.rotation.y = Math.PI;
      moorthy.hips.position.y = 0.72; // Ducking in panic behind taxi!
      this.scene.add(moorthy.root);
      this.npcProps.push(moorthy);

      this.spawnEnemyAgent([new THREE.Vector3(-5.0, 0, 3.0), new THREE.Vector3(-1.5, 0, 3.0)]);
      this.spawnEnemyAgent([new THREE.Vector3(5.0, 0, 1.5), new THREE.Vector3(5.0, 0, -5.0)]);
      this.spawnEnemyAgent([new THREE.Vector3(-4.5, 0, -8.5), new THREE.Vector3(4.5, 0, -8.5)]);
      this.spawnEnemyAgent([new THREE.Vector3(-9.0, 2.8, -1.0)], { yLevel: 2.8, isSniper: true });
      this.spawnEnemyAgent([new THREE.Vector3(2.0, 0, -9.5)]);
      this.spawnEnemyAgent([new THREE.Vector3(0, 3.0, -11.5)], {
        yLevel: 3.0,
        kind: 'dileep',
        badgeText: 'DILEEP (BOSS)',
        isBoss: true,
        hp: 260
      });
    } else if (actId === 4) {
      // ACT 4: Goa Portuguese Villa — Kantha watching on upper balcony + Snipers & Villa Guards
      const kantha = createEnemyCharacter('kantha', 'KANTHA KALPAK');
      kantha.root.position.set(0, 3.4, -14.8);
      this.scene.add(kantha.root);
      this.npcProps.push(kantha);

      this.spawnEnemyAgent([new THREE.Vector3(-4.8, 0, 4.5), new THREE.Vector3(4.8, 0, 4.5)]);
      this.spawnEnemyAgent([new THREE.Vector3(-5.0, 0, -2.5), new THREE.Vector3(-5.0, 0, -8.5)]);
      this.spawnEnemyAgent([new THREE.Vector3(5.0, 0, -2.5), new THREE.Vector3(5.0, 0, -8.5)]);
      this.spawnEnemyAgent([new THREE.Vector3(-2.5, 0, -9.0), new THREE.Vector3(2.5, 0, -9.0)]);
      this.spawnEnemyAgent([new THREE.Vector3(-10.5, 3.2, 2)], { yLevel: 3.2, isSniper: true });
      this.spawnEnemyAgent([new THREE.Vector3(10.5, 3.2, 2)], { yLevel: 3.2, isSniper: true });
      this.spawnEnemyAgent([new THREE.Vector3(0, 3.4, -11.5)], { yLevel: 3.4, speed: 3.0 });
      this.spawnEnemyAgent([new THREE.Vector3(3.5, 3.4, -12.0)], { yLevel: 3.4, speed: 3.0 });
    } else {
      // ACT 5: Dabolim Runway Climax — Chakri at Jet Stairs + Final Boss Bodhi Kalpak
      const chakri = createEnemyCharacter('chakri', 'CHAKRI KALPAK');
      chakri.root.position.set(2.8, 0, -13.0);
      this.scene.add(chakri.root);
      this.npcProps.push(chakri);

      this.spawnEnemyAgent([new THREE.Vector3(-5.2, 0, 0), new THREE.Vector3(0, 0, 0)]);
      this.spawnEnemyAgent([new THREE.Vector3(5.2, 0, -2), new THREE.Vector3(0, 0, -4)]);
      this.spawnEnemyAgent([new THREE.Vector3(-4.5, 0, -7.5), new THREE.Vector3(4.5, 0, -7.5)]);
      this.spawnEnemyAgent([new THREE.Vector3(-11.5, 3.1, -3)], { yLevel: 3.1, isSniper: true });
      this.spawnEnemyAgent([new THREE.Vector3(11.5, 3.1, -3)], { yLevel: 3.1, isSniper: true });
      this.spawnEnemyAgent([new THREE.Vector3(-1.8, 0, -10.5)]);
      this.spawnEnemyAgent([new THREE.Vector3(0, 0, -8.2)], {
        kind: 'bodhi',
        badgeText: 'BODHI KALPAK (BOSS)',
        isBoss: true,
        hp: 360
      });
    }
  }

  private spawnEnemyAgent(
    waypoints: THREE.Vector3[],
    opts: {
      isBoss?: boolean;
      isSniper?: boolean;
      hp?: number;
      speed?: number;
      yLevel?: number;
      kind?: 'thug' | 'sniper' | 'raju' | 'dileep' | 'bodhi';
      badgeText?: string;
    } = {}
  ) {
    const kind = opts.kind || (opts.isSniper ? 'sniper' : 'thug');
    const rig = createEnemyCharacter(kind, opts.badgeText);
    const start = waypoints[0].clone();
    if (opts.yLevel !== undefined) start.y = opts.yLevel;
    rig.root.position.copy(start);

    if (opts.isBoss) {
      const aura = new THREE.Mesh(
        new THREE.RingGeometry(0.65, 0.85, 24),
        new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide })
      );
      aura.rotation.x = -Math.PI / 2;
      aura.position.y = 0.04;
      rig.root.add(aura);
    }

    const headHitbox = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 8, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    headHitbox.position.set(0, 1.72, 0);

    const bodyHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 1.35, 0.7),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    bodyHitbox.position.set(0, 0.9, 0);

    const id = `enemy_${this.enemies.length + 1}`;
    headHitbox.userData = { hitType: opts.isBoss ? 'boss_head' : 'enemy_head', enemyId: id };
    bodyHitbox.userData = { hitType: opts.isBoss ? 'boss_body' : 'enemy_body', enemyId: id };
    rig.root.add(headHitbox, bodyHitbox);

    let windupRing: THREE.Mesh | undefined;
    if (!opts.isSniper) {
      windupRing = new THREE.Mesh(
        new THREE.RingGeometry(0.6, 0.85, 20),
        new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, transparent: true, opacity: 0 })
      );
      windupRing.rotation.x = -Math.PI / 2;
      windupRing.position.y = 0.06;
      rig.root.add(windupRing);
    }

    // Subtle ground awareness vision wedge for patrolling enemies
    let visionCone: THREE.Mesh | undefined;
    if (!opts.isSniper && !opts.isBoss) {
      visionCone = new THREE.Mesh(
        new THREE.CircleGeometry(7.5, 18, Math.PI * 0.34, Math.PI * 0.32),
        new THREE.MeshBasicMaterial({
          color: 0xf97316,
          transparent: true,
          opacity: 0.12,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      );
      visionCone.rotation.x = -Math.PI / 2;
      visionCone.position.y = 0.04;
      rig.root.add(visionCone);
    }

    let laserLine: THREE.Line | undefined;
    if (opts.isSniper) {
      laserLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 1, 0)]),
        new THREE.LineBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.72 })
      );
      laserLine.visible = false;
      this.scene.add(laserLine);
    }

    this.scene.add(rig.root);
    const diff = this.getDifficulty();
    const maxHp = opts.isBoss
      ? diff.bossHp
      : opts.hp || (opts.isSniper ? diff.sniperHp : diff.thugHp);
    this.enemies.push({
      id,
      rig,
      headHitbox,
      bodyHitbox,
      hp: maxHp,
      maxHp,
      alive: true,
      isBoss: Boolean(opts.isBoss),
      isSniper: Boolean(opts.isSniper),
      alerted: false,
      awareness: 0,
      patrolWaypoints: waypoints,
      wpIdx: 0,
      speed: opts.speed || (opts.isBoss ? diff.bossSpeed : diff.enemySpeed),
      lurePos: null,
      lureTimer: 0,
      attackCooldown: Math.max(0.8, diff.attackCooldownSec * 0.55),
      windupTimer: 0,
      windupRing,
      visionCone,
      sniperLock: 0,
      laserLine,
      ragdollVel: new THREE.Vector3(),
      ragdollRot: new THREE.Vector3()
    });
  }

  // ==================== INPUT & CONTROLS ====================

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerCancel);
    this.renderer.domElement.addEventListener('contextmenu', this.onContextMenu);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onWebGLContextLost);
  }

  private onContextMenu = (e: MouseEvent) => e.preventDefault();

  private onWebGLContextLost = (e: Event) => {
    e.preventDefault();
    if (this.isDisposed) return;
    if (this.animId !== null) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
    const err = new Error('WebGL graphics context was lost by the browser or GPU driver.');
    console.error('[HUKUM 2] WebGL context lost:', err);
    this.onFatalError?.(err);
  };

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

  public setInputBlocked(blocked: boolean) {
    this.inputBlocked = blocked;
    if (blocked) {
      this.keys = { w: false, a: false, s: false, d: false };
      this.isDraggingOrbit = false;
      this.orbitPointerId = null;
      this.touchTapStart = null;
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

  private onPointerDown = (e: PointerEvent) => {
    if (this.inputBlocked) return;
    if (this.state.phase === 'INTRO_WALK') {
      this.finishIntroWalk();
      return;
    }
    if (this.state.phase !== 'PLAYING' && this.state.phase !== 'HUKUM_OVERDRIVE') return;
    soundManager.startCinematicBgm();

    if (e.button === 2) {
      this.toggleAim();
      return;
    }

    if (e.button === 0) {
      // One orbit pointer at a time: extra fingers must not hijack the camera.
      if (this.orbitPointerId !== null && this.orbitPointerId !== e.pointerId) return;
      this.orbitPointerId = e.pointerId;
      this.isDraggingOrbit = true;
      this.lastDragPos = { x: e.clientX, y: e.clientY };
      if (e.pointerType === 'touch') {
        // Touch drag = look around; a short stationary tap = attack (there is
        // no separate mobile attack button). Decide on pointerup.
        this.touchTapStart = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, timeMs: performance.now() };
        return;
      }
      if (!this.state.pointerLocked) {
        this.requestLookLock();
      }
      this.performPrimaryAttack();
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    if (this.orbitPointerId !== null && e.pointerId !== this.orbitPointerId) return;
    const tap = this.touchTapStart;
    this.isDraggingOrbit = false;
    this.orbitPointerId = null;
    this.touchTapStart = null;
    if (
      tap &&
      tap.pointerId === e.pointerId &&
      performance.now() - tap.timeMs < 300 &&
      Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 12 &&
      !this.inputBlocked &&
      (this.state.phase === 'PLAYING' || this.state.phase === 'HUKUM_OVERDRIVE')
    ) {
      this.performPrimaryAttack();
    }
  };

  private onPointerCancel = (e: PointerEvent) => {
    if (this.orbitPointerId !== null && e.pointerId !== this.orbitPointerId) return;
    this.isDraggingOrbit = false;
    this.orbitPointerId = null;
    this.touchTapStart = null;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.inputBlocked) return;
    if (this.state.phase !== 'PLAYING' && this.state.phase !== 'HUKUM_OVERDRIVE') return;
    const sens = this.state.aiming ? 0.0014 : 0.0026;
    if (this.state.pointerLocked) {
      this.cameraYaw -= e.movementX * sens;
      this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + e.movementY * sens, -0.25, 0.72);
    } else if (this.isDraggingOrbit && (this.orbitPointerId === null || e.pointerId === this.orbitPointerId)) {
      const dx = e.clientX - this.lastDragPos.x;
      const dy = e.clientY - this.lastDragPos.y;
      this.lastDragPos = { x: e.clientX, y: e.clientY };
      this.cameraYaw -= dx * sens * 1.4;
      this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + dy * sens * 1.4, -0.25, 0.72);
    }
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.inputBlocked || this.isFormElementTarget(e.target)) return;

    if (this.state.phase === 'INTRO_WALK' && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
      this.finishIntroWalk();
      return;
    }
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
        this.toggleCrouch();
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
        this.triggerCigarToss();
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

  public toggleCrouch() {
    if (this.state.phase !== 'PLAYING' && this.state.phase !== 'HUKUM_OVERDRIVE') return;
    this.state.crouching = !this.state.crouching;
    soundManager.playUiClick();
    this.notifyState(true);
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
      this.bloomPass.strength = 0.62;
      this.enemies.forEach((e) => {
        if (!e.alive) return;
        e.rig.meshes.forEach((m) => {
          const mat = m.material as THREE.MeshStandardMaterial;
          if (mat && mat.emissive) {
            mat.emissive.setHex(e.isBoss ? 0xfacc15 : 0xef4444);
            mat.emissiveIntensity = e.isBoss ? 0.95 : 0.65;
          }
        });
      });
      this.emitFloat('TIGER INSTINCT ACTIVE', 'cyan');
    } else {
      this.instinctLight.intensity = 0;
      this.bloomPass.strength = 0.34;
      this.enemies.forEach((e) => {
        e.rig.meshes.forEach((m) => {
          const mat = m.material as THREE.MeshStandardMaterial;
          if (mat && mat.emissive) {
            mat.emissive.setHex(0x000000);
            mat.emissiveIntensity = 0;
          }
        });
      });
    }
    this.notifyState(true);
  }

  public triggerParkourOrJump() {
    if (this.state.phase !== 'PLAYING' && this.state.phase !== 'HUKUM_OVERDRIVE') return;
    const pos = this.tigerRig.root.position;
    for (const p of this.worldData.platforms) {
      if (!p.climbable || p.topY <= pos.y + 0.3 || p.topY > pos.y + 3.8) continue;
      const dx = Math.max(p.minX - pos.x, 0, pos.x - p.maxX);
      const dz = Math.max(p.minZ - pos.z, 0, pos.z - p.maxZ);
      if (Math.hypot(dx, dz) < 2.3) {
        const cx = THREE.MathUtils.clamp(pos.x, p.minX + 0.6, p.maxX - 0.6);
        const cz = THREE.MathUtils.clamp(pos.z, p.minZ + 0.6, p.maxZ - 0.6);
        this.vaultArc = {
          start: pos.clone(),
          end: new THREE.Vector3(cx, p.topY, cz),
          elapsed: 0,
          duration: 0.32
        };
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

  public triggerWhistle() {
    this.triggerCigarToss();
  }

  public triggerCigarToss() {
    if (this.state.phase !== 'PLAYING' && this.state.phase !== 'HUKUM_OVERDRIVE') return;
    soundManager.playTempleBell();
    this.tigerActionMode = 'cigar_toss';
    this.tigerActionTimer = 0.38;

    const pPos = this.tigerRig.root.position.clone();
    const fwdX = -Math.sin(this.cameraYaw);
    const fwdZ = -Math.cos(this.cameraYaw);
    const landing = new THREE.Vector3(
      THREE.MathUtils.clamp(pPos.x + fwdX * 6.5, -16, 16),
      0.15,
      THREE.MathUtils.clamp(pPos.z + fwdZ * 6.5, -16, 16)
    );

    const cigarProj = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.35, 8),
      new THREE.MeshBasicMaterial({ color: 0xf97316 })
    );
    cigarProj.position.copy(pPos).add(new THREE.Vector3(0, 1.5, 0));
    this.scene.add(cigarProj);

    this.thrownCigars.push({
      mesh: cigarProj,
      start: cigarProj.position.clone(),
      end: landing,
      elapsed: 0,
      duration: 0.45
    });
  }

  private onCigarLanded(landing: THREE.Vector3) {
    this.spawnRing(landing.clone(), 0xf97316, 10);

    // Check explosive red fuel barrels nearby -> trigger blockbuster chain explosion!
    const barrel = this.worldData.barrels.find((b) => !b.exploded && b.pos.distanceTo(landing) < 3.5);
    if (barrel) {
      this.detonateBarrel(barrel);
      return;
    }

    // Otherwise lure nearest patrolling guard
    const nearest = this.enemies
      .filter((e) => e.alive && !e.alerted && e.rig.root.position.distanceTo(landing) < 14)
      .sort((a, b) => a.rig.root.position.distanceTo(landing) - b.rig.root.position.distanceTo(landing))[0];

    if (nearest) {
      nearest.lurePos = landing.clone();
      nearest.lureTimer = 6.0;
      this.emitFloat('CIGAR TOSS · GUARD LURED!', 'emerald');
    } else {
      this.emitFloat('CIGAR TOSS!', 'gold');
    }
  }

  private detonateBarrel(barrel: ExplosiveBarrel) {
    if (barrel.exploded) return;
    barrel.exploded = true;
    barrel.mesh.visible = false;
    soundManager.playExplosion();
    this.cameraShake = 0.6;
    this.advanceTutorial(2);
    const mult = this.registerComboAction();
    const pts = Math.round(350 * mult);
    this.spawnParticles(barrel.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 36, [0xf97316, 0xfacc15, 0xef4444, 0xffffff], 11);
    this.spawnRing(barrel.pos.clone().add(new THREE.Vector3(0, 0.12, 0)), 0xf97316, 16);
    this.emitFloat(mult > 1 ? `BARREL EXPLOSION! +${pts} (${mult}x)` : `BARREL EXPLOSION! +${pts}`, 'crimson');
    this.state.score += pts;

    this.enemies.forEach((e) => {
      if (e.alive && e.rig.root.position.distanceTo(barrel.pos) < 5.8) {
        this.damageEnemy(e, e.isBoss ? 120 : 200, true, 'BARREL BLAST');
      }
    });
  }

  /**
   * Act 2 stealth: violence Viji can actually see raises her suspicion.
   * Returns true when she busts Tiger (mission already failed).
   */
  private applyVijiWitnessedViolence(amount: number, label: string): boolean {
    if (!this.currentSeq.stealthViji || !this.isTigerInVijiLOS() || this.isHiddenInFoliage()) {
      return false;
    }
    this.state.vijiSuspicion = Math.min(100, this.state.vijiSuspicion + amount);
    this.emitFloat(`${label} IN FRONT OF VIJI! +${amount} SUSPICION`, 'crimson');
    if (this.state.vijiSuspicion >= 100) {
      this.failMission('Viji caught you fighting right inside Mylapore Bazaar!', true);
      return true;
    }
    return false;
  }

  public triggerContextAction() {
    if (this.state.phase !== 'PLAYING' && this.state.phase !== 'HUKUM_OVERDRIVE') return;
    const pPos = this.tigerRig.root.position;

    // 1. Check nearby Sabotage / Chain Reaction Node
    const node = this.worldData.sabotageNodes.find((n) => !n.done && n.pos.distanceTo(pPos) < 3.2);
    if (node) {
      node.done = true;
      node.beacon.visible = false;
      node.pillar.visible = false;
      node.markerSprite.visible = false;
      this.state.sabotageDone += 1;
      this.advanceTutorial(3);
      const mult = this.registerComboAction();
      const pts = Math.round(600 * mult);
      this.state.score += pts;
      this.state.hukumCharge = Math.min(100, this.state.hukumCharge + 30);

      if (node.id === 'act2_coconut') {
        soundManager.playCoconutKick();
        soundManager.playRickshawRoll();
        this.rickshawChain = { active: true, elapsed: 0, fireworksDone: false };
        this.emitFloat('COCONUT -> RICKSHAW -> FIREWORKS!', 'gold');
      } else {
        soundManager.playExplosion();
        this.spawnParticles(node.pos.clone().add(new THREE.Vector3(0, 1, 0)), 22, [0xf97316, 0xfacc15, 0xffffff], 8);
        this.spawnRing(node.pos.clone().add(new THREE.Vector3(0, 0.15, 0)), 0xf97316, 8);
        this.emitFloat(
          mult > 1 ? `${node.label.toUpperCase()} SABOTAGED! +${pts} (${mult}x)` : `${node.label.toUpperCase()} SABOTAGED! +${pts}`,
          'gold'
        );
      }

      if (!this.twistShown && this.state.sabotageDone >= this.state.sabotageTotal) {
        this.twistShown = true;
        this.progressBeatShown = true;
        this.emitValidatedDialogue('twist', 6000);
        if (this.currentSeq.id === 5 && this.worldData.escapeJetGroup) {
          this.worldData.escapeJetGroup.rotation.z = 0.08;
        }
      } else if (!this.progressBeatShown && this.state.sabotageDone >= 1) {
        // Progress dialogue is about sabotage progress: only once at least one
        // node is actually sabotaged, never on an early kill.
        this.progressBeatShown = true;
        this.emitValidatedDialogue('objectiveProgress', 5600);
      }

      this.refreshQuestGuidance();
      this.checkVictoryCondition();
      this.notifyState(true);
      return;
    }

    // 2. Check Air Machete Drop or Silent Behind-Back Takedown
    const candidate = this.findAssassinationTarget();
    if (candidate) {
      const isAir = pPos.y >= candidate.rig.root.position.y + 1.4;
      this.applyVijiWitnessedViolence(25, isAir ? 'AIR TAKEDOWN' : 'TAKEDOWN');
      this.state.assassinations += 1;
      this.advanceTutorial(2);
      this.tigerActionMode = 'slash3';
      this.tigerActionTimer = 0.36;

      if (isAir) {
        this.leapTarget = candidate.rig.root.position.clone();
        this.hitStopTimer = 0.08;
        this.cameraShake = 0.4;
        soundManager.playHeadshotCritical();
        this.damageEnemy(candidate, candidate.isBoss ? 155 : 999, true, 'AIR MACHETE DROP');
        this.spawnRing(candidate.rig.root.position.clone().add(new THREE.Vector3(0, 0.15, 0)), 0xfacc15, 7);
      } else {
        this.hitStopTimer = 0.06;
        soundManager.playSpecsClink();
        this.damageEnemy(candidate, candidate.isBoss ? 125 : 999, true, 'SILENT TAKEDOWN');
      }
      this.notifyState(true);
    }
  }

  public triggerCounterParry() {
    if (this.state.phase !== 'PLAYING' && this.state.phase !== 'HUKUM_OVERDRIVE') return;
    const pPos = this.tigerRig.root.position;
    const attacker = this.enemies.find((e) => e.alive && e.windupTimer > 0 && e.rig.root.position.distanceTo(pPos) < 3.6);
    if (attacker) {
      attacker.windupTimer = 0;
      if (attacker.windupRing) (attacker.windupRing.material as THREE.MeshBasicMaterial).opacity = 0;
      attacker.attackCooldown = 2.4;
      this.state.parries += 1;
      this.advanceTutorial(2);
      this.hitStopTimer = 0.08;
      this.cameraShake = 0.3;
      this.tigerActionMode = 'slash2';
      this.tigerActionTimer = 0.32;
      soundManager.playSpecsClink();
      soundManager.playHeadshotCritical();
      this.damageEnemy(attacker, attacker.isBoss ? 95 : 130, true, 'COUNTER PARRY');
      this.notifyState(true);
    } else {
      this.performMeleeStrike();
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
    this.hukumTimer = 5.4;
    this.specsFlipTimer = 1.15;
    this.advanceTutorial(4);
    this.state.letterboxActive = true;

    const hukumBeat = this.emitValidatedDialogue('hukum', 4500);
    this.state.cinemaBanner = {
      supertitle: '360° SPECTACLE FLIP',
      headline: 'TIGER KA HUKUM',
      quote: hukumBeat?.tanglish || 'Tiger-oda HUKUM!',
      portraitKey: hukumBeat?.portraitKey || 'tiger'
    };
    this.cameraShake = 0.45;
    this.bloomPass.strength = 0.72;
    soundManager.playSpecsShakeHit(2);
    soundManager.playSpectacleFlipBassDrop();
    this.emitFloat('360° SPECTACLE FLIP!', 'gold');

    const targets = this.enemies.filter((e) => e.alive).slice(0, 2);
    soundManager.playSniperVolley(Math.max(1, targets.length));
    targets.forEach((e) => {
      const origin = e.rig.root.position.clone().add(new THREE.Vector3(-12, 20, -10));
      const hitPt = e.rig.root.position.clone().add(new THREE.Vector3(0, 1.5, 0));
      this.spawnBeam(origin, hitPt, 0xef4444, 850);
      this.damageEnemy(e, e.isBoss ? 115 : 999, true, 'HUKUM SNIPER LOCK');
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

    this.state.allyCooldownSec = 20;
    this.state.allyReady = false;
    this.state.phase = 'CAMEO_CUTSCENE';
    this.cutsceneTimer = 1.9;
    this.state.letterboxActive = true;
    soundManager.playCameoSummon();
    this.cameraShake = 0.5;

    if (this.activeCameoAlly) {
      this.scene.remove(this.activeCameoAlly.root);
      this.activeCameoAlly = null;
    }

    const cameoBeat = this.emitValidatedDialogue('cameo', 5200);

    if (this.currentSeq.id === 4) {
      // Physical Narasimha enters Goa Villa!
      const nara = createAllyCharacter('narasimha');
      nara.root.position.set(-4.0, 0, 14.0);
      nara.root.rotation.y = Math.PI;
      this.scene.add(nara.root);
      this.activeCameoAlly = nara;
      this.activeCameoTimer = 11;
      this.state.composure = Math.min(100, this.state.composure + 30);
      this.state.cinemaBanner = {
        supertitle: 'CAMEO ENTRY // MYSURU BROTHERHOOD',
        headline: 'NARASIMHA STORMS THE VILLA',
        quote: cameoBeat?.tanglish || 'Kalpak villa innaiku saambal!',
        portraitKey: cameoBeat?.portraitKey || 'narasimha'
      };
      this.spawnRing(new THREE.Vector3(-4.0, 0.2, 6.0), 0x38bdf8, 16);
    } else {
      // Physical Mathew + Vintage Black Sedan drifts onto Dabolim Runway!
      if (this.worldData.cameoVehicleGroup) {
        this.worldData.cameoVehicleGroup.visible = true;
        this.worldData.cameoVehicleGroup.position.set(-16, 0, 5.5);
      }
      const mathew = createAllyCharacter('mathew');
      mathew.root.position.set(-4.5, 0, 5.2);
      mathew.root.rotation.y = Math.PI * 0.85;
      this.scene.add(mathew.root);
      this.activeCameoAlly = mathew;
      this.activeCameoTimer = 11;
      this.state.cinemaBanner = {
        supertitle: 'CAMEO ENTRY // KOCHI INTERCEPT',
        headline: 'MATHEW INTERCEPTS THE RUNWAY',
        quote: cameoBeat?.tanglish || 'Runway clear aakkam, Tiger!',
        portraitKey: cameoBeat?.portraitKey || 'mathew'
      };
      this.spawnRing(mathew.root.position.clone().add(new THREE.Vector3(0, 0.2, 0)), 0xf59e0b, 16);
    }

    const pPos = this.tigerRig.root.position;
    const targets = this.enemies
      .filter((e) => e.alive)
      .sort((a, b) => a.rig.root.position.distanceTo(pPos) - b.rig.root.position.distanceTo(pPos))
      .slice(0, 3);
    targets.forEach((e) => {
      this.spawnBeam(
        new THREE.Vector3(-4, 2.2, 5.5),
        e.rig.root.position.clone().add(new THREE.Vector3(0, 1.3, 0)),
        0x38bdf8,
        750
      );
      this.damageEnemy(e, e.isBoss ? 90 : 180, true, 'CAMEO STRIKE');
    });

    this.notifyState(true);
  }

  public performPrimaryAttack() {
    if (this.state.phase !== 'PLAYING' && this.state.phase !== 'HUKUM_OVERDRIVE') return;
    if (!this.state.aiming) {
      const nearby = this.enemies.find(
        (e) => e.alive && e.rig.root.position.distanceTo(this.tigerRig.root.position) < 3.1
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
    const now = performance.now();
    this.comboStep = now - this.lastSwingTime < 1100 ? (this.comboStep + 1) % 3 : 0;
    this.lastSwingTime = now;
    this.meleeCooldown = 0.36;

    const anims: CharacterAnimMode[] = ['slash1', 'slash2', 'slash3'];
    this.tigerActionMode = anims[this.comboStep];
    this.tigerActionTimer = 0.34;

    const pPos = this.tigerRig.root.position;
    const victim = this.enemies
      .filter((e) => e.alive && e.rig.root.position.distanceTo(pPos) < 3.2)
      .sort((a, b) => a.rig.root.position.distanceTo(pPos) - b.rig.root.position.distanceTo(pPos))[0];

    soundManager.playCoconutKick();
    if (victim) {
      this.applyVijiWitnessedViolence(25, 'MELEE');
      this.advanceTutorial(2);
      this.hitStopTimer = this.comboStep === 2 ? 0.065 : 0.035;
      const baseDmg = this.comboStep === 2 ? 78 : 52;
      const dmg = this.state.phase === 'HUKUM_OVERDRIVE' ? Math.round(baseDmg * 1.45) : baseDmg;
      this.damageEnemy(
        victim,
        dmg,
        this.comboStep === 2,
        this.comboStep === 2 ? 'ARUVAL FINISHER' : 'ARUVAL SLASH'
      );
    }
  }

  public fireSilencedShot() {
    if (this.state.phase !== 'PLAYING' && this.state.phase !== 'HUKUM_OVERDRIVE') return;
    this.state.shotsFired += 1;
    soundManager.playSniperShot();

    if (this.currentSeq.stealthViji && this.isTigerInVijiLOS()) {
      this.state.vijiSuspicion = Math.min(100, this.state.vijiSuspicion + 38);
      this.emitFloat('GUNFIRE IN FRONT OF VIJI!', 'crimson');
      if (this.state.vijiSuspicion >= 100) {
        this.failMission('Viji caught you firing a gun right inside Mylapore Bazaar!', true);
        return;
      }
    }

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);

    const targets: THREE.Object3D[] = [];
    this.enemies.forEach((e) => {
      if (e.alive) targets.push(e.headHitbox, e.bodyHitbox);
    });
    this.worldData.barrels.forEach((b) => {
      if (!b.exploded) targets.push(b.mesh);
    });

    const hits = raycaster.intersectObjects(targets, false);
    const muzzle = this.tigerRig.root.position.clone().add(new THREE.Vector3(0, 1.45, 0));

    if (hits.length > 0) {
      const hit = hits[0];
      this.state.shotsHit += 1;
      this.advanceTutorial(2);
      this.spawnBeam(muzzle, hit.point, 0xfacc15, 110);
      this.spawnParticles(hit.point, 10, [0xfacc15, 0xf97316, 0xffffff], 6);

      const hitBarrel = this.worldData.barrels.find((b) => !b.exploded && b.mesh === hit.object);
      if (hitBarrel) {
        this.detonateBarrel(hitBarrel);
        this.notifyState(true);
        return;
      }

      const { hitType, enemyId } = hit.object.userData;
      const enemy = this.enemies.find((e) => e.id === enemyId && e.alive);
      if (enemy) {
        const mult = this.state.phase === 'HUKUM_OVERDRIVE' ? 1.8 : 1.0;
        if (hitType === 'enemy_head' || hitType === 'boss_head') {
          this.state.headshots += 1;
          soundManager.playHeadshotCritical();
          this.damageEnemy(enemy, Math.round((enemy.isBoss ? 95 : 160) * mult), true, 'HEADSHOT CRITICAL');
        } else {
          this.damageEnemy(enemy, Math.round((this.state.aiming ? 68 : 48) * mult), false, 'HIT');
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
      if (!this.bossTauntShown && enemy.hp > 0 && this.state.bossHp <= 55) {
        this.bossTauntShown = true;
        this.emitValidatedDialogue('bossTaunt', 5200);
      }
    }

    if (enemy.hp <= 0) {
      enemy.alive = false;
      if (enemy.laserLine) {
        this.scene.remove(enemy.laserLine);
        enemy.laserLine = undefined;
      }
      if (enemy.windupRing) enemy.windupRing.visible = false;
      if (enemy.visionCone) enemy.visionCone.visible = false;

      const mult = this.registerComboAction();
      const basePts = enemy.isBoss ? 1200 : isCrit ? 350 : 200;
      const pts = Math.round(basePts * mult);
      this.state.score += pts;
      const chargeGain = Math.round((enemy.isBoss ? 40 : 26) * (1 + (mult - 1) * 0.25));
      this.state.hukumCharge = Math.min(100, this.state.hukumCharge + chargeGain);
      this.state.aliveEnemies = this.enemies.filter((e) => e.alive).length;

      const away = enemy.rig.root.position.clone().sub(this.tigerRig.root.position).setY(0).normalize();
      enemy.ragdollVel.set(away.x * 6, 4.8, away.z * 6);
      enemy.ragdollRot.set((Math.random() - 0.5) * 8, 0, (Math.random() - 0.5) * 8);

      this.spawnParticles(enemy.rig.root.position.clone().add(new THREE.Vector3(0, 1.3, 0)), 14, [0xfacc15, 0xf97316, 0xef4444], 7);
      this.emitFloat(mult > 1 ? `${label} +${pts} (${mult}x)` : `${label} +${pts}`, isCrit ? 'gold' : 'emerald');

      if (!this.progressBeatShown && this.state.sabotageDone >= 1 && this.state.sabotageDone < this.state.sabotageTotal && this.state.aliveEnemies <= this.state.totalEnemies - 1) {
        this.progressBeatShown = true;
        this.emitValidatedDialogue('objectiveProgress', 5600);
      }

      this.refreshQuestGuidance();
      this.checkVictoryCondition();
    } else {
      const mult = isCrit ? this.registerComboAction() : this.state.comboMultiplier;
      const pts = Math.round((isCrit ? 90 : 40) * mult);
      this.state.score += pts;
      this.state.hukumCharge = Math.min(100, this.state.hukumCharge + 8);
      this.emitFloat(enemy.isBoss ? `${label} (${this.state.bossHp}%)` : `${label} +${pts}`, isCrit ? 'gold' : 'cyan');
    }
  }

  private completeMission() {
    if (this.state.phase === 'VICTORY' || this.state.phase === 'BUSTED') return;
    this.state.phase = 'VICTORY';
    this.state.letterboxActive = false;
    this.state.cinemaBanner = null;
    this.advanceTutorial(4);
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    soundManager.playJailerThemeVictory();
    // Keep the end dialogue on screen long enough to read: the result modal
    // is delayed by the same 6.5s instead of covering it after ~1s.
    const endDialogueMs = 6500;
    this.emitValidatedDialogue('victory', endDialogueMs);

    const clearTimeMs = Date.now() - this.startTimeMs;
    const accuracy = this.state.shotsFired > 0 ? Math.round((this.state.shotsHit / this.state.shotsFired) * 100) : 100;
    const stars = clearTimeMs <= this.currentSeq.parTimeMs && this.state.composure >= 60 ? 3 : clearTimeMs <= this.currentSeq.parTimeMs * 1.45 ? 2 : 1;

    const endedSeqId = this.currentSeq.id;
    const tId = window.setTimeout(() => {
      if (this.state.phase === 'VICTORY' && this.currentSeq.id === endedSeqId && this.onMissionEnd) {
        this.onMissionEnd({
          actId: this.currentSeq.id,
          title: this.currentSeq.title,
          victory: true,
          score: this.state.score + Math.round(this.state.composure * 5),
          stars,
          clearTimeMs,
          headshots: this.state.headshots,
          assassinations: this.state.assassinations,
          parries: this.state.parries,
          maxCombo: this.state.maxCombo,
          accuracy
        });
      }
    }, endDialogueMs);
    this.activeTimeouts.push(tId);
    this.notifyState(true);
  }

  private failMission(reason: string, bustedByViji = false) {
    if (this.state.phase === 'VICTORY' || this.state.phase === 'BUSTED') return;
    this.state.phase = 'BUSTED';
    this.state.letterboxActive = false;
    this.state.cinemaBanner = null;
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    soundManager.playAlert();
    const endDialogueMs = 6500;
    this.emitValidatedDialogue('busted', endDialogueMs);

    const clearTimeMs = Date.now() - this.startTimeMs;
    const accuracy = this.state.shotsFired > 0 ? Math.round((this.state.shotsHit / this.state.shotsFired) * 100) : 0;

    const endedSeqId = this.currentSeq.id;
    const summary: MissionSummary = {
      actId: this.currentSeq.id,
      title: this.currentSeq.title,
      victory: false,
      bustedByViji,
      reason,
      score: this.state.score,
      stars: 0,
      clearTimeMs,
      headshots: this.state.headshots,
      assassinations: this.state.assassinations,
      parries: this.state.parries,
      maxCombo: this.state.maxCombo,
      accuracy
    };
    const tId = window.setTimeout(() => {
      if (this.state.phase === 'BUSTED' && this.currentSeq.id === endedSeqId && this.onMissionEnd) {
        this.onMissionEnd(summary);
      }
    }, endDialogueMs);
    this.activeTimeouts.push(tId);
    this.notifyState(true);
  }

  // ==================== STEALTH & RAYCAST LINE-OF-SIGHT ====================

  private hasLineOfSight(fromPos: THREE.Vector3, toPos: THREE.Vector3): boolean {
    const start = fromPos.clone().add(new THREE.Vector3(0, 1.4, 0));
    const end = toPos.clone().add(new THREE.Vector3(0, this.state.crouching ? 0.75 : 1.35, 0));
    const dist = start.distanceTo(end);
    if (dist < 0.5) return true;

    const dir = end.clone().sub(start).normalize();
    const ray = new THREE.Ray(start, dir);
    const hitPt = new THREE.Vector3();

    for (const p of this.worldData.platforms) {
      if (!p.blocksSight || p.solidHeight < 1.2) continue;
      const box = new THREE.Box3(
        new THREE.Vector3(p.minX, 0, p.minZ),
        new THREE.Vector3(p.maxX, p.topY, p.maxZ)
      );
      if (ray.intersectBox(box, hitPt)) {
        if (hitPt.distanceTo(start) < dist - 0.3) return false;
      }
    }
    return true;
  }

  private findAssassinationTarget(): EnemyAgent | null {
    const pPos = this.tigerRig.root.position;
    let best: EnemyAgent | null = null;
    let bestDist = Infinity;

    for (const e of this.enemies) {
      if (!e.alive) continue;
      const horiz = Math.hypot(e.rig.root.position.x - pPos.x, e.rig.root.position.z - pPos.z);
      const isAir = pPos.y >= e.rig.root.position.y + 1.4 && horiz < 5.8;
      const isGroundSilent = !e.alerted && horiz < 3.0 && Math.abs(pPos.y - e.rig.root.position.y) < 1.2;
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
    return this.worldData.foliage.some((f) => Math.hypot(pPos.x - f.pos.x, pPos.z - f.pos.z) <= f.radius);
  }

  private isTigerInVijiLOS(): boolean {
    if (!this.vijiGroup) return false;
    const toTiger = this.tigerRig.root.position.clone().sub(this.vijiGroup.position);
    toTiger.y = 0;
    if (toTiger.length() > 11) return false;
    const fwd = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.vijiAngle);
    return fwd.dot(toTiger.normalize()) > 0.58;
  }

  // ==================== VFX & PARTICLES ====================

  private spawnBeam(start: THREE.Vector3, end: THREE.Vector3, colorHex: number, durationMs: number) {
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([start, end]),
      new THREE.LineBasicMaterial({ color: colorHex })
    );
    this.scene.add(line);
    const tId = window.setTimeout(() => this.scene.remove(line), durationMs);
    this.activeTimeouts.push(tId);
  }

  private spawnParticles(pos: THREE.Vector3, requestedCount: number, colors: number[], speed: number) {
    const count = this.reducedMotion || this.lowGraphics ? Math.ceil(requestedCount / 2) : requestedCount;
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
        life: 0.65 + Math.random() * 0.45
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

  // ==================== MAIN UPDATE LOOP ====================

  private startLoop = () => {
    const tick = () => {
      if (this.isDisposed) return;
      try {
        const rawDelta = Math.min(this.clock.getDelta(), 0.08);
        this.update(rawDelta);
        // Low tier skips the composer (bloom) entirely.
        if (this.lowGraphics) {
          this.renderer.render(this.scene, this.camera);
        } else {
          this.composer.render();
        }
      } catch (err) {
        this.isDisposed = true;
        if (this.animId !== null) {
          cancelAnimationFrame(this.animId);
          this.animId = null;
        }
        const error = err instanceof Error ? err : new Error(String(err));
        console.error('[HUKUM 2] Fatal 3D render loop error:', error);
        if (this.onFatalError) {
          this.onFatalError(error);
          return;
        }
        throw error;
      }
      if (!this.isDisposed) {
        this.animId = requestAnimationFrame(tick);
      }
    };
    tick();
  };

  private update(rawDelta: number) {
    if (this.reducedMotion) this.hitStopTimer = 0;
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= rawDelta;
      return;
    }

    if (this.state.phase === 'INTRO_WALK') {
      this.cutsceneTimer -= rawDelta;
      this.tigerRig.root.position.z = Math.max(11.5, this.tigerRig.root.position.z - rawDelta * 1.8);
      animateHumanoid(this.tigerRig, 'swagger_walk', rawDelta);
      this.updateCamera(rawDelta);
      if (this.cutsceneTimer <= 0) {
        this.finishIntroWalk();
      }
      return;
    }

    if (this.state.phase === 'CAMEO_CUTSCENE') {
      this.cutsceneTimer -= rawDelta;
      if (this.worldData.cameoVehicleGroup && this.worldData.cameoVehicleGroup.visible) {
        this.worldData.cameoVehicleGroup.position.x = THREE.MathUtils.lerp(
          this.worldData.cameoVehicleGroup.position.x,
          -6.2,
          0.12
        );
      }
      if (this.activeCameoAlly) {
        if (this.currentSeq.id === 4) {
          this.activeCameoAlly.root.position.z = Math.max(6.2, this.activeCameoAlly.root.position.z - rawDelta * 4.5);
        }
        animateHumanoid(this.activeCameoAlly, 'swagger_walk', rawDelta);
      }
      animateHumanoid(this.tigerRig, 'idle', rawDelta);
      this.updateParticles(rawDelta);
      this.updateCamera(rawDelta);
      if (this.cutsceneTimer <= 0) {
        this.state.phase = 'PLAYING';
        this.state.letterboxActive = false;
        this.state.cinemaBanner = null;
        this.requestLookLock();
        this.notifyState(true);
      }
      return;
    }

    const isPlaying = this.state.phase === 'PLAYING' || this.state.phase === 'HUKUM_OVERDRIVE';
    const timeScale = this.state.phase === 'HUKUM_OVERDRIVE' ? 0.34 : 1.0;
    const delta = rawDelta * timeScale;

    if (this.specsFlipTimer > 0) {
      this.specsFlipTimer -= rawDelta;
    }

    if (this.state.phase === 'HUKUM_OVERDRIVE') {
      this.hukumTimer -= rawDelta;
      if (this.hukumTimer <= 2.6 && this.state.cinemaBanner) {
        this.state.cinemaBanner = null;
      }
      if (this.hukumTimer <= 0) {
        this.state.phase = 'PLAYING';
        this.state.letterboxActive = false;
        this.state.cinemaBanner = null;
        this.bloomPass.strength = 0.34;
        soundManager.setTheme(this.currentSeq.id === 4 ? 'carnival' : 'stealth');
        this.notifyState(true);
      }
    }

    if (this.activeCameoAlly) {
      this.activeCameoTimer -= rawDelta;
      animateHumanoid(this.activeCameoAlly, 'idle', rawDelta);
      if (this.activeCameoTimer <= 0) {
        this.scene.remove(this.activeCameoAlly.root);
        this.activeCameoAlly = null;
      }
    }

    if (this.rickshawChain.active) {
      this.updateRickshawChain(rawDelta);
    }

    if (isPlaying) {
      this.meleeCooldown = Math.max(0, this.meleeCooldown - rawDelta);
      if (this.state.allyCooldownSec > 0) {
        this.state.allyCooldownSec = Math.max(0, this.state.allyCooldownSec - rawDelta);
        this.state.allyReady = this.state.allyCooldownSec <= 0;
      }
      if (this.comboTimer > 0) {
        this.comboTimer = Math.max(0, this.comboTimer - rawDelta);
        this.state.comboTimerPct = Math.round((this.comboTimer / this.comboWindowSec) * 100);
        if (this.comboTimer <= 0) {
          this.resetCombo();
        }
      }
      this.regenTimer = Math.max(0, this.regenTimer - rawDelta);
      if (this.regenTimer <= 0 && this.state.composure < 100) {
        this.state.composure = Math.min(100, this.state.composure + 4 * rawDelta);
      }

      this.updateTigerMovement(rawDelta);
      this.updateEnemies(delta);
      this.updateViji(delta);
      this.updateProjectiles(delta);
      this.updateThrownCigars(rawDelta);
      this.updateContextPrompt();
      this.refreshQuestGuidance();
    } else if (this.tigerActionTimer > 0) {
      this.tigerActionTimer -= rawDelta;
      animateHumanoid(this.tigerRig, this.tigerActionMode, rawDelta);
    }

    this.worldData.sabotageNodes.forEach((n) => {
      if (!n.done) {
        n.beacon.rotation.y += rawDelta * 2.4;
        n.pillar.rotation.y += rawDelta * 0.8;
      }
    });

    if (this.rainPoints) {
      const pos = this.rainPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - rawDelta * 18;
        if (y < 0) y = 20;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }

    this.updateParticles(rawDelta);
    this.updateCamera(rawDelta);
    this.instinctLight.position.copy(this.tigerRig.root.position).add(new THREE.Vector3(0, 2.5, 0));

    if (performance.now() - this.lastNotifyTime > 120) {
      this.notifyState(false);
    }
  }

  private updateRickshawChain(delta: number) {
    this.rickshawChain.elapsed += delta;
    const rick = this.worldData.rickshawGroup;
    const fwPos = this.worldData.fireworksCartPos;
    if (!rick || !fwPos) {
      this.rickshawChain.active = false;
      return;
    }
    const prog = Math.min(1, this.rickshawChain.elapsed / 1.25);
    rick.position.lerpVectors(new THREE.Vector3(-2.5, 0, 4.5), fwPos, prog);

    this.enemies.forEach((e) => {
      if (e.alive && e.rig.root.position.distanceTo(rick.position) < 2.2) {
        this.damageEnemy(e, 250, true, 'RICKSHAW SMASH');
      }
    });

    if (prog >= 1 && !this.rickshawChain.fireworksDone) {
      this.rickshawChain.fireworksDone = true;
      this.rickshawChain.active = false;
      soundManager.playExplosion();
      this.cameraShake = 0.65;
      this.spawnParticles(fwPos.clone().add(new THREE.Vector3(0, 1.2, 0)), 44, [0xfacc15, 0xef4444, 0x38bdf8, 0x10b981], 12);
      this.spawnRing(fwPos.clone().add(new THREE.Vector3(0, 0.2, 0)), 0xfacc15, 18);
      this.enemies.forEach((e) => {
        if (e.alive && e.rig.root.position.distanceTo(fwPos) < 6.8) {
          this.damageEnemy(e, 200, true, 'DIWALI FIREWORKS');
        }
      });
    }
  }

  private updateThrownCigars(delta: number) {
    for (let i = this.thrownCigars.length - 1; i >= 0; i--) {
      const c = this.thrownCigars[i];
      c.elapsed += delta;
      const p = Math.min(1, c.elapsed / c.duration);
      c.mesh.position.lerpVectors(c.start, c.end, p);
      c.mesh.position.y += Math.sin(p * Math.PI) * 2.2;
      c.mesh.rotation.x += delta * 14;
      c.mesh.rotation.z += delta * 10;

      if (p >= 1) {
        this.scene.remove(c.mesh);
        this.thrownCigars.splice(i, 1);
        this.onCigarLanded(c.end);
      }
    }
  }

  private updateTigerMovement(delta: number) {
    const pos = this.tigerRig.root.position;

    if (this.vaultArc) {
      this.vaultArc.elapsed += delta;
      const p = Math.min(1, this.vaultArc.elapsed / this.vaultArc.duration);
      pos.lerpVectors(this.vaultArc.start, this.vaultArc.end, p);
      pos.y += Math.sin(p * Math.PI) * 0.9;
      animateHumanoid(this.tigerRig, 'vault', delta);
      if (p >= 1) {
        pos.copy(this.vaultArc.end);
        this.vaultArc = null;
      }
      return;
    }

    if (this.leapTarget) {
      pos.lerp(this.leapTarget, 0.28);
      animateHumanoid(this.tigerRig, 'slash3', delta);
      if (pos.distanceTo(this.leapTarget) < 0.6) {
        pos.copy(this.leapTarget);
        this.leapTarget = null;
      }
      return;
    }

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
      const speed = this.state.aiming ? 2.8 : this.state.crouching ? 3.5 : 6.4;
      const nextX = THREE.MathUtils.clamp(pos.x + move.x * speed * delta, -16, 16);
      const nextZ = THREE.MathUtils.clamp(pos.z + move.z * speed * delta, -16, 17);

      let blockX = false;
      let blockZ = false;
      for (const p of this.worldData.platforms) {
        if (pos.y < p.topY - 0.6) {
          if (nextX >= p.minX - 0.35 && nextX <= p.maxX + 0.35 && pos.z >= p.minZ - 0.35 && pos.z <= p.maxZ + 0.35) blockX = true;
          if (pos.x >= p.minX - 0.35 && pos.x <= p.maxX + 0.35 && nextZ >= p.minZ - 0.35 && nextZ <= p.maxZ + 0.35) blockZ = true;
        }
      }
      if (!blockX) pos.x = nextX;
      if (!blockZ) pos.z = nextZ;

      if (this.currentSeq.id === 1 && this.state.tutorialStep === 0 && (pos.z < 10.5 || Math.abs(pos.x) > 1.8)) {
        this.advanceTutorial(1);
      }

      this.tigerRig.root.rotation.y = this.state.aiming
        ? this.cameraYaw + Math.PI
        : Math.atan2(move.x, move.z);

      this.footstepTimer += delta;
      if (this.footstepTimer > (this.state.crouching ? 0.55 : 0.38)) {
        this.footstepTimer = 0;
        if (!this.state.crouching) soundManager.playFootstep();
      }
    } else if (this.state.aiming) {
      this.tigerRig.root.rotation.y = this.cameraYaw + Math.PI;
    }

    // Priority procedural animation selector
    if (this.specsFlipTimer > 0) {
      animateHumanoid(this.tigerRig, 'specs_flip', delta, 1 - this.specsFlipTimer / 1.15);
    } else if (this.tigerActionTimer > 0) {
      this.tigerActionTimer -= delta;
      animateHumanoid(this.tigerRig, this.tigerActionMode, delta, 1 - this.tigerActionTimer / 0.36);
    } else if (this.state.aiming) {
      animateHumanoid(this.tigerRig, 'aim', delta);
    } else if (this.state.crouching) {
      animateHumanoid(this.tigerRig, 'crouch', isMoving ? delta : 0);
    } else if (isMoving) {
      animateHumanoid(this.tigerRig, this.state.phase === 'HUKUM_OVERDRIVE' ? 'swagger_walk' : 'run', delta);
    } else {
      animateHumanoid(this.tigerRig, 'idle', delta);
    }

    let supportY = 0;
    for (const p of this.worldData.platforms) {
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
    const diff = this.getDifficulty();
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
      const sightRange = this.state.crouching ? 10 : 15;
      const canSee =
        !inBush &&
        horizDist < sightRange &&
        Math.abs(pPos.y - e.rig.root.position.y) < 3.6 &&
        this.hasLineOfSight(e.rig.root.position, pPos);

      if (canSee && !this.currentSeq.stealthViji) {
        e.awareness = Math.min(100, e.awareness + diff.awarenessRate * delta);
      } else if (canSee && horizDist < 7) {
        e.awareness = Math.min(100, e.awareness + diff.awarenessRate * 0.65 * delta);
      } else if (!e.alerted) {
        e.awareness = Math.max(0, e.awareness - 15 * delta);
      }
      if (e.awareness >= 100) e.alerted = true;
      maxSuspicion = Math.max(maxSuspicion, e.awareness);
      if (e.alerted) inCombat = true;

      if (e.isSniper) {
        e.rig.root.rotation.y = Math.atan2(toTiger.x, toTiger.z);
        animateHumanoid(e.rig, 'aim', delta);
        if (canSee) {
          sniperThreat = true;
          e.sniperLock += delta / diff.sniperLockSec;
          if (e.laserLine) {
            e.laserLine.visible = true;
            const attr = e.laserLine.geometry.getAttribute('position') as THREE.BufferAttribute;
            const src = e.rig.root.position.clone().add(new THREE.Vector3(0, 1.45, 0));
            const dst = pPos.clone().add(new THREE.Vector3(0, 1.15, 0));
            attr.setXYZ(0, src.x, src.y, src.z);
            attr.setXYZ(1, dst.x, dst.y, dst.z);
            attr.needsUpdate = true;
            (e.laserLine.material as THREE.LineBasicMaterial).color.setHex(e.sniperLock > 0.72 ? 0xef4444 : 0x10b981);
          }
          if (e.sniperLock >= 1) {
            e.sniperLock = 0;
            this.fireEnemyBolt(e.rig.root.position.clone().add(new THREE.Vector3(0, 1.45, 0)), diff.sniperDamage);
          }
        } else {
          e.sniperLock = Math.max(0, e.sniperLock - delta * 0.6);
          if (e.laserLine) e.laserLine.visible = false;
        }
        continue;
      }

      if (e.windupTimer > 0) {
        e.windupTimer -= delta;
        animateHumanoid(e.rig, 'windup', delta);
        if (e.windupRing) (e.windupRing.material as THREE.MeshBasicMaterial).opacity = 0.85;
        if (e.windupTimer <= 0) {
          if (e.windupRing) (e.windupRing.material as THREE.MeshBasicMaterial).opacity = 0;
          if (horizDist < 3.1) {
            const hitDmg = e.isBoss ? diff.bossDamage : diff.meleeDamage;
            this.state.composure = Math.max(0, this.state.composure - hitDmg);
            this.resetCombo();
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
        if (horizDist > 2.15) {
          e.rig.root.position.addScaledVector(dir, e.speed * 1.2 * delta);
          animateHumanoid(e.rig, 'run', delta);
        } else {
          animateHumanoid(e.rig, 'idle', delta);
          e.attackCooldown -= delta;
          if (e.attackCooldown <= 0) {
            e.attackCooldown = diff.attackCooldownSec;
            e.windupTimer = diff.windupSec;
          }
        }
      } else if (e.lureTimer > 0 && e.lurePos) {
        e.lureTimer -= delta;
        const toLure = new THREE.Vector3(e.lurePos.x - e.rig.root.position.x, 0, e.lurePos.z - e.rig.root.position.z);
        if (toLure.length() > 1.2) {
          const dir = toLure.normalize();
          e.rig.root.position.addScaledVector(dir, e.speed * 0.72 * delta);
          e.rig.root.rotation.y = Math.atan2(dir.x, dir.z);
          animateHumanoid(e.rig, 'swagger_walk', delta);
        } else {
          animateHumanoid(e.rig, 'idle', delta);
        }
      } else if (e.patrolWaypoints.length >= 2) {
        const wp = e.patrolWaypoints[e.wpIdx];
        const toWp = new THREE.Vector3(wp.x - e.rig.root.position.x, 0, wp.z - e.rig.root.position.z);
        if (toWp.length() < 0.45) {
          e.wpIdx = (e.wpIdx + 1) % e.patrolWaypoints.length;
        } else {
          const dir = toWp.normalize();
          e.rig.root.position.addScaledVector(dir, e.speed * 0.58 * delta);
          e.rig.root.rotation.y = Math.atan2(dir.x, dir.z);
          animateHumanoid(e.rig, 'swagger_walk', delta);
        }
      } else {
        animateHumanoid(e.rig, 'idle', delta);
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
        this.resetCombo();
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
      this.state.vijiSuspicion = Math.min(100, this.state.vijiSuspicion + 9 * delta);
      if (this.state.vijiSuspicion >= 100) {
        this.failMission('Viji spotted you sneaking in Mylapore Market and blew your family cover!', true);
        return;
      }
    } else {
      this.state.vijiSuspicion = Math.max(0, this.state.vijiSuspicion - 10 * delta);
    }
    const c = this.state.vijiSuspicion > 55 ? 0xef4444 : 0xfacc15;
    (this.vijiCone.material as THREE.MeshBasicMaterial).color.setHex(c);
  }

  private updateContextPrompt() {
    const pPos = this.tigerRig.root.position;

    const parryTarget = this.enemies.find((e) => e.alive && e.windupTimer > 0 && e.rig.root.position.distanceTo(pPos) < 3.6);
    if (parryTarget) {
      this.state.contextAction = { key: 'F', label: 'COUNTER PARRY!', tone: 'crimson' };
      return;
    }

    const victim = this.findAssassinationTarget();
    if (victim) {
      const isAir = pPos.y >= victim.rig.root.position.y + 1.4;
      this.state.contextAction = {
        key: 'E',
        label: isAir ? 'AIR MACHETE DROP' : 'SILENT TAKEDOWN',
        tone: 'gold'
      };
      return;
    }

    const sab = this.worldData.sabotageNodes.find((n) => !n.done && n.pos.distanceTo(pPos) < 3.0);
    if (sab) {
      this.state.contextAction = { key: 'E', label: `SABOTAGE ${sab.label.toUpperCase()}`, tone: 'gold' };
      return;
    }

    for (const p of this.worldData.platforms) {
      if (!p.climbable || p.topY <= pPos.y + 0.3 || p.topY > pPos.y + 3.8) continue;
      const dx = Math.max(p.minX - pPos.x, 0, pPos.x - p.maxX);
      const dz = Math.max(p.minZ - pPos.z, 0, pPos.z - p.maxZ);
      if (Math.hypot(dx, dz) < 2.3) {
        this.state.contextAction = { key: 'SPACE', label: 'PARKOUR VAULT', tone: 'cyan' };
        return;
      }
    }

    this.state.contextAction = null;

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
    const pPos = this.tigerRig.root.position;

    // Dramatic CinemaScope Intro Walk / Spectacle Flip / Cameo Cutscene angles!
    if (this.state.phase === 'INTRO_WALK') {
      const desired = new THREE.Vector3(pPos.x + 2.5, pPos.y + 1.5, pPos.z - 4.4);
      this.camera.position.lerp(desired, 0.12);
      this.camera.lookAt(pPos.x, pPos.y + 1.45, pPos.z);
      return;
    }

    if (this.state.phase === 'CAMEO_CUTSCENE' && this.activeCameoAlly) {
      const aPos = this.activeCameoAlly.root.position;
      const desired = new THREE.Vector3(aPos.x + 3.2, aPos.y + 1.8, aPos.z - 4.2);
      this.camera.position.lerp(desired, 0.14);
      this.camera.lookAt(aPos.x, aPos.y + 1.4, aPos.z);
      return;
    }

    if (this.specsFlipTimer > 0.25) {
      const yaw = this.tigerRig.root.rotation.y;
      const closeCam = new THREE.Vector3(
        pPos.x + Math.sin(yaw) * 2.2 + 0.6,
        pPos.y + 1.75,
        pPos.z + Math.cos(yaw) * 2.2
      );
      this.camera.position.lerp(closeCam, 0.22);
      this.camera.lookAt(pPos.x, pPos.y + 1.68, pPos.z);
      return;
    }

    const targetFov = this.state.aiming ? 34 : this.state.phase === 'HUKUM_OVERDRIVE' && !this.reducedMotion ? 66 : 58;
    if (Math.abs(this.camera.fov - targetFov) > 0.2) {
      this.camera.fov += (targetFov - this.camera.fov) * 0.18;
      this.camera.updateProjectionMatrix();
    }

    const dist = this.state.aiming ? 2.4 : 6.2;
    const shoulder = this.state.aiming ? 0.72 : 0.4;
    const headHeight = this.state.crouching ? 1.0 : 1.5;

    const fwdX = -Math.sin(this.cameraYaw);
    const fwdZ = -Math.cos(this.cameraYaw);
    const rightX = Math.cos(this.cameraYaw);
    const rightZ = -Math.sin(this.cameraYaw);

    const horizDist = Math.cos(this.cameraPitch) * dist;
    const vertDist = Math.sin(this.cameraPitch) * dist;

    const desiredPos = new THREE.Vector3(
      pPos.x - fwdX * horizDist + rightX * shoulder,
      pPos.y + headHeight + vertDist,
      pPos.z - fwdZ * horizDist + rightZ * shoulder
    );

    if (this.cameraShake > 0 && !this.reducedMotion) {
      desiredPos.x += (Math.random() - 0.5) * this.cameraShake;
      desiredPos.y += (Math.random() - 0.5) * this.cameraShake;
    }

    this.camera.position.lerp(desiredPos, 0.24);
    const lookTarget = new THREE.Vector3(
      pPos.x + fwdX * 12 + rightX * shoulder * 0.4,
      pPos.y + headHeight - Math.sin(this.cameraPitch) * 3.5,
      pPos.z + fwdZ * 12 + rightZ * shoulder * 0.4
    );
    this.camera.lookAt(lookTarget);
  }

  private buildRadarSnapshot(): RadarSnapshot {
    return {
      playerX: this.tigerRig.root.position.x,
      playerZ: this.tigerRig.root.position.z,
      playerYaw: this.cameraYaw,
      viji: this.vijiGroup
        ? { x: this.vijiGroup.position.x, z: this.vijiGroup.position.z, angle: this.vijiAngle }
        : undefined,
      enemies: this.enemies
        .filter((e) => e.alive)
        .map((e) => ({
          x: e.rig.root.position.x,
          z: e.rig.root.position.z,
          isBoss: e.isBoss,
          isSniper: e.isSniper,
          alerted: e.alerted
        })),
      objectives: this.worldData.sabotageNodes
        .filter((n) => !n.done)
        .map((n) => ({ x: n.pos.x, z: n.pos.z })),
      barrels: this.worldData.barrels
        .filter((b) => !b.exploded)
        .map((b) => ({ x: b.pos.x, z: b.pos.z }))
    };
  }

  private notifyState(force: boolean) {
    const now = performance.now();
    if (!force && now - this.lastNotifyTime < 95) return;
    this.lastNotifyTime = now;
    this.state.radar = this.buildRadarSnapshot();
    if (this.onStateUpdate) {
      this.onStateUpdate({ ...this.state });
    }
  }

  public destroy() {
    this.isDisposed = true;
    if (this.animId !== null) cancelAnimationFrame(this.animId);
    this.activeTimeouts.forEach((id) => window.clearTimeout(id));
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerCancel);
    this.reducedMotionQuery?.removeEventListener?.('change', this.onReducedMotionChange);
    this.renderer.domElement.removeEventListener('contextmenu', this.onContextMenu);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onWebGLContextLost);
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
