"use client";

import { QuantityStepper } from "@/components/cart/QuantityStepper";
import { formatPrice } from "@/lib/restaurantUtils";
import type { MenuItem } from "@/types";
import { RestaurantImage } from "./RestaurantImage";
import { VegMark } from "./VegMark";

export function MenuItemRow({
  item,
  quantity,
  canOrder,
  onAdd,
  onQuantityChange,
}: {
  item: MenuItem;
  quantity: number;
  /** false for owners/employees: they can browse but not order */
  canOrder: boolean;
  onAdd: () => void;
  onQuantityChange: (next: number) => void;
}) {
  const unavailable = item.isAvailable === false;

  return (
    <li className="flex gap-4 py-4">
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center gap-2">
          <VegMark isVeg={item.isVeg} />
          <h3 className="font-medium">{item.name}</h3>
        </div>
        <p className="text-sm font-medium">{formatPrice(item.price)}</p>
        {item.description ? (
          <p className="line-clamp-2 text-sm text-zinc-500">{item.description}</p>
        ) : null}
      </div>

      <div className="flex w-28 shrink-0 flex-col items-center gap-2">
        {item.imageUrl ? (
          <RestaurantImage src={item.imageUrl} alt={item.name} className="h-20 w-28 rounded-xl" />
        ) : null}
        {unavailable ? (
          <span className="text-xs font-medium text-zinc-500">Unavailable</span>
        ) : !canOrder ? null : quantity > 0 ? (
          <QuantityStepper quantity={quantity} onChange={onQuantityChange} label={item.name} />
        ) : (
          <button
            type="button"
            onClick={onAdd}
            className="w-full rounded-lg border border-zinc-900 px-3 py-1.5 text-sm font-semibold hover:bg-zinc-900 hover:text-white dark:border-zinc-100 dark:hover:bg-zinc-100 dark:hover:text-zinc-900"
          >
            Add
          </button>
        )}
      </div>
    </li>
  );
}
