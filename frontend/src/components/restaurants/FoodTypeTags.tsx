import type { FoodType } from "@/types";
import { FOOD_TYPES } from "@/lib/restaurantUtils";

export function FoodTypeTags({ types }: { types: FoodType[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {types.map((type) => {
        const info = FOOD_TYPES.find((t) => t.value === type);
        return (
          <li
            key={type}
            className="flex items-center gap-1 rounded-full border border-zinc-200 px-2 py-0.5 text-xs text-zinc-700 dark:border-zinc-700 dark:text-zinc-300"
          >
            <span className={`h-2 w-2 rounded-full ${info?.dot ?? "bg-zinc-400"}`} />
            {info?.label ?? type}
          </li>
        );
      })}
    </ul>
  );
}
