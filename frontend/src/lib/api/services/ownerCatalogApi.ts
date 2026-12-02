import type { ApiResponse, Category, OwnerMenuItem } from "@/types";
import { apiClient } from "../client";

/** GET /owner/categories → the logged-in owner's categories (with itemCount) */
export async function listMyCategories() {
  const { data } = await apiClient.get<ApiResponse<Category[]>>("/owner/categories");
  return data;
}

/** GET /categories/:id */
export async function getCategory(id: string) {
  const { data } = await apiClient.get<ApiResponse<Category>>(`/categories/${id}`);
  return data;
}

/** DELETE /categories/:id (refused while it has menu items) */
export async function deleteCategory(id: string) {
  const { data } = await apiClient.delete<ApiResponse>(`/categories/${id}`);
  return data;
}

/** GET /owner/menus → menu items with their categoryName */
export async function listMyMenuItems() {
  const { data } = await apiClient.get<ApiResponse<OwnerMenuItem[]>>("/owner/menus");
  return data;
}

/** GET /menus/:id */
export async function getMenuItem(id: string) {
  const { data } = await apiClient.get<ApiResponse<OwnerMenuItem>>(`/menus/${id}`);
  return data;
}

/** PATCH /menus/:id/availability */
export async function setMenuItemAvailability(id: string, isAvailable: boolean) {
  const { data } = await apiClient.patch<ApiResponse<OwnerMenuItem>>(`/menus/${id}/availability`, { isAvailable });
  return data;
}

/** DELETE /menus/:id */
export async function deleteMenuItem(id: string) {
  const { data } = await apiClient.delete<ApiResponse>(`/menus/${id}`);
  return data;
}
