import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2, X } from 'lucide-react';
import { makeSafeId, slugify } from '../../lib/storage';
import {
  FIELD_LIMITS,
  type BlockType,
  type ContentBlock,
  type PortfolioSection,
  type ProjectArticle,
  type SectionLayout,
} from '../../types/portfolio';
import { ImageUploader } from './ImageUploader';

interface SectionEditorModalProps {
  initialSection: Omit<PortfolioSection, 'ownerId' | 'createdAt' | 'updatedAt'>;
  projects: ProjectArticle[];
  isNew: boolean;
  onSave: (section: Omit<PortfolioSection, 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onClose: () => void;
}

const LAYOUT_OPTIONS: { value: SectionLayout; label: string }[] = [
  { value: 'broadsheet', label: 'Broadsheet' },
  { value: 'split', label: 'Split Image & Text' },
  { value: 'columns', label: 'Multi-Column' },
  { value: 'editorial', label: 'Editorial Ledger' },
  { value: 'archive', label: 'Archive Cards' },
  { value: 'collage', label: 'Collage Grid' },
];

const BLOCK_TYPE_OPTIONS: { value: BlockType; label: string }[] = [
  { value: 'heading', label: 'Heading' },
  { value: 'paragraph', label: 'Paragraph' },
  { value: 'image', label: 'Image' },
  { value: 'gallery', label: 'Image Gallery' },
  { value: 'link', label: 'Link Button' },
  { value: 'quote', label: 'Pull Quote' },
  { value: 'projectCard', label: 'Project Card' },
  { value: 'list', label: 'Numbered List' },
  { value: 'video', label: 'Video Embed (YouTube/Vimeo)' },
  { value: 'customText', label: 'Custom Text Block' },
];

export function SectionEditorModal({
  initialSection,
  projects,
  isNew,
  onSave,
  onClose,
}: SectionEditorModalProps) {
  const [form, setForm] = useState(initialSection);
  const [newBlockType, setNewBlockType] = useState<BlockType>('paragraph');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addBlock = () => {
    if (form.blocks.length >= FIELD_LIMITS.blocks) {
      setError(`Maximum ${FIELD_LIMITS.blocks} blocks per section.`);
      return;
    }
    const block: ContentBlock = {
      id: makeSafeId('blk'),
      type: newBlockType,
      title: '',
      text: '',
      url: '',
      caption: '',
      author: '',
      images: [],
      items: [],
      projectId: projects[0]?.id || '',
      align: 'left',
    };
    setForm((prev) => ({ ...prev, blocks: [...prev.blocks, block] }));
  };

  const updateBlock = (id: string, patch: Partial<ContentBlock>) => {
    setForm((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }));
  };

  const removeBlock = (id: string) => {
    setForm((prev) => ({
      ...prev,
      blocks: prev.blocks.filter((b) => b.id !== id),
    }));
  };

  const moveBlock = (index: number, delta: number) => {
    const nextIndex = index + delta;
    if (nextIndex < 0 || nextIndex >= form.blocks.length) return;
    const copy = [...form.blocks];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIndex, 0, moved);
    setForm((prev) => ({ ...prev, blocks: copy }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Section title is required.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await onSave({
        ...form,
        slug: form.kind === 'builtin' ? form.slug : slugify(form.slug || form.title),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save section.');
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
              {isNew ? 'New Custom Section' : `Edit ${form.kind === 'builtin' ? 'Portfolio' : 'Custom'} Section`}
            </p>
            <h2 className="font-headline text-2xl font-bold">{form.title || 'Untitled Section'}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="p-2 border border-[var(--color-ink)] hover:bg-[var(--color-mustard)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-8 overflow-y-auto space-y-6 flex-1">
          {error && (
            <div className="p-3 border border-[var(--color-rust)] bg-[var(--color-rust)]/10 text-xs font-body text-[var(--color-rust)]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
                Section Title
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.sectionTitle}
                value={form.title}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    title: e.target.value,
                    slug: prev.kind === 'custom' && isNew ? slugify(e.target.value) : prev.slug,
                  }))
                }
                className="w-full px-3 py-2.5 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 focus:border-[var(--color-ink)] focus:outline-none text-sm font-body"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
                Layout Style
              </label>
              <select
                value={form.layout}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, layout: e.target.value as SectionLayout }))
                }
                className="w-full px-3 py-2.5 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 focus:border-[var(--color-ink)] focus:outline-none text-sm font-body"
              >
                {LAYOUT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
                Handwritten Annotation
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.annotation}
                value={form.annotation}
                onChange={(e) => setForm((prev) => ({ ...prev, annotation: e.target.value }))}
                placeholder="e.g. Margin note"
                className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 focus:border-[var(--color-ink)] focus:outline-none font-hand text-xl"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
                Publication Status
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    status: e.target.value as 'published' | 'draft',
                  }))
                }
                className="w-full px-3 py-2.5 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 focus:border-[var(--color-ink)] focus:outline-none text-sm font-label"
              >
                <option value="published">Published (Visible publicly)</option>
                <option value="draft">Draft (Private to owner)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
              Section Description / Body Copy
            </label>
            <textarea
              rows={4}
              maxLength={FIELD_LIMITS.sectionDescription}
              value={form.description}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="Write your section narrative or subtitle..."
              className="w-full px-3 py-2.5 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 focus:border-[var(--color-ink)] focus:outline-none text-sm font-body leading-relaxed"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--color-rule)]">
            <ImageUploader
              label="Featured Section Image"
              value={form.imageUrl}
              folder="sections"
              onChange={(imageUrl) => setForm((prev) => ({ ...prev, imageUrl }))}
            />
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
                  Image Caption
                </label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.sectionCaption}
                  value={form.imageCaption}
                  onChange={(e) => setForm((prev) => ({ ...prev, imageCaption: e.target.value }))}
                  className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 focus:border-[var(--color-ink)] focus:outline-none text-xs font-body italic"
                />
              </div>
              <label className="flex items-center gap-2.5 text-sm font-body cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.visible}
                  onChange={(e) => setForm((prev) => ({ ...prev, visible: e.target.checked }))}
                  className="accent-[var(--color-ink)] w-4 h-4"
                />
                <span>Show section on public homepage</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm font-body cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.showWhenEmpty}
                  onChange={(e) => setForm((prev) => ({ ...prev, showWhenEmpty: e.target.checked }))}
                  className="accent-[var(--color-ink)] w-4 h-4"
                />
                <span>Display tasteful empty frame when section has no items</span>
              </label>
            </div>
          </div>

          {/* Content Block Builder */}
          <div className="pt-6 border-t-2 border-[var(--color-ink)] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-headline text-xl font-bold">Content Blocks</h3>
                <p className="font-body text-xs text-[var(--color-ink-muted)]">
                  Compose custom headings, paragraphs, images, galleries, links, quotes, lists, videos, or linked project cards.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <select
                  value={newBlockType}
                  onChange={(e) => setNewBlockType(e.target.value as BlockType)}
                  className="px-2.5 py-2 text-xs font-label bg-[var(--color-cream)] border border-[var(--color-ink)]"
                >
                  {BLOCK_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={addBlock}
                  className="inline-flex items-center gap-1.5 font-label text-xs uppercase tracking-[0.1em] px-3 py-2 bg-[var(--color-ink)] text-[var(--color-cream)] hover:bg-[var(--color-rust)] transition-colors whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Block
                </button>
              </div>
            </div>

            {form.blocks.length === 0 ? (
              <p className="font-body italic text-xs text-[var(--color-ink-muted)] p-4 paper-sheet-muted text-center">
                No custom blocks yet. Pick a block type above and click Add Block.
              </p>
            ) : (
              <div className="space-y-4">
                {form.blocks.map((block, idx) => (
                  <div key={block.id} className="paper-sheet-muted p-4 space-y-3 border border-[var(--color-ink)]/35">
                    <div className="flex items-center justify-between gap-3 pb-2 border-b border-[var(--color-rule)]">
                      <span className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-rust)] tabular-nums">
                        {String(idx + 1).padStart(2, '0')} · {BLOCK_TYPE_OPTIONS.find((o) => o.value === block.type)?.label || block.type}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveBlock(idx, -1)}
                          disabled={idx === 0}
                          aria-label="Move block up"
                          className="p-1.5 border border-[var(--color-rule)] hover:border-[var(--color-ink)] disabled:opacity-35"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveBlock(idx, 1)}
                          disabled={idx === form.blocks.length - 1}
                          aria-label="Move block down"
                          className="p-1.5 border border-[var(--color-rule)] hover:border-[var(--color-ink)] disabled:opacity-35"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeBlock(block.id)}
                          aria-label="Delete block"
                          className="p-1.5 border border-[var(--color-rule)] text-[var(--color-rust)] hover:border-[var(--color-rust)]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {(block.type === 'heading' ||
                      block.type === 'paragraph' ||
                      block.type === 'customText' ||
                      block.type === 'link' ||
                      block.type === 'list' ||
                      block.type === 'gallery' ||
                      block.type === 'video') && (
                      <input
                        type="text"
                        value={block.title || ''}
                        onChange={(e) => updateBlock(block.id, { title: e.target.value })}
                        placeholder={
                          block.type === 'link'
                            ? 'Button label'
                            : block.type === 'heading'
                              ? 'Heading text'
                              : 'Optional title'
                        }
                        className="w-full px-3 py-2 text-sm font-body bg-[var(--color-cream)] border border-[var(--color-rule)]"
                      />
                    )}

                    {(block.type === 'paragraph' || block.type === 'customText' || block.type === 'quote') && (
                      <textarea
                        rows={block.type === 'quote' ? 2 : 3}
                        value={block.text || ''}
                        onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                        placeholder={block.type === 'quote' ? 'Quote text...' : 'Paragraph text...'}
                        className="w-full px-3 py-2 text-sm font-body bg-[var(--color-cream)] border border-[var(--color-rule)]"
                      />
                    )}

                    {block.type === 'quote' && (
                      <input
                        type="text"
                        value={block.author || ''}
                        onChange={(e) => updateBlock(block.id, { author: e.target.value })}
                        placeholder="Attribution / Author"
                        className="w-full px-3 py-2 text-xs font-label bg-[var(--color-cream)] border border-[var(--color-rule)]"
                      />
                    )}

                    {block.type === 'image' && (
                      <ImageUploader
                        label="Block Image"
                        value={block.url || ''}
                        folder="blocks"
                        onChange={(url) => updateBlock(block.id, { url })}
                        compact
                      />
                    )}

                    {block.type === 'gallery' && (
                      <div className="space-y-2">
                        <ImageUploader
                          label="Add Image to Gallery"
                          value=""
                          folder="blocks"
                          onChange={(url) => {
                            if (!url) return;
                            updateBlock(block.id, {
                              images: [...(block.images || []), url].slice(0, 12),
                            });
                          }}
                          compact
                        />
                        {(block.images || []).length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {(block.images || []).map((imgUrl, imgIdx) => (
                              <div key={imgIdx} className="relative w-20 h-16 border border-[var(--color-ink)]">
                                <img src={imgUrl} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateBlock(block.id, {
                                      images: (block.images || []).filter((_, i) => i !== imgIdx),
                                    })
                                  }
                                  className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-[var(--color-rust)] text-[var(--color-cream)] flex items-center justify-center text-xs"
                                >
                                  ×
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {(block.type === 'image' || block.type === 'gallery' || block.type === 'video') && (
                      <input
                        type="text"
                        value={block.caption || ''}
                        onChange={(e) => updateBlock(block.id, { caption: e.target.value })}
                        placeholder="Caption"
                        className="w-full px-3 py-1.5 text-xs font-body italic bg-[var(--color-cream)] border border-[var(--color-rule)]"
                      />
                    )}

                    {(block.type === 'link' || block.type === 'video') && (
                      <input
                        type="url"
                        value={block.url || ''}
                        onChange={(e) => updateBlock(block.id, { url: e.target.value })}
                        placeholder={
                          block.type === 'video'
                            ? 'https://www.youtube.com/watch?v=... or Vimeo URL'
                            : 'https://example.com'
                        }
                        className="w-full px-3 py-2 text-xs font-label bg-[var(--color-cream)] border border-[var(--color-rule)]"
                      />
                    )}

                    {block.type === 'list' && (
                      <textarea
                        rows={3}
                        value={(block.items || []).join('\n')}
                        onChange={(e) =>
                          updateBlock(block.id, {
                            items: e.target.value.split('\n'),
                          })
                        }
                        placeholder="One list item per line..."
                        className="w-full px-3 py-2 text-sm font-body bg-[var(--color-cream)] border border-[var(--color-rule)]"
                      />
                    )}

                    {block.type === 'projectCard' && (
                      <select
                        value={block.projectId || ''}
                        onChange={(e) => updateBlock(block.id, { projectId: e.target.value })}
                        className="w-full px-3 py-2 text-sm font-body bg-[var(--color-cream)] border border-[var(--color-rule)]"
                      >
                        <option value="">Select a project to feature…</option>
                        {projects.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.title} ({p.status})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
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
            {saving ? 'Saving…' : 'Save Section'}
          </button>
        </div>
      </form>
    </div>
  );
}
