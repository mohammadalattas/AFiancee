import { useEffect, useMemo, useState } from 'react';
import { getImageUrlCandidates } from '../utils/media';

interface ProfileAvatarProps {
  name: string;
  pictureUrl?: string;
  sizeClass?: string;
}

export function ProfileAvatar({
  name,
  pictureUrl,
  sizeClass = 'w-14 h-14 text-base',
}: ProfileAvatarProps) {
  const candidates = useMemo(() => getImageUrlCandidates(pictureUrl), [pictureUrl]);
  const [candidateIdx, setCandidateIdx] = useState(0);

  useEffect(() => {
    setCandidateIdx(0);
  }, [pictureUrl]);

  const activeUrl = candidates[candidateIdx] || '';

  const initials = (name || 'AF')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  if (!activeUrl) {
    return (
      <div
        className={`${sizeClass} rounded-lg border border-stone-200 dark:border-zinc-800 bg-[#F4F0E8] dark:bg-[#1B1E25] text-[#6E491E] dark:text-[#D8B882] font-display font-semibold flex items-center justify-center shrink-0 select-none`}
        aria-label={name}
      >
        {initials || 'AF'}
      </div>
    );
  }

  return (
    <img
      src={activeUrl}
      alt={name}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setCandidateIdx((i) => i + 1)}
      className={`${sizeClass} rounded-lg object-cover border border-stone-200 dark:border-zinc-800 shrink-0 bg-stone-100 dark:bg-zinc-900`}
    />
  );
}

interface ProfilePhotoFrameProps {
  name: string;
  pictureUrl?: string;
  className?: string;
  imgClassName?: string;
  hideOnError?: boolean;
}

export function ProfilePhotoFrame({
  name,
  pictureUrl,
  className = 'w-full overflow-hidden rounded-lg border border-stone-200 dark:border-zinc-800 bg-stone-100 dark:bg-zinc-900',
  imgClassName = 'w-full h-48 object-cover',
  hideOnError = true,
}: ProfilePhotoFrameProps) {
  const candidates = useMemo(() => getImageUrlCandidates(pictureUrl), [pictureUrl]);
  const [candidateIdx, setCandidateIdx] = useState(0);

  useEffect(() => {
    setCandidateIdx(0);
  }, [pictureUrl]);

  const activeUrl = candidates[candidateIdx] || '';

  if (!activeUrl) {
    if (hideOnError) return null;
    return (
      <div className="w-full h-36 rounded-lg border border-stone-200 dark:border-zinc-800 bg-stone-100 dark:bg-zinc-900 flex items-center justify-center text-xs text-stone-500 dark:text-zinc-400">
        Image unavailable
      </div>
    );
  }

  return (
    <div className={className}>
      <img
        src={activeUrl}
        alt={name}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setCandidateIdx((i) => i + 1)}
        className={imgClassName}
      />
    </div>
  );
}
