"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { CustomerHeader } from "@/components/layout/CustomerHeader";
import { ScreenShell } from "@/components/ScreenShell";
import { useAppDispatch } from "@/store/hooks";
import { registerMerchantThunk } from "@/store/slices/authSlice";

const inputClass =
  "w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900";

function passwordError(password: string): string | null {
  if (!password || password.length < 8) return "Password must be at least 8 characters";
  if (!/[A-Z]/.test(password)) return "Password must contain at least one uppercase letter";
  if (!/[0-9]/.test(password)) return "Password must contain at least one number";
  if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(password)) {
    return "Password must contain at least one symbol";
  }
  return null;
}

function validate(fields: {
  name: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}) {
  const errors: Record<string, string> = {};
  if (!fields.name.trim()) errors.name = "Full name is required";
  if (!fields.email.trim()) errors.email = "Email is required";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim())) {
    errors.email = "Enter a valid email";
  }
  if (fields.phone.trim() && !/^[0-9]{10}$/.test(fields.phone.trim())) {
    errors.phone = "Phone must be 10 digits";
  }
  const passwordMessage = passwordError(fields.password);
  if (passwordMessage) errors.password = passwordMessage;
  if (fields.password !== fields.confirmPassword) {
    errors.confirmPassword = "Passwords must match";
  }
  return errors;
}

export default function MerchantSignupPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const nextErrors = validate({ name, email, phone, password, confirmPassword });
    setErrors(nextErrors);
    setFormError(null);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    const result = await dispatch(
      registerMerchantThunk({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        password,
        confirmPassword,
      })
    );
    setSubmitting(false);

    if (registerMerchantThunk.fulfilled.match(result)) {
      router.push("/owner/dashboard");
      return;
    }

    const failure = registerMerchantThunk.rejected.match(result)
      ? result.payload
      : undefined;
    setFormError(failure?.message ?? "Register failed");
    setErrors(failure?.errors ?? {});
  }

  return (
    <>
      <CustomerHeader />
      <ScreenShell title="Merchant signup" description="Create a restaurant owner account">
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError ? <p className="text-sm text-red-600">{formError}</p> : null}
          <label className="block space-y-1 text-sm">
            <span className="font-medium">Full name *</span>
            <input
              type="text"
              autoComplete="name"
              className={inputClass}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            {errors.name ? <span className="text-xs text-red-600">{errors.name}</span> : null}
          </label>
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
            <span className="font-medium">Phone</span>
            <input
              type="tel"
              autoComplete="tel"
              className={inputClass}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />
            {errors.phone ? <span className="text-xs text-red-600">{errors.phone}</span> : null}
          </label>
          <label className="block space-y-1 text-sm">
            <span className="font-medium">Password *</span>
            <input
              type="password"
              autoComplete="new-password"
              className={inputClass}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            {errors.password ? (
              <span className="text-xs text-red-600">{errors.password}</span>
            ) : null}
          </label>
          <label className="block space-y-1 text-sm">
            <span className="font-medium">Confirm password *</span>
            <input
              type="password"
              autoComplete="new-password"
              className={inputClass}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
            {errors.confirmPassword ? (
              <span className="text-xs text-red-600">{errors.confirmPassword}</span>
            ) : null}
          </label>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
          >
            {submitting ? "Creating account…" : "Create account"}
          </button>
        </form>
        <p className="mt-4 text-sm text-zinc-500">
          Already registered?{" "}
          <Link href="/login/merchant" className="underline">
            Merchant login
          </Link>
        </p>
      </ScreenShell>
    </>
  );
}
