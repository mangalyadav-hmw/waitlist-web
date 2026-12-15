/** Figma splash: "Welcome to" + large rounded Whibe wordmark */
export function WhibeWordmark({
  size = 'hero',
  className = '',
}: {
  size?: 'hero' | 'compact';
  className?: string;
}) {
  const isHero = size === 'hero';
  return (
    <div className={`flex flex-col items-center text-center ${className}`}>
      <p
        className={
          isHero
            ? 'text-lg font-medium text-white/90 sm:text-xl'
            : 'text-sm font-medium text-white/85'
        }
      >
        Welcome to
      </p>
      <p
        className={
          isHero
            ? 'whibe-wordmark mt-1 text-5xl sm:text-6xl md:text-7xl'
            : 'whibe-wordmark mt-0.5 text-3xl'
        }
      >
        Whibe
      </p>
    </div>
  );
}