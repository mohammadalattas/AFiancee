import type { VideoType } from '../types';

export interface ParsedMedia {
  kind: 'youtube' | 'youtube_short' | 'vimeo' | 'dailymotion' | 'streamable' | 'loom' | 'gdrive' | 'video' | 'image' | 'none';
  embedUrl: string;
  fallbackUrls: string[];
  safeOriginalUrl: string;
  isAmbiguousAuto?: boolean;
}

const IMAGE_EXT_REGEX = /\.(png|jpe?g|webp|gif|avif|svg|bmp|ico|jfif|heic|heif|tiff?|apng)(\?.*)?(#.*)?$/i;
const VIDEO_EXT_REGEX = /\.(mp4|webm|ogg|ogv|mov|m4v|3gp|3g2|mkv|avi|flv|ts|m3u8|mpd)(\?.*)?(#.*)?$/i;

const KNOWN_IMAGE_HOSTS = [
  'i.imgur.com',
  'imgur.com',
  'm.imgur.com',
  'lh3.googleusercontent.com',
  'lh4.googleusercontent.com',
  'lh5.googleusercontent.com',
  'lh6.googleusercontent.com',
  'images.unsplash.com',
  'unsplash.com',
  'images.pexels.com',
  'cdn.pixabay.com',
  'pbs.twimg.com',
  'avatars.githubusercontent.com',
  'user-images.githubusercontent.com',
  'raw.githubusercontent.com',
  'res.cloudinary.com',
  'i.ibb.co',
  'i.postimg.cc',
  'media.giphy.com',
  'i.giphy.com',
  'giphy.com',
  'upload.wikimedia.org',
];

export function sanitizeHttpUrl(rawUrl: string | undefined | null): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  let trimmed = rawUrl.trim();
  if (!trimmed) return '';

  // Allow users to paste domain links like "imgur.com/abc" or "youtu.be/xyz" without scheme
  if (!/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)) {
    if (!/\s/.test(trimmed) && /^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}([/?#].*)?$/.test(trimmed)) {
      trimmed = `https://${trimmed}`;
    } else {
      return '';
    }
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString().slice(0, 1000);
    }
    return '';
  } catch {
    return '';
  }
}

export function extractYouTubeId(url: string): { id: string; isShort: boolean } | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      return id ? { id, isShort: false } : null;
    }

    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (parts[0] === 'shorts' && parts[1]) {
        return { id: parts[1], isShort: true };
      }
      if ((parts[0] === 'embed' || parts[0] === 'live' || parts[0] === 'v') && parts[1]) {
        return { id: parts[1], isShort: false };
      }
      const v = parsed.searchParams.get('v');
      if (v) {
        return { id: v, isShort: false };
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function extractVimeoId(url: string): { id: string; hash?: string } | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const parts = parsed.pathname.split('/').filter(Boolean);
      const idIndex = parts.findIndex((p) => /^\d+$/.test(p));
      if (idIndex !== -1) {
        const id = parts[idIndex];
        const maybeHash = parts[idIndex + 1];
        const hash = maybeHash && /^[a-zA-Z0-9]+$/.test(maybeHash) ? maybeHash : undefined;
        return { id, hash };
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function extractDailymotionId(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'dai.ly') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      return id || null;
    }
    if (host === 'dailymotion.com' || host === 'geo.dailymotion.com') {
      const parts = parsed.pathname.split('/').filter(Boolean);
      const videoIdx = parts.indexOf('video');
      if (videoIdx !== -1 && parts[videoIdx + 1]) {
        return parts[videoIdx + 1].split('_')[0];
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function extractStreamableId(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'streamable.com') {
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (parts[0] === 'e' && parts[1]) return parts[1];
      if (parts[0]) return parts[0];
    }
  } catch {
    return null;
  }
  return null;
}

export function extractLoomId(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'loom.com') {
      const parts = parsed.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'share' || parts[0] === 'embed') && parts[1]) {
        return parts[1];
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function extractGoogleDriveFileId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('drive.google.com')) {
      const match = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      if (match?.[1]) return match[1];
      const idParam = parsed.searchParams.get('id');
      if (idParam) return idParam;
    }
  } catch {
    return null;
  }
  return null;
}

export function normalizeDropboxRawUrl(url: string): string {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'dropbox.com' || host === 'dl.dropboxusercontent.com') {
      parsed.searchParams.delete('dl');
      parsed.searchParams.set('raw', '1');
      return parsed.toString();
    }
  } catch {
    // ignore
  }
  return url;
}

export function getImageUrlCandidates(rawUrl: string | undefined | null): string[] {
  const safeUrl = sanitizeHttpUrl(rawUrl);
  if (!safeUrl) return [];

  const candidates: string[] = [];
  const pushUnique = (u: string) => {
    if (u && !candidates.includes(u)) candidates.push(u);
  };

  try {
    const parsed = new URL(safeUrl);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    // 1. Imgur page URL -> direct i.imgur.com candidates (.png, .jpg, .webp, .gif)
    if (host === 'imgur.com' || host === 'm.imgur.com') {
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (parts.length === 1 && !['a', 'gallery', 't', 'user', 'upload'].includes(parts[0])) {
        const cleanId = parts[0].replace(/\.(png|jpe?g|webp|gif)$/i, '');
        pushUnique(`https://i.imgur.com/${cleanId}.png`);
        pushUnique(`https://i.imgur.com/${cleanId}.jpg`);
        pushUnique(`https://i.imgur.com/${cleanId}.webp`);
        pushUnique(`https://i.imgur.com/${cleanId}.gif`);
      }
    }

    // 2. Direct i.imgur.com -> add alternate extension fallbacks just in case
    if (host === 'i.imgur.com') {
      pushUnique(safeUrl);
      const base = safeUrl.replace(/\.(png|jpe?g|webp|gif)(\?.*)?$/i, '');
      if (base !== safeUrl) {
        pushUnique(`${base}.jpg`);
        pushUnique(`${base}.png`);
        pushUnique(`${base}.webp`);
      }
      return candidates;
    }

    // 3. Google Drive share URL -> reliable thumbnail & lh3 direct links
    const gdriveId = extractGoogleDriveFileId(safeUrl);
    if (gdriveId) {
      pushUnique(`https://drive.google.com/thumbnail?id=${encodeURIComponent(gdriveId)}&sz=w1200`);
      pushUnique(`https://lh3.googleusercontent.com/d/${encodeURIComponent(gdriveId)}`);
      pushUnique(`https://drive.google.com/uc?export=view&id=${encodeURIComponent(gdriveId)}`);
      pushUnique(safeUrl);
      return candidates;
    }

    // 4. Dropbox share URL -> raw=1
    if (host === 'dropbox.com') {
      pushUnique(normalizeDropboxRawUrl(safeUrl));
    }

    // 5. GitHub blob URL -> raw.githubusercontent.com
    if (host === 'github.com' && parsed.pathname.includes('/blob/')) {
      const rawGh = safeUrl
        .replace('https://github.com/', 'https://raw.githubusercontent.com/')
        .replace('/blob/', '/');
      pushUnique(rawGh);
    }
  } catch {
    // ignore URL transform errors
  }

  pushUnique(safeUrl);
  return candidates;
}

export function isLikelyImageHost(url: string): boolean {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (KNOWN_IMAGE_HOSTS.some((h) => host === h || host.endsWith(`.${h}`))) {
      return !VIDEO_EXT_REGEX.test(url);
    }
  } catch {
    return false;
  }
  return false;
}

export function parseMediaSource(
  rawUrl: string | undefined | null,
  preferredType: VideoType | 'image' = 'auto'
): ParsedMedia {
  const safeOriginalUrl = sanitizeHttpUrl(rawUrl);
  if (!safeOriginalUrl) {
    return { kind: 'none', embedUrl: '', fallbackUrls: [], safeOriginalUrl: '' };
  }

  if (preferredType === 'image') {
    const candidates = getImageUrlCandidates(safeOriginalUrl);
    return {
      kind: 'image',
      embedUrl: candidates[0] || safeOriginalUrl,
      fallbackUrls: candidates.slice(1),
      safeOriginalUrl,
    };
  }

  const yt = extractYouTubeId(safeOriginalUrl);
  if (yt) {
    const isShort = preferredType === 'youtube_short' || (preferredType !== 'youtube' && yt.isShort);
    return {
      kind: isShort ? 'youtube_short' : 'youtube',
      embedUrl: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(yt.id)}?rel=0`,
      fallbackUrls: [`https://www.youtube.com/embed/${encodeURIComponent(yt.id)}?rel=0`],
      safeOriginalUrl,
    };
  }

  const vimeo = extractVimeoId(safeOriginalUrl);
  if (vimeo) {
    const hParam = vimeo.hash ? `?h=${encodeURIComponent(vimeo.hash)}` : '';
    return {
      kind: 'vimeo',
      embedUrl: `https://player.vimeo.com/video/${encodeURIComponent(vimeo.id)}${hParam}`,
      fallbackUrls: [],
      safeOriginalUrl,
    };
  }

  const dmId = extractDailymotionId(safeOriginalUrl);
  if (dmId) {
    return {
      kind: 'dailymotion',
      embedUrl: `https://www.dailymotion.com/embed/video/${encodeURIComponent(dmId)}`,
      fallbackUrls: [],
      safeOriginalUrl,
    };
  }

  const streamableId = extractStreamableId(safeOriginalUrl);
  if (streamableId) {
    return {
      kind: 'streamable',
      embedUrl: `https://streamable.com/e/${encodeURIComponent(streamableId)}`,
      fallbackUrls: [],
      safeOriginalUrl,
    };
  }

  const loomId = extractLoomId(safeOriginalUrl);
  if (loomId) {
    return {
      kind: 'loom',
      embedUrl: `https://www.loom.com/embed/${encodeURIComponent(loomId)}`,
      fallbackUrls: [],
      safeOriginalUrl,
    };
  }

  const gdriveId = extractGoogleDriveFileId(safeOriginalUrl);
  if (gdriveId) {
    return {
      kind: 'gdrive',
      embedUrl: `https://drive.google.com/file/d/${encodeURIComponent(gdriveId)}/preview`,
      fallbackUrls: getImageUrlCandidates(safeOriginalUrl),
      safeOriginalUrl,
    };
  }

  const normalizedDirect = normalizeDropboxRawUrl(safeOriginalUrl);

  if (preferredType === 'video' || VIDEO_EXT_REGEX.test(normalizedDirect)) {
    return {
      kind: 'video',
      embedUrl: normalizedDirect,
      fallbackUrls: [],
      safeOriginalUrl,
    };
  }

  if (IMAGE_EXT_REGEX.test(normalizedDirect) || isLikelyImageHost(normalizedDirect)) {
    const candidates = getImageUrlCandidates(safeOriginalUrl);
    return {
      kind: 'image',
      embedUrl: candidates[0] || safeOriginalUrl,
      fallbackUrls: candidates.slice(1),
      safeOriginalUrl,
      isAmbiguousAuto: !IMAGE_EXT_REGEX.test(normalizedDirect),
    };
  }

  // Ambiguous URL in 'auto' mode (no recognized host or extension):
  // VideoEmbed can try video first and automatically fall back to image if video fails!
  return {
    kind: 'video',
    embedUrl: normalizedDirect,
    fallbackUrls: getImageUrlCandidates(safeOriginalUrl),
    safeOriginalUrl,
    isAmbiguousAuto: true,
  };
}
