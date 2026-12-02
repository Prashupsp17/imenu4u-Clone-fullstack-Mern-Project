"use client";

import { FOOD_TYPES } from "@/lib/restaurantUtils";
import type { RestaurantSort } from "@/lib/api/services/restaurantsApi";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  COST_RANGES,
  defaultFilters,
  resetFilters,
  setFilters,
  type CostRange,
} from "@/store/slices/restaurantsSlice";

const SORTS: { value: RestaurantSort; label: string }[] = [
  { value: "relevance", label: "Relevance" },
  { value: "cost_asc", label: "Cost: low to high" },
  { value: "cost_desc", label: "Cost: high to low" },
  { value: "name", label: "Name (A–Z)" },
];

const toggle = <T,>(list: T[], value: T) =>
  list.includes(value) ? list.filter((x) => x !== value) : [...list, value];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-2 border-t border-zinc-200 pt-4 first:border-t-0 first:pt-0 dark:border-zinc-800">
      <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

function Check({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm">
      <input type="checkbox" checked={checked} onChange={onChange} className="h-4 w-4 accent-zinc-900" />
      {label}
    </label>
  );
}

/** Number of filters that differ from the defaults (search is shown separately, so not counted). */
export function useActiveFilterCount() {
  const f = useAppSelector((s) => s.restaurants.filters);
  return (
    f.cuisineIds.length +
    f.foodTypes.length +
    (f.delivery ? 1 : 0) +
    (f.pickup ? 1 : 0) +
    (f.costRange !== defaultFilters.costRange ? 1 : 0) +
    (f.likedOnly ? 1 : 0) +
    (f.sort !== defaultFilters.sort ? 1 : 0)
  );
}

export function RestaurantFilters() {
  const dispatch = useAppDispatch();
  const filters = useAppSelector((s) => s.restaurants.filters);
  const cuisines = useAppSelector((s) => s.restaurants.cuisines);
  const isCustomer = useAppSelector((s) => s.auth.user?.role === "customer");
  const activeCount = useActiveFilterCount();

  const update = (patch: Partial<typeof filters>) => dispatch(setFilters(patch));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Filters</h2>
        <button
          type="button"
          onClick={() => dispatch(resetFilters())}
          disabled={activeCount === 0 && !filters.search}
          className="text-sm text-zinc-600 underline disabled:no-underline disabled:opacity-40"
        >
          Clear all
        </button>
      </div>

      <Section title="Sort by">
        <select
          value={filters.sort}
          onChange={(e) => update({ sort: e.target.value as RestaurantSort })}
          className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        >
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </Section>

      <Section title="Food type">
        {FOOD_TYPES.map((t) => (
          <Check
            key={t.value}
            label={t.label}
            checked={filters.foodTypes.includes(t.value)}
            onChange={() => update({ foodTypes: toggle(filters.foodTypes, t.value) })}
          />
        ))}
      </Section>

      <Section title="Cuisines">
        {cuisines.length === 0 ? (
          <p className="text-sm text-zinc-500">No cuisines yet.</p>
        ) : (
          cuisines.map((c) => (
            <Check
              key={c._id}
              label={c.name}
              checked={filters.cuisineIds.includes(c._id)}
              onChange={() => update({ cuisineIds: toggle(filters.cuisineIds, c._id) })}
            />
          ))
        )}
      </Section>

      <Section title="Cost for two">
        {COST_RANGES.map((range) => (
          <label key={range.value} className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="radio"
              name="costRange"
              checked={filters.costRange === range.value}
              onChange={() => update({ costRange: range.value as CostRange })}
              className="h-4 w-4 accent-zinc-900"
            />
            {range.label}
          </label>
        ))}
      </Section>

      <Section title="Order options">
        <Check label="Delivery" checked={filters.delivery} onChange={() => update({ delivery: !filters.delivery })} />
        <Check label="Pickup" checked={filters.pickup} onChange={() => update({ pickup: !filters.pickup })} />
        {isCustomer ? (
          <Check
            label="My favourites only"
            checked={filters.likedOnly}
            onChange={() => update({ likedOnly: !filters.likedOnly })}
          />
        ) : null}
      </Section>
    </div>
  );
}
