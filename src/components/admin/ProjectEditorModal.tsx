import { useState } from 'react';
import { Eye, Plus, Trash2, X } from 'lucide-react';
import { makeSafeId, slugify } from '../../lib/storage';
import { FIELD_LIMITS, type ProjectArticle } from '../../types/portfolio';
import { ImageUploader } from './ImageUploader';

interface ProjectEditorModalProps {
  initialProject: Omit<ProjectArticle, 'ownerId' | 'createdAt' | 'updatedAt'>;
  isNew: boolean;
  onSave: (project: Omit<ProjectArticle, 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onClose: () => void;
}

export function ProjectEditorModal({
  initialProject,
  isNew,
  onSave,
  onClose,
}: ProjectEditorModalProps) {
  const [form, setForm] = useState(initialProject);
  const [techInput, setTechInput] = useState((initialProject.technologies || []).join(', '));
  const [previewMode, setPreviewMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addExtraLink = () => {
    if (form.extraLinks.length >= FIELD_LIMITS.extraLinks) return;
    setForm((prev) => ({
      ...prev,
      extraLinks: [...prev.extraLinks, { id: makeSafeId('lnk'), label: '', url: '' }],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Project title is required.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const technologies = techInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, FIELD_LIMITS.technologies);
      await onSave({
        ...form,
        slug: slugify(form.slug || form.title),
        technologies,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save project.');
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
        className="w-full max-w-4xl paper-sheet my-4 sm:my-8 flex flex-col max-h-[90vh]"
      >
        <div className="px-5 sm:px-8 py-4 border-b border-[var(--color-ink)] flex items-center justify-between gap-4 bg-[var(--color-surface)]/70">
          <div>
            <p className="font-label text-xs uppercase tracking-[0.14em] text-[var(--color-rust)]">
              {isNew ? 'New Project Dispatch' : 'Edit Project Dispatch'}
            </p>
            <h2 className="font-headline text-2xl font-bold truncate max-w-lg">
              {form.title || 'Untitled Project'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewMode((v) => !v)}
              className="inline-flex items-center gap-1.5 font-label text-xs uppercase tracking-[0.1em] px-3 py-2 border border-[var(--color-ink)] bg-[var(--color-cream)] hover:bg-[var(--color-mustard)] transition-colors whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5" />
              {previewMode ? 'Edit' : 'Preview'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-2 border border-[var(--color-ink)] hover:bg-[var(--color-mustard)] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-8 overflow-y-auto space-y-6 flex-1">
          {error && (
            <div className="p-3 border border-[var(--color-rust)] bg-[var(--color-rust)]/10 text-xs font-body text-[var(--color-rust)]">
              {error}
            </div>
          )}

          {previewMode ? (
            <div className="space-y-6 max-w-2xl mx-auto">
              <div className="text-center">
                <p className="font-label text-xs uppercase tracking-[0.14em] text-[var(--color-ink-muted)]">
                  {[form.category, form.year, form.role].filter(Boolean).join(' · ') || 'Preview Dispatch'}
                </p>
                <h1 className="font-headline text-4xl font-bold mt-2">{form.title || 'Untitled Project'}</h1>
                <p className="font-body text-sm text-[var(--color-ink-muted)] mt-3">{form.shortDescription}</p>
                {form.annotation && (
                  <p className="font-hand text-2xl text-[var(--color-rust)] mt-2">{form.annotation}</p>
                )}
              </div>
              <div className="rule-double" />
              {form.coverImageUrl && (
                <img
                  src={form.coverImageUrl}
                  alt={form.title}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-80 object-cover border border-[var(--color-ink)]"
                />
              )}
              <div className="space-y-4 font-body text-sm leading-[1.85] whitespace-pre-wrap">
                {form.fullArticle || 'No article text written yet.'}
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
                    Project Title
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.projectTitle}
                    value={form.title}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        title: e.target.value,
                        slug: isNew ? slugify(e.target.value) : prev.slug,
                      }))
                    }
                    className="w-full px-3 py-2.5 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 focus:border-[var(--color-ink)] focus:outline-none text-sm font-body"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
                    URL Slug
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.slug}
                    value={form.slug}
                    onChange={(e) => setForm((prev) => ({ ...prev, slug: slugify(e.target.value) }))}
                    className="w-full px-3 py-2.5 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 focus:border-[var(--color-ink)] focus:outline-none text-xs font-label"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
                  Short Description (Card Summary)
                </label>
                <textarea
                  rows={2}
                  maxLength={FIELD_LIMITS.shortDescription}
                  value={form.shortDescription}
                  onChange={(e) => setForm((prev) => ({ ...prev, shortDescription: e.target.value }))}
                  className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 focus:border-[var(--color-ink)] focus:outline-none text-sm font-body"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
                  Full Project Article (Separate paragraphs with a blank line; use ## for subheadings or &gt; for quotes)
                </label>
                <textarea
                  rows={8}
                  maxLength={FIELD_LIMITS.fullArticle}
                  value={form.fullArticle}
                  onChange={(e) => setForm((prev) => ({ ...prev, fullArticle: e.target.value }))}
                  placeholder="Write the complete story behind this project..."
                  className="w-full px-3 py-2.5 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 focus:border-[var(--color-ink)] focus:outline-none text-sm font-body leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
                    Category
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.category}
                    value={form.category}
                    onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                    placeholder="e.g. Web Application"
                    className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 text-sm font-body"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
                    Year
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.year}
                    value={form.year}
                    onChange={(e) => setForm((prev) => ({ ...prev, year: e.target.value }))}
                    placeholder="e.g. 2026"
                    className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 text-sm font-label"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
                    Your Role
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.role}
                    value={form.role}
                    onChange={(e) => setForm((prev) => ({ ...prev, role: e.target.value }))}
                    className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 text-sm font-body"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
                    Technologies Used (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={techInput}
                    onChange={(e) => setTechInput(e.target.value)}
                    placeholder="TypeScript, React, Firebase..."
                    className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 text-sm font-label"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
                    Handwritten Annotation
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.annotation}
                    value={form.annotation}
                    onChange={(e) => setForm((prev) => ({ ...prev, annotation: e.target.value }))}
                    className="w-full px-3 py-1.5 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 font-hand text-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
                    GitHub Repository URL
                  </label>
                  <input
                    type="url"
                    value={form.githubUrl}
                    onChange={(e) => setForm((prev) => ({ ...prev, githubUrl: e.target.value }))}
                    placeholder="https://github.com/..."
                    className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 text-xs font-label"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
                    Live Demo URL
                  </label>
                  <input
                    type="url"
                    value={form.liveDemoUrl}
                    onChange={(e) => setForm((prev) => ({ ...prev, liveDemoUrl: e.target.value }))}
                    placeholder="https://..."
                    className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 text-xs font-label"
                  />
                </div>
              </div>

              {/* Extra Links */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
                    Additional Links
                  </span>
                  <button
                    type="button"
                    onClick={addExtraLink}
                    className="inline-flex items-center gap-1 font-label text-xs uppercase tracking-[0.1em] hover:text-[var(--color-rust)]"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Link
                  </button>
                </div>
                {form.extraLinks.map((lnk, i) => (
                  <div key={lnk.id} className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      placeholder="Label"
                      value={lnk.label}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          extraLinks: prev.extraLinks.map((item, idx) =>
                            idx === i ? { ...item, label: e.target.value } : item,
                          ),
                        }))
                      }
                      className="sm:w-44 px-3 py-1.5 text-xs font-body bg-[var(--color-cream)] border border-[var(--color-rule)]"
                    />
                    <input
                      type="url"
                      placeholder="https://..."
                      value={lnk.url}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          extraLinks: prev.extraLinks.map((item, idx) =>
                            idx === i ? { ...item, url: e.target.value } : item,
                          ),
                        }))
                      }
                      className="flex-1 px-3 py-1.5 text-xs font-label bg-[var(--color-cream)] border border-[var(--color-rule)]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          extraLinks: prev.extraLinks.filter((_, idx) => idx !== i),
                        }))
                      }
                      className="p-2 text-[var(--color-rust)] border border-[var(--color-rule)]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Images */}
              <div className="pt-4 border-t border-[var(--color-rule)] space-y-5">
                <ImageUploader
                  label="Cover Image"
                  value={form.coverImageUrl}
                  folder="projects"
                  onChange={(coverImageUrl) => setForm((prev) => ({ ...prev, coverImageUrl }))}
                />

                <div className="space-y-2">
                  <ImageUploader
                    label="Add Gallery Plate"
                    value=""
                    folder="projects"
                    onChange={(url) => {
                      if (!url) return;
                      setForm((prev) => ({
                        ...prev,
                        galleryUrls: [...(prev.galleryUrls || []), url].slice(0, FIELD_LIMITS.galleryUrls),
                      }));
                    }}
                    compact
                  />
                  {form.galleryUrls.length > 0 && (
                    <div className="flex flex-wrap gap-3 pt-1">
                      {form.galleryUrls.map((url, idx) => (
                        <div key={idx} className="relative w-24 h-20 border border-[var(--color-ink)]">
                          <img src={url} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                galleryUrls: prev.galleryUrls.filter((_, i) => i !== idx),
                              }))
                            }
                            aria-label="Remove gallery image"
                            className="absolute -top-2 -right-2 w-5 h-5 bg-[var(--color-rust)] text-[var(--color-cream)] text-xs flex items-center justify-center"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-[var(--color-rule)] flex flex-wrap items-center gap-6">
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
                  <option value="draft">Draft (Private)</option>
                  <option value="published">Published (Public)</option>
                </select>
                <label className="flex items-center gap-2 text-sm font-body cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm((prev) => ({ ...prev, featured: e.target.checked }))}
                    className="accent-[var(--color-ink)] w-4 h-4"
                  />
                  <span>Feature on front page spread</span>
                </label>
                <label className="flex items-center gap-2 text-sm font-body cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.hidden}
                    onChange={(e) => setForm((prev) => ({ ...prev, hidden: e.target.checked }))}
                    className="accent-[var(--color-ink)] w-4 h-4"
                  />
                  <span>Hide from public site</span>
                </label>
              </div>
            </>
          )}
        </div>

        <div className="px-5 sm:px-8 py-4 border-t border-[var(--color-ink)] flex items-center justify-end gap-3 bg-[var(--color-surface)]/70">
          <button
            type="button"
            onClick={onClose}
            className="font-label text-xs uppercase tracking-[0.12em] px-5 py-2.5 border border-[var(--color-ink)] hover:bg-[var(--color-cream)] transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="font-label text-xs uppercase tracking-[0.12em] px-6 py-2.5 bg-[var(--color-ink)] text-[var(--color-cream)] hover:bg-[var(--color-rust)] transition-colors disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save Project'}
          </button>
        </div>
      </form>
    </div>
  );
}
