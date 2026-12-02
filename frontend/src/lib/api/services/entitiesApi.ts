import { apiClient } from "../client";

/** Generic submit for dynamic form CRUD. */
export async function submitDynamicForm(
  method: "POST" | "PATCH",
  url: string,
  formKey: string,
  formVersion: number,
  values: Record<string, unknown>
) {
  const payload = { formKey, formVersion, values };
  if (method === "PATCH") {
    const { data } = await apiClient.patch(url, payload);
    return data;
  }
  const { data } = await apiClient.post(url, payload);
  return data;
}

/**
 * Same as above but for forms with image fields: multipart/form-data.
 * The body already contains formKey, formVersion, every value as a flat field,
 * new image files under their field key, and existing images to keep under `keep_<fieldKey>`.
 */
export async function submitDynamicFormData(
  method: "POST" | "PATCH",
  url: string,
  body: FormData
) {
  const config = { headers: { "Content-Type": "multipart/form-data" } };
  const { data } =
    method === "PATCH"
      ? await apiClient.patch(url, body, config)
      : await apiClient.post(url, body, config);
  return data;
}
