"use client";

import Link from "next/link";
import { useEffect } from "react";
import { QuantityStepper } from "@/components/cart/QuantityStepper";
import { RoleGate } from "@/components/auth/RoleGate";
import { CustomerHeader } from "@/components/layout/CustomerHeader";
import { RestaurantImage } from "@/components/restaurants/RestaurantImage";
import { VegMark } from "@/components/restaurants/VegMark";
import { formatPrice } from "@/lib/restaurantUtils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  clearCartThunk,
  fetchCart,
  selectCartCount,
  selectCartTotal,
  setItemQuantity,
} from "@/store/slices/cartSlice";

export default function CartPage() {
  const dispatch = useAppDispatch();
  const cart = useAppSelector((s) => s.cart);
  const count = useAppSelector(selectCartCount);
  const total = useAppSelector(selectCartTotal);

  useEffect(() => {
    dispatch(fetchCart());
  }, [dispatch]);

  return (
    <RoleGate allowed={["customer"]}>
      <CustomerHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <h1 className="text-2xl font-semibold">Your cart</h1>

        {cart.error ? (
          <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">
            {cart.error}
          </p>
        ) : null}

        {!cart.loaded ? (
          <p className="mt-6 text-sm text-zinc-500">Loading your cart…</p>
        ) : cart.items.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-zinc-300 p-10 text-center dark:border-zinc-700">
            <p className="font-medium">Your cart is empty</p>
            <p className="mt-1 text-sm text-zinc-500">Pick a restaurant and add something tasty.</p>
            <Link href="/" className="mt-5 inline-block rounded-lg bg-zinc-900 px-4 py-2 text-sm text-white dark:bg-zinc-100 dark:text-zinc-900">
              Browse restaurants
            </Link>
          </div>
        ) : (
          <>
            <div className="mt-2 flex items-center justify-between text-sm text-zinc-600 dark:text-zinc-400">
              <p>
                From{" "}
                {cart.restaurantId ? (
                  <Link href={`/restaurants/${cart.restaurantId}`} className="font-medium text-zinc-900 underline dark:text-zinc-100">
                    {cart.restaurantName ?? "the restaurant"}
                  </Link>
                ) : (
                  (cart.restaurantName ?? "the restaurant")
                )}
              </p>
              <button type="button" onClick={() => dispatch(clearCartThunk())} className="underline">
                Clear cart
              </button>
            </div>

            <ul className="mt-4 divide-y divide-zinc-200 rounded-2xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-950">
              {cart.items.map((line) => (
                <li key={line.menuItemId} className="flex items-center gap-4 p-4">
                  {line.imageUrl ? (
                    <RestaurantImage src={line.imageUrl} alt={line.name} className="h-16 w-16 shrink-0 rounded-xl" />
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <VegMark isVeg={line.isVeg} />
                      <p className="truncate font-medium">{line.name}</p>
                    </div>
                    <p className="text-sm text-zinc-500">{formatPrice(line.price)} each</p>
                  </div>
                  <QuantityStepper
                    quantity={line.quantity}
                    label={line.name}
                    onChange={(next) => dispatch(setItemQuantity({ menuItemId: line.menuItemId, quantity: next }))}
                  />
                  <p className="w-20 text-right font-medium">{formatPrice(line.price * line.quantity)}</p>
                  <button
                    type="button"
                    aria-label={`Remove ${line.name}`}
                    onClick={() => dispatch(setItemQuantity({ menuItemId: line.menuItemId, quantity: 0 }))}
                    className="text-zinc-400 hover:text-red-600"
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>

            <div className="mt-6 rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
              <div className="flex justify-between text-sm">
                <span>
                  Subtotal ({count} item{count === 1 ? "" : "s"})
                </span>
                <span className="font-semibold">{formatPrice(total)}</span>
              </div>
              <Link
                href="/checkout"
                className="mt-4 block rounded-lg bg-zinc-900 px-4 py-3 text-center text-sm font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900"
              >
                Proceed to checkout
              </Link>
            </div>
          </>
        )}
      </main>
    </RoleGate>
  );
}
