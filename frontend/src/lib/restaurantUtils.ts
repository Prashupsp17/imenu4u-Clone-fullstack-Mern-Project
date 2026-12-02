import type { FoodType } from "@/types";

/** Food types a restaurant can serve. Same values the onboarding form (`foodTypes`) saves. */
export const FOOD_TYPES: { value: FoodType; label: string; dot: string }[] = [
  { value: "veg", label: "Veg", dot: "bg-green-600" },
  { value: "non-veg", label: "Non-veg", dot: "bg-red-600" },
  { value: "seafood", label: "Seafood", dot: "bg-sky-600" },
  { value: "eggetarian", label: "Eggetarian", dot: "bg-amber-500" },
  { value: "vegan", label: "Vegan", dot: "bg-emerald-500" },
  { value: "jain", label: "Jain", dot: "bg-orange-500" },
  { value: "halal", label: "Halal", dot: "bg-teal-600" },
];

export const foodTypeLabel = (value: string) =>
  FOOD_TYPES.find((t) => t.value === value)?.label ?? value;

export const formatPrice = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;

/** "14:30" → "2:30 PM" */
export function formatTime(time?: string) {
  if (!time) return "";
  const [h, m] = time.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return time;
  const suffix = h >= 12 ? "PM" : "AM";
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${suffix}`;
}

const toMinutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

/** Handles restaurants that close after midnight (e.g. 16:00 – 03:00). Returns null when times are unknown. */
export function isOpenNow(open: string | undefined, close: string | undefined, now: Date) {
  if (!open || !close) return null;
  const current = now.getHours() * 60 + now.getMinutes();
  const from = toMinutes(open);
  const to = toMinutes(close);
  if (from === to) return true;
  return from < to ? current >= from && current < to : current >= from || current < to;
}
