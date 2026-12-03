import { useEffect, useState } from 'react';
import { useT } from '../i18n';
import { LeafEmblem } from './Leaf';

interface ClinicImageProps {
  seed: string;
  alt: string;
  className?: string;
}

function resolveImageSource(raw: string): string {
  const trimmed = (raw || 'medical-clinic').trim();
  if (
    /^https?:\/\//i.test(trimmed) ||
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('/')
  ) {
    return trimmed;
  }
  return `https://picsum.photos/seed/${encodeURIComponent(trimmed)}/800/600`;
}

export function ClinicImage({ seed, alt, className = '' }: ClinicImageProps) {
  const [hasError, setHasError] = useState(false);
  const t = useT();

  useEffect(() => {
    setHasError(false);
  }, [seed]);

  const src = resolveImageSource(seed);

  if (hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-green-deep/15 via-tan/40 to-brown/15 dark:from-green-deep/30 dark:via-brown-dark/50 dark:to-ink/80 text-green-deep dark:text-tan p-6 ${className}`}
      >
        <LeafEmblem className="w-8 h-8 opacity-80" />
        <span className="text-xs font-medium text-ink/70 dark:text-cream/75 text-center">
          {alt || t.errors.imageUnavailable}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width={800}
      height={600}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`object-cover ${className}`}
    />
  );
}
