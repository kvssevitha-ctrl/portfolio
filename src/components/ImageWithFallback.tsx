import { useState } from 'react';
import { EDITORIAL_ASSETS } from '../lib/defaults';
import { sanitizeUrl } from '../lib/storage';

interface ImageWithFallbackProps {
  src: string;
  alt: string;
  className?: string;
  containerClassName?: string;
  fallbackLabel?: string;
  onClick?: () => void;
}

export function ImageWithFallback({
  src,
  alt,
  className = 'w-full h-full object-cover',
  containerClassName = '',
  fallbackLabel,
  onClick,
}: ImageWithFallbackProps) {
  const [failed, setFailed] = useState(false);
  const safeSrc = sanitizeUrl(src);

  if (!safeSrc || failed) {
    return (
      <div
        onClick={onClick}
        className={`relative overflow-hidden flex flex-col items-center justify-center bg-[var(--color-surface)] border border-[var(--color-rule)] ${containerClassName}`}
      >
        <img
          src={EDITORIAL_ASSETS.archivalPlate}
          alt={alt || 'Archival empty plate'}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-80 ink-cutout"
        />
        {fallbackLabel && (
          <span className="relative z-10 font-label text-xs tracking-[0.14em] uppercase px-3 py-1 bg-[var(--color-cream)]/90 border border-[var(--color-ink)]/25 text-[var(--color-ink)]">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <div onClick={onClick} className={`relative overflow-hidden ${containerClassName}`}>
      <img
        src={safeSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={className}
      />
    </div>
  );
}
