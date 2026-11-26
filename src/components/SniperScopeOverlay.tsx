import React from 'react';
import { CreedEngineState } from '../game/three/JailerCreedEngine3D';

interface SniperScopeOverlayProps {
  state: CreedEngineState;
}

export const SniperScopeOverlay: React.FC<SniperScopeOverlayProps> = ({ state }) => {
  const isOverdrive = state.phase === 'HUKUM_OVERDRIVE';

  return (
    <>
      {/* Tiger Instinct (Eagle Vision) Deep Atmospheric Tint */}
      {state.tigerInstinct && (
        <div className="pointer-events-none fixed inset-0 z-10 border-[4px] border-cyan-400/35 bg-sky-950/20 shadow-[inset_0_0_120px_rgba(56,189,248,0.28)]" />
      )}

      {/* Bullet-Time Overdrive Golden Vignette */}
      {isOverdrive && (
        <div className="pointer-events-none fixed inset-0 z-10 border-[6px] border-amber-400/50 bg-amber-500/5 shadow-[inset_0_0_120px_rgba(245,158,11,0.35)] animate-pulse" />
      )}

      {/* Counter-Sniper Threat Alert */}
      {state.sniperThreatActive && !isOverdrive && (
        <div className="pointer-events-none fixed inset-0 z-10 shadow-[inset_0_0_90px_rgba(16,185,129,0.28)]" />
      )}

      {/* Center Reticle */}
      {state.phase === 'PLAYING' || isOverdrive ? (
        state.aiming ? (
          <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center">
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at center, transparent 22%, rgba(2, 6, 23, 0.72) 34%, rgba(2, 6, 23, 0.94) 58%)'
              }}
            />

            <div className="relative w-[min(68vw,68vh)] h-[min(68vw,68vh)] rounded-full border-2 border-amber-400/40 flex items-center justify-center">
              <div className="absolute inset-x-0 top-1/2 h-px bg-amber-400/35" />
              <div className="absolute inset-y-0 left-1/2 w-px bg-amber-400/35" />

              <div className="absolute top-6 text-[10px] font-mono font-bold text-amber-300/90 tracking-widest bg-black/60 px-2.5 py-0.5 rounded-full border border-amber-500/30">
                PRECISION AIM · {isOverdrive ? 'HUKUM 0.35X' : state.tigerInstinct ? 'TIGER INSTINCT' : 'SILENCED'}
              </div>

              <div
                className={`w-12 h-12 rounded-full border-2 transition-all flex items-center justify-center ${
                  state.targetLockKind === 'head' || state.targetLockKind === 'boss'
                    ? 'border-red-500 scale-110 shadow-[0_0_24px_rgba(239,68,68,0.85)]'
                    : state.targetLockKind === 'body'
                    ? 'border-emerald-400'
                    : 'border-white/40'
                }`}
              >
                <div
                  className={`w-2 h-2 rounded-full ${
                    state.targetLockKind === 'head' || state.targetLockKind === 'boss'
                      ? 'bg-red-500'
                      : state.targetLockKind === 'body'
                      ? 'bg-emerald-400'
                      : 'bg-white/80'
                  }`}
                />
              </div>

              {state.targetLockKind !== 'none' && (
                <div className="absolute bottom-8 px-3 py-1 rounded-full bg-black/75 border border-red-500/50 text-[11px] font-mono font-bold uppercase tracking-wider text-amber-300">
                  {state.targetLockKind === 'head'
                    ? 'CRITICAL HEAD LOCK · 2X AURA'
                    : state.targetLockKind === 'boss'
                    ? 'BOSS TARGET LOCKED'
                    : 'TARGET ACQUIRED'}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center">
            <div className="w-2 h-2 rounded-full bg-white/75 shadow-[0_0_8px_rgba(0,0,0,0.8)] border border-black/40" />
          </div>
        )
      ) : null}
    </>
  );
};
