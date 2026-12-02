import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-md flex-1 flex-col justify-center px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold">404 — Page not found</h1>
      <Link href="/" className="mt-6 text-sm underline">
        Back to home
      </Link>
    </main>
  );
}