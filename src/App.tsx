import React, { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { JAILER_SEQUENCES, DialogueBeat } from './data/campaignData';
import { JailerCreedEngine3D, CreedEngineState, MissionSummary } from './game/three/JailerCreedEngine3D';
import { SniperScopeOverlay } from './components/SniperScopeOverlay';
import { MissionBriefingModal } from './components/MissionBriefingModal';
import { GameHUD } from './components/GameHUD';
import { CampaignResultModal } from './components/CampaignResultModal';
import { CampaignSelectModal } from './components/CampaignSelectModal';
import { AudioSettingsModal } from './components/AudioSettingsModal';
import { MobileTouchControls } from './components/MobileTouchControls';
import { CinemaOverlay } from './components/CinemaOverlay';
import { GoogleAuthModal } from './components/GoogleAuthModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { GameErrorFallback } from './components/GameErrorFallback';
import { ApiClient, UserProfile, LevelProgress } from './api/client';
import { detectWebGLSupport, isWebGLError } from './utils/webglSupport';
import {
  OperativeDossier,
  loadDossier,
  recordActCompletion,
  setLastPlayedAct,
  hydrateDossierFromServer,
  resetDossier
} from './utils/dossierStorage';

interface FatalBootError {
  kind: 'webgl' | 'runtime';
  detail: string;
}

const INITIAL_ENGINE_STATE: CreedEngineState = {
  seqId: 1,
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
  aliveEnemies: 5,
  totalEnemies: 5,
  sabotageDone: 0,
  sabotageTotal: 1,
  bossHp: 0,
  comboCount: 0,
  comboMultiplier: 1,
  comboTimerPct: 0,
  maxCombo: 0,
  activeObjectiveText: 'Sabotage Syndicate Radio Crate [E]',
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

export const App: React.FC = () => {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<JailerCreedEngine3D | null>(null);
  const floatIdRef = useRef(1);

  const [fatalError, setFatalError] = useState<FatalBootError | null>(() => {
    const webgl = detectWebGLSupport();
    return webgl.supported
      ? null
      : {
          kind: 'webgl',
          detail: webgl.reason || 'WebGL is disabled or unsupported in this browser.'
        };
  });
  const [retryAttempt, setRetryAttempt] = useState(0);

  const [dossier, setDossier] = useState<OperativeDossier>(() => loadDossier());
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(true);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [gameState, setGameState] = useState<CreedEngineState>(INITIAL_ENGINE_STATE);
  const [dialogue, setDialogue] = useState<DialogueBeat | null>(null);
  const [floatingEvents, setFloatingEvents] = useState<{ id: number; text: string; tone: string }[]>([]);
  const [missionSummary, setMissionSummary] = useState<MissionSummary | null>(null);
  const [showActSelect, setShowActSelect] = useState(false);
  const [showAudioSettings, setShowAudioSettings] = useState(false);
  const [showTitleCard, setShowTitleCard] = useState(false);

  const currentSeq = JAILER_SEQUENCES.find((s) => s.id === gameState.seqId) || JAILER_SEQUENCES[0];

  useEffect(() => {
    engineRef.current?.setInputBlocked(
      !profile || showAuthModal || showLeaderboard || showActSelect || showAudioSettings || showTitleCard
    );
  }, [profile, showAuthModal, showLeaderboard, showActSelect, showAudioSettings, showTitleCard]);

  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}api/analytics/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        app: 'hukum2',
        eventType: 'page_view',
        path: '/hukum2/',
        referrer: document.referrer || null
      })
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (fatalError) return;

    const host = canvasHostRef.current;
    if (!host) return;

    let engine: JailerCreedEngine3D;
    try {
      engine = new JailerCreedEngine3D(host);
    } catch (err) {
      const detail =
        err instanceof Error
          ? `${err.name ? `${err.name}: ` : ''}${err.message || 'Failed to initialize 3D WebGL engine.'}`
          : String(err || 'Failed to initialize 3D WebGL engine.');
      console.error('[HUKUM 2] 3D engine initialization failed:', err);
      setFatalError({
        kind: isWebGLError(err) ? 'webgl' : 'runtime',
        detail
      });
      return;
    }

    engine.setInputBlocked(true);
    engineRef.current = engine;

    let cancelled = false;
    let dialogueTimer: number | null = null;

    engine.onFatalError = (err) => {
      if (cancelled) return;
      const detail = `${err.name ? `${err.name}: ` : ''}${err.message || 'WebGL rendering failure.'}`;
      setFatalError({
        kind: isWebGLError(err) ? 'webgl' : 'runtime',
        detail
      });
    };

    engine.onStateUpdate = (nextState) => {
      setGameState(nextState);
    };

    engine.onDialogueBeat = (beat, durationMs = 5500) => {
      setDialogue(beat);
      if (dialogueTimer) window.clearTimeout(dialogueTimer);
      dialogueTimer = window.setTimeout(() => {
        setDialogue(null);
      }, durationMs);
    };

    engine.onFloatingEvent = (text, tone = 'gold') => {
      const id = floatIdRef.current++;
      setFloatingEvents((prev) => [...prev.slice(-3), { id, text, tone }]);
      window.setTimeout(() => {
        setFloatingEvents((prev) => prev.filter((item) => item.id !== id));
      }, 1700);
    };

    engine.onMissionEnd = (summary) => {
      setMissionSummary(summary);
      if (summary.victory) {
        confetti({
          particleCount: 110,
          spread: 85,
          origin: { y: 0.58 },
          colors: ['#facc15', '#ef4444', '#38bdf8', '#ffffff']
        });
        const updated = recordActCompletion(
          summary.actId,
          summary.score,
          summary.stars,
          summary.clearTimeMs,
          summary.headshots
        );
        setDossier(updated);

        if (ApiClient.getToken()) {
          ApiClient.saveLevelProgress({
            levelNumber: summary.actId,
            auraScore: summary.score,
            starsEarned: summary.stars,
            clearTimeMs: summary.clearTimeMs,
            spectacleFlipsUsed: summary.assassinations + summary.parries,
            cameosUsed: []
          })
            .then((res) => {
              if (cancelled || !res?.profile) return;
              setProfile(res.profile);
              setDossier(hydrateDossierFromServer(res.profile, res.progress || []));
            })
            .catch(() => {});
        }
      }
    };

    const verifySession = async () => {
      const token = ApiClient.getToken();
      if (!token) {
        engine.loadSequence(1, false);
        setProfile(null);
        setShowAuthModal(true);
        setAuthChecked(true);
        return;
      }

      try {
        const data = await ApiClient.getProfile();
        if (cancelled) return;
        const hydrated = hydrateDossierFromServer(data.profile, data.progress);
        setProfile(data.profile);
        setDossier(hydrated);
        const startSeqId = Math.max(
          1,
          Math.min(JAILER_SEQUENCES.length, data.profile.last_played_level || hydrated.lastPlayedAct || 1)
        );
        engine.loadSequence(startSeqId, false);
        engine.setInputBlocked(false);
        setShowAuthModal(false);
      } catch {
        if (cancelled) return;
        ApiClient.clearToken();
        setProfile(null);
        setShowAuthModal(true);
        engine.loadSequence(1, false);
      } finally {
        if (!cancelled) setAuthChecked(true);
      }
    };

    verifySession();

    return () => {
      cancelled = true;
      if (dialogueTimer) window.clearTimeout(dialogueTimer);
      engine.destroy();
      engineRef.current = null;
    };
  }, [fatalError, retryAttempt]);

  const handleRetryFatalError = () => {
    const webgl = detectWebGLSupport();
    setRetryAttempt((n) => n + 1);
    if (!webgl.supported) {
      setFatalError({
        kind: 'webgl',
        detail: webgl.reason || 'WebGL is disabled or unsupported in this browser.'
      });
      return;
    }
    setFatalError(null);
  };

  const handleLoginSuccess = (nextProfile: UserProfile, nextProgress: LevelProgress[] = []) => {
    const hydrated = hydrateDossierFromServer(nextProfile, nextProgress);
    setProfile(nextProfile);
    setDossier(hydrated);
    const startSeqId = Math.max(
      1,
      Math.min(JAILER_SEQUENCES.length, nextProfile.last_played_level || hydrated.lastPlayedAct || 1)
    );
    setMissionSummary(null);
    setDialogue(null);
    engineRef.current?.loadSequence(startSeqId, false);
    setShowAuthModal(false);
    engineRef.current?.setInputBlocked(false);
  };

  const handleSignOut = () => {
    ApiClient.clearToken();
    setProfile(null);
    setDossier(resetDossier());
    setMissionSummary(null);
    setDialogue(null);
    engineRef.current?.setInputBlocked(true);
    engineRef.current?.loadSequence(1, false);
    setShowAuthModal(true);
  };

  const handleSelectSequence = (seqId: number) => {
    setMissionSummary(null);
    setDialogue(null);
    const updated = setLastPlayedAct(seqId);
    setDossier(updated);
    if (profile) {
      ApiClient.setActiveLevel(seqId).catch(() => {});
    }
    engineRef.current?.loadSequence(seqId, false);
  };

  const handleDeploy = () => {
    if (!profile) {
      setShowAuthModal(true);
      return;
    }
    setMissionSummary(null);
    if (gameState.seqId === 1) {
      setShowTitleCard(true);
      window.setTimeout(() => {
        setShowTitleCard(false);
        engineRef.current?.setInputBlocked(false);
        engineRef.current?.startMission();
      }, 2600);
    } else {
      engineRef.current?.setInputBlocked(false);
      engineRef.current?.startMission();
    }
  };

  const handleRestart = () => {
    if (!profile) {
      setShowAuthModal(true);
      return;
    }
    setMissionSummary(null);
    setDialogue(null);
    engineRef.current?.loadSequence(gameState.seqId, true);
  };

  const handleNextSequence = () => {
    const nextId = gameState.seqId < JAILER_SEQUENCES.length ? gameState.seqId + 1 : 1;
    handleSelectSequence(nextId);
  };

  if (fatalError) {
    return (
      <GameErrorFallback
        kind={fatalError.kind}
        detail={fatalError.detail}
        retryCount={retryAttempt}
        onRetry={handleRetryFatalError}
      />
    );
  }

  return (
    <div className="relative w-screen h-screen bg-slate-950 overflow-hidden font-sans select-none">
      <div ref={canvasHostRef} className="w-full h-full cursor-crosshair" />

      <SniperScopeOverlay state={gameState} />

      <CinemaOverlay
        letterboxActive={gameState.letterboxActive}
        banner={gameState.cinemaBanner}
        showTitleCard={showTitleCard}
        onSkipTitleCard={() => {
          setShowTitleCard(false);
          engineRef.current?.setInputBlocked(false);
          engineRef.current?.startMission();
        }}
      />

      <GameHUD
        sequence={currentSeq}
        state={gameState}
        profile={profile}
        dialogue={dialogue}
        floatingEvents={floatingEvents}
        onDismissDialogue={() => setDialogue(null)}
        onToggleAim={() => engineRef.current?.toggleAim()}
        onPrimaryAttack={() => engineRef.current?.performPrimaryAttack()}
        onContextAction={() => engineRef.current?.triggerContextAction()}
        onToggleInstinct={() => engineRef.current?.toggleTigerInstinct()}
        onWhistle={() => engineRef.current?.triggerCigarToss()}
        onTriggerHukum={() => engineRef.current?.triggerHukumOverdrive()}
        onSummonAlly={() => engineRef.current?.summonAllyCameo()}
        onOpenSequences={() => setShowActSelect(true)}
        onOpenLeaderboard={() => setShowLeaderboard(true)}
        onOpenAuth={() => setShowAuthModal(true)}
        onOpenAudio={() => setShowAudioSettings(true)}
        onRestart={handleRestart}
      />

      {gameState.phase !== 'BRIEFING' && gameState.phase !== 'INTRO_WALK' && profile && !showAuthModal && (
        <MobileTouchControls
          onMoveVector={(dx, dz) => engineRef.current?.setTouchMoveVector(dx, dz)}
          onTriggerTrap={() => engineRef.current?.triggerContextAction()}
          onDistract={() => engineRef.current?.triggerCigarToss()}
          onParkour={() => engineRef.current?.triggerParkourOrJump()}
          onCrouch={() => engineRef.current?.toggleCrouch()}
          onParry={() => engineRef.current?.triggerCounterParry()}
        />
      )}

      {gameState.phase === 'BRIEFING' && authChecked && profile && !showAuthModal && (
        <MissionBriefingModal
          sequence={currentSeq}
          onDeploy={handleDeploy}
          onSelectSequence={() => setShowActSelect(true)}
        />
      )}

      {missionSummary && (
        <CampaignResultModal
          summary={missionSummary}
          hasNextAct={gameState.seqId < JAILER_SEQUENCES.length}
          onReplay={handleRestart}
          onNextAct={handleNextSequence}
          onOpenActs={() => {
            setMissionSummary(null);
            setShowActSelect(true);
          }}
        />
      )}

      <CampaignSelectModal
        isOpen={showActSelect}
        onClose={() => setShowActSelect(false)}
        currentActId={gameState.seqId}
        dossier={dossier}
        onSelectAct={handleSelectSequence}
      />

      <AudioSettingsModal
        isOpen={showAudioSettings}
        onClose={() => setShowAudioSettings(false)}
      />

      <LeaderboardModal
        isOpen={showLeaderboard}
        onClose={() => setShowLeaderboard(false)}
      />

      <GoogleAuthModal
        isOpen={authChecked && (!profile || showAuthModal)}
        onClose={() => {
          if (profile) setShowAuthModal(false);
        }}
        profile={profile}
        onLoginSuccess={handleLoginSuccess}
        onSignOut={handleSignOut}
      />
    </div>
  );
};

export default App;
