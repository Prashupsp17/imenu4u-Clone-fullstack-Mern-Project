"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode } from "react";
import { RoleGate } from "@/components/auth/RoleGate";

const links = [
  { href: "/admin/dashboard", label: "Dashboard" },
  { href: "/admin/restaurants", label: "Restaurants" },
  { href: "/admin/cuisines", label: "Cuisines" },
  { href: "/admin/orders", label: "Orders" },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <RoleGate allowed={["admin"]} loginHref="/login/employee">
      <div className="flex min-h-screen">
        <aside className="w-56 border-r border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="mb-4 text-xs font-semibold uppercase text-zinc-500">
            Admin
          </p>
          <ul className="space-y-1 text-sm">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className={`block rounded-lg px-3 py-2 ${
                    pathname.startsWith(l.href)
                      ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                      : "hover:bg-zinc-200 dark:hover:bg-zinc-800"
                  }`}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/" className="mt-6 block text-xs text-zinc-500 hover:underline">
            ← Customer site
          </Link>
        </aside>
        <main className="flex-1 bg-zinc-50 dark:bg-zinc-950">{children}</main>
      </div>
    </RoleGate>
  );
}