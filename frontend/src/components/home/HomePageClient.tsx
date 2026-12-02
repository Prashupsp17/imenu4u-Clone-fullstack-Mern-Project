"use client";

import { useEffect, useMemo, useState } from "react";
import { CustomerHeader } from "@/components/layout/CustomerHeader";
import { RestaurantCard } from "@/components/restaurants/RestaurantCard";
import {
  RestaurantFilters,
  useActiveFilterCount,
} from "@/components/restaurants/RestaurantFilters";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchCuisines,
  fetchLikes,
  fetchRestaurants,
  resetFilters,
  setFilters,
} from "@/store/slices/restaurantsSlice";

function CardSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800">
      <div className="h-40 bg-zinc-200 dark:bg-zinc-800" />
      <div className="space-y-3 p-4">
        <div className="h-4 w-2/3 rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="h-3 w-1/2 rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="h-3 w-3/4 rounded bg-zinc-200 dark:bg-zinc-800" />
      </div>
    </div>
  );
}

export function HomePageClient() {
  const dispatch = useAppDispatch();
  const { list, cuisines, filters, likedIds, loaded, loading, error } = useAppSelector(
    (s) => s.restaurants
  );
  const userId = useAppSelector((s) => (s.auth.user?.role === "customer" ? s.auth.user._id : null));
  const activeCount = useActiveFilterCount();
  const [showFilters, setShowFilters] = useState(false);
  // Fixed at page load so "Open now" doesn't change between renders.
  const [now] = useState(() => new Date());

  useEffect(() => {
    dispatch(fetchCuisines());
  }, [dispatch]);

  useEffect(() => {
    if (userId) dispatch(fetchLikes());
  }, [dispatch, userId]);

  // Reload whenever a server-side filter changes (`likedOnly` is applied in the browser).
  const { likedOnly, ...serverFilters } = filters;
  const filterKey = JSON.stringify(serverFilters);
  useEffect(() => {
    const timer = setTimeout(() => dispatch(fetchRestaurants()), 250);
    return () => clearTimeout(timer);
  }, [dispatch, filterKey]);

  const cuisineNames = useMemo(
    () => new Map(cuisines.map((c) => [c._id, c.name])),
    [cuisines]
  );
  const visible = likedOnly ? list.filter((r) => likedIds.includes(r._id)) : list;

  const toggleCuisine = (id: string) =>
    dispatch(
      setFilters({
        cuisineIds: filters.cuisineIds.includes(id)
          ? filters.cuisineIds.filter((x) => x !== id)
          : [...filters.cuisineIds, id],
      })
    );

  return (
    <>
      <CustomerHeader />

      <section className="border-b border-zinc-200 bg-gradient-to-b from-amber-50 to-white dark:border-zinc-800 dark:from-zinc-900 dark:to-zinc-950">
        <div className="mx-auto max-w-6xl px-4 py-10">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Discover great food near you
          </h1>
          <p className="mt-2 text-zinc-600 dark:text-zinc-400">
            Browse restaurants, check their menus and order in a few taps.
          </p>
          <input
            type="search"
            placeholder="Search by restaurant, dish or city…"
            value={filters.search}
            onChange={(e) => dispatch(setFilters({ search: e.target.value }))}
            className="mt-5 w-full max-w-xl rounded-xl border border-zinc-300 bg-white px-4 py-3 text-sm shadow-sm outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900"
          />
          {cuisines.length > 0 ? (
            <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
              {cuisines.map((c) => {
                const active = filters.cuisineIds.includes(c._id);
                return (
                  <button
                    key={c._id}
                    type="button"
                    onClick={() => toggleCuisine(c._id)}
                    aria-pressed={active}
                    className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition ${
                      active
                        ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                        : "border-zinc-300 bg-white hover:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900"
                    }`}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      </section>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <div className="mb-4 flex items-center justify-between lg:hidden">
          <p className="text-sm text-zinc-600">
            {loaded ? `${visible.length} restaurant${visible.length === 1 ? "" : "s"}` : ""}
          </p>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
            className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700"
          >
            Filters{activeCount > 0 ? ` (${activeCount})` : ""}
          </button>
        </div>

        <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
          <aside
            className={`${showFilters ? "block" : "hidden"} h-fit rounded-2xl border border-zinc-200 bg-white p-4 lg:sticky lg:top-4 lg:block dark:border-zinc-800 dark:bg-zinc-950`}
          >
            <RestaurantFilters />
          </aside>

          <section aria-live="polite">
            <p className="mb-4 hidden text-sm text-zinc-600 lg:block">
              {loaded ? `${visible.length} restaurant${visible.length === 1 ? "" : "s"} found` : "Loading…"}
            </p>

            {!loaded ? (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }, (_, i) => (
                  <CardSkeleton key={i} />
                ))}
              </div>
            ) : error ? (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900 dark:bg-red-950/30">
                <p className="font-medium text-red-700 dark:text-red-300">Couldn&apos;t load restaurants</p>
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">{error}</p>
                <button
                  type="button"
                  onClick={() => dispatch(fetchRestaurants())}
                  className="mt-4 rounded-lg bg-zinc-900 px-4 py-2 text-sm text-white dark:bg-zinc-100 dark:text-zinc-900"
                >
                  Try again
                </button>
              </div>
            ) : visible.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center dark:border-zinc-700">
                <p className="font-medium">No restaurants match your filters</p>
                <p className="mt-1 text-sm text-zinc-500">Try removing a filter or searching for something else.</p>
                <button
                  type="button"
                  onClick={() => dispatch(resetFilters())}
                  className="mt-4 rounded-lg border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-700"
                >
                  Clear all filters
                </button>
              </div>
            ) : (
              <div
                className={`grid gap-5 transition-opacity sm:grid-cols-2 xl:grid-cols-3 ${loading ? "opacity-60" : ""}`}
              >
                {visible.map((restaurant) => (
                  <RestaurantCard
                    key={restaurant._id}
                    restaurant={restaurant}
                    cuisineNames={(restaurant.cuisineIds ?? [])
                      .map((id) => cuisineNames.get(id))
                      .filter((n): n is string => Boolean(n))}
                    now={now}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </>
  );
}
