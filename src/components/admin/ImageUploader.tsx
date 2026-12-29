import React, { useRef, useState } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { sanitizeUrl, uploadPortfolioImage } from '../../lib/storage';
import { ImageWithFallback } from '../ImageWithFallback';

interface ImageUploaderProps {
  label: string;
  value: string;
  folder: 'brand' | 'sections' | 'projects' | 'entries' | 'blocks';
  onChange: (url: string) => void;
  compact?: boolean;
}

export function ImageUploader({
  label,
  value,
  folder,
  onChange,
  compact = false,
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setProgress(0);
    try {
      const url = await uploadPortfolioImage(file, folder, setProgress);
      onChange(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setProgress(null);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
          {label}
        </label>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="inline-flex items-center gap-1 font-label text-xs text-[var(--color-rust)] hover:underline"
          >
            <Trash2 className="w-3 h-3" />
            Remove
          </button>
        )}
      </div>

      <div className={`flex flex-col sm:flex-row gap-3 ${compact ? 'items-start' : 'items-stretch'}`}>
        {value && (
          <div className={`${compact ? 'w-20 h-20' : 'w-full sm:w-32 h-24'} shrink-0 border border-[var(--color-ink)] bg-[var(--color-surface)]`}>
            <ImageWithFallback src={value} alt={label} containerClassName="w-full h-full" />
          </div>
        )}

        <div className="flex-1 space-y-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/x-icon"
              onChange={handleFile}
              className="hidden"
            />
            <button
              type="button"
              disabled={progress !== null}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-2 font-label text-xs uppercase tracking-[0.1em] px-3.5 py-2 border border-[var(--color-ink)] bg-[var(--color-cream)] hover:bg-[var(--color-mustard)] transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{value ? 'Replace Image' : 'Upload Image'}</span>
            </button>
            {progress !== null && (
              <span className="font-label text-xs tabular-nums text-[var(--color-rust)]">
                Uploading {progress}%
              </span>
            )}
          </div>

          <input
            type="url"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onBlur={(e) => {
              const raw = e.target.value.trim();
              if (raw && !sanitizeUrl(raw)) {
                setError('Please enter a valid https:// image URL.');
              } else {
                setError(null);
              }
            }}
            placeholder="Or paste an https:// image URL"
            className="w-full px-3 py-2 text-xs font-label bg-[var(--color-cream)] border border-[var(--color-rule)] focus:border-[var(--color-ink)] focus:outline-none"
          />

          {error && (
            <p className="font-body text-xs text-[var(--color-rust)] leading-snug">{error}</p>
          )}
        </div>
      </div>
    </div>
  );
}
