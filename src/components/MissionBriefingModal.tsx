import React from 'react';
import { Play, Crosshair, ShieldAlert, Sparkles, Flame, Award } from 'lucide-react';
import { SequenceConfig } from '../data/campaignData';
import { CharacterPortrait } from './CharacterPortrait';

interface MissionBriefingModalProps {
  sequence: SequenceConfig;
  onDeploy: () => void;
  onSelectSequence: () => void;
}

export const MissionBriefingModal: React.FC<MissionBriefingModalProps> = ({
  sequence,
  onDeploy,
  onSelectSequence
}) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-slate-950/82 backdrop-blur-md">
      <div className="w-full max-w-2xl max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2rem)] flex flex-col rounded-3xl bg-gradient-to-b from-stone-900 via-slate-950 to-black border border-amber-500/40 shadow-[0_24px_80px_rgba(0,0,0,0.9)] overflow-hidden">
        <div className="relative px-5 sm:px-6 py-4 bg-gradient-to-r from-amber-500/15 via-rose-500/10 to-transparent border-b border-white/10 flex items-center gap-4 shrink-0">
          <CharacterPortrait
            portraitKey={sequence.beats.intro.portraitKey}
            className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border-2 border-amber-400/70 shadow-lg"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono font-bold text-amber-400 uppercase tracking-widest">
              <span>{sequence.seqLabel}</span>
              <span>·</span>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-[10px] text-amber-200">
                {sequence.difficultyLabel}
              </span>
              <span className="truncate text-stone-300 hidden sm:inline">{sequence.location}</span>
            </div>
            <h2 className="text-xl sm:text-3xl font-black text-white tracking-tight font-display mt-0.5 leading-tight">
              {sequence.title}
            </h2>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1 min-h-0">
          <div className="p-3.5 rounded-2xl bg-stone-900/90 border border-amber-500/25">
            <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-amber-400 mb-1">
              {sequence.beats.intro.roleTitle}
            </p>
            <p className="text-sm font-bold text-amber-200 italic">
              &ldquo;{sequence.beats.intro.tanglish}&rdquo;
            </p>
            <p className="text-xs text-stone-300 mt-1">
              &ldquo;{sequence.beats.intro.english}&rdquo;
            </p>
          </div>

          <div className="space-y-3 text-sm text-stone-300 leading-relaxed">
            <p>{sequence.storyline}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="p-3 rounded-2xl bg-amber-950/30 border border-amber-500/25 flex items-start gap-2.5">
                <Flame className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-[10px] font-mono font-bold text-amber-300 uppercase tracking-wider block">
                    Stakes &amp; Payoff
                  </span>
                  <p className="text-xs text-stone-200 mt-0.5">{sequence.stakes}</p>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-emerald-950/30 border border-emerald-500/25 flex items-start gap-2.5">
                <Award className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-[10px] font-mono font-bold text-emerald-300 uppercase tracking-wider block">
                    Act Clear Reward
                  </span>
                  <p className="text-xs text-stone-100 mt-0.5 font-semibold">{sequence.rewardTitle}</p>
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-red-950/35 border border-red-500/30 flex items-start gap-2.5">
              <Crosshair className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div>
                <span className="text-[11px] font-mono font-bold text-red-300 uppercase tracking-wider block">
                  Mission Objectives
                </span>
                <p className="text-xs sm:text-sm text-stone-100 mt-0.5 font-medium">
                  {sequence.objectiveSummary}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-cyan-950/30 border border-cyan-500/25 flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <div>
                <span className="text-[11px] font-mono font-bold text-cyan-300 uppercase tracking-wider block">
                  Stealth, Combo &amp; Parkour Intel
                </span>
                <p className="text-xs text-stone-200 mt-0.5">
                  {sequence.tacticalTip}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px] font-mono">
            <div className="px-2.5 py-2 rounded-xl bg-white/5 border border-white/10 text-stone-300">
              <span className="text-amber-300 font-bold">WASD + Mouse</span> Move &amp; Orbit
            </div>
            <div className="px-2.5 py-2 rounded-xl bg-white/5 border border-white/10 text-stone-300">
              <span className="text-amber-300 font-bold">SPACE</span> Parkour Climb
            </div>
            <div className="px-2.5 py-2 rounded-xl bg-white/5 border border-white/10 text-stone-300">
              <span className="text-amber-300 font-bold">C / V</span> Crouch / Instinct
            </div>
            <div className="px-2.5 py-2 rounded-xl bg-white/5 border border-white/10 text-stone-300">
              <span className="text-amber-300 font-bold">E / F</span> Sabotage / Parry
            </div>
            <div className="px-2.5 py-2 rounded-xl bg-white/5 border border-white/10 text-stone-300">
              <span className="text-amber-300 font-bold">L-Click</span> Aruval / Shoot
            </div>
            <div className="px-2.5 py-2 rounded-xl bg-white/5 border border-white/10 text-stone-300">
              <span className="text-amber-300 font-bold">R-Click / Shift</span> Aim Scope
            </div>
            <div className="px-2.5 py-2 rounded-xl bg-white/5 border border-white/10 text-stone-300">
              <span className="text-amber-300 font-bold">Q / R</span> Cigar / HUKUM
            </div>
            <div className="px-2.5 py-2 rounded-xl bg-white/5 border border-white/10 text-stone-300">
              <span className="text-amber-300 font-bold">3</span> {sequence.allyName || 'Cameo (Act 4–5)'}
            </div>
          </div>

          {sequence.stealthViji && (
            <div className="flex items-center gap-2 text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 px-3 py-2 rounded-xl">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>Keep family cover intact: avoid gunfire in front of Viji’s golden cone — kick the Pollachi Coconut [E] or climb awnings!</span>
            </div>
          )}
        </div>

        <div className="px-5 sm:px-6 py-3.5 bg-black/75 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onSelectSequence}
            className="px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-700 text-xs font-bold text-stone-200 transition"
          >
            Jailer 2 Movie Acts (1–5)
          </button>

          <button
            type="button"
            onClick={onDeploy}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-black text-sm uppercase tracking-wider shadow-[0_10px_30px_rgba(245,158,11,0.35)] transition"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            <span>Deploy {sequence.seqLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
