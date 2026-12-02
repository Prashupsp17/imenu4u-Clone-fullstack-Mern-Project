"use client";

import Link from "next/link";
import { ReactNode } from "react";
import { useAppSelector } from "@/store/hooks";
import type { UserRole } from "@/types";

interface RoleGateProps {
  allowed: UserRole[];
  loginHref?: string;
  children: ReactNode;
}

export function RoleGate({ allowed, loginHref = "/login", children }: RoleGateProps) {
  const user = useAppSelector((s) => s.auth.user);
  const ready = useAppSelector((s) => s.auth.ready);
  const role = user?.role ?? null;

  const devBypass = process.env.NEXT_PUBLIC_DEV_BYPASS_AUTH === "true";

  // Don't flash "Access restricted" while we're still finding out who is logged in.
  if (!devBypass && !user && !ready) {
    return <p className="p-8 text-sm text-zinc-500">Loading…</p>;
  }

  if (!devBypass && (!role || !allowed.includes(role))) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="text-xl font-semibold">Access restricted</h1>
        <p className="mt-2 text-sm text-zinc-600">
          Please log in with an account that has access to this page.
        </p>
        <div className="mt-6 flex justify-center gap-3 text-sm">
          <Link href={loginHref} className="underline">
            Login
          </Link>
          <Link href="/forbidden" className="underline">
            403 page
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}