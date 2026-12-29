export type PublishStatus = 'published' | 'draft';

export type BackgroundStyle = 'newsprint' | 'grain' | 'halftone' | 'clean';
export type LayoutDensity = 'broadsheet' | 'editorial' | 'compact';

export type SectionLayout =
  | 'broadsheet'
  | 'split'
  | 'columns'
  | 'editorial'
  | 'archive'
  | 'collage';

export type EntrySectionType =
  | 'skills'
  | 'education'
  | 'certifications'
  | 'achievements'
  | 'experience'
  | 'interests';

export type BlockType =
  | 'heading'
  | 'paragraph'
  | 'image'
  | 'gallery'
  | 'link'
  | 'quote'
  | 'projectCard'
  | 'list'
  | 'video'
  | 'customText';

export interface SocialLink {
  id: string;
  label: string;
  url: string;
}

export interface SiteColors {
  cream: string;
  ink: string;
  agedPaper: string;
  mustard: string;
  rust: string;
}

export interface SiteFonts {
  headline: string;
  body: string;
  label: string;
  accent: string;
}

export interface NavLabels {
  projects: string;
  about: string;
  experience: string;
  contact: string;
  admin: string;
}

export interface ContactInfo {
  email: string;
  phone: string;
  location: string;
  availability: string;
  note: string;
}

export interface SiteSettings {
  ownerName: string;
  websiteTitle: string;
  masthead: string;
  editionLabel: string;
  tagline: string;
  introHeadline: string;
  introBody: string;
  heroAnnotation: string;
  logoUrl: string;
  faviconUrl: string;
  colors: SiteColors;
  fonts: SiteFonts;
  backgroundStyle: BackgroundStyle;
  layoutDensity: LayoutDensity;
  showCustomCursor: boolean;
  showPaperTexture: boolean;
  footerText: string;
  footerNote: string;
  navLabels: NavLabels;
  socialLinks: SocialLink[];
  contact: ContactInfo;
  ownerId?: string;
  updatedAt?: unknown;
}

export interface ContentBlock {
  id: string;
  type: BlockType;
  title?: string;
  text?: string;
  url?: string;
  caption?: string;
  images?: string[];
  items?: string[];
  projectId?: string;
  author?: string;
  align?: 'left' | 'center' | 'right';
}

export interface PortfolioSection {
  id: string;
  slug: string;
  title: string;
  description: string;
  kind: 'builtin' | 'custom';
  layout: SectionLayout;
  imageUrl: string;
  imageCaption: string;
  annotation: string;
  blocks: ContentBlock[];
  visible: boolean;
  showWhenEmpty: boolean;
  status: PublishStatus;
  order: number;
  ownerId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ExtraLink {
  id: string;
  label: string;
  url: string;
}

export interface ProjectArticle {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  fullArticle: string;
  coverImageUrl: string;
  galleryUrls: string[];
  technologies: string[];
  category: string;
  year: string;
  role: string;
  annotation: string;
  githubUrl: string;
  liveDemoUrl: string;
  extraLinks: ExtraLink[];
  featured: boolean;
  hidden: boolean;
  status: PublishStatus;
  order: number;
  ownerId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PortfolioEntry {
  id: string;
  sectionType: EntrySectionType;
  title: string;
  subtitle: string;
  period: string;
  location: string;
  description: string;
  url: string;
  imageUrl: string;
  tags: string[];
  level: string;
  visible: boolean;
  status: PublishStatus;
  order: number;
  ownerId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

// Synchronized volumetric limits matching firebase-blueprint.json & firestore.rules
export const FIELD_LIMITS = {
  id: 128,
  slug: 120,
  ownerName: 120,
  websiteTitle: 120,
  masthead: 120,
  editionLabel: 80,
  tagline: 240,
  introHeadline: 200,
  introBody: 4000,
  heroAnnotation: 160,
  url: 1000,
  footerText: 300,
  footerNote: 300,
  socialLinks: 10,
  sectionTitle: 140,
  sectionDescription: 3000,
  sectionCaption: 240,
  annotation: 160,
  blocks: 30,
  projectTitle: 160,
  shortDescription: 500,
  fullArticle: 25000,
  galleryUrls: 12,
  technologies: 20,
  category: 80,
  year: 30,
  role: 100,
  extraLinks: 8,
  entryTitle: 160,
  entrySubtitle: 200,
  entryPeriod: 80,
  entryLocation: 120,
  entryDescription: 4000,
  entryLevel: 60,
  entryTags: 10,
} as const;
