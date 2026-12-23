import React, { useEffect, useState } from 'react';
import { CHARACTER_REGISTRY, CharacterId, PortraitKey } from '../data/campaignData';
import { assetUrl, PORTRAIT_FILES } from '../utils/assets';

export interface CharacterPortraitProps {
  portraitKey?: PortraitKey;
  customSrc?: string | null;
  alt?: string;
  fallbackLabel?: string;
  className?: string;
  imgClassName?: string;
}

function getInitials(label: string): string {
  const parts = label
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'H2';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const CharacterPortrait: React.FC<CharacterPortraitProps> = ({
  portraitKey = 'tiger',
  customSrc,
  alt,
  fallbackLabel,
  className = 'w-12 h-12 rounded-xl border border-amber-400/60',
  imgClassName = ''
}) => {
  const profile = portraitKey !== 'poster' ? CHARACTER_REGISTRY[portraitKey as CharacterId] : undefined;
  const resolvedSrc = customSrc || (PORTRAIT_FILES[portraitKey] ? assetUrl(PORTRAIT_FILES[portraitKey]) : '');
  const [failed, setFailed] = useState(!resolvedSrc);

  useEffect(() => {
    setFailed(!resolvedSrc);
  }, [resolvedSrc]);

  const resolvedAlt =
    alt ||
    profile?.altText ||
    (portraitKey === 'poster' ? 'HUKUM 2: Jailer 2 promotional artwork' : 'HUKUM 2 operative portrait');

  const accentHex = profile?.accentHex || '#facc15';
  const initials = fallbackLabel ? getInitials(fallbackLabel) : profile?.initials || 'H2';

  return (
    <div
      className={`relative overflow-hidden shrink-0 bg-gradient-to-br from-slate-800 via-stone-900 to-slate-950 ${className}`}
      style={
        failed
          ? {
              background: `radial-gradient(circle at 30% 25%, ${accentHex}33 0%, rgba(15, 23, 42, 0.96) 65%, #020617 100%)`
            }
          : undefined
      }
    >
      {!failed && resolvedSrc ? (
        <img
          src={resolvedSrc}
          alt={resolvedAlt}
          loading="eager"
          decoding="async"
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover object-top block ${imgClassName}`}
        />
      ) : (
        <div
          role="img"
          aria-label={resolvedAlt}
          className="w-full h-full flex flex-col items-center justify-center select-none"
        >
          <span
            className="font-display font-black tracking-wider text-sm sm:text-base leading-none"
            style={{ color: accentHex }}
          >
            {initials}
          </span>
        </div>
      )}
    </div>
  );
};
