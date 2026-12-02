"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode } from "react";
import { RoleGate } from "@/components/auth/RoleGate";

const links = [
  { href: "/owner/dashboard", label: "Dashboard" },
  { href: "/owner/restaurant", label: "My restaurant" },
  { href: "/owner/cuisines", label: "Cuisines" },
  { href: "/owner/categories", label: "Categories" },
  { href: "/owner/menus", label: "Menus" },
  { href: "/owner/orders", label: "Orders" },
];

export function OwnerShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <RoleGate allowed={["restaurant_owner"]} loginHref="/login/merchant">
      <div className="flex min-h-screen">
        <aside className="w-56 border-r border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="mb-4 text-xs font-semibold uppercase text-zinc-500">
            Merchant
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
        </aside>
        <main className="flex-1 bg-zinc-50 dark:bg-zinc-950">{children}</main>
      </div>
    </RoleGate>
  );
}