"use client";

import { ClientFormPage } from "@/components/pages/ClientFormPage";

export default function AdminCuisineNewPage() {
  return (
    <ClientFormPage
      title="New cuisine"
      formKey="cuisine_upsert"
      submitUrl="/cuisines"
      redirectTo="/admin/cuisines"
    />
  );
}