import React from 'react';

export type BrandLogoTone = 'light' | 'dark';

interface BrandLogoProps {
  /** Responsive height class (width automatically scales to preserve aspect ratio). */
  heightClassName?: string;
  /** Surface contrast hint: 'dark' adds a subtle bright drop-shadow for dark navy surfaces; 'light' adds a soft shadow. */
  tone?: BrandLogoTone;
  /** Additional layout classes. */
  className?: string;
  /** Accessible alternative text. */
  alt?: string;
  /** Image loading strategy. */
  loading?: 'eager' | 'lazy';
}

/**
 * Official Maa Tarini Stationery & Book House logo.
 * Uses transparent background, object-fit: contain, width: auto, and aspect-ratio: auto.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  heightClassName = 'h-12',
  tone = 'light',
  className = '',
  alt = 'Maa Tarini Stationery & Book House',
  loading = 'eager',
}) => {
  const toneFilter =
    tone === 'dark'
      ? 'drop-shadow-[0_2px_10px_rgba(255,255,255,0.22)]'
      : 'drop-shadow-[0_2px_6px_rgba(23,59,104,0.14)]';

  return (
    <img
      src="/images/maa-tarini-logo.png"
      alt={alt}
      loading={loading}
      style={{
        objectFit: 'contain',
        background: 'transparent',
        width: 'auto',
        aspectRatio: 'auto',
      }}
      className={`block w-auto max-w-full object-contain bg-transparent select-none shrink-0 ${heightClassName} ${toneFilter} ${className}`.trim()}
    />
  );
};
