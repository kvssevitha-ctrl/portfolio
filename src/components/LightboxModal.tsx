import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { sanitizeUrl } from '../lib/storage';

interface LightboxModalProps {
  images: string[];
  currentIndex: number;
  caption?: string;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
}

export function LightboxModal({
  images,
  currentIndex,
  caption,
  onClose,
  onChangeIndex,
}: LightboxModalProps) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && images.length > 1) {
        onChangeIndex((currentIndex + 1) % images.length);
      }
      if (e.key === 'ArrowLeft' && images.length > 1) {
        onChangeIndex((currentIndex - 1 + images.length) % images.length);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [currentIndex, images.length, onChangeIndex, onClose]);

  const activeUrl = sanitizeUrl(images[currentIndex] || '');
  if (!activeUrl) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Image viewer"
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[var(--color-ink)]/90 p-4 sm:p-8"
      onClick={onClose}
    >
      <div
        className="relative max-w-5xl w-full flex flex-col items-center gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-full flex items-center justify-between text-[var(--color-cream)]">
          <span className="font-label text-xs tracking-[0.16em] uppercase tabular-nums">
            Plate {currentIndex + 1} / {images.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close image viewer"
            className="inline-flex items-center gap-2 font-label text-xs uppercase tracking-[0.12em] px-3 py-2 border border-[var(--color-cream)]/40 hover:bg-[var(--color-cream)] hover:text-[var(--color-ink)] transition-colors"
          >
            <X className="w-4 h-4" />
            Close
          </button>
        </div>

        <div className="relative w-full flex items-center justify-center bg-[var(--color-cream)] p-2 sm:p-4 border border-[var(--color-cream)]/40">
          {images.length > 1 && (
            <button
              type="button"
              onClick={() => onChangeIndex((currentIndex - 1 + images.length) % images.length)}
              aria-label="Previous image"
              className="absolute left-3 sm:left-5 z-10 p-2 bg-[var(--color-cream)]/95 border border-[var(--color-ink)] text-[var(--color-ink)] hover:bg-[var(--color-mustard)] transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}
          <img
            src={activeUrl}
            alt={caption || `Gallery plate ${currentIndex + 1}`}
            referrerPolicy="no-referrer"
            className="max-h-[75vh] w-auto object-contain"
          />
          {images.length > 1 && (
            <button
              type="button"
              onClick={() => onChangeIndex((currentIndex + 1) % images.length)}
              aria-label="Next image"
              className="absolute right-3 sm:right-5 z-10 p-2 bg-[var(--color-cream)]/95 border border-[var(--color-ink)] text-[var(--color-ink)] hover:bg-[var(--color-mustard)] transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}
        </div>

        {caption && (
          <p className="font-body text-sm italic text-[var(--color-cream)]/85 text-center max-w-2xl">
            {caption}
          </p>
        )}
      </div>
    </div>
  );
}
