"use client";

import Link from "next/link";
import { useState } from "react";
import { ClientStubPage } from "@/components/pages/ClientStubPage";
import { LoadState, btnPrimary } from "@/components/ui/common";
import { cuisinesApi, ownerRestaurantApi } from "@/lib/api";
import { useLoad } from "@/lib/useLoad";
import type { Cuisine } from "@/types";

function CuisineChecklist({ cuisines, selected: initial }: { cuisines: Cuisine[]; selected: string[] }) {
  const [selected, setSelected] = useState<string[]>(initial);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  async function save() {
    setSaving(true);
    const res = await ownerRestaurantApi.setMyCuisines(selected);
    setSaving(false);
    setMessage({ ok: res.success, text: res.message ?? (res.success ? "Saved" : "Could not save") });
  }

  return (
    <div className="space-y-4">
      <ul className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
        {cuisines.map((c) => (
          <li key={c._id}>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800">
              <input type="checkbox" checked={selected.includes(c._id)} onChange={() => toggle(c._id)} />
              {c.name}
            </label>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-3">
        <button type="button" className={btnPrimary} disabled={saving} onClick={save}>
          {saving ? "Saving…" : "Save cuisines"}
        </button>
        {message ? (
          <span className={`text-sm ${message.ok ? "text-green-700" : "text-red-600"}`}>{message.text}</span>
        ) : null}
      </div>
    </div>
  );
}

export default function OwnerCuisinesPage() {
  const all = useLoad(cuisinesApi.listCuisines);
  const mine = useLoad(ownerRestaurantApi.getMyRestaurant);

  return (
    <ClientStubPage title="Link cuisines" description="Pick every cuisine your restaurant serves. Customers can filter by these.">
      <LoadState
        loading={all.loading || mine.loading}
        error={all.error ?? mine.error}
      >
        {!mine.data ? (
          <p className="text-sm">
            Create your restaurant first.{" "}
            <Link href="/owner/restaurant" className="text-blue-700 underline">
              Set up my restaurant
            </Link>
          </p>
        ) : (
          <CuisineChecklist cuisines={all.data ?? []} selected={mine.data.cuisineIds ?? []} />
        )}
      </LoadState>
    </ClientStubPage>
  );
}
