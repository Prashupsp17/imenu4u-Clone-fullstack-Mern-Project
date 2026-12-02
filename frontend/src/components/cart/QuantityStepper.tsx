"use client";

/** − 2 + control used in the menu and the cart. */
export function QuantityStepper({
  quantity,
  onChange,
  label,
}: {
  quantity: number;
  onChange: (next: number) => void;
  label: string;
}) {
  const button =
    "flex h-8 w-8 items-center justify-center text-lg leading-none hover:bg-zinc-100 dark:hover:bg-zinc-800";
  return (
    <div className="inline-flex items-center overflow-hidden rounded-lg border border-zinc-300 dark:border-zinc-700">
      <button type="button" aria-label={`Remove one ${label}`} className={button} onClick={() => onChange(quantity - 1)}>
        −
      </button>
      <span className="min-w-8 text-center text-sm font-medium" aria-live="polite">
        {quantity}
      </span>
      <button type="button" aria-label={`Add one more ${label}`} className={button} onClick={() => onChange(quantity + 1)}>
        +
      </button>
    </div>
  );
}
