"use client";

import Link from "next/link";
import { useState } from "react";
import { ClientStubPage } from "@/components/pages/ClientStubPage";
import { LoadState, Table, Td, btnDanger, btnOutline, btnPrimary } from "@/components/ui/common";
import { cuisinesApi } from "@/lib/api";
import { useLoad } from "@/lib/useLoad";

export default function AdminCuisinesPage() {
  const { data: cuisines, loading, error, reload } = useLoad(cuisinesApi.listCuisines);
  const [message, setMessage] = useState<string | null>(null);

  async function remove(id: string, name: string) {
    if (!window.confirm(`Delete cuisine "${name}"?`)) return;
    const res = await cuisinesApi.deleteCuisine(id);
    setMessage(res.message ?? null);
    if (res.success) reload();
  }

  return (
    <ClientStubPage
      title="Master cuisines"
      description="The list restaurants pick from. A cuisine used by a restaurant cannot be deleted."
      actions={
        <Link href="/admin/cuisines/new" className={btnPrimary}>
          Add cuisine
        </Link>
      }
    >
      {message ? <p className="mb-3 text-sm text-zinc-600">{message}</p> : null}
      <LoadState loading={loading} error={error} empty={!cuisines || cuisines.length === 0} emptyText="No cuisines yet.">
        <Table head={["Name", "Slug", ""]}>
          {(cuisines ?? []).map((c) => (
            <tr key={c._id}>
              <Td className="font-medium">{c.name}</Td>
              <Td className="font-mono text-xs">{c.slug}</Td>
              <Td className="space-x-2 text-right">
                <Link href={`/admin/cuisines/${c._id}/edit`} className={btnOutline}>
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
