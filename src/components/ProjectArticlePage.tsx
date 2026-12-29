import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, ExternalLink, Github } from 'lucide-react';
import { sanitizeUrl } from '../lib/storage';
import type { ProjectArticle, SiteSettings } from '../types/portfolio';
import { ImageWithFallback } from './ImageWithFallback';
import { LightboxModal } from './LightboxModal';

interface ProjectArticlePageProps {
  project: ProjectArticle;
  allProjects: ProjectArticle[];
  settings: SiteSettings;
  onBackHome: () => void;
  onNavigateProject: (slug: string) => void;
}

export function ProjectArticlePage({
  project,
  allProjects,
  settings,
  onBackHome,
  onNavigateProject,
}: ProjectArticlePageProps) {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [lightboxState, setLightboxState] = useState<{
    images: string[];
    index: number;
    caption?: string;
  } | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    const handleScroll = () => {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      if (total <= 0) {
        setScrollProgress(0);
        return;
      }
      setScrollProgress(Math.min(100, Math.max(0, (window.scrollY / total) * 100)));
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [project.id]);

  const currentIdx = allProjects.findIndex((p) => p.id === project.id);
  const prevProject = currentIdx > 0 ? allProjects[currentIdx - 1] : null;
  const nextProject =
    currentIdx >= 0 && currentIdx < allProjects.length - 1 ? allProjects[currentIdx + 1] : null;

  const paragraphs = (project.fullArticle || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const safeGithub = sanitizeUrl(project.githubUrl);
  const safeDemo = sanitizeUrl(project.liveDemoUrl);
  const gallery = [project.coverImageUrl, ...(project.galleryUrls || [])].filter(Boolean);

  return (
    <div className="min-h-screen">
      {/* Slim sticky article bar with reading progress */}
      <header className="sticky top-0 z-30 bg-[var(--color-cream)]/95 backdrop-blur-sm border-b border-[var(--color-ink)]">
        <div
          className="h-[2px] bg-[var(--color-rust)] transition-[width] duration-100"
          style={{ width: `${scrollProgress}%` }}
        />
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8 h-14 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 font-label text-xs uppercase tracking-[0.14em] hover:text-[var(--color-rust)] transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Front Page</span>
          </button>

          <span className="hidden sm:block font-headline font-bold text-base truncate max-w-[320px]">
            {settings.masthead || 'The Curious Developer'}
          </span>

          <a
            href="#/admin"
            className="font-label text-xs uppercase tracking-[0.14em] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            {settings.navLabels.admin || 'Editor Desk'}
          </a>
        </div>
      </header>

      <main className="max-w-[1160px] mx-auto px-4 sm:px-8 py-10 sm:py-16">
        {/* Article header */}
        <article>
          <div className="text-center max-w-4xl mx-auto">
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-label text-xs uppercase tracking-[0.16em] text-[var(--color-ink-muted)] mb-5">
              <span>{project.category || 'Dispatch'}</span>
              {project.year && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{project.year}</span>
                </>
              )}
              {project.role && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{project.role}</span>
                </>
              )}
            </div>

            <h1 className="font-headline font-bold text-4xl sm:text-5xl lg:text-6xl leading-[1.06] tracking-tight text-balance">
              {project.title}
            </h1>

            {project.shortDescription && (
              <p className="font-body text-base sm:text-lg leading-relaxed text-[var(--color-ink-muted)] mt-5 max-w-2xl mx-auto">
                {project.shortDescription}
              </p>
            )}

            {project.annotation && (
              <p className="font-hand text-2xl text-[var(--color-rust)] mt-3">
                {project.annotation}
              </p>
            )}
          </div>

          <div className="rule-double my-8" />

          {/* Hero plate */}
          {project.coverImageUrl && (
            <figure className="mb-12">
              <button
                type="button"
                onClick={() => setLightboxState({ images: gallery, index: 0, caption: project.title })}
                className="block w-full border border-[var(--color-ink)] bg-[var(--color-surface)] p-2 sm:p-3 group"
              >
                <ImageWithFallback
                  src={project.coverImageUrl}
                  alt={project.title}
                  containerClassName="aspect-[16/9] w-full"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.015]"
                />
              </button>
              <figcaption className="font-label text-xs text-[var(--color-ink-muted)] mt-2 flex items-center justify-between">
                <span>Fig. 01 — {project.title}</span>
                <span className="hidden sm:inline">Click plate to enlarge</span>
              </figcaption>
            </figure>
          )}

          {/* Asymmetric reading layout: 70% prose / 30% margin ledger */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
            <div className="lg:col-span-8 space-y-6">
              {paragraphs.length > 0 ? (
                paragraphs.map((para, idx) => {
                  if (para.startsWith('## ')) {
                    return (
                      <h2
                        key={idx}
                        className="font-headline text-2xl sm:text-3xl font-bold pt-4 border-t border-[var(--color-rule)] text-balance"
                      >
                        {para.replace(/^##\s+/, '')}
                      </h2>
                    );
                  }
                  if (para.startsWith('> ')) {
                    return (
                      <blockquote
                        key={idx}
                        className="py-6 border-y border-[var(--color-ink)] font-headline italic text-2xl leading-snug text-center my-6"
                      >
                        “{para.replace(/^>\s+/, '')}”
                      </blockquote>
                    );
                  }
                  return (
                    <p
                      key={idx}
                      className={`font-body text-[15px] sm:text-base leading-[1.85] max-w-[68ch] whitespace-pre-wrap ${
                        idx === 0 ? 'editorial-dropcap' : ''
                      }`}
                    >
                      {para}
                    </p>
                  );
                })
              ) : (
                <div className="paper-sheet-muted p-8 text-center">
                  <p className="font-body italic text-sm text-[var(--color-ink-muted)]">
                    The full article for this project has not been written yet. Add it anytime from the Editor Desk.
                  </p>
                </div>
              )}

              {/* Additional Gallery Plates */}
              {project.galleryUrls && project.galleryUrls.length > 0 && (
                <section className="pt-8 border-t border-[var(--color-rule)]">
                  <h3 className="font-headline text-2xl font-bold mb-5">Archive Plates</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {project.galleryUrls.map((url, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          setLightboxState({
                            images: gallery,
                            index: project.coverImageUrl ? idx + 1 : idx,
                            caption: `${project.title} — Plate ${idx + 1}`,
                          })
                        }
                        className="block border border-[var(--color-ink)] p-2 bg-[var(--color-surface)] group text-left"
                      >
                        <ImageWithFallback
                          src={url}
                          alt={`${project.title} plate ${idx + 1}`}
                          containerClassName="aspect-[4/3] w-full"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                        <span className="block font-label text-xs text-[var(--color-ink-muted)] mt-2 tabular-nums">
                          Plate {String(idx + 2).padStart(2, '0')}
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </div>

            {/* Margin Ledger Sidebar */}
            <aside className="lg:col-span-4 space-y-6 lg:border-l lg:border-[var(--color-rule)] lg:pl-8">
              <div>
                <h2 className="font-label text-xs uppercase tracking-[0.18em] text-[var(--color-rust)] pb-2 border-b border-[var(--color-ink)] mb-4">
                  Project Ledger
                </h2>
                <dl className="divide-y divide-[var(--color-rule)] text-sm">
                  {project.category && (
                    <div className="py-2.5 flex justify-between gap-4">
                      <dt className="font-label text-xs uppercase text-[var(--color-ink-muted)]">Section</dt>
                      <dd className="font-body text-right">{project.category}</dd>
                    </div>
                  )}
                  {project.year && (
                    <div className="py-2.5 flex justify-between gap-4">
                      <dt className="font-label text-xs uppercase text-[var(--color-ink-muted)]">Year</dt>
                      <dd className="font-body tabular-nums text-right">{project.year}</dd>
                    </div>
                  )}
                  {project.role && (
                    <div className="py-2.5 flex justify-between gap-4">
                      <dt className="font-label text-xs uppercase text-[var(--color-ink-muted)]">Role</dt>
                      <dd className="font-body text-right">{project.role}</dd>
                    </div>
                  )}
                  {project.technologies && project.technologies.length > 0 && (
                    <div className="py-3">
                      <dt className="font-label text-xs uppercase text-[var(--color-ink-muted)] mb-2">
                        Stack & Tools
                      </dt>
                      <dd className="font-body text-xs leading-relaxed text-[var(--color-ink)]">
                        {project.technologies.join(' · ')}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>

              {(safeGithub || safeDemo || (project.extraLinks && project.extraLinks.length > 0)) && (
                <div className="space-y-2.5 pt-2">
                  <h3 className="font-label text-xs uppercase tracking-[0.18em] text-[var(--color-ink-muted)] mb-3">
                    References
                  </h3>
                  {safeDemo && (
                    <a
                      href={safeDemo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between w-full px-4 py-3 border border-[var(--color-ink)] bg-[var(--color-mustard)] text-[var(--color-ink)] font-label text-xs uppercase tracking-[0.12em] hover:bg-[var(--color-ink)] hover:text-[var(--color-cream)] transition-colors"
                    >
                      <span className="inline-flex items-center gap-2">
                        <ExternalLink className="w-3.5 h-3.5" />
                        Live Demo
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {safeGithub && (
                    <a
                      href={safeGithub}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between w-full px-4 py-3 border border-[var(--color-ink)] bg-[var(--color-cream)] text-[var(--color-ink)] font-label text-xs uppercase tracking-[0.12em] hover:bg-[var(--color-ink)] hover:text-[var(--color-cream)] transition-colors"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Github className="w-3.5 h-3.5" />
                        Source Code
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {project.extraLinks?.map((link) => {
                    const safeExtra = sanitizeUrl(link.url);
                    if (!safeExtra) return null;
                    return (
                      <a
                        key={link.id}
                        href={safeExtra}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between w-full px-4 py-2.5 border border-[var(--color-rule)] hover:border-[var(--color-ink)] font-label text-xs uppercase tracking-[0.12em] transition-colors"
                      >
                        <span className="truncate">{link.label}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    );
                  })}
                </div>
              )}
            </aside>
          </div>
        </article>

        {/* Previous / Next Edition Spread */}
        {(prevProject || nextProject) && (
          <nav
            aria-label="Adjacent projects"
            className="mt-16 pt-8 border-t-2 border-[var(--color-ink)] grid grid-cols-1 sm:grid-cols-2 gap-6"
          >
            <div>
              {prevProject && (
                <button
                  type="button"
                  onClick={() => onNavigateProject(prevProject.slug)}
                  className="text-left group w-full p-4 paper-sheet-muted hover:border-[var(--color-ink)] transition-colors"
                >
                  <span className="inline-flex items-center gap-2 font-label text-xs uppercase tracking-[0.14em] text-[var(--color-ink-muted)] mb-1">
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Previous Dispatch
                  </span>
                  <span className="block font-headline text-xl font-bold group-hover:text-[var(--color-rust)] transition-colors">
                    {prevProject.title}
                  </span>
                </button>
              )}
            </div>
            <div className="sm:text-right">
              {nextProject && (
                <button
                  type="button"
                  onClick={() => onNavigateProject(nextProject.slug)}
                  className="sm:text-right text-left group w-full p-4 paper-sheet-muted hover:border-[var(--color-ink)] transition-colors"
                >
                  <span className="inline-flex items-center gap-2 font-label text-xs uppercase tracking-[0.14em] text-[var(--color-ink-muted)] mb-1">
                    Next Dispatch
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                  <span className="block font-headline text-xl font-bold group-hover:text-[var(--color-rust)] transition-colors">
                    {nextProject.title}
                  </span>
                </button>
              )}
            </div>
          </nav>
        )}
      </main>

      {lightboxState && (
        <LightboxModal
          images={lightboxState.images}
          currentIndex={lightboxState.index}
          caption={lightboxState.caption}
          onClose={() => setLightboxState(null)}
          onChangeIndex={(index) => setLightboxState((prev) => (prev ? { ...prev, index } : null))}
        />
      )}
    </div>
  );
}
