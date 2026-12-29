import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { AdminDashboard } from './components/AdminDashboard';
import { CustomCursor } from './components/CustomCursor';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProjectArticlePage } from './components/ProjectArticlePage';
import { PublicPortfolio } from './components/PublicPortfolio';
import { verifyPortfolioOwner, type OwnerVerification } from './lib/auth';
import { DEFAULT_SITE_SETTINGS, EDITORIAL_ASSETS } from './lib/defaults';
import { auth } from './lib/firebase';
import {
  fetchEntries,
  fetchProjects,
  fetchSections,
  fetchSiteSettings,
} from './lib/firestore';
import { sanitizeUrl } from './lib/storage';
import type {
  PortfolioEntry,
  PortfolioSection,
  ProjectArticle,
  SiteSettings,
} from './types/portfolio';

type AppRoute =
  | { view: 'home' }
  | { view: 'admin' }
  | { view: 'project'; slug: string };

function parseHashRoute(): AppRoute {
  const hash = window.location.hash || '#/';
  if (hash.startsWith('#/admin')) {
    return { view: 'admin' };
  }
  const projectMatch = hash.match(/^#\/project\/([^/?#]+)/);
  if (projectMatch) {
    return { view: 'project', slug: decodeURIComponent(projectMatch[1]) };
  }
  return { view: 'home' };
}

function PortfolioApp() {
  const [route, setRoute] = useState<AppRoute>(() => parseHashRoute());
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [ownerCheck, setOwnerCheck] = useState<OwnerVerification>({
    isAuthorized: false,
    reason: 'signed-out',
  });

  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [sections, setSections] = useState<PortfolioSection[]>([]);
  const [projects, setProjects] = useState<ProjectArticle[]>([]);
  const [entries, setEntries] = useState<PortfolioEntry[]>([]);
  const [loadingPublic, setLoadingPublic] = useState(true);

  // Hash routing listener
  useEffect(() => {
    const onHashChange = () => setRoute(parseHashRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Auth readiness & owner verification listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      const verification = await verifyPortfolioOwner(nextUser);
      setOwnerCheck(verification);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load published public portfolio data
  const refreshPublicData = useCallback(async () => {
    setLoadingPublic(true);
    try {
      const [loadedSettings, loadedSections, loadedProjects, loadedEntries] = await Promise.all([
        fetchSiteSettings(),
        fetchSections(false),
        fetchProjects(false),
        fetchEntries(false),
      ]);
      setSettings(loadedSettings);
      setSections(loadedSections);
      setProjects(loadedProjects);
      setEntries(loadedEntries);
    } catch (error) {
      console.error('Failed to load public portfolio data:', error);
    } finally {
      setLoadingPublic(false);
    }
  }, []);

  useEffect(() => {
    void refreshPublicData();
  }, [refreshPublicData]);

  // Apply dynamic theme colors, fonts, title, and favicon from Firestore settings
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--color-cream', settings.colors.cream);
    root.style.setProperty('--color-ink', settings.colors.ink);
    root.style.setProperty('--color-aged', settings.colors.agedPaper);
    root.style.setProperty('--color-mustard', settings.colors.mustard);
    root.style.setProperty('--color-rust', settings.colors.rust);

    root.style.setProperty('--font-headline', settings.fonts.headline);
    root.style.setProperty('--font-body', settings.fonts.body);
    root.style.setProperty('--font-label', settings.fonts.label);
    root.style.setProperty('--font-hand', settings.fonts.accent);

    document.title = settings.websiteTitle || 'The Curious Developer';

    const favUrl = sanitizeUrl(settings.faviconUrl);
    if (favUrl) {
      let link = document.querySelector<HTMLLinkElement>("link[rel='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = favUrl;
    }
  }, [settings]);

  const navigate = (hash: string) => {
    window.location.hash = hash;
    setRoute(parseHashRoute());
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const bgClass = `paper-canvas-${settings.backgroundStyle || 'newsprint'}`;
  const activeProject =
    route.view === 'project' ? projects.find((p) => p.slug === route.slug) : undefined;

  return (
    <div className={`min-h-screen relative ${bgClass}`}>
      {settings.showPaperTexture && (
        <div
          aria-hidden="true"
          className="paper-texture-overlay"
          style={{ backgroundImage: `url("${EDITORIAL_ASSETS.paperTexture}")` }}
        />
      )}

      <CustomCursor enabled={settings.showCustomCursor && route.view !== 'admin'} />

      <div className="relative z-10">
        {route.view === 'admin' ? (
          <AdminDashboard
            user={user}
            authReady={authReady}
            ownerCheck={ownerCheck}
            settings={settings}
            onSettingsSaved={(next) => setSettings(next)}
            onDataChanged={refreshPublicData}
            onBackHome={() => navigate('#/')}
            onOpenProject={(slug) => navigate(`#/project/${encodeURIComponent(slug)}`)}
          />
        ) : route.view === 'project' ? (
          activeProject ? (
            <ProjectArticlePage
              project={activeProject}
              allProjects={projects}
              settings={settings}
              onBackHome={() => navigate('#/')}
              onNavigateProject={(slug) => navigate(`#/project/${encodeURIComponent(slug)}`)}
            />
          ) : (
            <div className="min-h-screen flex items-center justify-center px-6 py-20">
              <div className="max-w-md w-full paper-sheet p-8 text-center space-y-5">
                <p className="font-label text-xs uppercase tracking-[0.18em] text-[var(--color-rust)]">
                  Archive Notice
                </p>
                <h1 className="font-headline text-3xl font-bold">Dispatch Not Found</h1>
                <p className="font-body text-sm text-[var(--color-ink-muted)]">
                  {loadingPublic
                    ? 'Locating this article in the archive…'
                    : 'This project may be unpublished, hidden, or removed.'}
                </p>
                <button
                  type="button"
                  onClick={() => navigate('#/')}
                  className="font-label text-xs uppercase tracking-[0.14em] px-5 py-3 bg-[var(--color-ink)] text-[var(--color-cream)] hover:bg-[var(--color-rust)] transition-colors"
                >
                  Back to Front Page
                </button>
              </div>
            </div>
          )
        ) : (
          <PublicPortfolio
            settings={settings}
            sections={sections}
            projects={projects}
            entries={entries}
            loading={loadingPublic}
            onOpenProject={(slug) => navigate(`#/project/${encodeURIComponent(slug)}`)}
            onOpenAdmin={() => navigate('#/admin')}
          />
        )}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PortfolioApp />
    </ErrorBoundary>
  );
}
