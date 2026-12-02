/** The green/red square used on Indian menus. */
export function VegMark({ isVeg }: { isVeg?: boolean }) {
  if (isVeg === undefined) return null;
  const colour = isVeg ? "border-green-600" : "border-red-600";
  const dot = isVeg ? "bg-green-600" : "bg-red-600";
  return (
    <span
      role="img"
      aria-label={isVeg ? "Vegetarian" : "Non-vegetarian"}
      className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border-2 ${colour}`}
    >
      <span className={`h-2 w-2 rounded-full ${dot}`} />
    </span>
  );
}
