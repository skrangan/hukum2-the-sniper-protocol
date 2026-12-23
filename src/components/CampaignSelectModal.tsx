import React from 'react';
import { X, Star, Lock, Play, Trophy, Award } from 'lucide-react';
import { JAILER_SEQUENCES } from '../data/campaignData';
import { OperativeDossier } from '../utils/dossierStorage';
import { CharacterPortrait } from './CharacterPortrait';

interface CampaignSelectModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentActId: number;
  dossier: OperativeDossier;
  onSelectAct: (actId: number) => void;
}

export const CampaignSelectModal: React.FC<CampaignSelectModalProps> = ({
  isOpen,
  onClose,
  currentActId,
  dossier,
  onSelectAct
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-2xl rounded-3xl bg-slate-950 border border-amber-500/40 p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-widest text-amber-400">
              HUKUM 2 DOSSIER // TOTAL AURA: {dossier.totalAuraScore.toLocaleString()}
            </p>
            <h3 className="text-2xl font-black text-white font-display uppercase tracking-wide">
              Jailer 2 Movie Acts (1–5)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close acts selector"
            className="p-2 rounded-xl text-stone-400 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1">
          {JAILER_SEQUENCES.map((seq) => {
            const record = dossier.acts[seq.id];
            const isUnlocked = seq.id <= dossier.highestUnlockedAct || Boolean(record?.completed);
            const isCurrent = seq.id === currentActId;

            return (
              <div
                key={seq.id}
                className={`p-4 rounded-2xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isCurrent
                    ? 'bg-amber-500/10 border-amber-400/60'
                    : isUnlocked
                    ? 'bg-slate-900/80 border-white/10 hover:border-amber-500/35'
                    : 'bg-slate-900/40 border-white/5 opacity-65'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <CharacterPortrait
                    portraitKey={seq.antagonistPortraitKey}
                    className="w-12 h-12 rounded-xl border border-amber-400/45 mt-0.5"
                  />
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-mono font-bold text-amber-400">{seq.seqLabel}</span>
                      <span className="text-base font-black text-white">{seq.title}</span>
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-stone-300">
                        {seq.difficultyLabel}
                      </span>
                      {record?.completed && (
                        <span className="inline-flex items-center gap-0.5">
                          {[1, 2, 3].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= record.stars ? 'text-amber-400 fill-amber-400' : 'text-slate-700'
                              }`}
                            />
                          ))}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-stone-400">{seq.location}</p>
                    <div className="flex flex-wrap items-center gap-3 pt-0.5">
                      <span className="text-[11px] font-mono text-amber-300/90 flex items-center gap-1">
                        <Award className="w-3 h-3" /> {seq.rewardBadge}: {seq.rewardTitle}
                      </span>
                      {record?.bestScore ? (
                        <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
                          <Trophy className="w-3 h-3" /> Best: {record.bestScore.toLocaleString()} pts
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                {isUnlocked ? (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectAct(seq.id);
                      onClose();
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase shrink-0 transition"
                  >
                    <Play className="w-3.5 h-3.5 fill-slate-950" />
                    <span>{isCurrent ? 'Restart' : 'Play'}</span>
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 text-slate-400 text-xs font-mono shrink-0">
                    <Lock className="w-3.5 h-3.5" />
                    <span>Locked</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
