"use client";

import { CustomerHeader } from "@/components/layout/CustomerHeader";
import { LoginForm } from "@/components/auth/LoginForm";
import { ScreenShell } from "@/components/ScreenShell";

export default function MerchantLoginPage() {
  return (
    <>
      <CustomerHeader />
      <ScreenShell
        title="Merchant login"
        description="Sign in to manage your restaurant"
      >
        <LoginForm
          allowedRole="restaurant_owner"
          wrongRoleMessage="This account is not a merchant. Use customer login."
        />
      </ScreenShell>
    </>
  );
}
