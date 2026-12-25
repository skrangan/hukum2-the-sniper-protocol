import React, { useState } from 'react';
import {
  Crosshair,
  Flame,
  Bell,
  Zap,
  Shield,
  Sliders,
  Map,
  RotateCcw,
  ArrowLeft,
  Volume2,
  Eye,
  Compass,
  Trophy,
  ShieldCheck,
  Target,
  CheckCircle2,
  Circle,
  X
} from 'lucide-react';
import { CreedEngineState } from '../game/three/JailerCreedEngine3D';
import { SequenceConfig, DialogueBeat } from '../data/campaignData';
import { UserProfile } from '../api/client';
import { CharacterPortrait } from './CharacterPortrait';
import type { DialogueLanguage } from '../App';

interface GameHUDProps {
  sequence: SequenceConfig;
  state: CreedEngineState;
  profile: UserProfile | null;
  dialogue: DialogueBeat | null;
  dialogueHistory?: DialogueBeat[];
  dialogueLanguage?: DialogueLanguage;
  onCycleDialogueLanguage?: () => void;
  floatingEvents: { id: number; text: string; tone: string }[];
  onDismissDialogue: () => void;
  onToggleAim: () => void;
  onPrimaryAttack: () => void;
  onContextAction: () => void;
  onToggleInstinct: () => void;
  onWhistle: () => void;
  onTriggerHukum: () => void;
  onSummonAlly: () => void;
  onOpenSequences: () => void;
  onOpenLeaderboard: () => void;
  onOpenAuth: () => void;
  onOpenAudio: () => void;
  onRestart: () => void;
}

const ONBOARDING_STEPS = [
  'Move with WASD & drag/click to orbit camera',
  'Strike [Click], Aim [R-Click], or toss Cigar [Q] at fuel barrels',
  'Follow gold beacon & sabotage Radio Crate [E] on north deck',
  'Trigger 360° HUKUM [R] at 100% & defeat Captain Raju'
];

export const GameHUD: React.FC<GameHUDProps> = ({
  sequence,
  state,
  profile,
  dialogue,
  dialogueHistory = [],
  dialogueLanguage = 'both',
  onCycleDialogueLanguage,
  floatingEvents,
  onDismissDialogue,
  onToggleAim,
  onPrimaryAttack,
  onContextAction,
  onToggleInstinct,
  onWhistle,
  onTriggerHukum,
  onSummonAlly,
  onOpenSequences,
  onOpenLeaderboard,
  onOpenAuth,
  onOpenAudio,
  onRestart
}) => {
  const [tutorialDismissed, setTutorialDismissed] = useState(false);
  const [showDialogueHistory, setShowDialogueHistory] = useState(false);
  const hukumReady = state.hukumCharge >= 100;
  const showOnboarding =
    sequence.id === 1 &&
    !tutorialDismissed &&
    state.tutorialStep < ONBOARDING_STEPS.length &&
    (state.phase === 'PLAYING' || state.phase === 'HUKUM_OVERDRIVE');

  return (
    <>
      {/* Top Bar */}
      <header className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-3 sm:px-5 py-2.5 bg-slate-950/88 backdrop-blur-xl border-b border-amber-500/25">
        <div className="flex items-center gap-3 min-w-0">
          <a
            href="/"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-stone-200 transition shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">kash.sh</span>
          </a>

          <div className="flex items-center gap-2 min-w-0">
            <CharacterPortrait
              portraitKey="tiger"
              className="w-8 h-8 rounded-lg border border-amber-400/50 hidden sm:block"
            />
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-black tracking-wider text-amber-400 uppercase font-display truncate">
                HUKUM 2 <span className="text-white">· JAILER 2</span>
              </div>
              <div className="text-xs font-mono text-stone-400 truncate">
                {sequence.seqLabel}: {sequence.title}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenSequences}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-700 text-xs font-bold text-amber-300 transition"
          >
            <Map className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Acts (1–5)</span>
          </button>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            data-testid="hud-leaderboard-btn"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-700 text-xs font-bold text-stone-200 transition"
            title="Global Leaderboard"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden lg:inline">Standings</span>
          </button>

          <button
            type="button"
            onClick={onOpenAudio}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-700 text-xs font-bold text-stone-200 transition"
          >
            <Sliders className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden md:inline">Audio</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-700 text-xs font-bold text-stone-200 transition"
            title="Restart Act"
            aria-label="Restart Act"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onOpenAuth}
            data-testid="hud-profile-btn"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-500/40 text-xs font-bold text-emerald-300 transition max-w-[140px]"
            title="Operative Dossier & Sign Out"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">{profile ? profile.display_name : 'Sign In'}</span>
          </button>
        </div>
      </header>

      {/* Top-Left Telemetry, Active Quest & Combo State */}
      <div className="pointer-events-none absolute top-16 left-3 sm:left-5 z-20 w-72 sm:w-80 max-w-[calc(100vw-1.5rem)] space-y-2">
        <div className="bg-slate-950/88 backdrop-blur-xl border border-white/10 rounded-2xl p-3 shadow-xl space-y-2">
          <div className="flex items-center justify-between">
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-mono font-bold uppercase border ${
                state.stealthState === 'HIDDEN'
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
                  : state.stealthState === 'COMBAT'
                  ? 'bg-red-500/25 text-red-300 border-red-400/60'
                  : state.stealthState === 'SUSPICIOUS'
                  ? 'bg-amber-500/20 text-amber-300 border-amber-400/50'
                  : 'bg-white/10 text-stone-300 border-white/15'
              }`}
            >
              {state.stealthState === 'HIDDEN'
                ? 'HIDDEN IN FOLIAGE'
                : state.onRooftop
                ? `${state.stealthState} · ROOFTOP`
                : state.stealthState}
            </span>
            <span className="text-xs font-mono font-bold text-amber-400">{state.score.toLocaleString()} PTS</span>
          </div>

          {/* Live Active Objective Guidance */}
          <div
            data-testid="hud-active-objective"
            className="px-2.5 py-1.5 rounded-xl bg-amber-500/12 border border-amber-400/35 flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <Target className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="text-xs font-mono font-bold text-amber-100 truncate">
                {state.activeObjectiveText}
              </span>
            </div>
            {state.objectiveDistanceM !== null && state.objectiveDistanceM > 0 && (
              <span className="text-xs font-mono font-black text-amber-300 shrink-0">
                {state.objectiveDistanceM}m
              </span>
            )}
          </div>

          {/* Composure / HP */}
          <div>
            <div className="flex justify-between text-xs font-mono uppercase mb-0.5">
              <span className="text-stone-300 font-bold">Composure / HP</span>
              <span className={state.composure < 35 ? 'text-red-400 font-bold' : 'text-emerald-400 font-bold'}>
                {Math.round(state.composure)}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-stone-900 overflow-hidden">
              <div
                className={`h-full transition-all duration-200 ${
                  state.composure < 35 ? 'bg-red-500' : 'bg-gradient-to-r from-emerald-500 to-teal-400'
                }`}
                style={{ width: `${state.composure}%` }}
              />
            </div>
          </div>

          {/* HUKUM Overdrive Bar */}
          <div>
            <div className="flex justify-between text-xs font-mono uppercase mb-0.5">
              <span className="text-amber-300 font-bold flex items-center gap-1">
                <Flame className="w-3 h-3" /> HUKUM Overdrive [R]
              </span>
              <span className={hukumReady ? 'text-amber-300 font-black animate-pulse' : 'text-stone-400'}>
                {state.phase === 'HUKUM_OVERDRIVE' ? 'ACTIVE 0.35X' : hukumReady ? 'READY [R]' : `${Math.floor(state.hukumCharge)}%`}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-stone-900 overflow-hidden">
              <div
                className={`h-full transition-all duration-200 ${
                  hukumReady ? 'bg-gradient-to-r from-amber-400 to-orange-500' : 'bg-amber-600'
                }`}
                style={{ width: `${Math.min(100, state.hukumCharge)}%` }}
              />
            </div>
          </div>

          {/* Live Aura Combo Streak */}
          {state.comboCount > 0 && (
            <div className="pt-1 border-t border-white/10">
              <div className="flex items-center justify-between text-xs font-mono font-black uppercase mb-0.5">
                <span className="text-orange-300">AURA COMBO · {state.comboCount} HIT</span>
                <span className="text-amber-300">{state.comboMultiplier}x PTS</span>
              </div>
              <div className="h-1 rounded-full bg-stone-900 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 via-orange-400 to-red-500 transition-all duration-100"
                  style={{ width: `${state.comboTimerPct}%` }}
                />
              </div>
            </div>
          )}

          {/* Objectives Summary */}
          <div className="flex items-center justify-between text-xs font-mono text-stone-300 pt-1 border-t border-white/10">
            <span>Hostiles: <strong className="text-white">{state.aliveEnemies}</strong></span>
            <span>Sabotage: <strong className="text-amber-300">{state.sabotageDone}/{state.sabotageTotal}</strong></span>
            <span>Takedowns: <strong className="text-cyan-300">{state.assassinations}</strong></span>
          </div>

          {/* Boss HP Bar */}
          {state.bossName && (
            <div className="pt-1 border-t border-white/10">
              <div className="flex justify-between text-xs font-mono uppercase mb-0.5">
                <span className="text-red-400 font-bold">{state.bossName}</span>
                <span className="text-white font-bold">{state.bossHp}%</span>
              </div>
              <div className="h-2 rounded-full bg-stone-900 overflow-hidden border border-red-500/30">
                <div
                  className="h-full bg-gradient-to-r from-red-600 to-orange-400 transition-all duration-200"
                  style={{ width: `${state.bossHp}%` }}
                />
              </div>
            </div>
          )}

          {/* Act 2 Viji Suspicion */}
          {sequence.stealthViji && (
            <div>
              <div className="flex justify-between text-xs font-mono uppercase mb-0.5">
                <span className="text-rose-300 font-bold flex items-center gap-1">
                  <Eye className="w-3 h-3" /> Viji Suspicion
                </span>
                <span className="text-rose-300">{Math.round(state.vijiSuspicion)}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-stone-900 overflow-hidden">
                <div className="h-full bg-rose-500 transition-all" style={{ width: `${state.vijiSuspicion}%` }} />
              </div>
            </div>
          )}
        </div>

        {/* Camera Lock Tip */}
        {state.phase === 'PLAYING' && !state.pointerLocked && (
          <div className="px-3 py-1 rounded-xl bg-black/70 border border-white/10 text-xs font-mono text-stone-300">
            Click arena or drag mouse to orbit camera · ESC to free cursor
          </div>
        )}
      </div>

      {/* Act 1 Interactive Onboarding Checklist (Bottom-Left, above Touch Pad pill) */}
      {showOnboarding && (
        <aside
          aria-label="Act 1 tactical training"
          className="fixed bottom-20 sm:bottom-16 left-3 sm:left-5 z-25 w-64 sm:w-72 rounded-2xl bg-slate-950/90 backdrop-blur-xl border border-amber-500/35 p-3 shadow-2xl hidden sm:block"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-mono font-black uppercase tracking-widest text-amber-400">
              ACT 01 // FIELD ONBOARDING
            </span>
            <button
              type="button"
              onClick={() => setTutorialDismissed(true)}
              aria-label="Dismiss onboarding checklist"
              className="p-0.5 rounded text-stone-400 hover:text-white transition"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <ol className="space-y-1.5 text-xs leading-snug">
            {ONBOARDING_STEPS.map((label, idx) => {
              const done = state.tutorialStep > idx;
              const current = state.tutorialStep === idx;
              return (
                <li
                  key={label}
                  className={`flex items-start gap-1.5 ${
                    done ? 'text-emerald-300/80 line-through' : current ? 'text-amber-100 font-semibold' : 'text-stone-400'
                  }`}
                >
                  {done ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${current ? 'text-amber-400' : 'text-stone-600'}`} />
                  )}
                  <span>{label}</span>
                </li>
              );
            })}
          </ol>
        </aside>
      )}

      {/* Dynamic Context Action Prompt */}
      {state.contextAction && (
        <div className={`fixed left-1/2 -translate-x-1/2 z-30 ${dialogue ? 'bottom-72 sm:bottom-40' : 'bottom-40 sm:bottom-28'}`}>
          <button
            type="button"
            onClick={onContextAction}
            className={`px-4 py-2 rounded-full font-mono text-xs sm:text-sm font-black tracking-wider border-2 shadow-2xl animate-bounce ${
              state.contextAction.tone === 'crimson'
                ? 'bg-red-600 border-red-300 text-white'
                : state.contextAction.tone === 'cyan'
                ? 'bg-cyan-500 border-cyan-200 text-slate-950'
                : 'bg-amber-400 border-amber-200 text-slate-950'
            }`}
          >
            [{state.contextAction.key}] {state.contextAction.label}
          </button>
        </div>
      )}

      {/* Floating Hit / Kill Feed */}
      <div className="pointer-events-none fixed top-20 right-36 z-30 flex flex-col items-end space-y-1.5">
        {floatingEvents.map((ev) => (
          <div
            key={ev.id}
            className={`px-3 py-1 rounded-full text-xs font-mono font-black shadow-lg border ${
              ev.tone === 'crimson'
                ? 'bg-red-950/90 text-red-300 border-red-500/50'
                : ev.tone === 'emerald'
                ? 'bg-emerald-950/90 text-emerald-300 border-emerald-500/50'
                : ev.tone === 'cyan'
                ? 'bg-sky-950/90 text-sky-300 border-sky-400/50'
                : 'bg-amber-950/90 text-amber-300 border-amber-400/50'
            }`}
          >
            {ev.text}
          </div>
        ))}
      </div>

      {/* Live 2D Tactical Mini-Map Radar (Top Right) */}
      {(state.phase === 'PLAYING' || state.phase === 'HUKUM_OVERDRIVE') && (
        <div className="pointer-events-none fixed top-16 right-3 sm:right-5 z-20 flex flex-col items-center">
          <div className="relative w-28 h-28 rounded-full bg-slate-950/90 border-2 border-amber-500/45 shadow-2xl overflow-hidden">
            <svg viewBox="-20 -20 40 40" className="w-full h-full" aria-hidden="true">
              <circle cx="0" cy="0" r="18" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="0.4" />
              <circle cx="0" cy="0" r="9" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="0.4" />
              <line x1="-20" y1="0" x2="20" y2="0" stroke="rgba(255,255,255,0.06)" strokeWidth="0.3" />
              <line x1="0" y1="-20" x2="0" y2="20" stroke="rgba(255,255,255,0.06)" strokeWidth="0.3" />

              {/* Explosive Barrels */}
              {state.radar.barrels.map((b, i) => (
                <circle key={`b_${i}`} cx={b.x} cy={b.z} r="0.9" fill="#fb923c" opacity="0.85" />
              ))}

              {/* Sabotage Objectives */}
              {state.radar.objectives.map((o, i) => (
                <rect
                  key={`o_${i}`}
                  x={o.x - 1.25}
                  y={o.z - 1.25}
                  width="2.5"
                  height="2.5"
                  fill="#facc15"
                  transform={`rotate(45 ${o.x} ${o.z})`}
                />
              ))}

              {/* Viji Sweep Cone (Act 2) */}
              {state.radar.viji && (
                <circle cx={state.radar.viji.x} cy={state.radar.viji.z} r="1.4" fill="#fb7185" />
              )}

              {/* Enemies & Bosses */}
              {state.radar.enemies.map((e, i) => (
                <circle
                  key={`e_${i}`}
                  cx={e.x}
                  cy={e.z}
                  r={e.isBoss ? 1.9 : e.isSniper ? 1.25 : 1.1}
                  fill={e.isBoss ? '#ef4444' : e.isSniper ? '#10b981' : e.alerted ? '#f87171' : '#fca5a5'}
                />
              ))}

              {/* Tiger Player Heading */}
              <g transform={`translate(${state.radar.playerX} ${state.radar.playerZ}) rotate(${(-state.radar.playerYaw * 180) / Math.PI})`}>
                <polygon points="0,-2.1 1.35,1.4 0,0.65 -1.35,1.4" fill="#38bdf8" stroke="#ffffff" strokeWidth="0.35" />
              </g>
            </svg>
          </div>
          <span className="mt-1 text-xs font-mono font-bold uppercase tracking-widest text-amber-300/90 bg-slate-950/85 px-2 py-0.5 rounded-full border border-amber-500/30">
            RADAR
          </span>
        </div>
      )}

      {/* Scene-Validated Dialogue Banner — tap to advance the queue */}
      {dialogue && (
        <div className="fixed bottom-44 sm:bottom-10 left-1/2 -translate-x-1/2 z-30 w-[calc(100vw-1.5rem)] max-w-xl">
          {showDialogueHistory && dialogueHistory.length > 0 && (
            <div className="mb-2 max-h-44 overflow-y-auto rounded-2xl border border-white/15 bg-slate-950/95 p-3 shadow-2xl">
              <p className="mb-1.5 text-xs font-mono font-black uppercase tracking-widest text-amber-400">
                Dialogue history
              </p>
              <ol className="space-y-2">
                {[...dialogueHistory].reverse().map((beat, i) => (
                  <li key={`${beat.id}-${i}`} className="text-xs leading-snug">
                    <span className="font-black uppercase tracking-wide text-amber-300">{beat.speaker}: </span>
                    {dialogueLanguage !== 'english' && <span className="text-amber-100">{beat.tanglish} </span>}
                    {dialogueLanguage !== 'tanglish' && <span className="italic text-stone-300">{beat.english}</span>}
                  </li>
                ))}
              </ol>
            </div>
          )}
          <div
            role="button"
            tabIndex={0}
            aria-label="Advance dialogue"
            onClick={onDismissDialogue}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onDismissDialogue();
              }
            }}
            className="cursor-pointer bg-slate-950/92 backdrop-blur-xl border border-amber-500/45 rounded-2xl p-3 flex items-center gap-3 shadow-2xl"
          >
            <CharacterPortrait
              portraitKey={dialogue.portraitKey}
              className="w-12 h-12 rounded-xl border border-amber-400/60"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-amber-400">
                <Volume2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{dialogue.roleTitle}</span>
              </div>
              {dialogueLanguage !== 'english' && (
                <p className="text-sm sm:text-base font-bold text-amber-200 leading-snug mt-0.5">
                  &ldquo;{dialogue.tanglish}&rdquo;
                </p>
              )}
              {dialogueLanguage !== 'tanglish' && (
                <p className="text-xs sm:text-sm text-stone-300 italic leading-snug mt-0.5">
                  &ldquo;{dialogue.english}&rdquo;
                </p>
              )}
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono text-stone-400">Tap to continue ▸</span>
                {dialogueHistory.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowDialogueHistory((v) => !v);
                    }}
                    className="rounded-full border border-white/20 bg-white/5 px-2 py-0.5 text-xs font-bold text-stone-200"
                  >
                    {showDialogueHistory ? 'Hide history' : 'History'}
                  </button>
                )}
                {onCycleDialogueLanguage && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCycleDialogueLanguage();
                    }}
                    className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-xs font-bold text-amber-200"
                    title="Dialogue language: Tanglish + English, Tanglish only, or English only"
                  >
                    {dialogueLanguage === 'both' ? 'Tanglish + English' : dialogueLanguage === 'tanglish' ? 'Tanglish' : 'English'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom-Right Action Deck */}
      <div className="fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-30 flex items-center gap-1.5 bg-slate-950/90 backdrop-blur-xl p-1.5 rounded-2xl border border-white/10 shadow-2xl">
        <button
          type="button"
          onClick={onToggleInstinct}
          className={`flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-bold border transition ${
            state.tigerInstinct
              ? 'bg-cyan-500 border-cyan-300 text-slate-950'
              : 'bg-stone-900 hover:bg-stone-800 border-white/10 text-cyan-300'
          }`}
          title="Tiger Instinct (Tactical Vision) [V]"
        >
          <Compass className="w-4 h-4" />
          <span className="hidden sm:inline">[V] Instinct</span>
        </button>

        <button
          type="button"
          onClick={onToggleAim}
          className={`flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-bold border transition ${
            state.aiming
              ? 'bg-red-600 border-red-400 text-white'
              : 'bg-stone-900 hover:bg-stone-800 border-white/10 text-stone-200'
          }`}
        >
          <Crosshair className="w-4 h-4" />
          <span className="hidden sm:inline">Aim</span>
        </button>

        <button
          type="button"
          onClick={onPrimaryAttack}
          className="flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-bold bg-stone-900 hover:bg-stone-800 border border-red-500/40 text-red-300 transition"
        >
          <Zap className="w-4 h-4" />
          <span>Strike</span>
        </button>

        <button
          type="button"
          onClick={onWhistle}
          className="flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-bold bg-stone-900 hover:bg-stone-800 border border-white/10 text-amber-300 transition"
          title="Toss Lit Cigar [Q] (Ignites Fuel Barrels!)"
        >
          <Bell className="w-4 h-4" />
          <span className="hidden md:inline">[Q] Cigar</span>
        </button>

        {sequence.allyName && (
          <button
            type="button"
            onClick={onSummonAlly}
            disabled={!state.allyReady}
            className={`flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-bold border transition ${
              state.allyReady
                ? 'bg-sky-600/20 hover:bg-sky-600/35 border-sky-400/50 text-sky-300'
                : 'bg-stone-900 border-white/5 text-stone-500 cursor-not-allowed'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span className="hidden md:inline">
              {state.allyReady ? '[3] Ally' : `${Math.ceil(state.allyCooldownSec)}s`}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onTriggerHukum}
          className={`flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-black uppercase border transition ${
            hukumReady
              ? 'bg-gradient-to-r from-amber-500 to-orange-500 border-amber-300 text-slate-950 animate-pulse'
              : 'bg-stone-900 border-white/10 text-stone-400'
          }`}
        >
          <Flame className="w-4 h-4" />
          <span>[R]</span>
        </button>
      </div>
    </>
  );
};
