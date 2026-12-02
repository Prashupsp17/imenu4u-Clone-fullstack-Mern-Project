"use client";

import { ClientFormPage } from "@/components/pages/ClientFormPage";

export default function OwnerCategoryNewPage() {
  return (
    <ClientFormPage
      title="New category"
      formKey="category_upsert"
      submitUrl="/owner/categories"
      redirectTo="/owner/categories"
    />
  );
}