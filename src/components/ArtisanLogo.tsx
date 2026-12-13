interface ArtisanLogoProps {
  variant?: 'light' | 'dark';
  compact?: boolean;
}

export function ArtisanLogo({ variant = 'light', compact = false }: ArtisanLogoProps) {
  const src = variant === 'dark' ? '/assets/tri-city-plumbing/logo-2.png' : '/assets/tri-city-plumbing/logo-1.png';
  const size = compact ? 'h-8 sm:h-9 w-auto' : 'h-10 sm:h-11 lg:h-12 w-auto';

  return (
    <span className="inline-flex items-center justify-center shrink-0">
      <img src={src} alt="Tri City Plumbing Inc." className={`${size} object-contain object-left`} />
    </span>
  );
}
