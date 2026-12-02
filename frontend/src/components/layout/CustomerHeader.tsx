"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { logoutThunk } from "@/store/slices/authSlice";
import { fetchCart, selectCartCount } from "@/store/slices/cartSlice";

type MenuName = "login" | "signup";

const menuItemClass =
  "block px-3 py-2 text-zinc-900 hover:bg-zinc-100 dark:text-zinc-100 dark:hover:bg-zinc-800";

const loginOptions = [
  { href: "/login/merchant", label: "Merchant" },
  { href: "/login", label: "Customer" },
  { href: "/login/employee", label: "Employee" },
];

const signupOptions = [
  { href: "/register/merchant", label: "Merchant" },
  { href: "/register", label: "Customer" },
];

function Menu({
  open,
  options,
}: {
  open: boolean;
  options: { href: string; label: string }[];
}) {
  if (!open) return null;
  return (
    <div
      role="menu"
      className="absolute right-0 z-20 mt-2 w-44 overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-lg dark:border-zinc-700 dark:bg-zinc-900"
    >
      {options.map((o) => (
        <Link key={o.href} role="menuitem" href={o.href} className={menuItemClass}>
          {o.label}
        </Link>
      ))}
    </div>
  );
}

export function CustomerHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const authReady = useAppSelector((s) => s.auth.ready);
  const cartCount = useAppSelector(selectCartCount);
  const cartLoaded = useAppSelector((s) => s.cart.loaded);
  const isCustomer = user?.role === "customer";

  // A menu counts as open only on the page where it was opened, so navigating closes it.
  const [menu, setMenu] = useState<{ name: MenuName; path: string } | null>(null);
  const isOpen = (name: MenuName) => menu?.name === name && menu.path === pathname;
  const loginRef = useRef<HTMLDivElement>(null);
  const signupRef = useRef<HTMLDivElement>(null);

  function toggleMenu(name: MenuName) {
    setMenu((current) =>
      current?.name === name && current.path === pathname ? null : { name, path: pathname }
    );
  }

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (!loginRef.current?.contains(target) && !signupRef.current?.contains(target)) {
        setMenu(null);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  // Customers need their cart for the badge.
  useEffect(() => {
    if (isCustomer && !cartLoaded) dispatch(fetchCart());
  }, [dispatch, isCustomer, cartLoaded]);

  async function handleLogout() {
    await dispatch(logoutThunk());
    router.push("/");
  }

  const linkClass = "hover:underline";

  return (
    <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mx-auto flex min-h-14 max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2">
        <Link href="/" className="text-lg font-semibold">
          iMenu4u
        </Link>
        <nav className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2 text-sm">
          <Link href="/" className={linkClass}>
            Home
          </Link>

          {isCustomer ? (
            <>
              <Link href="/orders" className={linkClass}>
                Orders
              </Link>
              <Link href="/cart" className={`${linkClass} relative`} aria-label={`Cart, ${cartCount} items`}>
                Cart
                {cartCount > 0 ? (
                  <span className="ml-1 inline-flex min-w-5 items-center justify-center rounded-full bg-orange-600 px-1.5 text-xs font-semibold text-white">
                    {cartCount}
                  </span>
                ) : null}
              </Link>
            </>
          ) : null}

          {user?.role === "restaurant_owner" ? (
            <Link href="/owner/dashboard" className={linkClass}>
              Dashboard
            </Link>
          ) : null}
          {user?.role === "admin" ? (
            <Link href="/admin/dashboard" className={linkClass}>
              Admin
            </Link>
          ) : null}

          {user ? (
            <>
              <span className="text-zinc-500">Hi, {user.name.split(" ")[0]}</span>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg border border-zinc-300 px-3 py-1.5 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
              >
                Logout
              </button>
            </>
          ) : authReady ? (
            <>
              <div ref={loginRef} className="relative">
                <button
                  type="button"
                  aria-expanded={isOpen("login")}
                  aria-haspopup="menu"
                  onClick={() => toggleMenu("login")}
                  className={linkClass}
                >
                  Login
                </button>
                <Menu open={isOpen("login")} options={loginOptions} />
              </div>
              <div ref={signupRef} className="relative">
                <button
                  type="button"
                  aria-expanded={isOpen("signup")}
                  aria-haspopup="menu"
                  onClick={() => toggleMenu("signup")}
                  className="rounded-lg bg-zinc-900 px-3 py-1.5 text-white dark:bg-zinc-100 dark:text-zinc-900"
                >
                  Sign up
                </button>
                <Menu open={isOpen("signup")} options={signupOptions} />
              </div>
            </>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
