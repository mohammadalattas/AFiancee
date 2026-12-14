import { useEffect, useMemo, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import type { VideoType } from '../types';
import { parseMediaSource } from '../utils/media';

interface VideoEmbedProps {
  url?: string;
  mediaType?: VideoType | 'image';
  title?: string;
}

export function VideoEmbed({ url, mediaType = 'auto', title = 'Media player' }: VideoEmbedProps) {
  const parsed = useMemo(() => parseMediaSource(url, mediaType), [url, mediaType]);
  const [candidateIdx, setCandidateIdx] = useState(0);
  const [modeOverride, setModeOverride] = useState<'none' | 'image' | 'failed'>('none');

  useEffect(() => {
    setCandidateIdx(0);
    setModeOverride('none');
  }, [url, mediaType]);

  if (parsed.kind === 'none') {
    return null;
  }

  const renderFallbackBar = () => (
    <div className="flex items-center justify-between gap-2 pt-1 text-xs text-stone-500 dark:text-zinc-400">
      <span>Media link</span>
      <a
        href={parsed.safeOriginalUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 text-[#8B5E2A] dark:text-[#D8B882] hover:underline"
      >
        <span>Open in new tab</span>
        <ExternalLink className="w-3.5 h-3.5" />
      </a>
    </div>
  );

  if (modeOverride === 'failed') {
    return (
      <div className="w-full rounded-lg border border-stone-200 dark:border-zinc-800 bg-stone-100 dark:bg-zinc-900 p-4 flex items-center justify-between gap-3 text-xs text-stone-600 dark:text-zinc-400">
        <span>Preview unavailable inside frame</span>
        <a
          href={parsed.safeOriginalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-medium text-[#8B5E2A] dark:text-[#D8B882] hover:underline whitespace-nowrap shrink-0"
        >
          <span>Open media</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    );
  }

  // Image mode (explicit, detected, or auto-fallback from ambiguous URL)
  if (parsed.kind === 'image' || modeOverride === 'image') {
    const imageList =
      modeOverride === 'image'
        ? parsed.fallbackUrls
        : [parsed.embedUrl, ...parsed.fallbackUrls];
    const currentSrc = imageList[candidateIdx] || '';

    if (!currentSrc) {
      return (
        <div className="w-full rounded-lg border border-stone-200 dark:border-zinc-800 bg-stone-100 dark:bg-zinc-900 p-4 flex items-center justify-between gap-3 text-xs text-stone-600 dark:text-zinc-400">
          <span>Image preview unavailable</span>
          <a
            href={parsed.safeOriginalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-medium text-[#8B5E2A] dark:text-[#D8B882] hover:underline whitespace-nowrap shrink-0"
          >
            <span>Open image</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      );
    }

    return (
      <div className="w-full overflow-hidden rounded-lg border border-stone-200 dark:border-zinc-800 bg-stone-100 dark:bg-zinc-900">
        <img
          src={currentSrc}
          alt={title}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => {
            if (candidateIdx + 1 < imageList.length) {
              setCandidateIdx((i) => i + 1);
            } else {
              setModeOverride('failed');
            }
          }}
          className="w-full max-h-96 object-contain mx-auto"
        />
      </div>
    );
  }

  if (parsed.kind === 'youtube_short') {
    return (
      <div className="flex flex-col items-center gap-2">
        <div className="w-full max-w-[280px] aspect-[9/16] rounded-lg overflow-hidden border border-stone-200 dark:border-zinc-800 bg-black">
          <iframe
            src={parsed.embedUrl}
            title={title}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      </div>
    );
  }

  if (
    parsed.kind === 'youtube' ||
    parsed.kind === 'vimeo' ||
    parsed.kind === 'dailymotion' ||
    parsed.kind === 'streamable' ||
    parsed.kind === 'loom' ||
    parsed.kind === 'gdrive'
  ) {
    return (
      <div className="space-y-1.5">
        <div className="w-full aspect-video rounded-lg overflow-hidden border border-stone-200 dark:border-zinc-800 bg-black">
          <iframe
            src={parsed.embedUrl}
            title={title}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
        {parsed.kind === 'gdrive' && renderFallbackBar()}
      </div>
    );
  }

  // Direct HTML5 Video formats (.mp4, .webm, .mov, .m4v, .ogg, .mkv, .3gp, etc.)
  return (
    <div className="space-y-1.5">
      <div className="w-full aspect-video rounded-lg overflow-hidden border border-stone-200 dark:border-zinc-800 bg-black">
        <video
          key={parsed.embedUrl}
          src={parsed.embedUrl}
          controls
          playsInline
          preload="metadata"
          onError={() => {
            if (parsed.isAmbiguousAuto && parsed.fallbackUrls.length > 0) {
              setCandidateIdx(0);
              setModeOverride('image');
            } else {
              setModeOverride('failed');
            }
          }}
          className="w-full h-full object-contain"
        />
      </div>
      {renderFallbackBar()}
    </div>
  );
}
