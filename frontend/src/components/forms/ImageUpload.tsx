"use client";

import { ChangeEvent, useRef, useState } from "react";

/** One image in the picker: either already saved on the server (url only) or newly chosen (file). */
export interface ImageItem {
  id: string;
  url: string;
  file?: File;
}

const MAX_SIZE_MB = 2;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

interface ImageUploadProps {
  label: string;
  hint?: string;
  items: ImageItem[];
  onChange: (items: ImageItem[]) => void;
  /** How many images are allowed (1 = single image, replaced on new pick). */
  max?: number;
  required?: boolean;
  error?: string;
}

export function ImageUpload({
  label,
  hint,
  items,
  onChange,
  max = 1,
  required,
  error,
}: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const multiple = max > 1;

  function revoke(item: ImageItem) {
    if (item.file) URL.revokeObjectURL(item.url);
  }

  function handleSelect(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;

    setLocalError(null);
    const valid: File[] = [];
    for (const file of files) {
      if (!ACCEPTED.includes(file.type)) {
        setLocalError("Only JPG, PNG or WebP images are allowed");
        continue;
      }
      if (file.size > MAX_SIZE_MB * 1024 * 1024) {
        setLocalError(`Each image must be under ${MAX_SIZE_MB} MB`);
        continue;
      }
      valid.push(file);
    }
    if (valid.length === 0) return;

    const added: ImageItem[] = valid.map((file) => ({
      id: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
      url: URL.createObjectURL(file),
      file,
    }));

    if (!multiple) {
      items.forEach(revoke);
      onChange([added[0]]);
      return;
    }

    const next = [...items, ...added];
    if (next.length > max) {
      setLocalError(`You can add up to ${max} images`);
      added.slice(max - items.length).forEach(revoke);
    }
    onChange(next.slice(0, max));
  }

  function handleRemove(id: string) {
    const target = items.find((item) => item.id === id);
    if (target) revoke(target);
    onChange(items.filter((item) => item.id !== id));
  }

  const canAdd = items.length < max;
  const message = error ?? localError;

  return (
    <div className="space-y-2 text-sm">
      <div>
        <span className="font-medium">
          {label}
          {required ? " *" : ""}
        </span>
        {hint ? <p className="text-xs text-zinc-500">{hint}</p> : null}
      </div>

      <div className="flex flex-wrap gap-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="relative h-24 w-24 overflow-hidden rounded-lg border border-zinc-300 dark:border-zinc-700"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.url} alt={label} className="h-full w-full object-cover" />
            <button
              type="button"
              aria-label={`Remove ${label}`}
              onClick={() => handleRemove(item.id)}
              className="absolute right-1 top-1 rounded-full bg-black/70 px-1.5 text-xs text-white"
            >
              ✕
            </button>
          </div>
        ))}

        {canAdd || !multiple ? (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex h-24 w-24 flex-col items-center justify-center rounded-lg border border-dashed border-zinc-400 text-xs text-zinc-500 hover:bg-zinc-50 dark:border-zinc-600 dark:hover:bg-zinc-900"
          >
            <span className="text-xl leading-none">+</span>
            {items.length > 0 && !multiple ? "Change" : "Add image"}
          </button>
        ) : null}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED.join(",")}
        multiple={multiple}
        className="hidden"
        onChange={handleSelect}
      />
      {message ? <p className="text-xs text-red-600">{message}</p> : null}
    </div>
  );
}
