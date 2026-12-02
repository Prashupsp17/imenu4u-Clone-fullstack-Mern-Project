"use client";

import { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { DynamicForm } from "@/components/forms/DynamicForm";
import { ScreenShell } from "@/components/ScreenShell";

interface ClientFormPageProps {
  title: string;
  description?: string;
  formKey: string;
  submitUrl: string;
  method?: "POST" | "PATCH";
  /** Where to go after a successful save. A function gets the API's `data` (e.g. to open the new order). */
  redirectTo?: string | ((data: unknown) => string);
  /** Runs after a successful save, before redirecting. */
  afterSuccess?: () => void;
  header?: ReactNode;
  submitLabel?: string;
}

export function ClientFormPage({
  title,
  description,
  formKey,
  submitUrl,
  method = "POST",
  redirectTo,
  afterSuccess,
  header,
  submitLabel,
}: ClientFormPageProps) {
  const router = useRouter();

  return (
    <>
      {header}
      <ScreenShell title={title} description={description}>
        <DynamicForm
          formKey={formKey}
          submitUrl={submitUrl}
          method={method}
          submitLabel={submitLabel}
          onSuccess={(data) => {
            afterSuccess?.();
            if (redirectTo) router.push(typeof redirectTo === "function" ? redirectTo(data) : redirectTo);
          }}
        />
      </ScreenShell>
    </>
  );
}
