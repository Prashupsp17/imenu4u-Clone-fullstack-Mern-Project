"use client";

import Link from "next/link";
import { useEffect } from "react";
import { RoleGate } from "@/components/auth/RoleGate";
import { CustomerHeader } from "@/components/layout/CustomerHeader";
import { ClientFormPage } from "@/components/pages/ClientFormPage";
import { formatPrice } from "@/lib/restaurantUtils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchCart, selectCartTotal } from "@/store/slices/cartSlice";

function OrderSummary() {
  const dispatch = useAppDispatch();
  const cart = useAppSelector((s) => s.cart);
  const total = useAppSelector(selectCartTotal);

  useEffect(() => {
    dispatch(fetchCart());
  }, [dispatch]);

  if (!cart || cart.items.length === 0) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 pt-8 text-sm text-zinc-600">
        Your cart is empty.{" "}
        <Link href="/" className="text-blue-700 underline">
          Find something to eat
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-8">
      <div className="rounded-xl border border-zinc-200 bg-white p-4 text-sm shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <p className="mb-2 font-medium">Your order from {cart.restaurantName}</p>
        <ul className="space-y-1">
          {cart.items.map((i) => (
            <li key={i.menuItemId} className="flex justify-between">
              <span>
                {i.name} <span className="text-zinc-500">× {i.quantity}</span>
              </span>
              <span>{formatPrice(i.price * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 flex justify-between border-t border-zinc-100 pt-2 font-semibold dark:border-zinc-900">
          <span>Total</span>
          <span>{formatPrice(total)}</span>
        </p>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  const dispatch = useAppDispatch();
  return (
    <RoleGate allowed={["customer"]}>
      <CustomerHeader />
      <ClientFormPage
        title="Checkout"
        description="Tell us where to deliver. Payment is a dummy step, no real money is charged."
        formKey="checkout"
        submitUrl="/orders/checkout"
        redirectTo={(data) => `/orders/${(data as { orderId: string }).orderId}`}
        afterSuccess={() => dispatch(fetchCart())}
        header={<OrderSummary />}
      />
    </RoleGate>
  );
}
