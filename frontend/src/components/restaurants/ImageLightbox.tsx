"use client";

import { useEffect } from "react";
import { RestaurantImage } from "./RestaurantImage";

export function ImageLightbox({
  images,
  index,
  onChange,
  onClose,
}: {
  images: string[];
  index: number;
  onChange: (next: number) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft") onChange((index - 1 + images.length) % images.length);
      if (event.key === "ArrowRight") onChange((index + 1) % images.length);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, images.length, onChange, onClose]);

  const nav =
    "absolute top-1/2 -translate-y-1/2 rounded-full bg-white/90 px-3 py-2 text-lg text-zinc-900 hover:bg-white";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Photo gallery"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
    >
      <div className="relative w-full max-w-3xl" onClick={(e) => e.stopPropagation()}>
        <RestaurantImage src={images[index]} alt={`Photo ${index + 1}`} className="max-h-[80vh] w-full rounded-xl" />
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-2 top-2 rounded-full bg-white/90 px-3 py-1 text-zinc-900">
          ✕
        </button>
        {images.length > 1 ? (
          <>
            <button type="button" aria-label="Previous photo" className={`${nav} left-2`} onClick={() => onChange((index - 1 + images.length) % images.length)}>
              ‹
            </button>
            <button type="button" aria-label="Next photo" className={`${nav} right-2`} onClick={() => onChange((index + 1) % images.length)}>
              ›
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
