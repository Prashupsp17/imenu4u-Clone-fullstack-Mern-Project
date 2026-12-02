"use client";

import { CustomerHeader } from "@/components/layout/CustomerHeader";
import { LoginForm } from "@/components/auth/LoginForm";
import { ScreenShell } from "@/components/ScreenShell";

export default function EmployeeLoginPage() {
  return (
    <>
      <CustomerHeader />
      <ScreenShell
        title="Employee login"
        description="Sign in to manage restaurants, cuisines and orders"
      >
        <LoginForm
          allowedRole="admin"
          wrongRoleMessage="This account is not an employee. Use customer or merchant login."
        />
      </ScreenShell>
    </>
  );
}
