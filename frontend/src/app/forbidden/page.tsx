import Link from "next/link";

export default function ForbiddenPage() {
  return (
    <main className="mx-auto flex max-w-md flex-1 flex-col justify-center px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold">403 — Forbidden</h1>
      <p className="mt-2 text-sm text-zinc-600">
        You do not have permission to view this page.
      </p>
      <div className="mt-6 flex justify-center gap-4 text-sm">
        <Link href="/" className="underline">
          Home
        </Link>
        <Link href="/login" className="underline">
          Login
        </Link>
      </div>
    </main>
  );
}