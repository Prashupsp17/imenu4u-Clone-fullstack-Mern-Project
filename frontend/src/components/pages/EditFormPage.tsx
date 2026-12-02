"use client";

import { useRouter } from "next/navigation";
import { DynamicForm } from "@/components/forms/DynamicForm";
import { ScreenShell } from "@/components/ScreenShell";
import { LoadState } from "@/components/ui/common";
import { useLoad } from "@/lib/useLoad";
import type { ApiResponse } from "@/types";

interface EditFormPageProps<T> {
  title: string;
  description?: string;
  /** Loads the thing being edited, e.g. () => getCategory(id) */
  load: () => Promise<ApiResponse<T>>;
  /** Turns the loaded record into form values (keys = form field keys). */
  toValues: (record: T) => Record<string, unknown>;
  formKey: string;
  submitUrl: string;
  redirectTo: string;
  loadKey: string;
}

/** Edit page: fetch the record, prefill the dynamic form, PATCH on save, then go back to the list. */
export function EditFormPage<T>({
  title,
  description,
  load,
  toValues,
  formKey,
  submitUrl,
  redirectTo,
  loadKey,
}: EditFormPageProps<T>) {
  const router = useRouter();
  const { data, loading, error } = useLoad(load, loadKey);

  return (
    <ScreenShell title={title} description={description}>
      <LoadState loading={loading} error={error} empty={!data}>
        {data ? (
          <DynamicForm
            formKey={formKey}
            submitUrl={submitUrl}
            method="PATCH"
            initialValues={toValues(data)}
            submitLabel="Save changes"
            onSuccess={() => router.push(redirectTo)}
          />
        ) : null}
      </LoadState>
    </ScreenShell>
  );
}
