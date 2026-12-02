/* eslint-disable @next/next/no-img-element -- image hosts come from the API, so next/image can't be configured up front */

/** An image with a coloured placeholder showing the first letter when there's no url. */
export function RestaurantImage({
  src,
  alt,
  className = "",
  fallbackText,
}: {
  src?: string;
  alt: string;
  className?: string;
  fallbackText?: string;
}) {
  if (!src) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-amber-100 to-orange-200 text-2xl font-semibold text-orange-700 dark:from-zinc-800 dark:to-zinc-700 dark:text-zinc-300 ${className}`}
        aria-label={alt}
      >
        {(fallbackText ?? alt).charAt(0).toUpperCase()}
      </div>
    );
  }
  return <img src={src} alt={alt} loading="lazy" className={`object-cover ${className}`} />;
}
