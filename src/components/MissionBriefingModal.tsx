import React from 'react';
import { Play, Crosshair, ShieldAlert, Sparkles } from 'lucide-react';
import { SequenceConfig } from '../data/campaignData';
import { assetUrl, PORTRAIT_FILES } from '../utils/assets';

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
  const portraitPath = assetUrl(PORTRAIT_FILES[sequence.beats.intro.portraitKey] || PORTRAIT_FILES.tiger);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/82 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-2xl rounded-3xl bg-gradient-to-b from-stone-900 via-slate-950 to-black border border-amber-500/40 shadow-[0_24px_80px_rgba(0,0,0,0.9)] overflow-hidden">
        <div className="relative px-6 py-5 bg-gradient-to-r from-amber-500/15 via-rose-500/10 to-transparent border-b border-white/10 flex items-center gap-4">
          <img
            src={portraitPath}
            alt={sequence.beats.intro.speaker}
            className="w-16 h-16 rounded-2xl object-cover object-top border-2 border-amber-400/70 shadow-lg shrink-0"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-[11px] font-mono font-bold text-amber-400 uppercase tracking-widest">
              <span>{sequence.seqLabel}</span>
              <span>·</span>
              <span className="truncate text-stone-300">{sequence.location}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight font-display mt-0.5">
              {sequence.title}
            </h2>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div className="p-3.5 rounded-2xl bg-stone-900/90 border border-amber-500/25">
            <p className="text-sm font-bold text-amber-300 italic">
              &ldquo;{sequence.beats.intro.tanglish}&rdquo;
            </p>
            <p className="text-xs text-stone-300 mt-1">
              &ldquo;{sequence.beats.intro.english}&rdquo;
            </p>
          </div>

          <div className="space-y-3 text-sm text-stone-300 leading-relaxed">
            <p>{sequence.storyline}</p>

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
                  Stealth &amp; Parkour Intel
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
              <span className="text-amber-300 font-bold">E / F</span> Takedown / Parry
            </div>
            <div className="px-2.5 py-2 rounded-xl bg-white/5 border border-white/10 text-stone-300">
              <span className="text-amber-300 font-bold">L-Click</span> Aruval / Shoot
            </div>
            <div className="px-2.5 py-2 rounded-xl bg-white/5 border border-white/10 text-stone-300">
              <span className="text-amber-300 font-bold">R-Click / Shift</span> Aim Scope
            </div>
            <div className="px-2.5 py-2 rounded-xl bg-white/5 border border-white/10 text-stone-300">
              <span className="text-amber-300 font-bold">Q / R</span> Cigar / Specs Flip
            </div>
            <div className="px-2.5 py-2 rounded-xl bg-white/5 border border-white/10 text-stone-300">
              <span className="text-amber-300 font-bold">3</span> {sequence.allyName || 'Cameo (Act 4–5)'}
            </div>
          </div>

          {sequence.stealthViji && (
            <div className="flex items-center gap-2 text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 px-3 py-2 rounded-xl">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>Keep family cover intact: avoid gunfire in front of Viji’s cone — kick the Pollachi Coconut [E] or climb awnings!</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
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
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-sm uppercase tracking-wider shadow-lg shadow-amber-500/25 transition"
            >
              <Play className="w-4 h-4 fill-slate-950" />
              <span>Start Act</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
