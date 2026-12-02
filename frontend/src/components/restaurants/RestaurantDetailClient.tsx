"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { CustomerHeader } from "@/components/layout/CustomerHeader";
import { restaurantsApi } from "@/lib/api";
import { formatPrice, formatTime, isOpenNow } from "@/lib/restaurantUtils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  addToCart,
  selectCartCount,
  selectCartTotal,
  setItemQuantity,
} from "@/store/slices/cartSlice";
import { fetchCuisines, fetchLikes } from "@/store/slices/restaurantsSlice";
import type { MenuItem, MenuTree, Restaurant } from "@/types";
import { FoodTypeTags } from "./FoodTypeTags";
import { ImageLightbox } from "./ImageLightbox";
import { LikeButton } from "./LikeButton";
import { MenuItemRow } from "./MenuItemRow";
import { RestaurantImage } from "./RestaurantImage";

type Loaded<T> = { status: "loading" } | { status: "error"; message: string } | { status: "ok"; data: T };

function Skeleton() {
  return (
    <div className="animate-pulse">
      <div className="h-56 bg-zinc-200 dark:bg-zinc-800" />
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-8">
        <div className="h-7 w-1/3 rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="h-4 w-1/2 rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="h-40 rounded-xl bg-zinc-200 dark:bg-zinc-800" />
      </div>
    </div>
  );
}

export function RestaurantDetailClient({ restaurantId }: { restaurantId: string }) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const cuisines = useAppSelector((s) => s.restaurants.cuisines);
  const cart = useAppSelector((s) => s.cart);
  const cartCount = useAppSelector(selectCartCount);
  const cartTotal = useAppSelector(selectCartTotal);

  const [restaurant, setRestaurant] = useState<Loaded<Restaurant>>({ status: "loading" });
  const [menu, setMenu] = useState<Loaded<MenuTree>>({ status: "loading" });
  const [search, setSearch] = useState("");
  const [vegOnly, setVegOnly] = useState(false);
  const [photo, setPhoto] = useState<number | null>(null);
  const [conflictItem, setConflictItem] = useState<MenuItem | null>(null);
  const [now] = useState(() => new Date());

  const isCustomer = user?.role === "customer";

  useEffect(() => {
    let active = true;
    restaurantsApi.getRestaurant(restaurantId).then((res) => {
      if (!active) return;
      setRestaurant(
        res.success && res.data
          ? { status: "ok", data: res.data }
          : { status: "error", message: res.message ?? "Restaurant not found" }
      );
    });
    restaurantsApi.getMenuTree(restaurantId).then((res) => {
      if (!active) return;
      setMenu(
        res.success && res.data
          ? { status: "ok", data: res.data }
          : { status: "error", message: res.message ?? "Could not load the menu" }
      );
    });
    return () => {
      active = false;
    };
  }, [restaurantId]);

  useEffect(() => {
    dispatch(fetchCuisines());
  }, [dispatch]);

  useEffect(() => {
    if (isCustomer) dispatch(fetchLikes());
  }, [dispatch, isCustomer]);

  // Menu filtering happens in the browser: the whole menu is small.
  const categories = useMemo(() => {
    if (menu.status !== "ok") return [];
    const q = search.trim().toLowerCase();
    return (menu.data.categories ?? [])
      .map((category) => ({
        ...category,
        items: (category.items ?? []).filter((item) => {
          if (vegOnly && !item.isVeg) return false;
          if (!q) return true;
          return (
            item.name.toLowerCase().includes(q) ||
            (item.description ?? "").toLowerCase().includes(q) ||
            category.name.toLowerCase().includes(q)
          );
        }),
      }))
      .filter((category) => category.items.length > 0);
  }, [menu, search, vegOnly]);

  if (restaurant.status === "loading") {
    return (
      <>
        <CustomerHeader />
        <Skeleton />
      </>
    );
  }

  if (restaurant.status === "error") {
    return (
      <>
        <CustomerHeader />
        <main className="mx-auto max-w-md flex-1 px-4 py-20 text-center">
          <h1 className="text-xl font-semibold">Restaurant unavailable</h1>
          <p className="mt-2 text-sm text-zinc-500">{restaurant.message}</p>
          <Link href="/" className="mt-6 inline-block rounded-lg bg-zinc-900 px-4 py-2 text-sm text-white dark:bg-zinc-100 dark:text-zinc-900">
            Browse restaurants
          </Link>
        </main>
      </>
    );
  }

  const r = restaurant.data;
  const cuisineNames = (r.cuisineIds ?? [])
    .map((id) => cuisines.find((c) => c._id === id)?.name)
    .filter((n): n is string => Boolean(n));
  const open = isOpenNow(r.openingTime, r.closingTime, now);
  const gallery = r.galleryUrls ?? [];
  const cartIsHere = cart.restaurantId === r._id;

  const quantityOf = (itemId: string) =>
    cartIsHere ? (cart.items.find((i) => i.menuItemId === itemId)?.quantity ?? 0) : 0;

  function add(item: MenuItem, replace = false) {
    dispatch(
      addToCart({
        restaurantId: r._id,
        restaurantName: r.name,
        item,
        replace,
      })
    );
  }

  function handleAdd(item: MenuItem) {
    if (!user) {
      router.push("/login");
      return;
    }
    if (cart.restaurantId && cart.restaurantId !== r._id && cart.items.length > 0) {
      setConflictItem(item);
      return;
    }
    add(item);
  }

  return (
    <>
      <CustomerHeader />

      <div className="relative">
        <RestaurantImage src={r.coverImageUrl} alt={`${r.name} cover`} fallbackText={r.name} className="h-56 w-full sm:h-72" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
        <LikeButton restaurantId={r._id} className="absolute right-4 top-4" />
      </div>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28">
        <header className="-mt-10 flex items-end gap-4">
          <RestaurantImage
            src={r.logoUrl}
            alt={`${r.name} logo`}
            fallbackText={r.name}
            className="relative h-20 w-20 shrink-0 rounded-2xl border-4 border-white bg-white text-3xl shadow dark:border-zinc-950"
          />
          <div className="min-w-0 pb-1">
            <h1 className="truncate text-2xl font-bold sm:text-3xl">{r.name}</h1>
          </div>
        </header>

        <section className="mt-4 space-y-3">
          <p className="text-zinc-600 dark:text-zinc-400">
            {cuisineNames.length > 0 ? `${cuisineNames.join(" · ")} · ` : ""}
            {r.city}
          </p>
          <FoodTypeTags types={r.foodTypes ?? []} />
          {r.description ? <p className="max-w-3xl text-sm text-zinc-700 dark:text-zinc-300">{r.description}</p> : null}

          <dl className="grid gap-3 rounded-2xl border border-zinc-200 p-4 text-sm sm:grid-cols-2 lg:grid-cols-4 dark:border-zinc-800">
            <div>
              <dt className="text-xs uppercase text-zinc-500">Hours</dt>
              <dd className="mt-0.5">
                {r.openingTime && r.closingTime
                  ? `${formatTime(r.openingTime)} – ${formatTime(r.closingTime)}`
                  : "Not listed"}
                {open !== null ? (
                  <span className={`ml-2 font-medium ${open ? "text-green-600" : "text-zinc-500"}`}>
                    {open ? "Open now" : "Closed"}
                  </span>
                ) : null}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase text-zinc-500">Cost for two</dt>
              <dd className="mt-0.5">{r.avgCostForTwo ? formatPrice(r.avgCostForTwo) : "Not listed"}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase text-zinc-500">Order options</dt>
              <dd className="mt-0.5">
                {[r.deliveryAvailable && "Delivery", r.pickupAvailable && "Pickup"].filter(Boolean).join(" · ") ||
                  "Dine-in only"}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase text-zinc-500">Contact</dt>
              <dd className="mt-0.5">{r.phone ?? "Not listed"}</dd>
            </div>
            <div className="sm:col-span-2 lg:col-span-4">
              <dt className="text-xs uppercase text-zinc-500">Address</dt>
              <dd className="mt-0.5">
                {[r.addressLine, r.city, r.state, r.pincode].filter(Boolean).join(", ")}
              </dd>
            </div>
          </dl>
        </section>

        {gallery.length > 0 ? (
          <section className="mt-8">
            <h2 className="mb-3 text-lg font-semibold">Photos</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {gallery.map((url, i) => (
                <button key={url} type="button" onClick={() => setPhoto(i)} aria-label={`Open photo ${i + 1}`}>
                  <RestaurantImage src={url} alt={`${r.name} photo ${i + 1}`} className="h-28 w-full rounded-xl transition hover:opacity-90" />
                </button>
              ))}
            </div>
          </section>
        ) : null}

        <section className="mt-10">
          <h2 className="text-xl font-semibold">Menu</h2>

          {user && !isCustomer ? (
            <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
              You&apos;re signed in as {user.role === "admin" ? "an employee" : "a merchant"}. Log in as a customer to order.
            </p>
          ) : null}
          {cart.error ? (
            <p role="alert" className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">
              {cart.error}
            </p>
          ) : null}

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <input
              type="search"
              placeholder="Search the menu…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
            />
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" checked={vegOnly} onChange={(e) => setVegOnly(e.target.checked)} className="h-4 w-4 accent-green-600" />
              Veg only
            </label>
          </div>

          {menu.status === "loading" ? (
            <p className="mt-6 text-sm text-zinc-500">Loading menu…</p>
          ) : menu.status === "error" ? (
            <p className="mt-6 text-sm text-red-600">{menu.message}</p>
          ) : categories.length === 0 ? (
            <p className="mt-6 text-sm text-zinc-500">
              {search || vegOnly ? "No dishes match your search." : "This restaurant hasn't added a menu yet."}
            </p>
          ) : (
            <div className="mt-4 grid gap-8 md:grid-cols-[200px_1fr]">
              <nav aria-label="Menu categories" className="md:sticky md:top-4 md:h-fit">
                <ul className="flex gap-2 overflow-x-auto md:flex-col md:gap-1">
                  {categories.map((c) => (
                    <li key={c._id} className="shrink-0">
                      <a
                        href={`#category-${c._id}`}
                        className="block rounded-lg px-3 py-1.5 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      >
                        {c.name} <span className="text-zinc-400">({c.items.length})</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>

              <div className="space-y-8">
                {categories.map((category) => (
                  <section key={category._id} id={`category-${category._id}`} className="scroll-mt-4">
                    <h3 className="border-b border-zinc-200 pb-2 text-lg font-semibold dark:border-zinc-800">
                      {category.name}
                    </h3>
                    <ul className="divide-y divide-zinc-100 dark:divide-zinc-900">
                      {category.items.map((item) => (
                        <MenuItemRow
                          key={item._id}
                          item={item}
                          quantity={quantityOf(item._id)}
                          canOrder={!user || isCustomer}
                          onAdd={() => handleAdd(item)}
                          onQuantityChange={(next) =>
                            dispatch(setItemQuantity({ menuItemId: item._id, quantity: next }))
                          }
                        />
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>

      {isCustomer && cartIsHere && cartCount > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200 bg-white p-3 shadow-lg dark:border-zinc-800 dark:bg-zinc-950">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
            <p className="text-sm">
              <span className="font-semibold">
                {cartCount} item{cartCount === 1 ? "" : "s"}
              </span>{" "}
              · {formatPrice(cartTotal)}
            </p>
            <Link href="/cart" className="rounded-lg bg-zinc-900 px-5 py-2 text-sm font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
              View cart
            </Link>
          </div>
        </div>
      ) : null}

      {photo !== null ? (
        <ImageLightbox images={gallery} index={photo} onChange={setPhoto} onClose={() => setPhoto(null)} />
      ) : null}

      {conflictItem ? (
        <div role="dialog" aria-modal="true" aria-labelledby="conflict-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl dark:bg-zinc-900">
            <h2 id="conflict-title" className="text-lg font-semibold">
              Start a new cart?
            </h2>
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
              Your cart has items from {cart.restaurantName ?? "another restaurant"}. Adding{" "}
              <strong>{conflictItem.name}</strong> will remove them.
            </p>
            <div className="mt-6 flex justify-end gap-3 text-sm">
              <button type="button" onClick={() => setConflictItem(null)} className="rounded-lg border border-zinc-300 px-4 py-2 dark:border-zinc-700">
                Keep current cart
              </button>
              <button
                type="button"
                onClick={() => {
                  add(conflictItem, true);
                  setConflictItem(null);
                }}
                className="rounded-lg bg-zinc-900 px-4 py-2 font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900"
              >
                Start new cart
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
