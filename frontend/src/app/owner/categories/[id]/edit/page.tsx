"use client";

import { useParams } from "next/navigation";
import { EditFormPage } from "@/components/pages/EditFormPage";
import { ownerCatalogApi } from "@/lib/api";
import type { Category } from "@/types";

export default function OwnerCategoryEditPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <EditFormPage<Category>
      title="Edit category"
      loadKey={id}
      load={() => ownerCatalogApi.getCategory(id)}
      toValues={(c) => ({
        name: c.name,
        description: c.description,
        sortOrder: c.sortOrder,
        isActive: c.isActive,
      })}
      formKey="category_upsert"
      submitUrl={`/categories/${id}`}
      redirectTo="/owner/categories"
    />
  );
}
