"use client";

import { ClientFormPage } from "@/components/pages/ClientFormPage";

export default function OwnerMenuNewPage() {
  return (
    <ClientFormPage
      title="New menu item"
      formKey="menu_item_upsert"
      submitUrl="/owner/menus"
      redirectTo="/owner/menus"
    />
  );
}