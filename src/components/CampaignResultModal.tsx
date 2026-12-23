import React from 'react';
import { Star, RotateCcw, ArrowRight, Crosshair, Clock, Trophy, AlertTriangle, Skull, Award, Flame } from 'lucide-react';
import { MissionSummary } from '../game/three/JailerCreedEngine3D';
import { JAILER_SEQUENCES } from '../data/campaignData';
import { CharacterPortrait } from './CharacterPortrait';

interface CampaignResultModalProps {
  summary: MissionSummary;
  hasNextAct: boolean;
  onReplay: () => void;
  onNextAct: () => void;
  onOpenActs: () => void;
}

export const CampaignResultModal: React.FC<CampaignResultModalProps> = ({
  summary,
  hasNextAct,
  onReplay,
  onNextAct,
  onOpenActs
}) => {
  const seconds = (summary.clearTimeMs / 1000).toFixed(1);
  const seq = JAILER_SEQUENCES.find((s) => s.id === summary.actId);

  const verdictPortraitKey = summary.victory
    ? 'tiger'
    : summary.bustedByViji
    ? 'viji'
    : seq?.antagonistPortraitKey || 'raju';

  const verdictLabel = summary.victory
    ? 'SCENE CLEARED'
    : summary.bustedByViji
    ? 'FAMILY COVER BLOWN'
    : 'MISSION FAILED';

  const verdictHeadline = summary.victory
    ? 'TIGER KA HUKUM'
    : summary.bustedByViji
    ? 'COVER COMPROMISED'
    : 'ACT OVERRUN';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-md rounded-3xl bg-gradient-to-b from-slate-900 via-slate-950 to-black border-2 border-amber-500/50 p-6 text-center shadow-2xl">
        <CharacterPortrait
          portraitKey={verdictPortraitKey}
          className="w-20 h-20 mx-auto -mt-14 rounded-2xl border-2 border-amber-300 shadow-xl"
        />

        <p className="text-[10px] font-mono uppercase tracking-widest text-amber-400 mt-3">
          ACT 0{summary.actId} // {verdictLabel}
        </p>

        <h2 className="text-2xl font-black text-white uppercase tracking-wider mt-1 font-display">
          {verdictHeadline}
        </h2>

        {!summary.victory && summary.reason && (
          <div className="mt-3 p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-center justify-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{summary.reason}</span>
          </div>
        )}

        {summary.victory && (
          <div className="flex justify-center gap-2 my-3.5">
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                className={`w-8 h-8 ${
                  s <= summary.stars ? 'text-amber-400 fill-amber-400' : 'text-slate-800'
                }`}
              />
            ))}
          </div>
        )}

        {summary.victory && seq && (
          <div className="mb-4 p-3 rounded-2xl bg-emerald-950/35 border border-emerald-500/35 text-left flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-emerald-300" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-emerald-300">
                REWARD UNLOCKED · {seq.rewardBadge}
              </p>
              <p className="text-xs font-bold text-white truncate">{seq.rewardTitle}</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5 my-4 bg-slate-900/90 p-3.5 rounded-2xl border border-white/10 text-left">
          <div>
            <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
              <Trophy className="w-3 h-3 text-amber-400" /> AURA SCORE
            </span>
            <div className="text-base font-black text-amber-400 font-mono">
              {summary.score.toLocaleString()}
            </div>
          </div>

          <div>
            <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
              <Clock className="w-3 h-3 text-sky-400" /> CLEAR TIME
            </span>
            <div className="text-base font-black text-white font-mono">
              {seconds}s
            </div>
          </div>

          <div>
            <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
              <Skull className="w-3 h-3 text-emerald-400" /> TAKEDOWNS / PARRY
            </span>
            <div className="text-base font-black text-white font-mono">
              {summary.assassinations} · {summary.parries} Parries
            </div>
          </div>

          <div>
            <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
              <Flame className="w-3 h-3 text-orange-400" /> MAX COMBO / ACC
            </span>
            <div className="text-base font-black text-white font-mono flex items-center gap-1.5">
              <span>{summary.maxCombo}x</span>
              <span className="text-slate-500">·</span>
              <span className="inline-flex items-center gap-0.5 text-sm">
                <Crosshair className="w-3 h-3 text-red-400" />
                {summary.accuracy}%
              </span>
            </div>
          </div>
        </div>

        {/* Kantha Kalpak "Good Morning" Jailer 3 Cliffhanger Card on Final Act Victory */}
        {summary.victory && seq?.beats.epilogue && (
          <div className="mb-5 p-3.5 rounded-2xl bg-rose-950/45 border border-rose-500/40 text-left flex items-center gap-3">
            <CharacterPortrait
              portraitKey={seq.beats.epilogue.portraitKey}
              className="w-12 h-12 rounded-xl border border-rose-400/60"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-rose-300">
                {seq.beats.epilogue.roleTitle}
              </p>
              <p className="text-xs font-bold text-white italic mt-1">
                {seq.beats.epilogue.tanglish}
              </p>
              <p className="text-[11px] text-rose-200/90 mt-1">
                {seq.beats.epilogue.english}
              </p>
            </div>
          </div>
        )}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onReplay}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm transition"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Replay</span>
          </button>

          {summary.victory && hasNextAct ? (
            <button
              type="button"
              onClick={onNextAct}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-sm transition"
            >
              <span>Next Act</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenActs}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm transition"
            >
              <span>All 5 Acts</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
