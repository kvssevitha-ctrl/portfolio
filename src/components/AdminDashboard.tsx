import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Database,
  Download,
  Eye,
  EyeOff,
  FileText,
  FolderPlus,
  GripVertical,
  LayoutTemplate,
  Lock,
  LogOut,
  Menu,
  Pencil,
  Plus,
  RotateCcw,
  Settings,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { signInWithGoogle, signOutAdmin, type OwnerVerification } from '../lib/auth';
import { CLASSIC_PALETTE, DEFAULT_SECTIONS, ENTRY_SECTION_META, FONT_OPTIONS } from '../lib/defaults';
import {
  batchReorderCollection,
  createPortfolioBackup,
  deleteEntry,
  deleteProject,
  deleteSection,
  fetchEntries,
  fetchProjects,
  fetchSections,
  initializeDefaultSections,
  restorePortfolioBackup,
  saveEntry,
  saveProject,
  saveSection,
  saveSiteSettings,
  type PortfolioBackup,
} from '../lib/firestore';
import { makeSafeId } from '../lib/storage';
import type {
  BackgroundStyle,
  EntrySectionType,
  LayoutDensity,
  PortfolioEntry,
  PortfolioSection,
  ProjectArticle,
  SiteSettings,
} from '../types/portfolio';
import { ConfirmModal } from './admin/ConfirmModal';
import { EntryEditorModal } from './admin/EntryEditorModal';
import { ImageUploader } from './admin/ImageUploader';
import { OwnerSetupPanel } from './admin/OwnerSetupPanel';
import { ProjectEditorModal } from './admin/ProjectEditorModal';
import { SectionEditorModal } from './admin/SectionEditorModal';

interface AdminDashboardProps {
  user: User | null;
  authReady: boolean;
  ownerCheck: OwnerVerification;
  settings: SiteSettings;
  onSettingsSaved: (next: SiteSettings) => void;
  onDataChanged: () => Promise<void>;
  onBackHome: () => void;
  onOpenProject: (slug: string) => void;
}

type AdminTab =
  | 'overview'
  | 'settings'
  | 'sections'
  | 'projects'
  | 'entries'
  | 'backup'
  | 'setup';

const ENTRY_TYPES: EntrySectionType[] = [
  'skills',
  'education',
  'certifications',
  'achievements',
  'experience',
  'interests',
];

export function AdminDashboard({
  user,
  authReady,
  ownerCheck,
  settings,
  onSettingsSaved,
  onDataChanged,
  onBackHome,
  onOpenProject,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [activeEntryType, setActiveEntryType] = useState<EntrySectionType>('skills');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [adminSections, setAdminSections] = useState<PortfolioSection[]>([]);
  const [adminProjects, setAdminProjects] = useState<ProjectArticle[]>([]);
  const [adminEntries, setAdminEntries] = useState<PortfolioEntry[]>([]);
  const [loadingAdminData, setLoadingAdminData] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);

  const [editingSection, setEditingSection] = useState<{
    data: Omit<PortfolioSection, 'ownerId' | 'createdAt' | 'updatedAt'>;
    isNew: boolean;
  } | null>(null);
  const [editingProject, setEditingProject] = useState<{
    data: Omit<ProjectArticle, 'ownerId' | 'createdAt' | 'updatedAt'>;
    isNew: boolean;
  } | null>(null);
  const [editingEntry, setEditingEntry] = useState<{
    data: Omit<PortfolioEntry, 'ownerId' | 'createdAt' | 'updatedAt'>;
    isNew: boolean;
  } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{
    title: string;
    message: string;
    action: () => Promise<void>;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Drag-and-drop state
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3200);
  };

  const loadAllAdminData = async () => {
    setLoadingAdminData(true);
    setBannerError(null);
    try {
      const [secs, projs, ents] = await Promise.all([
        fetchSections(true),
        fetchProjects(true),
        fetchEntries(true),
      ]);
      setAdminSections(secs);
      setAdminProjects(projs);
      setAdminEntries(ents);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Failed to load admin records.');
    } finally {
      setLoadingAdminData(false);
    }
  };

  useEffect(() => {
    if (authReady && user && ownerCheck.isAuthorized) {
      void loadAllAdminData();
    }
  }, [authReady, user, ownerCheck.isAuthorized]);

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Google sign-in failed.';
      setAuthError(message.replace('Firebase: ', ''));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    await signOutAdmin();
    onBackHome();
  };

  // --- Gate 1: Auth loading ---
  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <p className="font-label text-xs uppercase tracking-[0.18em] text-[var(--color-ink-muted)]">
          Checking credentials…
        </p>
      </div>
    );
  }

  // --- Gate 2: Not signed in ---
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full paper-sheet p-8 sm:p-10 text-center space-y-6">
          <div className="inline-flex items-center justify-center w-12 h-12 border border-[var(--color-ink)] bg-[var(--color-surface)] mx-auto">
            <Lock className="w-5 h-5 text-[var(--color-rust)]" />
          </div>
          <div>
            <p className="font-label text-xs uppercase tracking-[0.18em] text-[var(--color-rust)] mb-2">
              Private Editor Desk
            </p>
            <h1 className="font-headline text-3xl sm:text-4xl font-bold leading-tight text-balance">
              Owner Sign-In
            </h1>
            <p className="font-body text-sm leading-relaxed text-[var(--color-ink-muted)] mt-3">
              Only the authorized portfolio owner may sign in to edit sections, projects, imagery, and appearance.
            </p>
          </div>
          <div className="rule-double-thin" />
          {authError && (
            <p className="p-3 border border-[var(--color-rust)] bg-[var(--color-rust)]/10 text-xs font-body text-[var(--color-rust)]">
              {authError}
            </p>
          )}
          <button
            type="button"
            disabled={authBusy}
            onClick={handleGoogleLogin}
            className="w-full inline-flex items-center justify-center gap-3 px-6 py-3.5 bg-[var(--color-ink)] text-[var(--color-cream)] font-label text-xs uppercase tracking-[0.14em] hover:bg-[var(--color-rust)] transition-colors disabled:opacity-60"
          >
            <span>{authBusy ? 'Opening Google…' : 'Continue with Google'}</span>
          </button>
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to Portfolio
          </button>
        </div>
      </div>
    );
  }

  // --- Gate 3: Signed in, NOT authorized owner ---
  if (!ownerCheck.isAuthorized) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12">
        <div className="max-w-lg w-full paper-sheet p-8 sm:p-10 text-center space-y-5">
          <p className="font-label text-xs uppercase tracking-[0.18em] text-[var(--color-rust)]">
            Access Denied
          </p>
          <h1 className="font-headline text-3xl font-bold leading-tight">
            Unauthorized Account
          </h1>
          <p className="font-body text-sm leading-relaxed text-[var(--color-ink-muted)]">
            Signed in as <strong className="text-[var(--color-ink)]">{user.email}</strong>. This Google account is not authorized to edit this portfolio.
          </p>
          <p className="font-body text-xs text-[var(--color-ink-muted)]">
            {ownerCheck.reason === 'unverified-email'
              ? 'Your Google email address is not verified.'
              : 'Public admin registration is disabled. Only the authorized owner UID or email can access the Editor Desk.'}
          </p>
          <div className="rule-double-thin my-2" />
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 font-label text-xs uppercase tracking-[0.12em] px-5 py-3 bg-[var(--color-ink)] text-[var(--color-cream)] hover:bg-[var(--color-rust)] transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="w-full sm:w-auto font-label text-xs uppercase tracking-[0.12em] px-5 py-3 border border-[var(--color-ink)] hover:bg-[var(--color-surface)] transition-colors"
            >
              View Public Site
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- Handlers for Authorized Owner ---
  const handleInitSections = async () => {
    setBannerError(null);
    try {
      const initialized = await initializeDefaultSections();
      setAdminSections(initialized);
      await onDataChanged();
      notify('Default 10 sections initialized in Firestore.');
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Could not initialize sections.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setBannerError(null);
    try {
      await saveSiteSettings(settingsDraft);
      onSettingsSaved(settingsDraft);
      await onDataChanged();
      notify('Website settings saved and published.');
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const reorderList = async (
    kind: 'sections' | 'projects' | 'entries',
    items: { id: string }[],
    fromIdx: number,
    toIdx: number,
  ) => {
    if (fromIdx === toIdx || toIdx < 0 || toIdx >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);

    if (kind === 'sections') {
      setAdminSections(next as PortfolioSection[]);
    } else if (kind === 'projects') {
      setAdminProjects(next as ProjectArticle[]);
    } else {
      const reorderedSubset = next as PortfolioEntry[];
      const others = adminEntries.filter((e) => e.sectionType !== activeEntryType);
      setAdminEntries([
        ...others,
        ...reorderedSubset.map((item, idx) => ({ ...item, order: idx })),
      ]);
    }

    try {
      await batchReorderCollection(
        kind,
        next.map((i) => i.id),
      );
      await onDataChanged();
      notify('Display order updated.');
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Could not save order.');
      await loadAllAdminData();
    }
  };

  const handleExportBackup = async () => {
    try {
      const backup = await createPortfolioBackup();
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `the-curious-developer-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      notify('Backup JSON downloaded.');
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as PortfolioBackup;
      await restorePortfolioBackup(parsed);
      await loadAllAdminData();
      await onDataChanged();
      notify('Backup restored to Firestore.');
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Invalid backup file.');
    } finally {
      e.target.value = '';
    }
  };

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutTemplate className="w-4 h-4" /> },
    { id: 'settings', label: 'Website Settings', icon: <Settings className="w-4 h-4" /> },
    { id: 'sections', label: 'Sections', icon: <FileText className="w-4 h-4" /> },
    { id: 'projects', label: 'Projects', icon: <FolderPlus className="w-4 h-4" /> },
    { id: 'entries', label: 'Content Managers', icon: <Pencil className="w-4 h-4" /> },
    { id: 'backup', label: 'Backup & Export', icon: <Database className="w-4 h-4" /> },
    { id: 'setup', label: 'Owner Setup & Rules', icon: <ShieldCheck className="w-4 h-4" /> },
  ];

  const displayedEntries = adminEntries
    .filter((e) => e.sectionType === activeEntryType)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const effectiveSectionsForList =
    adminSections.length > 0 ? adminSections : (DEFAULT_SECTIONS as PortfolioSection[]);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-cream)] text-[var(--color-ink)]">
      {/* Admin Top Bar */}
      <header className="sticky top-0 z-30 h-16 bg-[var(--color-cream)]/95 backdrop-blur-sm border-b-2 border-[var(--color-ink)] px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setDrawerOpen((v) => !v)}
            aria-label="Toggle dashboard navigation"
            className="lg:hidden p-2 border border-[var(--color-ink)]"
          >
            {drawerOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
          <span className="font-headline font-bold text-lg sm:text-xl truncate">
            Editor Desk
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 font-label text-xs uppercase tracking-[0.12em] px-3.5 py-2 border border-[var(--color-ink)] hover:bg-[var(--color-mustard)] transition-colors whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">View Site</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 font-label text-xs uppercase tracking-[0.12em] px-3.5 py-2 bg-[var(--color-ink)] text-[var(--color-cream)] hover:bg-[var(--color-rust)] transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex relative">
        {/* Sidebar Navigation */}
        <aside
          className={`${
            drawerOpen ? 'translate-x-0' : '-translate-x-full'
          } lg:translate-x-0 fixed lg:sticky top-16 left-0 z-20 h-[calc(100vh-4rem)] w-64 shrink-0 bg-[var(--color-surface)] border-r border-[var(--color-ink)] flex flex-col justify-between p-4 transition-transform duration-200`}
        >
          <nav className="space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setDrawerOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-left font-label text-xs uppercase tracking-[0.12em] border transition-colors ${
                  activeTab === item.id
                    ? 'bg-[var(--color-ink)] text-[var(--color-cream)] border-[var(--color-ink)]'
                    : 'border-transparent hover:border-[var(--color-ink)]/30 hover:bg-[var(--color-cream)]'
                }`}
              >
                {item.icon}
                <span className="truncate">{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="pt-4 border-t border-[var(--color-rule)] space-y-1">
            <p className="font-label text-xs uppercase tracking-[0.1em] text-[var(--color-ink-muted)] truncate">
              {user.email}
            </p>
            <p className="font-body text-xs italic text-[var(--color-ink-muted)]">
              Authorized Owner
            </p>
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 min-w-0 p-5 sm:p-8 lg:p-10 max-w-6xl">
          {toast && (
            <div className="mb-6 px-4 py-3 border border-[var(--color-ink)] bg-[var(--color-mustard)]/40 font-label text-xs uppercase tracking-[0.12em]">
              {toast}
            </div>
          )}
          {bannerError && (
            <div className="mb-6 px-4 py-3 border border-[var(--color-rust)] bg-[var(--color-rust)]/10 font-body text-xs text-[var(--color-rust)] break-words">
              {bannerError}
            </div>
          )}

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="border-b border-[var(--color-ink)] pb-4">
                <h1 className="font-headline text-3xl sm:text-4xl font-bold">Desk Overview</h1>
                <p className="font-body text-sm text-[var(--color-ink-muted)] mt-1">
                  Manage every headline, section, project dispatch, image, and color without touching code.
                </p>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="paper-sheet p-5">
                  <p className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">Sections</p>
                  <p className="font-headline text-4xl font-bold mt-2 tabular-nums">
                    {adminSections.length}
                  </p>
                </div>
                <div className="paper-sheet p-5">
                  <p className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">Projects</p>
                  <p className="font-headline text-4xl font-bold mt-2 tabular-nums">
                    {adminProjects.length}
                  </p>
                </div>
                <div className="paper-sheet p-5">
                  <p className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">Published</p>
                  <p className="font-headline text-4xl font-bold mt-2 tabular-nums">
                    {adminProjects.filter((p) => p.status === 'published' && !p.hidden).length +
                      adminEntries.filter((e) => e.status === 'published' && e.visible).length}
                  </p>
                </div>
                <div className="paper-sheet p-5">
                  <p className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">Drafts</p>
                  <p className="font-headline text-4xl font-bold mt-2 tabular-nums">
                    {adminProjects.filter((p) => p.status === 'draft').length +
                      adminEntries.filter((e) => e.status === 'draft').length +
                      adminSections.filter((s) => s.status === 'draft').length}
                  </p>
                </div>
              </div>

              {adminSections.length === 0 && !loadingAdminData && (
                <div className="paper-sheet p-6 space-y-4 bg-[var(--color-surface)]/65">
                  <h2 className="font-headline text-2xl font-bold">Prepare Your First Edition</h2>
                  <p className="font-body text-sm text-[var(--color-ink-muted)] max-w-[60ch]">
                    Your database starts completely empty. Click below to create the 10 empty default portfolio sections in Firestore so you can reorder, rename, hide, or customize them individually.
                  </p>
                  <button
                    type="button"
                    onClick={handleInitSections}
                    className="inline-flex items-center gap-2 font-label text-xs uppercase tracking-[0.14em] px-5 py-3 bg-[var(--color-ink)] text-[var(--color-cream)] hover:bg-[var(--color-rust)] transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Initialize 10 Default Sections
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('projects');
                    setEditingProject({
                      isNew: true,
                      data: {
                        id: makeSafeId('proj'),
                        slug: '',
                        title: '',
                        shortDescription: '',
                        fullArticle: '',
                        coverImageUrl: '',
                        galleryUrls: [],
                        technologies: [],
                        category: '',
                        year: String(new Date().getFullYear()),
                        role: '',
                        annotation: '',
                        githubUrl: '',
                        liveDemoUrl: '',
                        extraLinks: [],
                        featured: false,
                        hidden: false,
                        status: 'draft',
                        order: adminProjects.length,
                      },
                    });
                  }}
                  className="paper-sheet-muted p-5 text-left hover:border-[var(--color-ink)] transition-colors"
                >
                  <FolderPlus className="w-5 h-5 text-[var(--color-rust)] mb-2" />
                  <p className="font-headline text-xl font-bold">Add New Project</p>
                  <p className="font-body text-xs text-[var(--color-ink-muted)] mt-1">
                    Publish a case study article page
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('sections');
                    setEditingSection({
                      isNew: true,
                      data: {
                        id: makeSafeId('sec'),
                        slug: '',
                        title: '',
                        description: '',
                        kind: 'custom',
                        layout: 'broadsheet',
                        imageUrl: '',
                        imageCaption: '',
                        annotation: '',
                        blocks: [],
                        visible: true,
                        showWhenEmpty: true,
                        status: 'draft',
                        order: adminSections.length,
                      },
                    });
                  }}
                  className="paper-sheet-muted p-5 text-left hover:border-[var(--color-ink)] transition-colors"
                >
                  <Plus className="w-5 h-5 text-[var(--color-rust)] mb-2" />
                  <p className="font-headline text-xl font-bold">Add Custom Section</p>
                  <p className="font-body text-xs text-[var(--color-ink-muted)] mt-1">
                    Compose blocks in any layout
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  className="paper-sheet-muted p-5 text-left hover:border-[var(--color-ink)] transition-colors"
                >
                  <Settings className="w-5 h-5 text-[var(--color-rust)] mb-2" />
                  <p className="font-headline text-xl font-bold">Edit Masthead & Theme</p>
                  <p className="font-body text-xs text-[var(--color-ink-muted)] mt-1">
                    Change name, colors, fonts, and contact
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* WEBSITE SETTINGS TAB */}
          {activeTab === 'settings' && (
            <form onSubmit={handleSaveSettings} className="space-y-8 max-w-4xl">
              <div className="border-b border-[var(--color-ink)] pb-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-headline text-3xl sm:text-4xl font-bold">Website Settings</h1>
                  <p className="font-body text-sm text-[var(--color-ink-muted)] mt-1">
                    Identity, masthead, palette, fonts, navigation, social links, and contact details.
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="font-label text-xs uppercase tracking-[0.14em] px-6 py-3 bg-[var(--color-ink)] text-[var(--color-cream)] hover:bg-[var(--color-rust)] transition-colors disabled:opacity-50"
                >
                  {savingSettings ? 'Saving…' : 'Save Changes'}
                </button>
              </div>

              <div className="paper-sheet p-6 space-y-5">
                <h2 className="font-headline text-2xl font-bold border-b border-[var(--color-rule)] pb-2">
                  Identity & Front Page
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">Your Name</label>
                    <input
                      type="text"
                      value={settingsDraft.ownerName}
                      onChange={(e) => setSettingsDraft((p) => ({ ...p, ownerName: e.target.value }))}
                      placeholder="Your name goes here"
                      className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 text-sm font-body"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">Website Title</label>
                    <input
                      type="text"
                      value={settingsDraft.websiteTitle}
                      onChange={(e) => setSettingsDraft((p) => ({ ...p, websiteTitle: e.target.value }))}
                      className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 text-sm font-body"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">Newspaper Masthead</label>
                    <input
                      type="text"
                      value={settingsDraft.masthead}
                      onChange={(e) => setSettingsDraft((p) => ({ ...p, masthead: e.target.value }))}
                      className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 text-sm font-body"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">Edition Label</label>
                    <input
                      type="text"
                      value={settingsDraft.editionLabel}
                      onChange={(e) => setSettingsDraft((p) => ({ ...p, editionLabel: e.target.value }))}
                      className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 text-sm font-label"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">Tagline</label>
                  <input
                    type="text"
                    value={settingsDraft.tagline}
                    onChange={(e) => setSettingsDraft((p) => ({ ...p, tagline: e.target.value }))}
                    className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 text-sm font-body italic"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">Hero Headline</label>
                    <input
                      type="text"
                      value={settingsDraft.introHeadline}
                      onChange={(e) => setSettingsDraft((p) => ({ ...p, introHeadline: e.target.value }))}
                      className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 text-sm font-body"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">Hero Handwritten Note</label>
                    <input
                      type="text"
                      value={settingsDraft.heroAnnotation}
                      onChange={(e) => setSettingsDraft((p) => ({ ...p, heroAnnotation: e.target.value }))}
                      className="w-full px-3 py-1.5 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 font-hand text-xl"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">Introduction</label>
                  <textarea
                    rows={4}
                    value={settingsDraft.introBody}
                    onChange={(e) => setSettingsDraft((p) => ({ ...p, introBody: e.target.value }))}
                    className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 text-sm font-body leading-relaxed"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 border-t border-[var(--color-rule)]">
                  <ImageUploader
                    label="Logo Emblem"
                    value={settingsDraft.logoUrl}
                    folder="brand"
                    onChange={(logoUrl) => setSettingsDraft((p) => ({ ...p, logoUrl }))}
                    compact
                  />
                  <ImageUploader
                    label="Favicon"
                    value={settingsDraft.faviconUrl}
                    folder="brand"
                    onChange={(faviconUrl) => setSettingsDraft((p) => ({ ...p, faviconUrl }))}
                    compact
                  />
                </div>
              </div>

              {/* Colors, Fonts & Paper Texture */}
              <div className="paper-sheet p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-[var(--color-rule)] pb-2">
                  <h2 className="font-headline text-2xl font-bold">Palette, Type & Paper</h2>
                  <button
                    type="button"
                    onClick={() =>
                      setSettingsDraft((p) => ({ ...p, colors: { ...CLASSIC_PALETTE } }))
                    }
                    className="inline-flex items-center gap-1 font-label text-xs uppercase text-[var(--color-ink-muted)] hover:text-[var(--color-rust)]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reset Colors
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                  {(
                    [
                      ['cream', 'Aged Cream'],
                      ['ink', 'Dark Ink'],
                      ['agedPaper', 'Aged Paper'],
                      ['mustard', 'Mustard'],
                      ['rust', 'Rust'],
                    ] as const
                  ).map(([key, label]) => (
                    <div key={key} className="space-y-1.5">
                      <label className="font-label text-xs uppercase text-[var(--color-ink-muted)]">
                        {label}
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={settingsDraft.colors[key]}
                          onChange={(e) =>
                            setSettingsDraft((p) => ({
                              ...p,
                              colors: { ...p.colors, [key]: e.target.value },
                            }))
                          }
                          className="w-9 h-9 border border-[var(--color-ink)] bg-transparent cursor-pointer"
                        />
                        <span className="font-label text-xs">{settingsDraft.colors[key]}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div className="space-y-1.5">
                    <label className="font-label text-xs uppercase text-[var(--color-ink-muted)]">Headline Font</label>
                    <select
                      value={settingsDraft.fonts.headline}
                      onChange={(e) =>
                        setSettingsDraft((p) => ({
                          ...p,
                          fonts: { ...p.fonts, headline: e.target.value },
                        }))
                      }
                      className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 text-sm font-body"
                    >
                      {FONT_OPTIONS.headline.map((f) => (
                        <option key={f.value} value={f.value}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-label text-xs uppercase text-[var(--color-ink-muted)]">Body Font</label>
                    <select
                      value={settingsDraft.fonts.body}
                      onChange={(e) =>
                        setSettingsDraft((p) => ({
                          ...p,
                          fonts: { ...p.fonts, body: e.target.value },
                        }))
                      }
                      className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 text-sm font-body"
                    >
                      {FONT_OPTIONS.body.map((f) => (
                        <option key={f.value} value={f.value}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-label text-xs uppercase text-[var(--color-ink-muted)]">Background Style</label>
                    <select
                      value={settingsDraft.backgroundStyle}
                      onChange={(e) =>
                        setSettingsDraft((p) => ({
                          ...p,
                          backgroundStyle: e.target.value as BackgroundStyle,
                        }))
                      }
                      className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 text-sm font-label"
                    >
                      <option value="newsprint">Vintage Newsprint</option>
                      <option value="grain">Subtle Paper Grain</option>
                      <option value="halftone">Halftone Dot Screen</option>
                      <option value="clean">Clean Aged Cream</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-label text-xs uppercase text-[var(--color-ink-muted)]">Layout Spacing</label>
                    <select
                      value={settingsDraft.layoutDensity}
                      onChange={(e) =>
                        setSettingsDraft((p) => ({
                          ...p,
                          layoutDensity: e.target.value as LayoutDensity,
                        }))
                      }
                      className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-ink)]/40 text-sm font-label"
                    >
                      <option value="broadsheet">Broadsheet (Airy)</option>
                      <option value="editorial">Editorial (Balanced)</option>
                      <option value="compact">Compact</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap gap-6 pt-2">
                  <label className="flex items-center gap-2 text-sm font-body cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settingsDraft.showPaperTexture}
                      onChange={(e) =>
                        setSettingsDraft((p) => ({ ...p, showPaperTexture: e.target.checked }))
                      }
                      className="accent-[var(--color-ink)] w-4 h-4"
                    />
                    <span>Show vintage newsprint texture overlay</span>
                  </label>
                  <label className="flex items-center gap-2 text-sm font-body cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settingsDraft.showCustomCursor}
                      onChange={(e) =>
                        setSettingsDraft((p) => ({ ...p, showCustomCursor: e.target.checked }))
                      }
                      className="accent-[var(--color-ink)] w-4 h-4"
                    />
                    <span>Enable desktop ink-dot cursor</span>
                  </label>
                </div>
              </div>

              {/* Navigation & Footer */}
              <div className="paper-sheet p-6 space-y-5">
                <h2 className="font-headline text-2xl font-bold border-b border-[var(--color-rule)] pb-2">
                  Navigation Labels & Footer
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {(['projects', 'about', 'experience', 'contact', 'admin'] as const).map((key) => (
                    <div key={key} className="space-y-1">
                      <label className="font-label text-xs uppercase text-[var(--color-ink-muted)]">
                        {key}
                      </label>
                      <input
                        type="text"
                        value={settingsDraft.navLabels[key]}
                        onChange={(e) =>
                          setSettingsDraft((p) => ({
                            ...p,
                            navLabels: { ...p.navLabels, [key]: e.target.value },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 bg-[var(--color-cream)] border border-[var(--color-rule)] text-xs font-label"
                      />
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="font-label text-xs uppercase text-[var(--color-ink-muted)]">Footer Title</label>
                    <input
                      type="text"
                      value={settingsDraft.footerText}
                      onChange={(e) => setSettingsDraft((p) => ({ ...p, footerText: e.target.value }))}
                      className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-rule)] text-sm font-body"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-label text-xs uppercase text-[var(--color-ink-muted)]">Footer Note</label>
                    <input
                      type="text"
                      value={settingsDraft.footerNote}
                      onChange={(e) => setSettingsDraft((p) => ({ ...p, footerNote: e.target.value }))}
                      className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-rule)] text-sm font-body"
                    />
                  </div>
                </div>
              </div>

              {/* Contact & Social Links */}
              <div className="paper-sheet p-6 space-y-5">
                <h2 className="font-headline text-2xl font-bold border-b border-[var(--color-rule)] pb-2">
                  Contact Information & Social Links
                </h2>
                <p className="font-body text-xs text-[var(--color-ink-muted)]">
                  Fields entered here are displayed publicly in the Contact section of your portfolio. Leave blank anything you prefer to keep private.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="email"
                    placeholder="Email address"
                    value={settingsDraft.contact.email}
                    onChange={(e) =>
                      setSettingsDraft((p) => ({ ...p, contact: { ...p.contact, email: e.target.value } }))
                    }
                    className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-rule)] text-sm font-body"
                  />
                  <input
                    type="text"
                    placeholder="Phone (optional)"
                    value={settingsDraft.contact.phone}
                    onChange={(e) =>
                      setSettingsDraft((p) => ({ ...p, contact: { ...p.contact, phone: e.target.value } }))
                    }
                    className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-rule)] text-sm font-label"
                  />
                  <input
                    type="text"
                    placeholder="Location / City"
                    value={settingsDraft.contact.location}
                    onChange={(e) =>
                      setSettingsDraft((p) => ({ ...p, contact: { ...p.contact, location: e.target.value } }))
                    }
                    className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-rule)] text-sm font-body"
                  />
                  <input
                    type="text"
                    placeholder="Availability note"
                    value={settingsDraft.contact.availability}
                    onChange={(e) =>
                      setSettingsDraft((p) => ({ ...p, contact: { ...p.contact, availability: e.target.value } }))
                    }
                    className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-rule)] text-sm font-body"
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Contact section note..."
                  value={settingsDraft.contact.note}
                  onChange={(e) =>
                    setSettingsDraft((p) => ({ ...p, contact: { ...p.contact, note: e.target.value } }))
                  }
                  className="w-full px-3 py-2 bg-[var(--color-cream)] border border-[var(--color-rule)] text-sm font-body"
                />

                <div className="space-y-2 pt-2 border-t border-[var(--color-rule)]">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-xs uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
                      Social Links
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSettingsDraft((p) => ({
                          ...p,
                          socialLinks: [
                            ...p.socialLinks.slice(0, 9),
                            { id: makeSafeId('soc'), label: '', url: '' },
                          ],
                        }))
                      }
                      className="inline-flex items-center gap-1 font-label text-xs uppercase hover:text-[var(--color-rust)]"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Social Link
                    </button>
                  </div>
                  {settingsDraft.socialLinks.map((soc, i) => (
                    <div key={soc.id} className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        placeholder="Label (e.g. GitHub)"
                        value={soc.label}
                        onChange={(e) =>
                          setSettingsDraft((p) => ({
                            ...p,
                            socialLinks: p.socialLinks.map((item, idx) =>
                              idx === i ? { ...item, label: e.target.value } : item,
                            ),
                          }))
                        }
                        className="sm:w-44 px-3 py-2 text-xs font-body bg-[var(--color-cream)] border border-[var(--color-rule)]"
                      />
                      <input
                        type="url"
                        placeholder="https://..."
                        value={soc.url}
                        onChange={(e) =>
                          setSettingsDraft((p) => ({
                            ...p,
                            socialLinks: p.socialLinks.map((item, idx) =>
                              idx === i ? { ...item, url: e.target.value } : item,
                            ),
                          }))
                        }
                        className="flex-1 px-3 py-2 text-xs font-label bg-[var(--color-cream)] border border-[var(--color-rule)]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setSettingsDraft((p) => ({
                            ...p,
                            socialLinks: p.socialLinks.filter((_, idx) => idx !== i),
                          }))
                        }
                        className="p-2 text-[var(--color-rust)] border border-[var(--color-rule)]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </form>
          )}

          {/* SECTIONS MANAGER TAB */}
          {activeTab === 'sections' && (
            <div className="space-y-6">
              <div className="border-b border-[var(--color-ink)] pb-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-headline text-3xl sm:text-4xl font-bold">Sections</h1>
                  <p className="font-body text-sm text-[var(--color-ink-muted)] mt-1">
                    Drag to reorder, edit layouts, toggle visibility, or add unlimited custom sections with content blocks.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {adminSections.length === 0 && (
                    <button
                      type="button"
                      onClick={handleInitSections}
                      className="font-label text-xs uppercase tracking-[0.12em] px-4 py-2.5 border border-[var(--color-ink)] hover:bg-[var(--color-mustard)] transition-colors"
                    >
                      Initialize Default 10
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setEditingSection({
                        isNew: true,
                        data: {
                          id: makeSafeId('sec'),
                          slug: '',
                          title: '',
                          description: '',
                          kind: 'custom',
                          layout: 'broadsheet',
                          imageUrl: '',
                          imageCaption: '',
                          annotation: '',
                          blocks: [],
                          visible: true,
                          showWhenEmpty: true,
                          status: 'draft',
                          order: adminSections.length,
                        },
                      })
                    }
                    className="inline-flex items-center gap-2 font-label text-xs uppercase tracking-[0.12em] px-4 py-2.5 bg-[var(--color-ink)] text-[var(--color-cream)] hover:bg-[var(--color-rust)] transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Add New Section
                  </button>
                </div>
              </div>

              <div className="divide-y divide-[var(--color-ink)]/25 border-y border-[var(--color-ink)]">
                {effectiveSectionsForList.map((sec, idx) => {
                  const persisted = adminSections.some((s) => s.id === sec.id);
                  return (
                    <div
                      key={sec.id}
                      draggable={persisted}
                      onDragStart={() => setDragIndex(idx)}
                      onDragOver={(e) => {
                        if (persisted) e.preventDefault();
                      }}
                      onDrop={() => {
                        if (persisted && dragIndex !== null) {
                          void reorderList('sections', adminSections, dragIndex, idx);
                        }
                        setDragIndex(null);
                      }}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[var(--color-surface)]/45 px-2 transition-colors"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span className="mt-1 text-[var(--color-ink-muted)] cursor-grab" aria-hidden="true">
                          <GripVertical className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 font-label text-xs uppercase tracking-[0.1em] text-[var(--color-ink-muted)]">
                            <span className="tabular-nums text-[var(--color-rust)]">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span>{sec.kind === 'custom' ? 'Custom' : 'Built-in'}</span>
                            <span>·</span>
                            <span>{sec.status}</span>
                            {!sec.visible && (
                              <>
                                <span>·</span>
                                <span className="text-[var(--color-rust)]">Hidden</span>
                              </>
                            )}
                            {sec.blocks && sec.blocks.length > 0 && (
                              <>
                                <span>·</span>
                                <span className="tabular-nums">{sec.blocks.length} blocks</span>
                              </>
                            )}
                          </div>
                          <h3 className="font-headline text-xl font-bold truncate">{sec.title}</h3>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0 pl-7 sm:pl-0">
                        {persisted && (
                          <>
                            <button
                              type="button"
                              onClick={() => void reorderList('sections', adminSections, idx, idx - 1)}
                              disabled={idx === 0}
                              aria-label="Move up"
                              className="p-2 border border-[var(--color-rule)] hover:border-[var(--color-ink)] disabled:opacity-35"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void reorderList('sections', adminSections, idx, idx + 1)}
                              disabled={idx === adminSections.length - 1}
                              aria-label="Move down"
                              className="p-2 border border-[var(--color-rule)] hover:border-[var(--color-ink)] disabled:opacity-35"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await saveSection({ ...sec, visible: !sec.visible });
                                await loadAllAdminData();
                                await onDataChanged();
                                notify(sec.visible ? 'Section hidden.' : 'Section restored.');
                              }}
                              aria-label={sec.visible ? 'Hide section' : 'Restore section'}
                              className="p-2 border border-[var(--color-rule)] hover:border-[var(--color-ink)]"
                            >
                              {sec.visible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => setEditingSection({ isNew: false, data: sec })}
                          className="inline-flex items-center gap-1.5 font-label text-xs uppercase px-3 py-2 border border-[var(--color-ink)] hover:bg-[var(--color-mustard)] transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        {persisted && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({
                                title: `Delete "${sec.title}"?`,
                                message: 'This removes the section and its custom content blocks from Firestore.',
                                action: async () => {
                                  await deleteSection(sec.id);
                                  await loadAllAdminData();
                                  await onDataChanged();
                                  notify('Section deleted.');
                                },
                              })
                            }
                            aria-label="Delete section"
                            className="p-2 border border-[var(--color-rule)] text-[var(--color-rust)] hover:border-[var(--color-rust)]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* PROJECTS MANAGER TAB */}
          {activeTab === 'projects' && (
            <div className="space-y-6">
              <div className="border-b border-[var(--color-ink)] pb-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-headline text-3xl sm:text-4xl font-bold">Projects</h1>
                  <p className="font-body text-sm text-[var(--color-ink-muted)] mt-1">
                    Each published project gets its own full article page with galleries, tech stack, and links.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setEditingProject({
                      isNew: true,
                      data: {
                        id: makeSafeId('proj'),
                        slug: '',
                        title: '',
                        shortDescription: '',
                        fullArticle: '',
                        coverImageUrl: '',
                        galleryUrls: [],
                        technologies: [],
                        category: '',
                        year: String(new Date().getFullYear()),
                        role: '',
                        annotation: '',
                        githubUrl: '',
                        liveDemoUrl: '',
                        extraLinks: [],
                        featured: false,
                        hidden: false,
                        status: 'draft',
                        order: adminProjects.length,
                      },
                    })
                  }
                  className="inline-flex items-center gap-2 font-label text-xs uppercase tracking-[0.12em] px-4 py-2.5 bg-[var(--color-ink)] text-[var(--color-cream)] hover:bg-[var(--color-rust)] transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Add Project
                </button>
              </div>

              {adminProjects.length === 0 ? (
                <div className="paper-sheet-muted p-10 text-center space-y-2">
                  <p className="font-headline text-2xl font-bold">No projects yet</p>
                  <p className="font-body text-sm text-[var(--color-ink-muted)]">
                    Click Add Project above to draft or publish your first case study.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[var(--color-ink)]/25 border-y border-[var(--color-ink)]">
                  {adminProjects.map((proj, idx) => (
                    <div
                      key={proj.id}
                      draggable
                      onDragStart={() => setDragIndex(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragIndex !== null) {
                          void reorderList('projects', adminProjects, dragIndex, idx);
                        }
                        setDragIndex(null);
                      }}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[var(--color-surface)]/45 px-2"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span className="mt-1 text-[var(--color-ink-muted)] cursor-grab" aria-hidden="true">
                          <GripVertical className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 font-label text-xs uppercase tracking-[0.1em] text-[var(--color-ink-muted)]">
                            <span className="tabular-nums text-[var(--color-rust)]">
                              No. {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span>{proj.status}</span>
                            {proj.hidden && (
                              <>
                                <span>·</span>
                                <span className="text-[var(--color-rust)]">Hidden</span>
                              </>
                            )}
                            {proj.featured && (
                              <>
                                <span>·</span>
                                <span>Featured</span>
                              </>
                            )}
                          </div>
                          <h3 className="font-headline text-xl font-bold truncate">{proj.title}</h3>
                          <p className="font-body text-xs text-[var(--color-ink-muted)] truncate max-w-xl">
                            {proj.shortDescription}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0 pl-7 sm:pl-0">
                        <button
                          type="button"
                          onClick={() => void reorderList('projects', adminProjects, idx, idx - 1)}
                          disabled={idx === 0}
                          aria-label="Move project up"
                          className="p-2 border border-[var(--color-rule)] hover:border-[var(--color-ink)] disabled:opacity-35"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void reorderList('projects', adminProjects, idx, idx + 1)}
                          disabled={idx === adminProjects.length - 1}
                          aria-label="Move project down"
                          className="p-2 border border-[var(--color-rule)] hover:border-[var(--color-ink)] disabled:opacity-35"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        {proj.status === 'published' && !proj.hidden && (
                          <button
                            type="button"
                            onClick={() => onOpenProject(proj.slug)}
                            aria-label="Open article"
                            className="p-2 border border-[var(--color-rule)] hover:border-[var(--color-ink)]"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setEditingProject({ isNew: false, data: proj })}
                          className="inline-flex items-center gap-1.5 font-label text-xs uppercase px-3 py-2 border border-[var(--color-ink)] hover:bg-[var(--color-mustard)] transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({
                              title: `Delete "${proj.title}"?`,
                              message: 'This permanently removes the project article from your portfolio.',
                              action: async () => {
                                await deleteProject(proj.id);
                                await loadAllAdminData();
                                await onDataChanged();
                                notify('Project deleted.');
                              },
                            })
                          }
                          aria-label="Delete project"
                          className="p-2 border border-[var(--color-rule)] text-[var(--color-rust)] hover:border-[var(--color-rust)]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* OTHER CONTENT MANAGERS TAB */}
          {activeTab === 'entries' && (
            <div className="space-y-6">
              <div className="border-b border-[var(--color-ink)] pb-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-headline text-3xl sm:text-4xl font-bold">
                    {ENTRY_SECTION_META[activeEntryType].label}
                  </h1>
                  <p className="font-body text-sm text-[var(--color-ink-muted)] mt-1">
                    Add, edit, hide, delete, and reorder entries across your portfolio sections.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setEditingEntry({
                      isNew: true,
                      data: {
                        id: makeSafeId('ent'),
                        sectionType: activeEntryType,
                        title: '',
                        subtitle: '',
                        period: '',
                        location: '',
                        description: '',
                        url: '',
                        imageUrl: '',
                        tags: [],
                        level: '',
                        visible: true,
                        status: 'published',
                        order: displayedEntries.length,
                      },
                    })
                  }
                  className="inline-flex items-center gap-2 font-label text-xs uppercase tracking-[0.12em] px-4 py-2.5 bg-[var(--color-ink)] text-[var(--color-cream)] hover:bg-[var(--color-rust)] transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Add {ENTRY_SECTION_META[activeEntryType].singular}
                </button>
              </div>

              {/* Section Type Tabs */}
              <div className="flex flex-wrap gap-1.5 border-b border-[var(--color-rule)] pb-3">
                {ENTRY_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setActiveEntryType(type)}
                    className={`font-label text-xs uppercase tracking-[0.12em] px-3.5 py-2 border transition-colors whitespace-nowrap ${
                      activeEntryType === type
                        ? 'bg-[var(--color-mustard)] border-[var(--color-ink)] text-[var(--color-ink)]'
                        : 'border-[var(--color-rule)] hover:border-[var(--color-ink)]'
                    }`}
                  >
                    {ENTRY_SECTION_META[type].label}
                  </button>
                ))}
              </div>

              {displayedEntries.length === 0 ? (
                <div className="paper-sheet-muted p-10 text-center">
                  <p className="font-body italic text-sm text-[var(--color-ink-muted)]">
                    No entries in {ENTRY_SECTION_META[activeEntryType].label} yet.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[var(--color-ink)]/25 border-y border-[var(--color-ink)]">
                  {displayedEntries.map((ent, idx) => (
                    <div
                      key={ent.id}
                      draggable
                      onDragStart={() => setDragIndex(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragIndex !== null) {
                          void reorderList('entries', displayedEntries, dragIndex, idx);
                        }
                        setDragIndex(null);
                      }}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[var(--color-surface)]/45 px-2"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span className="mt-1 text-[var(--color-ink-muted)] cursor-grab" aria-hidden="true">
                          <GripVertical className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 font-label text-xs uppercase tracking-[0.1em] text-[var(--color-ink-muted)]">
                            {ent.period && <span>{ent.period}</span>}
                            <span>{ent.status}</span>
                            {!ent.visible && (
                              <>
                                <span>·</span>
                                <span className="text-[var(--color-rust)]">Hidden</span>
                              </>
                            )}
                          </div>
                          <h3 className="font-headline text-xl font-bold truncate">{ent.title}</h3>
                          {ent.subtitle && (
                            <p className="font-body text-xs italic text-[var(--color-ink-muted)] truncate">
                              {ent.subtitle}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0 pl-7 sm:pl-0">
                        <button
                          type="button"
                          onClick={() => void reorderList('entries', displayedEntries, idx, idx - 1)}
                          disabled={idx === 0}
                          aria-label="Move entry up"
                          className="p-2 border border-[var(--color-rule)] hover:border-[var(--color-ink)] disabled:opacity-35"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void reorderList('entries', displayedEntries, idx, idx + 1)}
                          disabled={idx === displayedEntries.length - 1}
                          aria-label="Move entry down"
                          className="p-2 border border-[var(--color-rule)] hover:border-[var(--color-ink)] disabled:opacity-35"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await saveEntry({ ...ent, visible: !ent.visible });
                            await loadAllAdminData();
                            await onDataChanged();
                            notify(ent.visible ? 'Entry hidden.' : 'Entry restored.');
                          }}
                          aria-label={ent.visible ? 'Hide entry' : 'Show entry'}
                          className="p-2 border border-[var(--color-rule)] hover:border-[var(--color-ink)]"
                        >
                          {ent.visible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingEntry({ isNew: false, data: ent })}
                          className="inline-flex items-center gap-1.5 font-label text-xs uppercase px-3 py-2 border border-[var(--color-ink)] hover:bg-[var(--color-mustard)] transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({
                              title: `Delete "${ent.title}"?`,
                              message: 'This permanently removes this entry from your portfolio.',
                              action: async () => {
                                await deleteEntry(ent.id);
                                await loadAllAdminData();
                                await onDataChanged();
                                notify('Entry deleted.');
                              },
                            })
                          }
                          aria-label="Delete entry"
                          className="p-2 border border-[var(--color-rule)] text-[var(--color-rust)] hover:border-[var(--color-rust)]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* BACKUP & EXPORT TAB */}
          {activeTab === 'backup' && (
            <div className="space-y-6 max-w-3xl">
              <div className="border-b border-[var(--color-ink)] pb-4">
                <h1 className="font-headline text-3xl sm:text-4xl font-bold">Backup & Export</h1>
                <p className="font-body text-sm text-[var(--color-ink-muted)] mt-1">
                  Download a complete JSON snapshot of your settings, sections, projects, and entries, or restore from a previous backup.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="paper-sheet p-6 space-y-4">
                  <Download className="w-6 h-6 text-[var(--color-rust)]" />
                  <h2 className="font-headline text-2xl font-bold">Export JSON Backup</h2>
                  <p className="font-body text-sm text-[var(--color-ink-muted)]">
                    Saves every website setting, section, block, project article, and entry into one portable JSON archive.
                  </p>
                  <button
                    type="button"
                    onClick={handleExportBackup}
                    className="font-label text-xs uppercase tracking-[0.14em] px-5 py-3 bg-[var(--color-ink)] text-[var(--color-cream)] hover:bg-[var(--color-rust)] transition-colors"
                  >
                    Download Backup
                  </button>
                </div>

                <div className="paper-sheet p-6 space-y-4">
                  <Upload className="w-6 h-6 text-[var(--color-rust)]" />
                  <h2 className="font-headline text-2xl font-bold">Restore From Backup</h2>
                  <p className="font-body text-sm text-[var(--color-ink-muted)]">
                    Import a previously exported JSON backup file to restore your content into Firestore.
                  </p>
                  <label className="inline-block font-label text-xs uppercase tracking-[0.14em] px-5 py-3 border border-[var(--color-ink)] hover:bg-[var(--color-mustard)] transition-colors cursor-pointer">
                    Select Backup File
                    <input type="file" accept="application/json" onChange={handleImportBackup} className="hidden" />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* OWNER SETUP & SECURITY RULES TAB */}
          {activeTab === 'setup' && (
            <div className="space-y-6">
              <div className="border-b border-[var(--color-ink)] pb-4">
                <h1 className="font-headline text-3xl sm:text-4xl font-bold">
                  Owner Setup & Security Rules
                </h1>
                <p className="font-body text-sm text-[var(--color-ink-muted)] mt-1">
                  One-time owner verification details and Firebase security rules reference.
                </p>
              </div>
              <OwnerSetupPanel user={user} authReason={ownerCheck.reason} />
            </div>
          )}
        </main>
      </div>

      {/* Modals */}
      {editingSection && (
        <SectionEditorModal
          initialSection={editingSection.data}
          projects={adminProjects}
          isNew={editingSection.isNew}
          onSave={async (data) => {
            await saveSection(data);
            await loadAllAdminData();
            await onDataChanged();
            notify(editingSection.isNew ? 'Custom section created.' : 'Section saved.');
          }}
          onClose={() => setEditingSection(null)}
        />
      )}

      {editingProject && (
        <ProjectEditorModal
          initialProject={editingProject.data}
          isNew={editingProject.isNew}
          onSave={async (data) => {
            await saveProject(data);
            await loadAllAdminData();
            await onDataChanged();
            notify(editingProject.isNew ? 'Project created.' : 'Project saved.');
          }}
          onClose={() => setEditingProject(null)}
        />
      )}

      {editingEntry && (
        <EntryEditorModal
          initialEntry={editingEntry.data}
          isNew={editingEntry.isNew}
          onSave={async (data) => {
            await saveEntry(data);
            await loadAllAdminData();
            await onDataChanged();
            notify(editingEntry.isNew ? 'Entry added.' : 'Entry updated.');
          }}
          onClose={() => setEditingEntry(null)}
        />
      )}

      {confirmDelete && (
        <ConfirmModal
          title={confirmDelete.title}
          message={confirmDelete.message}
          busy={deleting}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={async () => {
            setDeleting(true);
            try {
              await confirmDelete.action();
              setConfirmDelete(null);
            } catch (err) {
              setBannerError(err instanceof Error ? err.message : 'Delete failed.');
            } finally {
              setDeleting(false);
            }
          }}
        />
      )}
    </div>
  );
}
