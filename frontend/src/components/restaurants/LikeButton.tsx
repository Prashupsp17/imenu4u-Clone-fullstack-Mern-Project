"use client";

import { useRouter } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { toggleLikeThunk } from "@/store/slices/restaurantsSlice";

export function LikeButton({ restaurantId, className = "" }: { restaurantId: string; className?: string }) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const liked = useAppSelector((s) => s.restaurants.likedIds.includes(restaurantId));

  const canLike = !user || user.role === "customer";

  function handleClick() {
    if (!user) {
      router.push("/login");
      return;
    }
    dispatch(toggleLikeThunk({ id: restaurantId, liked: !liked }));
  }

  // Owners and employees don't have a favourites list.
  if (!canLike) return null;

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={liked}
      aria-label={liked ? "Remove from favourites" : "Add to favourites"}
      title={user ? undefined : "Log in to save favourites"}
      className={`flex h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow transition hover:scale-105 dark:bg-zinc-900/95 ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        className={`h-5 w-5 ${liked ? "fill-red-500 stroke-red-500" : "fill-none stroke-zinc-600 dark:stroke-zinc-300"}`}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z" />
      </svg>
    </button>
  );
}
