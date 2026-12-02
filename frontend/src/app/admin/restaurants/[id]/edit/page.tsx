"use client";

import { useParams } from "next/navigation";
import { EditFormPage } from "@/components/pages/EditFormPage";
import { adminApi } from "@/lib/api";
import type { MyRestaurant } from "@/lib/api/services/ownerRestaurantApi";
import { restaurantToFormValues } from "@/lib/restaurantFormValues";

export default function AdminRestaurantEditPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <EditFormPage<MyRestaurant>
      title="Edit restaurant"
      description="Employees use the same form as the owner."
      loadKey={id}
      load={() => adminApi.getAdminRestaurant(id)}
      toValues={restaurantToFormValues}
      formKey="restaurant_onboard"
      submitUrl={`/admin/restaurants/${id}`}
      redirectTo="/admin/restaurants"
    />
  );
}
