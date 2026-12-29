import { useState } from 'react';
import { X } from 'lucide-react';
import { ENTRY_SECTION_META } from '../../lib/defaults';
import { FIELD_LIMITS, type PortfolioEntry } from '../../types/portfolio';
import { ImageUploader } from './ImageUploader';

interface EntryEditorModalProps {
  initialEntry: Omit<PortfolioEntry, 'ownerId' | 'createdAt' | 'updatedAt'>;
  isNew: boolean;
  onSave: (entry: Omit<PortfolioEntry, 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onClose: () => void;
}

export function EntryEditorModal({
  initialEntry,
  isNew,
  onSave,
  onClose,
}: EntryEditorModalProps) {
  const [form, setForm] = useState(initialEntry);
  const [tagsInput, setTagsInput] = useState((initialEntry.tags || []).join(', '));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const meta = ENTRY_SECTION_META[form.sectionType];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Title is required.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const tags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, FIELD_LIMITS.entryTags);
      await onSave({ ...form, tags });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save entry.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[70] flex items-start justify-center bg-[var(--color-ink)]/75 overflow-y-auto p-3 sm:p-6"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl paper-sheet my-6 flex flex-col max-h-[90vh]"
      >
        <div className="px-6 py-4 border-b border-[var(--color-ink)] flex items-center justify-between gap-4 bg-[var(--color-surface)]/70">
          <div>
            <p className="font-label text-xs uppercase tracking-[0.14em] text-[var(--color-rust)]">
              {isNew ? `New ${meta.singular}` : `Edit ${meta.singular}`}
            </p>
            <h2 className="font-headline text-2xl font-bold">{meta.label}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 border border-[var(--color-ink)] hover:bg-[var(--color-mustard)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          {error && (
            <div className="p-3 border border-[var(--color-rust)] bg-[var(--color-rust)]/10 text-xs font-body text-[var(--color-rust)]">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
              Title / Name
            </label>
            <input
              type="text"
              maxLength={FIELD_LIMITS.entryTitle}
              value={form.title}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
              className="w-full px-3 py-2.5 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 text-sm font-body"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
                {meta.subtitleLabel}
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.entrySubtitle}
                value={form.subtitle}
                onChange={(e) => setForm((prev) => ({ ...prev, subtitle: e.target.value }))}
                className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 text-sm font-body"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
                {meta.periodLabel}
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.entryPeriod}
                value={form.period}
                onChange={(e) => setForm((prev) => ({ ...prev, period: e.target.value }))}
                className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 text-sm font-label"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
                Location (Optional)
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.entryLocation}
                value={form.location}
                onChange={(e) => setForm((prev) => ({ ...prev, location: e.target.value }))}
                className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 text-sm font-body"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
                Level / Distinction (Optional)
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.entryLevel}
                value={form.level}
                onChange={(e) => setForm((prev) => ({ ...prev, level: e.target.value }))}
                placeholder="e.g. Advanced, Honors"
                className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 text-sm font-label"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
              Description
            </label>
            <textarea
              rows={4}
              maxLength={FIELD_LIMITS.entryDescription}
              value={form.description}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 text-sm font-body leading-relaxed"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
                Reference / Credential URL
              </label>
              <input
                type="url"
                value={form.url}
                onChange={(e) => setForm((prev) => ({ ...prev, url: e.target.value }))}
                placeholder="https://..."
                className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 text-xs font-label"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 text-xs font-label"
              />
            </div>
          </div>

          <ImageUploader
            label={form.sectionType === 'certifications' ? 'Certificate Image' : 'Optional Image'}
            value={form.imageUrl}
            folder="entries"
            onChange={(imageUrl) => setForm((prev) => ({ ...prev, imageUrl }))}
            compact
          />

          <div className="pt-3 border-t border-[var(--color-rule)] flex flex-wrap items-center gap-6">
            <select
              value={form.status}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  status: e.target.value as 'published' | 'draft',
                }))
              }
              className="px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-ink)] text-xs font-label"
            >
              <option value="published">Published</option>
              <option value="draft">Draft (Private)</option>
            </select>
            <label className="flex items-center gap-2 text-sm font-body cursor-pointer">
              <input
                type="checkbox"
                checked={form.visible}
                onChange={(e) => setForm((prev) => ({ ...prev, visible: e.target.checked }))}
                className="accent-[var(--color-ink)] w-4 h-4"
              />
              <span>Visible on public portfolio</span>
            </label>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[var(--color-ink)] flex items-center justify-end gap-3 bg-[var(--color-surface)]/70">
          <button
            type="button"
            onClick={onClose}
            className="font-label text-xs uppercase tracking-[0.12em] px-5 py-2.5 border border-[var(--color-ink)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="font-label text-xs uppercase tracking-[0.12em] px-6 py-2.5 bg-[var(--color-ink)] text-[var(--color-cream)] hover:bg-[var(--color-rust)] disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save Entry'}
          </button>
        </div>
      </form>
    </div>
  );
}
