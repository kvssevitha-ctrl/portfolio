import { ArrowUpRight } from 'lucide-react';
import { parseVideoEmbedUrl, sanitizeUrl } from '../lib/storage';
import type { ContentBlock, ProjectArticle } from '../types/portfolio';
import { ImageWithFallback } from './ImageWithFallback';

interface BlockRendererProps {
  blocks: ContentBlock[];
  projects: ProjectArticle[];
  onOpenProject: (slug: string) => void;
  onOpenLightbox: (images: string[], startIndex: number, caption?: string) => void;
}

export function BlockRenderer({
  blocks,
  projects,
  onOpenProject,
  onOpenLightbox,
}: BlockRendererProps) {
  if (!blocks || blocks.length === 0) return null;

  return (
    <div className="space-y-8 mt-8">
      {blocks.map((block) => {
        const alignClass =
          block.align === 'center'
            ? 'text-center mx-auto'
            : block.align === 'right'
              ? 'text-right ml-auto'
              : 'text-left';

        switch (block.type) {
          case 'heading':
            return (
              <h3
                key={block.id}
                className={`font-headline text-2xl sm:text-3xl font-bold tracking-tight text-balance max-w-3xl ${alignClass}`}
              >
                {block.title || block.text}
              </h3>
            );

          case 'paragraph':
          case 'customText':
            return (
              <div key={block.id} className={`max-w-[70ch] ${alignClass}`}>
                {block.title && (
                  <p className="font-label text-xs uppercase tracking-[0.16em] text-[var(--color-rust)] mb-2">
                    {block.title}
                  </p>
                )}
                <div className="font-body text-[15px] sm:text-base leading-[1.8] whitespace-pre-wrap">
                  {block.text}
                </div>
              </div>
            );

          case 'quote':
            return (
              <figure
                key={block.id}
                className="my-8 py-8 border-y border-[var(--color-ink)] max-w-3xl mx-auto text-center px-4"
              >
                <blockquote className="font-headline italic text-2xl sm:text-3xl leading-snug text-balance">
                  “{block.text}”
                </blockquote>
                {block.author && (
                  <figcaption className="font-label text-xs uppercase tracking-[0.16em] text-[var(--color-ink-muted)] mt-4">
                    — {block.author}
                  </figcaption>
                )}
              </figure>
            );

          case 'image':
            return (
              <figure key={block.id} className="max-w-4xl">
                <button
                  type="button"
                  onClick={() =>
                    block.url && onOpenLightbox([block.url], 0, block.caption || block.title)
                  }
                  className="block w-full text-left group border border-[var(--color-ink)] bg-[var(--color-surface)] p-2"
                >
                  <ImageWithFallback
                    src={block.url || ''}
                    alt={block.caption || block.title || 'Editorial figure'}
                    containerClassName="aspect-[16/10] w-full"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </button>
                {(block.caption || block.title) && (
                  <figcaption className="font-body text-xs italic text-[var(--color-ink-muted)] mt-2">
                    {block.caption || block.title}
                  </figcaption>
                )}
              </figure>
            );

          case 'gallery': {
            const imgs = (block.images || []).filter(Boolean);
            if (imgs.length === 0) return null;
            return (
              <div key={block.id} className="space-y-3">
                {block.title && (
                  <p className="font-label text-xs uppercase tracking-[0.16em] text-[var(--color-ink-muted)]">
                    {block.title}
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {imgs.map((imgUrl, idx) => (
                    <button
                      key={`${block.id}-${idx}`}
                      type="button"
                      onClick={() => onOpenLightbox(imgs, idx, block.caption || block.title)}
                      className="block border border-[var(--color-ink)] p-1.5 bg-[var(--color-surface)] group"
                    >
                      <ImageWithFallback
                        src={imgUrl}
                        alt={block.caption || `Gallery plate ${idx + 1}`}
                        containerClassName="aspect-[4/3] w-full"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </button>
                  ))}
                </div>
                {block.caption && (
                  <p className="font-body text-xs italic text-[var(--color-ink-muted)]">
                    {block.caption}
                  </p>
                )}
              </div>
            );
          }

          case 'link': {
            const safe = sanitizeUrl(block.url || '');
            if (!safe) return null;
            return (
              <div key={block.id}>
                <a
                  href={safe}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 font-label text-xs uppercase tracking-[0.14em] px-5 py-3 border border-[var(--color-ink)] bg-[var(--color-cream)] hover:bg-[var(--color-mustard)] transition-colors whitespace-nowrap"
                >
                  <span>{block.title || block.text || safe}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            );
          }

          case 'list': {
            const items = (block.items || []).filter(Boolean);
            if (items.length === 0) return null;
            return (
              <div key={block.id} className="max-w-2xl">
                {block.title && (
                  <h4 className="font-headline text-lg font-bold mb-3">{block.title}</h4>
                )}
                <ul className="divide-y divide-[var(--color-rule)] border-y border-[var(--color-rule)]">
                  {items.map((item, idx) => (
                    <li key={`${block.id}-i-${idx}`} className="py-2.5 flex items-baseline gap-4">
                      <span className="font-label text-xs text-[var(--color-rust)] tabular-nums shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="font-body text-sm leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          }

          case 'video': {
            const embedUrl = parseVideoEmbedUrl(block.url || '');
            if (!embedUrl) return null;
            return (
              <figure key={block.id} className="max-w-4xl">
                <div className="aspect-video w-full border border-[var(--color-ink)] bg-[var(--color-ink)]">
                  <iframe
                    src={embedUrl}
                    title={block.title || 'Embedded video'}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                </div>
                {(block.caption || block.title) && (
                  <figcaption className="font-body text-xs italic text-[var(--color-ink-muted)] mt-2">
                    {block.caption || block.title}
                  </figcaption>
                )}
              </figure>
            );
          }

          case 'projectCard': {
            const linked = projects.find((p) => p.id === block.projectId);
            if (!linked) return null;
            return (
              <article
                key={block.id}
                onClick={() => onOpenProject(linked.slug)}
                data-cursor="interactive"
                className="project-card-3d paper-sheet p-5 max-w-2xl cursor-pointer group"
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-stretch">
                  <div className="sm:col-span-5">
                    <ImageWithFallback
                      src={linked.coverImageUrl}
                      alt={linked.title}
                      containerClassName="aspect-[4/3] w-full sm:h-full border border-[var(--color-rule)]"
                    />
                  </div>
                  <div className="sm:col-span-7 flex flex-col justify-between gap-3">
                    <div>
                      <p className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)] mb-1">
                        {[linked.category, linked.year].filter(Boolean).join(' · ') || 'Featured Project'}
                      </p>
                      <h4 className="font-headline text-2xl font-bold group-hover:text-[var(--color-rust)] transition-colors">
                        {linked.title}
                      </h4>
                      <p className="font-body text-sm leading-relaxed text-[var(--color-ink-muted)] mt-2">
                        {linked.shortDescription}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 font-label text-xs uppercase tracking-[0.12em] underline underline-offset-4">
                      Read Dispatch <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </article>
            );
          }

          default:
            return null;
        }
      })}
    </div>
  );
}
