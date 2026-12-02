"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useAppDispatch } from "@/store/hooks";
import { loginThunk, logoutThunk } from "@/store/slices/authSlice";
import type { UserRole } from "@/types";

const inputClass =
  "w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900";

const homeByRole: Record<UserRole, string> = {
  admin: "/admin/dashboard",
  restaurant_owner: "/owner/dashboard",
  customer: "/",
};

interface LoginFormProps {
  allowedRole: "customer" | "restaurant_owner" | "admin";
  wrongRoleMessage: string;
}

function validate(email: string, password: string) {
  const errors: Record<string, string> = {};
  if (!email.trim()) errors.email = "Email is required";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.email = "Enter a valid email";
  }
  if (!password) errors.password = "Password is required";
  return errors;
}

export function LoginForm({ allowedRole, wrongRoleMessage }: LoginFormProps) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const nextErrors = validate(email, password);
    setErrors(nextErrors);
    setFormError(null);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    const result = await dispatch(loginThunk({ email: email.trim(), password }));
    setSubmitting(false);

    if (loginThunk.fulfilled.match(result)) {
      if (result.payload.user.role !== allowedRole) {
        await dispatch(logoutThunk());
        setFormError(wrongRoleMessage);
        return;
      }
      router.push(homeByRole[result.payload.user.role]);
      return;
    }

    const failure = loginThunk.rejected.match(result) ? result.payload : undefined;
    setFormError(failure?.message ?? "Login failed");
    setErrors(failure?.errors ?? {});
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {formError ? <p className="text-sm text-red-600">{formError}</p> : null}
      <label className="block space-y-1 text-sm">
        <span className="font-medium">Email *</span>
        <input
          type="email"
          autoComplete="email"
          className={inputClass}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        {errors.email ? <span className="text-xs text-red-600">{errors.email}</span> : null}
      </label>
      <label className="block space-y-1 text-sm">
        <span className="font-medium">Password *</span>
        <input
          type="password"
          autoComplete="current-password"
          className={inputClass}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        {errors.password ? (
          <span className="text-xs text-red-600">{errors.password}</span>
        ) : null}
      </label>
      <button
        type="submit"
        disabled={submitting}
        className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {submitting ? "Signing in…" : "Sign in"}
      </button>
      {allowedRole === "customer" ? (
        <p className="text-sm text-zinc-500">
          New customer?{" "}
          <Link href="/register" className="underline">
            Register
          </Link>
        </p>
      ) : allowedRole === "restaurant_owner" ? (
        <p className="text-sm text-zinc-500">
          New merchant?{" "}
          <Link href="/register/merchant" className="underline">
            Register
          </Link>
        </p>
      ) : null}
    </form>
  );
}
