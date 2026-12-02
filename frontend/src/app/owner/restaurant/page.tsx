"use client";

import { useEffect, useState } from "react";
import { DynamicForm } from "@/components/forms/DynamicForm";
import { ScreenShell } from "@/components/ScreenShell";
import { ownerRestaurantApi } from "@/lib/api";
import type { MyRestaurant } from "@/lib/api/services/ownerRestaurantApi";
import { restaurantToFormValues } from "@/lib/restaurantFormValues";

export default function OwnerRestaurantPage() {
  const [loading, setLoading] = useState(true);
  const [restaurant, setRestaurant] = useState<MyRestaurant | null>(null);

  useEffect(() => {
    let active = true;
    ownerRestaurantApi.getMyRestaurant().then((res) => {
      if (!active) return;
      // No restaurant yet (or the API isn't ready) means we show the onboarding form.
      if (res.success && res.data) setRestaurant(res.data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <ScreenShell
      title="My restaurant"
      description="Tell customers about your restaurant. You can come back and edit this any time."
    >
      {loading ? (
        <p className="text-sm text-zinc-500">Loading…</p>
      ) : (
        <DynamicForm
          // Remounts with the saved data once the restaurant has been created.
          key={restaurant?._id ?? "new"}
          formKey="restaurant_onboard"
          submitUrl="/owner/restaurant"
          method={restaurant ? "PATCH" : "POST"}
          initialValues={restaurant ? restaurantToFormValues(restaurant) : undefined}
          submitLabel={restaurant ? "Save changes" : "Create restaurant"}
          onSuccess={(data) => {
            if (data && typeof data === "object") setRestaurant(data as MyRestaurant);
          }}
        />
      )}
    </ScreenShell>
  );
}
