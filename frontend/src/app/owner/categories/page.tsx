"use client";

import Link from "next/link";
import { useState } from "react";
import { ClientStubPage } from "@/components/pages/ClientStubPage";
import { LoadState, StatusBadge, Table, Td, btnDanger, btnOutline, btnPrimary } from "@/components/ui/common";
import { ownerCatalogApi } from "@/lib/api";
import { useLoad } from "@/lib/useLoad";

export default function OwnerCategoriesPage() {
  const { data: categories, loading, error, reload } = useLoad(ownerCatalogApi.listMyCategories);
  const [message, setMessage] = useState<string | null>(null);

  async function remove(id: string, name: string) {
    if (!window.confirm(`Delete category "${name}"?`)) return;
    const res = await ownerCatalogApi.deleteCategory(id);
    setMessage(res.message ?? null);
    if (res.success) reload();
  }

  return (
    <ClientStubPage
      title="Categories"
      description="Group your dishes, like Starters or Desserts."
      actions={
        <Link href="/owner/categories/new" className={btnPrimary}>
          Add category
        </Link>
      }
    >
      {message ? <p className="mb-3 text-sm text-zinc-600">{message}</p> : null}
      <LoadState
        loading={loading}
        error={error}
        empty={!categories || categories.length === 0}
        emptyText="No categories yet. Add your first one."
      >
        <Table head={["Order", "Name", "Items", "Status", ""]}>
          {(categories ?? []).map((c) => (
            <tr key={c._id}>
              <Td>{c.sortOrder ?? 0}</Td>
              <Td>
                <p className="font-medium">{c.name}</p>
                {c.description ? <p className="text-xs text-zinc-500">{c.description}</p> : null}
              </Td>
              <Td>{c.itemCount ?? 0}</Td>
              <Td>
                <StatusBadge status={c.isActive === false ? "inactive" : "active"} />
              </Td>
              <Td className="space-x-2 text-right">
                <Link href={`/owner/categories/${c._id}/edit`} className={btnOutline}>
                  Edit
                </Link>
                <button type="button" className={btnDanger} onClick={() => remove(c._id, c.name)}>
                  Delete
                </button>
              </Td>
            </tr>
          ))}
        </Table>
      </LoadState>
    </ClientStubPage>
  );
}
