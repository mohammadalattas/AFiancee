import { useState } from 'react';

interface LogoMarkProps {
  className?: string;
}

export function LogoMark({ className = 'w-9 h-9' }: LogoMarkProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label="A Fiancee emblem"
      >
        <circle cx="16" cy="20" r="10.5" stroke="currentColor" strokeWidth="1.75" />
        <circle cx="24" cy="20" r="10.5" stroke="currentColor" strokeWidth="1.75" />
        <path d="M20 7.5L21.5 11L20 14.5L18.5 11L20 7.5Z" fill="currentColor" />
      </svg>
    );
  }

  return (
    <img
      src="https://i.imgur.com/l4wkGpG.png"
      alt="A Fiancee logo"
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className={`${className} object-contain select-none bg-transparent`}
    />
  );
}
