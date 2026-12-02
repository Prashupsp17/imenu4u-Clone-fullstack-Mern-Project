"use client";

import { useParams } from "next/navigation";
import { EditFormPage } from "@/components/pages/EditFormPage";
import { cuisinesApi } from "@/lib/api";
import type { Cuisine } from "@/types";

export default function AdminCuisineEditPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <EditFormPage<Cuisine & { description?: string }>
      title="Edit cuisine"
      loadKey={id}
      load={() => cuisinesApi.getCuisine(id)}
      toValues={(c) => ({ name: c.name, slug: c.slug, description: c.description })}
      formKey="cuisine_upsert"
      submitUrl={`/cuisines/${id}`}
      redirectTo="/admin/cuisines"
    />
  );
}
