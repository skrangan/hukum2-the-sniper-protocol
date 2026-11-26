import React from 'react';
import { Sparkles, SkipForward } from 'lucide-react';
import { CinemaBanner } from '../game/three/JailerCreedEngine3D';
import { assetUrl, PORTRAIT_FILES } from '../utils/assets';

interface CinemaOverlayProps {
  letterboxActive: boolean;
  banner: CinemaBanner | null;
  showTitleCard: boolean;
  onSkipTitleCard: () => void;
}

export const CinemaOverlay: React.FC<CinemaOverlayProps> = ({
  letterboxActive,
  banner,
  showTitleCard,
  onSkipTitleCard
}) => {
  const portraitSrc = banner?.portraitKey
    ? assetUrl(PORTRAIT_FILES[banner.portraitKey] || PORTRAIT_FILES.tiger)
    : assetUrl(PORTRAIT_FILES.tiger);

  return (
    <>
      {/* 2.39:1 CinemaScope Widescreen Letterbox Bars */}
      <div
        className={`pointer-events-none fixed top-0 left-0 right-0 z-35 bg-black transition-all duration-500 ${
          letterboxActive || showTitleCard ? 'h-14 sm:h-16' : 'h-0'
        }`}
      />
      <div
        className={`pointer-events-none fixed bottom-0 left-0 right-0 z-35 bg-black transition-all duration-500 ${
          letterboxActive || showTitleCard ? 'h-14 sm:h-16' : 'h-0'
        }`}
      />

      {/* Dramatic Cutscene / Cameo Entry / 360° Spectacle Flip Splash Banner */}
      {banner && !showTitleCard && (
        <div className="pointer-events-none fixed inset-x-0 bottom-20 sm:bottom-24 z-40 flex justify-center px-4">
          <div className="flex items-center gap-4 max-w-2xl w-full bg-gradient-to-r from-black/95 via-stone-950/90 to-black/95 border-y-2 border-amber-400/70 px-5 py-3.5 rounded-2xl shadow-[0_0_50px_rgba(245,158,11,0.35)]">
            <img
              src={portraitSrc}
              alt={banner.headline}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-cover object-top border-2 border-amber-400 shadow-lg shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[10px] font-mono font-black uppercase tracking-widest text-amber-400">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{banner.supertitle}</span>
              </div>
              <h3 className="text-lg sm:text-2xl font-black uppercase tracking-wide text-white font-display leading-tight">
                {banner.headline}
              </h3>
              <p className="text-xs sm:text-sm text-amber-200 italic font-medium truncate">
                {banner.quote}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Superstar Rajinikanth Title Card Splash */}
      {showTitleCard && (
        <div
          onClick={onSkipTitleCard}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 backdrop-blur-md p-6 cursor-pointer"
        >
          <div className="max-w-xl w-full text-center space-y-5">
            <div className="w-28 h-28 mx-auto rounded-2xl overflow-hidden border-2 border-amber-400 shadow-[0_0_45px_rgba(250,204,21,0.45)]">
              <img
                src={assetUrl(PORTRAIT_FILES.tiger)}
                alt="Superstar Rajinikanth"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="space-y-1.5">
              <p className="text-xs sm:text-sm font-mono font-bold uppercase tracking-[0.35em] text-amber-400">
                SUPERSTAR
              </p>
              <h2 className="text-4xl sm:text-6xl font-black tracking-tight text-white uppercase font-display">
                RAJINIKANTH
              </h2>
              <p className="text-xs font-mono uppercase tracking-[0.3em] text-stone-400 pt-1">
                IN &amp; AS
              </p>
              <div className="text-2xl sm:text-3xl font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-500 uppercase">
                JAILER 2 · HUKUM
              </div>
            </div>
            <button
              type="button"
              onClick={onSkipTitleCard}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-mono text-stone-200 transition"
            >
              <span>Enter Arena</span>
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
