"use client";

import { CustomerHeader } from "@/components/layout/CustomerHeader";
import { LoginForm } from "@/components/auth/LoginForm";
import { ScreenShell } from "@/components/ScreenShell";

export default function LoginPage() {
  return (
    <>
      <CustomerHeader />
      <ScreenShell
        title="Customer login"
        description="Sign in to order from your favourite restaurants"
      >
        <LoginForm
          allowedRole="customer"
          wrongRoleMessage="This account is not a customer. Use merchant login."
        />
      </ScreenShell>
    </>
  );
}
