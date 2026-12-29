import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, ArrowUpRight, Lock, Mail, MapPin, Menu, Phone, X } from 'lucide-react';
import { DEFAULT_SECTIONS, EDITORIAL_ASSETS, ENTRY_SECTION_META } from '../lib/defaults';
import { sanitizeUrl } from '../lib/storage';
import type {
  EntrySectionType,
  PortfolioEntry,
  PortfolioSection,
  ProjectArticle,
  SiteSettings,
} from '../types/portfolio';
import { BlockRenderer } from './BlockRenderer';
import { ImageWithFallback } from './ImageWithFallback';
import { LightboxModal } from './LightboxModal';

gsap.registerPlugin(ScrollTrigger);

interface PublicPortfolioProps {
  settings: SiteSettings;
  sections: PortfolioSection[];
  projects: ProjectArticle[];
  entries: PortfolioEntry[];
  loading: boolean;
  onOpenProject: (slug: string) => void;
  onOpenAdmin: () => void;
}

const ENTRY_SLUGS = new Set<EntrySectionType>([
  'skills',
  'education',
  'certifications',
  'achievements',
  'experience',
  'interests',
]);

function ProjectTiltCard({
  project,
  index,
  onClick,
  featuredLayout,
}: {
  project: ProjectArticle;
  index: number;
  onClick: () => void;
  featuredLayout?: boolean;
}) {
  const cardRef = useRef<HTMLElement>(null);

  const handleMove = (e: React.MouseEvent<HTMLElement>) => {
    const el = cardRef.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    el.style.transform = `perspective(900px) rotateX(${(-y * 4.5).toFixed(2)}deg) rotateY(${(x * 5.5).toFixed(2)}deg) translateY(-3px)`;
  };

  const handleLeave = () => {
    if (cardRef.current) {
      cardRef.current.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)';
    }
  };

  return (
    <article
      ref={cardRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      onClick={onClick}
      data-cursor="interactive"
      className={`project-card-3d paper-sheet cursor-pointer group flex flex-col ${
        featuredLayout ? 'lg:col-span-2' : ''
      }`}
    >
      <div className="p-3 sm:p-4 border-b border-[var(--color-rule)] bg-[var(--color-surface)]/55">
        <ImageWithFallback
          src={project.coverImageUrl}
          alt={project.title}
          containerClassName={`w-full border border-[var(--color-rule)] ${
            featuredLayout ? 'aspect-[16/9]' : 'aspect-[4/3]'
          }`}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          fallbackLabel={`Dispatch ${String(index + 1).padStart(2, '0')}`}
        />
      </div>

      <div className="p-5 sm:p-6 flex flex-col flex-1 justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)] mb-2">
            <span className="tabular-nums text-[var(--color-rust)]">
              No. {String(index + 1).padStart(2, '0')}
            </span>
            {project.category && (
              <>
                <span aria-hidden="true">·</span>
                <span>{project.category}</span>
              </>
            )}
            {project.year && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{project.year}</span>
              </>
            )}
          </div>

          <h3
            className={`font-headline font-bold leading-tight text-balance group-hover:text-[var(--color-rust)] transition-colors ${
              featuredLayout ? 'text-3xl sm:text-4xl' : 'text-2xl'
            }`}
          >
            {project.title}
          </h3>

          {project.shortDescription && (
            <p className="font-body text-sm leading-relaxed text-[var(--color-ink-muted)] mt-2.5">
              {project.shortDescription}
            </p>
          )}
        </div>

        <div className="pt-3 border-t border-[var(--color-rule)] flex items-center justify-between gap-4">
          <span className="font-label text-xs text-[var(--color-ink-muted)] truncate">
            {project.technologies?.slice(0, 3).join(' · ') || project.role || 'Case Study'}
          </span>
          <span className="inline-flex items-center gap-1 font-label text-xs uppercase tracking-[0.12em] shrink-0 group-hover:text-[var(--color-rust)] transition-colors">
            Read <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>
    </article>
  );
}

export function PublicPortfolio({
  settings,
  sections,
  projects,
  entries,
  loading,
  onOpenProject,
  onOpenAdmin,
}: PublicPortfolioProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [lightboxState, setLightboxState] = useState<{
    images: string[];
    index: number;
    caption?: string;
  } | null>(null);

  // If no sections exist in Firestore yet, display the 10 empty initial sections gracefully
  const displaySections: PortfolioSection[] =
    sections.length > 0 ? sections : (DEFAULT_SECTIONS as PortfolioSection[]);

  // Formatted real date for the newspaper masthead dateline
  const editionDate = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  // Newspaper opening & scroll-triggered reveals (always preserves full legibility under reduced motion)
  useEffect(() => {
    const el = rootRef.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.masthead-reveal',
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.72, stagger: 0.08, ease: 'power3.out', clearProps: 'transform,opacity' },
      );

      gsap.utils.toArray<HTMLElement>('.section-reveal').forEach((sec) => {
        gsap.fromTo(
          sec,
          { opacity: 0.25, y: 22 },
          {
            opacity: 1,
            y: 0,
            duration: 0.65,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: sec,
              start: 'top 88%',
              once: true,
            },
          },
        );
      });
    }, el);

    return () => ctx.revert();
  }, [displaySections.length]);

  const jumpTo = (slug: string) => {
    setMobileMenuOpen(false);
    const target = document.getElementById(`section-${slug}`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const spacingClass =
    settings.layoutDensity === 'compact'
      ? 'py-10 sm:py-14'
      : settings.layoutDensity === 'editorial'
        ? 'py-12 sm:py-16'
        : 'py-14 sm:py-20';

  const hasContactData = Boolean(
    settings.contact.email ||
      settings.contact.phone ||
      settings.contact.location ||
      settings.contact.availability ||
      settings.socialLinks.length > 0,
  );

  const renderSectionContent = (section: PortfolioSection) => {
    const slug = section.slug.toLowerCase();

    // Introduction section sits inside the hero masthead composition
    if (slug === 'introduction') {
      return null;
    }

    // Projects section
    if (slug === 'projects') {
      if (projects.length === 0) {
        if (!section.showWhenEmpty) return null;
        return (
          <div className="paper-sheet-muted p-6 sm:p-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-5">
              <ImageWithFallback
                src=""
                alt="Empty project archive plate"
                containerClassName="aspect-[16/10] w-full"
                fallbackLabel="No Published Projects Yet"
              />
            </div>
            <div className="md:col-span-7 space-y-3">
              <p className="font-hand text-2xl text-[var(--color-rust)]">First issue awaiting stories</p>
              <p className="font-body text-sm sm:text-base leading-relaxed text-[var(--color-ink-muted)] max-w-[54ch]">
                Your published projects will appear here as interactive article cards. Each project automatically receives its own reading page.
              </p>
            </div>
          </div>
        );
      }

      return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {projects.map((proj, idx) => (
            <ProjectTiltCard
              key={proj.id}
              project={proj}
              index={idx}
              featuredLayout={proj.featured && projects.length > 2 && idx === 0}
              onClick={() => onOpenProject(proj.slug)}
            />
          ))}
        </div>
      );
    }

    // Contact section
    if (slug === 'contact') {
      return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-7 space-y-5">
            <p className="font-body text-base sm:text-lg leading-relaxed max-w-[56ch]">
              {settings.contact.note || section.description || 'Your contact note goes here.'}
            </p>
            {hasContactData ? (
              <dl className="divide-y divide-[var(--color-rule)] border-y border-[var(--color-rule)]">
                {settings.contact.email && (
                  <div className="py-3.5 flex flex-wrap items-center justify-between gap-2">
                    <dt className="inline-flex items-center gap-2 font-label text-xs uppercase tracking-[0.14em] text-[var(--color-ink-muted)]">
                      <Mail className="w-3.5 h-3.5" /> Email
                    </dt>
                    <dd>
                      <a
                        href={`mailto:${settings.contact.email}`}
                        className="font-body text-sm hover:text-[var(--color-rust)] underline underline-offset-4"
                      >
                        {settings.contact.email}
                      </a>
                    </dd>
                  </div>
                )}
                {settings.contact.phone && (
                  <div className="py-3.5 flex flex-wrap items-center justify-between gap-2">
                    <dt className="inline-flex items-center gap-2 font-label text-xs uppercase tracking-[0.14em] text-[var(--color-ink-muted)]">
                      <Phone className="w-3.5 h-3.5" /> Telephone
                    </dt>
                    <dd className="font-body text-sm tabular-nums">{settings.contact.phone}</dd>
                  </div>
                )}
                {settings.contact.location && (
                  <div className="py-3.5 flex flex-wrap items-center justify-between gap-2">
                    <dt className="inline-flex items-center gap-2 font-label text-xs uppercase tracking-[0.14em] text-[var(--color-ink-muted)]">
                      <MapPin className="w-3.5 h-3.5" /> Dispatch Desk
                    </dt>
                    <dd className="font-body text-sm">{settings.contact.location}</dd>
                  </div>
                )}
                {settings.contact.availability && (
                  <div className="py-3.5 flex flex-wrap items-center justify-between gap-2">
                    <dt className="font-label text-xs uppercase tracking-[0.14em] text-[var(--color-ink-muted)]">
                      Availability
                    </dt>
                    <dd className="font-body text-sm">{settings.contact.availability}</dd>
                  </div>
                )}
              </dl>
            ) : (
              <div className="paper-sheet-muted p-6">
                <p className="font-body italic text-sm text-[var(--color-ink-muted)]">
                  Your email, location, and social correspondence links can be added in the Editor Desk under Website Settings.
                </p>
              </div>
            )}

            {settings.socialLinks.length > 0 && (
              <div className="flex flex-wrap gap-4 pt-2">
                {settings.socialLinks.map((social) => {
                  const safeHref = sanitizeUrl(social.url);
                  if (!safeHref) return null;
                  return (
                    <a
                      key={social.id}
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-label text-xs uppercase tracking-[0.14em] underline underline-offset-4 hover:text-[var(--color-rust)] transition-colors"
                    >
                      <span>{social.label}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 paper-sheet p-6 flex flex-col justify-between gap-6">
            <div className="flex items-center justify-center py-4">
              <img
                src={EDITORIAL_ASSETS.compassNib}
                alt="Editorial colophon emblem"
                referrerPolicy="no-referrer"
                className="w-36 h-36 object-contain ink-cutout"
              />
            </div>
            <div className="text-center border-t border-[var(--color-rule)] pt-4">
              <p className="font-label text-xs uppercase tracking-[0.16em] text-[var(--color-ink-muted)]">
                {settings.ownerName || 'Portfolio Owner'}
              </p>
              <p className="font-hand text-2xl text-[var(--color-rust)] mt-1">
                {settings.masthead || 'The Curious Developer'}
              </p>
            </div>
          </div>
        </div>
      );
    }

    // Structured entry collections: skills, education, certifications, achievements, experience, interests
    if (ENTRY_SLUGS.has(slug as EntrySectionType)) {
      const sectionType = slug as EntrySectionType;
      const items = entries.filter((e) => e.sectionType === sectionType);

      if (items.length === 0) {
        if (!section.showWhenEmpty) return null;
        return (
          <div className="paper-sheet-muted p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="font-body italic text-sm text-[var(--color-ink-muted)]">
              {ENTRY_SECTION_META[sectionType].emptyHint}
            </p>
            <span className="font-label text-xs uppercase tracking-[0.14em] text-[var(--color-ink-muted)] shrink-0">
              Empty Column
            </span>
          </div>
        );
      }

      if (section.layout === 'columns' || sectionType === 'skills' || sectionType === 'interests') {
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-6">
            {items.map((item) => (
              <div key={item.id} className="border-t border-[var(--color-ink)] pt-4 space-y-2">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-headline text-xl font-bold">{item.title}</h3>
                  {item.level && (
                    <span className="font-label text-xs text-[var(--color-rust)] shrink-0">
                      {item.level}
                    </span>
                  )}
                </div>
                {(item.subtitle || item.period) && (
                  <p className="font-label text-xs uppercase tracking-[0.1em] text-[var(--color-ink-muted)]">
                    {[item.subtitle, item.period].filter(Boolean).join(' · ')}
                  </p>
                )}
                {item.description && (
                  <p className="font-body text-sm leading-relaxed text-[var(--color-ink-muted)]">
                    {item.description}
                  </p>
                )}
                {item.tags && item.tags.length > 0 && (
                  <p className="font-label text-xs text-[var(--color-ink-muted)] pt-1">
                    {item.tags.join(' · ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        );
      }

      if (sectionType === 'certifications' || section.layout === 'archive') {
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {items.map((item) => {
              const safeUrl = sanitizeUrl(item.url);
              return (
                <div key={item.id} className="paper-sheet p-5 flex gap-5 items-start">
                  {item.imageUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxState({
                          images: [item.imageUrl],
                          index: 0,
                          caption: item.title,
                        })
                      }
                      className="w-24 h-20 shrink-0 border border-[var(--color-ink)] overflow-hidden bg-[var(--color-surface)]"
                    >
                      <ImageWithFallback
                        src={item.imageUrl}
                        alt={item.title}
                        containerClassName="w-full h-full"
                      />
                    </button>
                  )}
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <p className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
                      {[item.subtitle, item.period].filter(Boolean).join(' · ') || 'Credential'}
                    </p>
                    <h3 className="font-headline text-xl font-bold leading-snug">{item.title}</h3>
                    {item.description && (
                      <p className="font-body text-sm leading-relaxed text-[var(--color-ink-muted)]">
                        {item.description}
                      </p>
                    )}
                    {safeUrl && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-label text-xs uppercase tracking-[0.12em] underline underline-offset-4 hover:text-[var(--color-rust)] pt-1"
                      >
                        Verify Credential <ArrowUpRight className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        );
      }

      // Editorial ledger rows (Experience, Education, Achievements)
      return (
        <div className="divide-y divide-[var(--color-ink)]/25 border-y border-[var(--color-ink)]">
          {items.map((item) => {
            const safeUrl = sanitizeUrl(item.url);
            return (
              <div
                key={item.id}
                className="py-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline"
              >
                <div className="md:col-span-3">
                  <p className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-rust)] tabular-nums">
                    {item.period || 'Date'}
                  </p>
                  {item.location && (
                    <p className="font-label text-xs text-[var(--color-ink-muted)] mt-1">
                      {item.location}
                    </p>
                  )}
                </div>
                <div className="md:col-span-9 space-y-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-headline text-2xl font-bold">{item.title}</h3>
                    {item.subtitle && (
                      <span className="font-body italic text-sm text-[var(--color-ink-muted)]">
                        {item.subtitle}
                      </span>
                    )}
                  </div>
                  {item.description && (
                    <p className="font-body text-sm sm:text-[15px] leading-relaxed text-[var(--color-ink-muted)] max-w-[68ch] whitespace-pre-wrap">
                      {item.description}
                    </p>
                  )}
                  {safeUrl && (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-label text-xs uppercase tracking-[0.12em] underline underline-offset-4 hover:text-[var(--color-rust)]"
                    >
                      Reference Link <ArrowUpRight className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    // About Me / Custom Sections with optional image & full content block builder output
    const hasCustomBody = Boolean(section.imageUrl || (section.blocks && section.blocks.length > 0));
    const descriptionText = section.description?.trim();

    if (!hasCustomBody && !descriptionText && !section.showWhenEmpty) {
      return null;
    }

    if (section.layout === 'split' && section.imageUrl) {
      return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="font-body text-base sm:text-lg leading-[1.85] max-w-[62ch] whitespace-pre-wrap editorial-dropcap">
              {descriptionText || 'Your narrative goes here.'}
            </p>
          </div>
          <figure className="lg:col-span-5">
            <div className="border border-[var(--color-ink)] p-2 bg-[var(--color-surface)] h-full">
              <ImageWithFallback
                src={section.imageUrl}
                alt={section.imageCaption || section.title}
                containerClassName="aspect-[4/3] lg:h-full w-full"
              />
            </div>
            {section.imageCaption && (
              <figcaption className="font-body text-xs italic text-[var(--color-ink-muted)] mt-2">
                {section.imageCaption}
              </figcaption>
            )}
          </figure>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        {section.imageUrl && (
          <figure className="max-w-4xl">
            <div className="border border-[var(--color-ink)] p-2 bg-[var(--color-surface)]">
              <ImageWithFallback
                src={section.imageUrl}
                alt={section.imageCaption || section.title}
                containerClassName="aspect-[16/9] w-full"
              />
            </div>
            {section.imageCaption && (
              <figcaption className="font-body text-xs italic text-[var(--color-ink-muted)] mt-2">
                {section.imageCaption}
              </figcaption>
            )}
          </figure>
        )}

        {descriptionText && (
          <p
            className={`font-body text-base leading-[1.85] whitespace-pre-wrap ${
              section.layout === 'columns' ? 'md:columns-2 md:gap-10' : 'max-w-[68ch] editorial-dropcap'
            }`}
          >
            {descriptionText}
          </p>
        )}

        {!descriptionText && !hasCustomBody && (
          <div className="paper-sheet-muted p-6 sm:p-8">
            <p className="font-body italic text-sm text-[var(--color-ink-muted)]">
              Your {section.title.toLowerCase()} content goes here.
            </p>
          </div>
        )}
      </div>
    );
  };

  // Sections rendered below hero (excluding Introduction which anchors the hero)
  const bodySections = displaySections.filter((s) => s.slug.toLowerCase() !== 'introduction');
  const introSection = displaySections.find((s) => s.slug.toLowerCase() === 'introduction');

  return (
    <div ref={rootRef} className="min-h-screen flex flex-col">
      {/* Clean 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[var(--color-cream)]/95 backdrop-blur-sm border-b border-[var(--color-ink)]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-headline font-bold text-lg sm:text-xl tracking-tight whitespace-nowrap shrink-0"
          >
            {settings.masthead || 'The Curious Developer'}
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-label uppercase tracking-[0.12em]">
            <button
              type="button"
              onClick={() => jumpTo('projects')}
              className="hover:text-[var(--color-rust)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {settings.navLabels.projects || 'Projects'}
            </button>
            <button
              type="button"
              onClick={() => jumpTo('about')}
              className="hover:text-[var(--color-rust)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {settings.navLabels.about || 'About'}
            </button>
            <button
              type="button"
              onClick={() => jumpTo('experience')}
              className="hover:text-[var(--color-rust)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {settings.navLabels.experience || 'Experience'}
            </button>
            <button
              type="button"
              onClick={() => jumpTo('contact')}
              className="hover:text-[var(--color-rust)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {settings.navLabels.contact || 'Contact'}
            </button>
          </nav>

          {/* Zone 3: 1 primary action + mobile menu button */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenAdmin}
              className="hidden sm:inline-flex items-center gap-1.5 font-label text-xs uppercase tracking-[0.14em] px-4 py-2 border border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-cream)] hover:bg-[var(--color-rust)] hover:border-[var(--color-rust)] transition-colors whitespace-nowrap shrink-0"
            >
              <Lock className="w-3 h-3" />
              <span>{settings.navLabels.admin || 'Editor Desk'}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 border border-[var(--color-ink)] text-[var(--color-ink)]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Navigation */}
        {mobileMenuOpen && (
          <nav className="md:hidden border-t border-[var(--color-ink)] bg-[var(--color-cream)] px-6 py-5 flex flex-col gap-4">
            <button type="button" onClick={() => jumpTo('projects')} className="text-left font-label text-sm uppercase tracking-[0.14em]">
              {settings.navLabels.projects || 'Projects'}
            </button>
            <button type="button" onClick={() => jumpTo('about')} className="text-left font-label text-sm uppercase tracking-[0.14em]">
              {settings.navLabels.about || 'About'}
            </button>
            <button type="button" onClick={() => jumpTo('experience')} className="text-left font-label text-sm uppercase tracking-[0.14em]">
              {settings.navLabels.experience || 'Experience'}
            </button>
            <button type="button" onClick={() => jumpTo('contact')} className="text-left font-label text-sm uppercase tracking-[0.14em]">
              {settings.navLabels.contact || 'Contact'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAdmin();
              }}
              className="mt-2 inline-flex items-center justify-center gap-2 font-label text-xs uppercase tracking-[0.14em] px-4 py-3 bg-[var(--color-ink)] text-[var(--color-cream)]"
            >
              <Lock className="w-3.5 h-3.5" />
              {settings.navLabels.admin || 'Editor Desk'}
            </button>
          </nav>
        )}
      </header>

      <main className="flex-1">
        {/* Newspaper Masthead & Hero Broadsheet */}
        <section
          id="section-introduction"
          className="max-w-[1280px] mx-auto px-4 sm:px-8 pt-6 sm:pt-10 pb-12 sm:pb-16"
        >
          {/* Dateline Strip */}
          <div className="masthead-reveal flex flex-wrap items-center justify-between gap-2 font-label text-xs uppercase tracking-[0.16em] text-[var(--color-ink-muted)] py-2 border-y border-[var(--color-ink)]">
            <span>{settings.editionLabel || 'First Edition'}</span>
            <span>{editionDate}</span>
            <span>{settings.ownerName || 'Portfolio Archive'}</span>
          </div>

          {/* Sculptural Newspaper Masthead */}
          <div className="masthead-reveal text-center py-6 sm:py-10">
            {settings.logoUrl && (
              <div className="flex justify-center mb-4">
                <img
                  src={sanitizeUrl(settings.logoUrl)}
                  alt={`${settings.masthead} emblem`}
                  referrerPolicy="no-referrer"
                  className="h-14 w-auto object-contain"
                />
              </div>
            )}
            <h1 className="font-headline font-black text-[clamp(2.65rem,7.2vw,6.4rem)] leading-[0.95] tracking-[-0.025em] text-balance">
              {settings.masthead || 'The Curious Developer'}
            </h1>
            <p className="font-body italic text-sm sm:text-base text-[var(--color-ink-muted)] mt-4 max-w-xl mx-auto">
              {settings.tagline || 'Your tagline goes here'}
            </p>
          </div>

          <div className="rule-double mb-8 sm:mb-12" />

          {/* Asymmetric Nicolo Miranda-Inspired Front-Page Collage Spread */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="masthead-reveal lg:col-span-6 flex flex-col justify-between gap-6">
              <div className="space-y-5">
                {settings.heroAnnotation && (
                  <p className="font-hand text-2xl sm:text-3xl text-[var(--color-rust)] -rotate-1 inline-block">
                    {settings.heroAnnotation}
                  </p>
                )}
                <h2 className="font-headline font-bold text-3xl sm:text-5xl leading-[1.08] tracking-tight text-balance">
                  {settings.introHeadline || 'Your headline goes here'}
                </h2>
                <p className="font-body text-base sm:text-[17px] leading-[1.82] max-w-[54ch] editorial-dropcap whitespace-pre-wrap">
                  {settings.introBody ||
                    introSection?.description ||
                    'Your introduction goes here'}
                </p>
              </div>

              <div className="pt-4 border-t border-[var(--color-rule)] flex flex-wrap items-center gap-5">
                <button
                  type="button"
                  onClick={() => jumpTo('projects')}
                  className="inline-flex items-center gap-2 font-label text-xs uppercase tracking-[0.14em] px-5 py-3 bg-[var(--color-ink)] text-[var(--color-cream)] hover:bg-[var(--color-rust)] transition-colors whitespace-nowrap"
                >
                  <span>Explore Archive</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => jumpTo('contact')}
                  className="font-label text-xs uppercase tracking-[0.14em] underline underline-offset-4 hover:text-[var(--color-rust)] transition-colors whitespace-nowrap"
                >
                  Write a Dispatch
                </button>
              </div>
            </div>

            {/* Collage Artwork Frame */}
            <div className="masthead-reveal lg:col-span-6 relative">
              <div className="paper-sheet p-4 sm:p-6 bg-[var(--color-surface)]/70 h-full flex flex-col justify-between">
                <div className="flex items-center justify-between font-label text-xs uppercase tracking-[0.14em] text-[var(--color-ink-muted)] pb-3 border-b border-[var(--color-rule)]">
                  <span>Front Page Illustration</span>
                  <span>Plate 01</span>
                </div>
                <div className="flex-1 flex items-center justify-center py-4 sm:py-6">
                  <ImageWithFallback
                    src={introSection?.imageUrl || EDITORIAL_ASSETS.printingPress}
                    alt={introSection?.imageCaption || 'Vintage letterpress engraving collage'}
                    containerClassName="w-full aspect-[4/3]"
                    className={`w-full h-full ${introSection?.imageUrl ? 'object-cover' : 'object-contain ink-cutout'}`}
                  />
                </div>
                <div className="flex items-center justify-between gap-4 pt-3 border-t border-[var(--color-rule)]">
                  <span className="font-body text-xs italic text-[var(--color-ink-muted)]">
                    {introSection?.imageCaption || 'Edition awaiting your personal photography and stories.'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {introSection?.blocks && introSection.blocks.length > 0 && (
            <BlockRenderer
              blocks={introSection.blocks}
              projects={projects}
              onOpenProject={onOpenProject}
              onOpenLightbox={(images, index, caption) =>
                setLightboxState({ images, index, caption })
              }
            />
          )}
        </section>

        {/* Moving Newsprint Marquee Divider */}
        <div className="marquee-wrapper overflow-hidden border-y-2 border-[var(--color-ink)] bg-[var(--color-mustard)]/25 py-3 select-none">
          <div className="marquee-track font-label text-xs uppercase tracking-[0.22em] text-[var(--color-ink)]">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex items-center gap-10 pr-10">
                <span>{settings.masthead || 'The Curious Developer'}</span>
                <span aria-hidden="true">◆</span>
                <span>{settings.editionLabel || 'First Edition'}</span>
                <span aria-hidden="true">◆</span>
                <span>{bodySections.map((s) => s.title).slice(0, 5).join(' · ')}</span>
                <span aria-hidden="true">◆</span>
                <span>Published Archive</span>
                <span aria-hidden="true">◆</span>
              </div>
            ))}
          </div>
        </div>

        {/* All Remaining Ordered Sections (Built-in + Unlimited Custom Sections) */}
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 divide-y divide-[var(--color-ink)]/25">
          {loading ? (
            <div className="py-20 text-center">
              <p className="font-label text-xs uppercase tracking-[0.18em] text-[var(--color-ink-muted)]">
                Setting the type…
              </p>
            </div>
          ) : (
            bodySections.map((section, idx) => {
              const content = renderSectionContent(section);
              const hasBlocks = Boolean(section.blocks && section.blocks.length > 0);
              if (!content && !hasBlocks) return null;

              const sectionNumber = String(idx + 2).padStart(2, '0');

              return (
                <section
                  key={section.id}
                  id={`section-${section.slug}`}
                  className={`section-reveal scroll-mt-20 ${spacingClass}`}
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-end mb-8 pb-4 border-b border-[var(--color-ink)]">
                    <div className="lg:col-span-8">
                      <div className="flex items-center gap-3 font-label text-xs uppercase tracking-[0.16em] text-[var(--color-ink-muted)] mb-2">
                        <span className="tabular-nums text-[var(--color-rust)]">
                          Section {sectionNumber}
                        </span>
                        {section.kind === 'custom' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Feature Column</span>
                          </>
                        )}
                      </div>
                      <h2 className="font-headline font-bold text-3xl sm:text-5xl tracking-tight leading-[1.04] text-balance">
                        {section.title}
                      </h2>
                    </div>
                    <div className="lg:col-span-4 lg:text-right">
                      {section.annotation && (
                        <p className="font-hand text-2xl text-[var(--color-rust)]">
                          {section.annotation}
                        </p>
                      )}
                      {section.description &&
                        section.slug !== 'about' &&
                        section.slug !== 'contact' &&
                        section.kind === 'builtin' && (
                          <p className="font-body text-xs italic text-[var(--color-ink-muted)] mt-1">
                            {section.description}
                          </p>
                        )}
                    </div>
                  </div>

                  {content}

                  {hasBlocks && (
                    <BlockRenderer
                      blocks={section.blocks}
                      projects={projects}
                      onOpenProject={onOpenProject}
                      onOpenLightbox={(images, index, caption) =>
                        setLightboxState({ images, index, caption })
                      }
                    />
                  )}
                </section>
              );
            })
          )}
        </div>
      </main>

      {/* Editorial Colophon Footer */}
      <footer className="border-t-2 border-[var(--color-ink)] bg-[var(--color-surface)]/75 mt-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-10">
          <div className="rule-double-thin mb-8" />
          <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-6">
            <div className="space-y-1.5">
              <p className="font-headline text-2xl font-bold">
                {settings.footerText || settings.masthead || 'The Curious Developer'}
              </p>
              <p className="font-body text-xs text-[var(--color-ink-muted)] max-w-md">
                {settings.footerNote || 'Edited and published independently from the Editor Desk.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-6 font-label text-xs uppercase tracking-[0.14em]">
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="hover:text-[var(--color-rust)] transition-colors"
              >
                Back to Top
              </button>
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-1.5 hover:text-[var(--color-rust)] transition-colors"
              >
                <Lock className="w-3 h-3" />
                Owner Sign-In
              </button>
            </div>
          </div>
          <p className="font-label text-xs text-[var(--color-ink-muted)] mt-8 tabular-nums">
            © {new Date().getFullYear()} {settings.ownerName || settings.websiteTitle || 'The Curious Developer'}
          </p>
        </div>
      </footer>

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
