import type { VideoSourceType } from '../types/portfolio';

export function getBasePath(): string {
  const raw = import.meta.env.BASE_URL || '/';
  return raw.endsWith('/') ? raw : `${raw}/`;
}

/**
 * Resolves local media paths (e.g. "/videos/film.mp4", "videos/film.mp4",
 * "public/thumbnails/cover.jpg", "/resume/cv.pdf", "/src/assets/images/...")
 * relative to Vite's configured BASE_URL so every asset works both locally
 * and under a GitHub Pages repository subpath (/<repo-name>/...).
 * External https/http URLs pass through unchanged.
 */
export function resolveMediaUrl(url?: string | null): string {
  const raw = (url ?? '').trim();
  if (!raw) return '';

  // Keep full external URLs and blob/data previews untouched
  if (/^(https?:|blob:|data:)/i.test(raw)) {
    return raw;
  }

  // Normalize accidental leading "public/" prefix entered by users
  let clean = raw.replace(/^\/?public\//i, '/');

  // If already prefixed with non-root BASE_URL, avoid double prefixing
  const base = getBasePath();
  if (base !== '/' && clean.startsWith(base)) {
    return clean;
  }

  // Strip leading "./" or "/" and join cleanly with BASE_URL
  clean = clean.replace(/^\.?\//, '');
  return `${base}${clean}`;
}

/**
 * Validates that a user-entered media path is either a safe external HTTP(S) URL
 * or a safe local relative/root-relative file path (no javascript:, vbscript:, etc.).
 */
export function isValidMediaPath(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (/^(javascript|vbscript|data):/i.test(trimmed)) return false;
  if (/^https?:\/\//i.test(trimmed)) {
    return isValidExternalUrl(trimmed);
  }
  // Safe local path (e.g. /videos/my-edit.mp4, videos/my-edit.mp4, /thumbnails/a.jpg, /resume/cv.pdf)
  return !trimmed.includes('..') && !/^[a-zA-Z]+:/.test(trimmed);
}

/**
 * Normalizes a local path for saving into Firestore (keeps external URLs verbatim
 * and converts "public/videos/foo.mp4" or "videos/foo.mp4" to "/videos/foo.mp4").
 */
export function normalizeMediaPathForStorage(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const cleaned = trimmed.replace(/^\/?public\//i, '').replace(/^\.?\//, '');
  return cleaned ? `/${cleaned}` : '';
}

export function getYouTubeId(url: string): string | null {
  const trimmed = url.trim();
  const match = trimmed.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/|youtube\.com\/live\/)([a-zA-Z0-9_-]{11})/
  );
  return match?.[1] ?? null;
}

export function getVimeoId(url: string): string | null {
  const trimmed = url.trim();
  const match = trimmed.match(
    /vimeo\.com\/(?:video\/|channels\/[^/]+\/|groups\/[^/]+\/videos\/)?(\d+)/
  );
  return match?.[1] ?? null;
}

export function getGoogleDriveId(url: string): string | null {
  const trimmed = url.trim();
  const patterns = [
    /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]{15,})/,
    /drive\.google\.com\/open\?id=([a-zA-Z0-9_-]{15,})/,
    /drive\.google\.com\/uc\?.*id=([a-zA-Z0-9_-]{15,})/,
  ];
  for (const p of patterns) {
    const match = trimmed.match(p);
    if (match?.[1]) return match[1];
  }
  return null;
}

export function isDirectVideoUrl(url: string): boolean {
  return Boolean(url.trim()) && isValidMediaPath(url);
}

export function isEmbedSource(sourceType: VideoSourceType): boolean {
  return sourceType === 'youtube' || sourceType === 'vimeo' || sourceType === 'gdrive';
}

export function getAutoThumbnailUrl(sourceType: VideoSourceType, url: string): string {
  if (!url) return '';
  if (sourceType === 'youtube') {
    const id = getYouTubeId(url);
    return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : '';
  }
  return '';
}

export function withMediaTimeFragment(url: string, seconds = 0.5): string {
  if (!url) return '';
  if (url.includes('#')) return url;
  return `${url}#t=${seconds}`;
}

export function getEmbedUrl(
  sourceType: VideoSourceType,
  url: string,
  options?: { autoplay?: boolean; muted?: boolean; loop?: boolean; background?: boolean }
): string | null {
  if (!url) return null;

  if (sourceType === 'youtube') {
    const id = getYouTubeId(url);
    if (!id) return null;
    const params = new URLSearchParams({
      rel: '0',
      modestbranding: '1',
      playsinline: '1',
      enablejsapi: '1',
    });
    if (options?.autoplay) params.set('autoplay', '1');
    if (options?.muted) params.set('mute', '1');
    if (options?.loop) {
      params.set('loop', '1');
      params.set('playlist', id);
    }
    if (options?.background) {
      params.set('controls', '0');
      params.set('showinfo', '0');
      params.set('iv_load_policy', '3');
    }
    return `https://www.youtube.com/embed/${id}?${params.toString()}`;
  }

  if (sourceType === 'vimeo') {
    const id = getVimeoId(url);
    if (!id) return null;
    const params = new URLSearchParams({
      dnt: '1',
      title: '0',
      byline: '0',
      portrait: '0',
    });
    if (options?.autoplay) params.set('autoplay', '1');
    if (options?.muted) params.set('muted', '1');
    if (options?.loop) params.set('loop', '1');
    if (options?.background) params.set('background', '1');
    return `https://player.vimeo.com/video/${id}?${params.toString()}`;
  }

  if (sourceType === 'gdrive') {
    const id = getGoogleDriveId(url);
    if (!id) return null;
    return `https://drive.google.com/file/d/${id}/preview`;
  }

  return resolveMediaUrl(url);
}

export function validateVideoSourceUrl(
  sourceType: VideoSourceType,
  url: string
): { valid: boolean; message?: string } {
  const clean = url.trim();
  if (!clean) return { valid: true };
  if (sourceType === 'youtube') {
    return getYouTubeId(clean)
      ? { valid: true }
      : {
          valid: false,
          message: 'Enter a valid YouTube video URL (youtube.com/watch?v=... or youtu.be/...).',
        };
  }
  if (sourceType === 'vimeo') {
    return getVimeoId(clean)
      ? { valid: true }
      : { valid: false, message: 'Enter a valid Vimeo URL (vimeo.com/123456789).' };
  }
  if (sourceType === 'gdrive') {
    return getGoogleDriveId(clean)
      ? { valid: true }
      : {
          valid: false,
          message:
            'Enter a valid shared Google Drive file link (drive.google.com/file/d/.../view).',
        };
  }
  if (sourceType === 'direct' || sourceType === 'upload') {
    return isValidMediaPath(clean)
      ? { valid: true }
      : {
          valid: false,
          message:
            'Enter a local file path (e.g. /videos/my-edit.mp4) or a valid https:// video URL.',
        };
  }
  return isValidMediaPath(clean)
    ? { valid: true }
    : { valid: false, message: 'Invalid URL or file path.' };
}

export function formatVideoDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '';
  const total = Math.round(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function isValidExternalUrl(url: string): boolean {
  if (!url) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
