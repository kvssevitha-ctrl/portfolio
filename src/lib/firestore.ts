import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  FIELD_LIMITS,
  type PortfolioEntry,
  type PortfolioSection,
  type ProjectArticle,
  type SiteSettings,
} from '../types/portfolio';
import { DEFAULT_SECTIONS, DEFAULT_SITE_SETTINGS } from './defaults';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { makeSafeId, sanitizeUrl, slugify } from './storage';

const clip = (val: string | undefined, max: number) => (val || '').trim().slice(0, max);

function normalizeSettings(raw: Partial<SiteSettings>): SiteSettings {
  return {
    ownerName: clip(raw.ownerName, FIELD_LIMITS.ownerName),
    websiteTitle: clip(raw.websiteTitle, FIELD_LIMITS.websiteTitle) || DEFAULT_SITE_SETTINGS.websiteTitle,
    masthead: clip(raw.masthead, FIELD_LIMITS.masthead) || DEFAULT_SITE_SETTINGS.masthead,
    editionLabel: clip(raw.editionLabel, FIELD_LIMITS.editionLabel),
    tagline: clip(raw.tagline, FIELD_LIMITS.tagline),
    introHeadline: clip(raw.introHeadline, FIELD_LIMITS.introHeadline),
    introBody: clip(raw.introBody, FIELD_LIMITS.introBody),
    heroAnnotation: clip(raw.heroAnnotation, FIELD_LIMITS.heroAnnotation),
    logoUrl: sanitizeUrl(raw.logoUrl || '').slice(0, FIELD_LIMITS.url),
    faviconUrl: sanitizeUrl(raw.faviconUrl || '').slice(0, FIELD_LIMITS.url),
    colors: {
      cream: raw.colors?.cream || DEFAULT_SITE_SETTINGS.colors.cream,
      ink: raw.colors?.ink || DEFAULT_SITE_SETTINGS.colors.ink,
      agedPaper: raw.colors?.agedPaper || DEFAULT_SITE_SETTINGS.colors.agedPaper,
      mustard: raw.colors?.mustard || DEFAULT_SITE_SETTINGS.colors.mustard,
      rust: raw.colors?.rust || DEFAULT_SITE_SETTINGS.colors.rust,
    },
    fonts: {
      headline: raw.fonts?.headline || DEFAULT_SITE_SETTINGS.fonts.headline,
      body: raw.fonts?.body || DEFAULT_SITE_SETTINGS.fonts.body,
      label: raw.fonts?.label || DEFAULT_SITE_SETTINGS.fonts.label,
      accent: raw.fonts?.accent || DEFAULT_SITE_SETTINGS.fonts.accent,
    },
    backgroundStyle: raw.backgroundStyle || DEFAULT_SITE_SETTINGS.backgroundStyle,
    layoutDensity: raw.layoutDensity || DEFAULT_SITE_SETTINGS.layoutDensity,
    showCustomCursor: raw.showCustomCursor ?? DEFAULT_SITE_SETTINGS.showCustomCursor,
    showPaperTexture: raw.showPaperTexture ?? DEFAULT_SITE_SETTINGS.showPaperTexture,
    footerText: clip(raw.footerText, FIELD_LIMITS.footerText),
    footerNote: clip(raw.footerNote, FIELD_LIMITS.footerNote),
    navLabels: {
      projects: clip(raw.navLabels?.projects, 30) || 'Projects',
      about: clip(raw.navLabels?.about, 30) || 'About',
      experience: clip(raw.navLabels?.experience, 30) || 'Experience',
      contact: clip(raw.navLabels?.contact, 30) || 'Contact',
      admin: clip(raw.navLabels?.admin, 30) || 'Editor Desk',
    },
    socialLinks: (raw.socialLinks || [])
      .slice(0, FIELD_LIMITS.socialLinks)
      .map((s) => ({
        id: s.id || makeSafeId('soc'),
        label: clip(s.label, 40),
        url: sanitizeUrl(s.url || '').slice(0, FIELD_LIMITS.url),
      }))
      .filter((s) => s.label && s.url),
    contact: {
      email: clip(raw.contact?.email, 160),
      phone: clip(raw.contact?.phone, 60),
      location: clip(raw.contact?.location, 120),
      availability: clip(raw.contact?.availability, 120),
      note: clip(raw.contact?.note, 600),
    },
  };
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  const path = 'settings/site';
  try {
    const snap = await getDoc(doc(db, 'settings', 'site'));
    if (!snap.exists()) {
      return DEFAULT_SITE_SETTINGS;
    }
    const data = snap.data() as Partial<SiteSettings>;
    return {
      ...DEFAULT_SITE_SETTINGS,
      ...data,
      colors: { ...DEFAULT_SITE_SETTINGS.colors, ...(data.colors || {}) },
      fonts: { ...DEFAULT_SITE_SETTINGS.fonts, ...(data.fonts || {}) },
      navLabels: { ...DEFAULT_SITE_SETTINGS.navLabels, ...(data.navLabels || {}) },
      contact: { ...DEFAULT_SITE_SETTINGS.contact, ...(data.contact || {}) },
      socialLinks: Array.isArray(data.socialLinks) ? data.socialLinks : [],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveSiteSettings(settings: SiteSettings): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in as the owner.');
  const path = 'settings/site';
  try {
    const docRef = doc(db, 'settings', 'site');
    const existingSnap = await getDoc(docRef);
    const cleaned = normalizeSettings(settings);
    const payload = {
      ...cleaned,
      ownerId: existingSnap.exists() ? (existingSnap.data().ownerId as string) || uid : uid,
      updatedAt: serverTimestamp(),
    };
    if (existingSnap.exists()) {
      await updateDoc(docRef, payload);
    } else {
      await setDoc(docRef, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Sections ---
export async function fetchSections(includePrivate: boolean): Promise<PortfolioSection[]> {
  const path = 'sections';
  try {
    const q = includePrivate
      ? query(collection(db, path), limit(100))
      : query(
          collection(db, path),
          where('status', '==', 'published'),
          where('visible', '==', true),
          limit(100),
        );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as PortfolioSection)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function initializeDefaultSections(): Promise<PortfolioSection[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in as the owner.');
  const path = 'sections';
  try {
    const batch = writeBatch(db);
    const existingSnap = await getDocs(query(collection(db, path), limit(100)));
    const existingIds = new Set(existingSnap.docs.map((d) => d.id));

    for (const section of DEFAULT_SECTIONS) {
      if (existingIds.has(section.id)) continue;
      batch.set(doc(db, path, section.id), {
        ...section,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return fetchSections(true);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveSection(
  section: Omit<PortfolioSection, 'ownerId' | 'createdAt' | 'updatedAt'>,
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in as the owner.');
  const safeId = (section.id || makeSafeId('sec')).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, FIELD_LIMITS.id);
  const path = `sections/${safeId}`;
  try {
    const docRef = doc(db, 'sections', safeId);
    const existingSnap = await getDoc(docRef);
    const cleanedBlocks = (section.blocks || []).slice(0, FIELD_LIMITS.blocks).map((b) => ({
      ...b,
      id: b.id || makeSafeId('blk'),
      title: b.title ? clip(b.title, 200) : '',
      text: b.text ? clip(b.text, 5000) : '',
      url: b.url ? sanitizeUrl(b.url).slice(0, FIELD_LIMITS.url) : '',
      caption: b.caption ? clip(b.caption, 240) : '',
      author: b.author ? clip(b.author, 120) : '',
      images: Array.isArray(b.images) ? b.images.map((u) => sanitizeUrl(u)).filter(Boolean).slice(0, 12) : [],
      items: Array.isArray(b.items) ? b.items.map((i) => clip(i, 300)).filter(Boolean).slice(0, 30) : [],
    }));

    const basePayload = {
      id: safeId,
      slug: slugify(section.slug || section.title).slice(0, 100),
      title: clip(section.title, FIELD_LIMITS.sectionTitle) || 'Untitled Section',
      description: clip(section.description, FIELD_LIMITS.sectionDescription),
      kind: section.kind,
      layout: section.layout,
      imageUrl: sanitizeUrl(section.imageUrl).slice(0, FIELD_LIMITS.url),
      imageCaption: clip(section.imageCaption, FIELD_LIMITS.sectionCaption),
      annotation: clip(section.annotation, FIELD_LIMITS.annotation),
      blocks: cleanedBlocks,
      visible: Boolean(section.visible),
      showWhenEmpty: Boolean(section.showWhenEmpty),
      status: section.status,
      order: Number.isFinite(section.order) ? section.order : 0,
      ownerId: existingSnap.exists() ? (existingSnap.data().ownerId as string) || uid : uid,
      updatedAt: serverTimestamp(),
    };

    if (existingSnap.exists()) {
      await updateDoc(docRef, {
        ...basePayload,
        createdAt: existingSnap.data().createdAt,
      });
    } else {
      await setDoc(docRef, {
        ...basePayload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSection(sectionId: string): Promise<void> {
  const path = `sections/${sectionId}`;
  try {
    await deleteDoc(doc(db, 'sections', sectionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function batchReorderCollection(
  collectionName: 'sections' | 'projects' | 'entries',
  orderedIds: string[],
): Promise<void> {
  const path = collectionName;
  try {
    const batch = writeBatch(db);
    orderedIds.forEach((id, index) => {
      batch.update(doc(db, collectionName, id), {
        order: index,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Projects ---
export async function fetchProjects(includePrivate: boolean): Promise<ProjectArticle[]> {
  const path = 'projects';
  try {
    const q = includePrivate
      ? query(collection(db, path), limit(100))
      : query(
          collection(db, path),
          where('status', '==', 'published'),
          where('hidden', '==', false),
          limit(100),
        );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as ProjectArticle)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveProject(
  project: Omit<ProjectArticle, 'ownerId' | 'createdAt' | 'updatedAt'>,
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in as the owner.');
  const safeId = (project.id || makeSafeId('proj')).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, FIELD_LIMITS.id);
  const path = `projects/${safeId}`;
  try {
    const docRef = doc(db, 'projects', safeId);
    const existingSnap = await getDoc(docRef);
    const payload = {
      id: safeId,
      slug: slugify(project.slug || project.title).slice(0, FIELD_LIMITS.slug),
      title: clip(project.title, FIELD_LIMITS.projectTitle) || 'Untitled Project',
      shortDescription: clip(project.shortDescription, FIELD_LIMITS.shortDescription),
      fullArticle: clip(project.fullArticle, FIELD_LIMITS.fullArticle),
      coverImageUrl: sanitizeUrl(project.coverImageUrl).slice(0, FIELD_LIMITS.url),
      galleryUrls: (project.galleryUrls || [])
        .map((u) => sanitizeUrl(u).slice(0, FIELD_LIMITS.url))
        .filter(Boolean)
        .slice(0, FIELD_LIMITS.galleryUrls),
      technologies: (project.technologies || [])
        .map((t) => clip(t, 40))
        .filter(Boolean)
        .slice(0, FIELD_LIMITS.technologies),
      category: clip(project.category, FIELD_LIMITS.category),
      year: clip(project.year, FIELD_LIMITS.year),
      role: clip(project.role, FIELD_LIMITS.role),
      annotation: clip(project.annotation, FIELD_LIMITS.annotation),
      githubUrl: sanitizeUrl(project.githubUrl).slice(0, FIELD_LIMITS.url),
      liveDemoUrl: sanitizeUrl(project.liveDemoUrl).slice(0, FIELD_LIMITS.url),
      extraLinks: (project.extraLinks || [])
        .slice(0, FIELD_LIMITS.extraLinks)
        .map((l) => ({
          id: l.id || makeSafeId('lnk'),
          label: clip(l.label, 60),
          url: sanitizeUrl(l.url).slice(0, FIELD_LIMITS.url),
        }))
        .filter((l) => l.label && l.url),
      featured: Boolean(project.featured),
      hidden: Boolean(project.hidden),
      status: project.status,
      order: Number.isFinite(project.order) ? project.order : 0,
      ownerId: existingSnap.exists() ? (existingSnap.data().ownerId as string) || uid : uid,
      updatedAt: serverTimestamp(),
    };

    if (existingSnap.exists()) {
      await updateDoc(docRef, {
        ...payload,
        createdAt: existingSnap.data().createdAt,
      });
    } else {
      await setDoc(docRef, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProject(projectId: string): Promise<void> {
  const path = `projects/${projectId}`;
  try {
    await deleteDoc(doc(db, 'projects', projectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Entries (Skills, Education, Certifications, Achievements, Experience, Interests) ---
export async function fetchEntries(includePrivate: boolean): Promise<PortfolioEntry[]> {
  const path = 'entries';
  try {
    const q = includePrivate
      ? query(collection(db, path), limit(250))
      : query(
          collection(db, path),
          where('status', '==', 'published'),
          where('visible', '==', true),
          limit(250),
        );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as PortfolioEntry)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveEntry(
  entry: Omit<PortfolioEntry, 'ownerId' | 'createdAt' | 'updatedAt'>,
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in as the owner.');
  const safeId = (entry.id || makeSafeId('ent')).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, FIELD_LIMITS.id);
  const path = `entries/${safeId}`;
  try {
    const docRef = doc(db, 'entries', safeId);
    const existingSnap = await getDoc(docRef);
    const payload = {
      id: safeId,
      sectionType: entry.sectionType,
      title: clip(entry.title, FIELD_LIMITS.entryTitle) || 'Untitled Entry',
      subtitle: clip(entry.subtitle, FIELD_LIMITS.entrySubtitle),
      period: clip(entry.period, FIELD_LIMITS.entryPeriod),
      location: clip(entry.location, FIELD_LIMITS.entryLocation),
      description: clip(entry.description, FIELD_LIMITS.entryDescription),
      url: sanitizeUrl(entry.url).slice(0, FIELD_LIMITS.url),
      imageUrl: sanitizeUrl(entry.imageUrl).slice(0, FIELD_LIMITS.url),
      tags: (entry.tags || [])
        .map((t) => clip(t, 40))
        .filter(Boolean)
        .slice(0, FIELD_LIMITS.entryTags),
      level: clip(entry.level, FIELD_LIMITS.entryLevel),
      visible: Boolean(entry.visible),
      status: entry.status,
      order: Number.isFinite(entry.order) ? entry.order : 0,
      ownerId: existingSnap.exists() ? (existingSnap.data().ownerId as string) || uid : uid,
      updatedAt: serverTimestamp(),
    };

    if (existingSnap.exists()) {
      await updateDoc(docRef, {
        ...payload,
        createdAt: existingSnap.data().createdAt,
      });
    } else {
      await setDoc(docRef, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteEntry(entryId: string): Promise<void> {
  const path = `entries/${entryId}`;
  try {
    await deleteDoc(doc(db, 'entries', entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Full Backup Export / Restore ---
export interface PortfolioBackup {
  version: number;
  exportedAt: string;
  settings: SiteSettings;
  sections: PortfolioSection[];
  projects: ProjectArticle[];
  entries: PortfolioEntry[];
}

export async function createPortfolioBackup(): Promise<PortfolioBackup> {
  const [settings, sections, projects, entries] = await Promise.all([
    fetchSiteSettings(),
    fetchSections(true),
    fetchProjects(true),
    fetchEntries(true),
  ]);

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    settings,
    sections,
    projects,
    entries,
  };
}

export async function restorePortfolioBackup(backup: PortfolioBackup): Promise<void> {
  if (!backup || typeof backup !== 'object' || backup.version !== 1) {
    throw new Error('Invalid backup file format.');
  }

  if (backup.settings) {
    await saveSiteSettings(backup.settings);
  }

  if (Array.isArray(backup.sections)) {
    for (const section of backup.sections.slice(0, 50)) {
      await saveSection(section);
    }
  }

  if (Array.isArray(backup.projects)) {
    for (const project of backup.projects.slice(0, 50)) {
      await saveProject(project);
    }
  }

  if (Array.isArray(backup.entries)) {
    for (const entry of backup.entries.slice(0, 150)) {
      await saveEntry(entry);
    }
  }
}
