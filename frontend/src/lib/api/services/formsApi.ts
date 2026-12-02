import type { FormDefinition } from "@/types";
import { apiClient } from "../client";

export async function getFormDefinition(
  formKey: string
): Promise<FormDefinition | null> {
  const { data } = await apiClient.get(`/forms/${formKey}`);
  if (!data.success || !data.data) return null;
  const form = data.data as FormDefinition;
  // Ignore empty slots in the fields array (e.g. a stray comma in the seed data).
  return { ...form, fields: (form.fields ?? []).filter(Boolean) };
}

export async function validateForm(
  formKey: string,
  body: unknown
): Promise<{ valid: boolean; errors?: Record<string, string> }> {
  const { data } = await apiClient.post(`/forms/${formKey}/validate`, body);
  return data.success ? { valid: true } : { valid: false, errors: data.errors };
}
