import React from 'react';
import { AlertTriangle, MonitorOff, RefreshCw, RotateCcw } from 'lucide-react';
import { CharacterPortrait } from './CharacterPortrait';

export interface GameErrorFallbackProps {
  kind: 'webgl' | 'runtime';
  title?: string;
  message?: string;
  detail: string;
  retryCount?: number;
  onRetry: () => void;
}

export const GameErrorFallback: React.FC<GameErrorFallbackProps> = ({
  kind,
  title,
  message,
  detail,
  retryCount = 0,
  onRetry
}) => {
  const isWebGL = kind === 'webgl';
  const heading = title || (isWebGL ? 'WebGL 3D Graphics Unavailable' : 'Something Went Wrong');
  const description =
    message ||
    (isWebGL
      ? 'HUKUM 2 requires WebGL to render its 3D world, but your browser could not create a WebGL graphics context.'
      : 'HUKUM 2 ran into an unexpected error while starting or rendering the game.');

  return (
    <main
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950 text-slate-100 select-text"
      style={{
        background:
          'radial-gradient(circle at 50% 28%, rgba(250, 204, 21, 0.12) 0%, rgba(15, 23, 42, 0.94) 50%, #030712 100%)'
      }}
    >
      <div className="min-h-full flex items-center justify-center p-4 sm:p-6">
        <div
          role="alert"
          className="w-full max-w-lg rounded-3xl bg-gradient-to-b from-stone-900/95 via-slate-950 to-black border border-amber-500/35 shadow-[0_24px_80px_rgba(0,0,0,0.88)] overflow-hidden"
        >
          <div className="px-6 py-5 bg-gradient-to-r from-amber-500/15 via-rose-500/10 to-transparent border-b border-white/10 flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-red-500/15 border border-red-400/35 flex items-center justify-center shrink-0">
              {isWebGL ? (
                <MonitorOff className="w-6 h-6 text-amber-300" aria-hidden="true" />
              ) : (
                <AlertTriangle className="w-6 h-6 text-red-400" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-amber-400">
                HUKUM 2 · Jailer 2
              </p>
              <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight mt-0.5">
                {heading}
              </h1>
            </div>
          </div>

          <CharacterPortrait
            portraitKey="poster"
            className="h-44 w-full border-b border-amber-500/30 sm:h-52"
            imgClassName="object-center"
          />

          <div className="p-6 space-y-5">
            <p className="text-sm text-slate-200 leading-relaxed">{description}</p>

            {isWebGL && (
              <div className="rounded-2xl bg-slate-900/80 border border-white/10 p-4 space-y-2">
                <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-amber-300">
                  How to fix this
                </h2>
                <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-300">
                  <li>Enable hardware acceleration / graphics acceleration in your browser settings.</li>
                  <li>Check that WebGL is not disabled by a browser flag, policy, or privacy extension.</li>
                  <li>Try opening <span className="font-mono text-amber-200">kash.sh/hukum2</span> in an updated Chrome, Edge, Firefox, or Safari browser.</li>
                </ul>
              </div>
            )}

            <div className="space-y-1.5">
              <p className="text-xs font-mono font-bold uppercase tracking-wider text-red-300">
                Error detail
              </p>
              <pre
                data-testid="error-detail"
                className="m-0 p-3 rounded-xl bg-black/75 border border-red-500/30 text-red-200 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words max-h-36 overflow-auto"
              >
                {detail}
              </pre>
            </div>

            {retryCount > 0 && (
              <p className="text-xs text-amber-200/90 font-medium">
                Checked again (attempt {retryCount}) — the issue is still present. If you just changed browser settings, try Reload Page.
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Retry
              </button>

              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-bold text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                Reload Page
              </button>

              <a
                href="https://kash.sh/"
                className="inline-flex items-center justify-center px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-700 hover:border-slate-500 text-slate-300 hover:text-white font-semibold text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
              >
                Back to kash.sh
              </a>
            </div>

            <footer className="border-t border-white/10 pt-3 text-xs leading-relaxed text-stone-400">
              Unofficial fan-made tribute for fun — not affiliated with or endorsed by the Jailer filmmakers, cast, or rights holders.
            </footer>
          </div>
        </div>
      </div>
    </main>
  );
};
