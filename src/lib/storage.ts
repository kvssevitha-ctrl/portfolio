import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from 'firebase/storage';
import { auth, storage } from './firebase';

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/x-icon',
]);

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export function sanitizeUrl(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/')
  ) {
    return trimmed;
  }
  return '';
}

export function slugify(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || 'item-' + Math.random().toString(36).slice(2, 7);
}

export function makeSafeId(prefix = 'id'): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20) || 'id';
  const rand = Math.random().toString(36).slice(2, 10);
  return `${cleanPrefix}-${Date.now().toString(36)}-${rand}`;
}

/**
 * Parses safe YouTube or Vimeo embed URLs without allowing arbitrary iframe HTML.
 */
export function parseVideoEmbedUrl(raw: string): string | null {
  const safe = sanitizeUrl(raw);
  if (!safe) return null;

  try {
    const parsed = new URL(safe);
    const host = parsed.hostname.replace(/^www\./, '');

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const videoId = parsed.searchParams.get('v');
      if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
        return `https://www.youtube-nocookie.com/embed/${videoId}`;
      }
      const embedMatch = parsed.pathname.match(/^\/embed\/([a-zA-Z0-9_-]{6,20})/);
      if (embedMatch) {
        return `https://www.youtube-nocookie.com/embed/${embedMatch[1]}`;
      }
    }

    if (host === 'youtu.be') {
      const videoId = parsed.pathname.slice(1).split('/')[0];
      if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
        return `https://www.youtube-nocookie.com/embed/${videoId}`;
      }
    }

    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const match = parsed.pathname.match(/(\d{6,12})/);
      if (match) {
        return `https://player.vimeo.com/video/${match[1]}`;
      }
    }
  } catch {
    return null;
  }

  return null;
}

export async function uploadPortfolioImage(
  file: File,
  folder: 'brand' | 'sections' | 'projects' | 'entries' | 'blocks',
  onProgress?: (percent: number) => void,
): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in with the authorized Google account before uploading images.');
  }

  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Please upload a JPG, PNG, WebP, GIF, or ICO image file.');
  }

  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Images must be 5 MB or smaller.');
  }

  const cleanExt = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const filePath = `portfolio/${user.uid}/${folder}/${makeSafeId('img')}.${cleanExt}`;
  const storageRef = ref(storage, filePath);

  return new Promise<string>((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
    });

    task.on(
      'state_changed',
      (snapshot) => {
        if (onProgress && snapshot.totalBytes > 0) {
          onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
        }
      },
      (error) => {
        if (error.code === 'storage/unauthorized') {
          reject(
            new Error(
              'Storage upload denied. Please publish storage.rules in Firebase Console -> Storage -> Rules, then retry.',
            ),
          );
          return;
        }
        if (error.code === 'storage/unknown' || error.code === 'storage/bucket-not-found') {
          reject(
            new Error(
              'Firebase Storage is not yet activated for this project. Enable Storage in Firebase Console and publish storage.rules.',
            ),
          );
          return;
        }
        reject(new Error(error.message || 'Image upload failed.'));
      },
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve(url);
        } catch (err) {
          reject(err instanceof Error ? err : new Error('Could not retrieve uploaded image URL.'));
        }
      },
    );
  });
}

export async function tryDeleteStorageUrl(url: string): Promise<void> {
  if (!url || !url.includes('firebasestorage.googleapis.com')) return;
  try {
    const storageRef = ref(storage, url);
    await deleteObject(storageRef);
  } catch (error) {
    console.warn('Skipping storage cleanup:', error);
  }
}
