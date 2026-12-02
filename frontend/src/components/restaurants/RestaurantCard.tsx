import Link from "next/link";
import type { Restaurant } from "@/types";
import { formatPrice, formatTime, isOpenNow } from "@/lib/restaurantUtils";
import { FoodTypeTags } from "./FoodTypeTags";
import { LikeButton } from "./LikeButton";
import { RestaurantImage } from "./RestaurantImage";

export function RestaurantCard({
  restaurant,
  cuisineNames,
  now,
}: {
  restaurant: Restaurant;
  cuisineNames: string[];
  now: Date;
}) {
  const open = isOpenNow(restaurant.openingTime, restaurant.closingTime, now);

  return (
    <article className="group overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm transition hover:shadow-md dark:border-zinc-800 dark:bg-zinc-950">
      <div className="relative">
        <Link href={`/restaurants/${restaurant._id}`} aria-label={`Open ${restaurant.name}`}>
          <RestaurantImage
            src={restaurant.coverImageUrl ?? restaurant.logoUrl}
            alt={restaurant.name}
            className="h-40 w-full transition group-hover:scale-[1.02]"
          />
        </Link>
        <LikeButton restaurantId={restaurant._id} className="absolute right-3 top-3" />
        {open !== null ? (
          <span
            className={`absolute bottom-3 left-3 rounded-full px-2.5 py-0.5 text-xs font-medium text-white ${
              open ? "bg-green-600" : "bg-zinc-700"
            }`}
          >
            {open ? "Open now" : "Closed"}
          </span>
        ) : null}
      </div>

      <div className="space-y-2.5 p-4">
        <div className="flex items-start gap-3">
          <RestaurantImage
            src={restaurant.logoUrl}
            alt={`${restaurant.name} logo`}
            fallbackText={restaurant.name}
            className="h-11 w-11 shrink-0 rounded-full border border-zinc-200 text-base dark:border-zinc-700"
          />
          <div className="min-w-0">
            <Link href={`/restaurants/${restaurant._id}`} className="block">
              <h2 className="truncate font-semibold hover:underline">{restaurant.name}</h2>
            </Link>
            <p className="truncate text-sm text-zinc-500">
              {cuisineNames.length > 0 ? cuisineNames.join(", ") : "Restaurant"} · {restaurant.city}
            </p>
          </div>
        </div>

        <FoodTypeTags types={restaurant.foodTypes ?? []} />

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-600 dark:text-zinc-400">
          {restaurant.avgCostForTwo ? (
            <span>{formatPrice(restaurant.avgCostForTwo)} for two</span>
          ) : null}
          {restaurant.openingTime && restaurant.closingTime ? (
            <span>
              {formatTime(restaurant.openingTime)} – {formatTime(restaurant.closingTime)}
            </span>
          ) : null}
        </div>

        <div className="flex gap-2 text-xs">
          {restaurant.deliveryAvailable ? (
            <span className="rounded bg-zinc-100 px-2 py-0.5 dark:bg-zinc-800">Delivery</span>
          ) : null}
          {restaurant.pickupAvailable ? (
            <span className="rounded bg-zinc-100 px-2 py-0.5 dark:bg-zinc-800">Pickup</span>
          ) : null}
        </div>
      </div>
    </article>
  );
}
