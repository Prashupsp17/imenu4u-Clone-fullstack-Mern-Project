"use client";

import { useParams } from "next/navigation";
import { EditFormPage } from "@/components/pages/EditFormPage";
import { ownerCatalogApi } from "@/lib/api";
import type { OwnerMenuItem } from "@/types";

export default function OwnerMenuEditPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <EditFormPage<OwnerMenuItem>
      title="Edit menu item"
      loadKey={id}
      load={() => ownerCatalogApi.getMenuItem(id)}
      toValues={(m) => ({
        name: m.name,
        description: m.description,
        categoryId: m.categoryId,
        isVeg: m.isVeg,
        price: m.price,
        isAvailable: m.isAvailable,
        image: m.imageUrl,
      })}
      formKey="menu_item_upsert"
      submitUrl={`/menus/${id}`}
      redirectTo="/owner/menus"
    />
  );
}
