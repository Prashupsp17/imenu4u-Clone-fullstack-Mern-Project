import type { AdminDashboard, AdminRestaurant, ApiResponse, OrderSummary } from "@/types";
import { apiClient } from "../client";
import type { MyRestaurant } from "./ownerRestaurantApi";

/** GET /admin/dashboard */
export async function getAdminDashboard() {
  const { data } = await apiClient.get<ApiResponse<AdminDashboard>>("/admin/dashboard");
  return data;
}

/** GET /admin/restaurants → each row has an `owner` ({ name, email }) */
export async function listAdminRestaurants() {
  const { data } = await apiClient.get<ApiResponse<AdminRestaurant[]>>("/admin/restaurants");
  return data;
}

/** GET /admin/restaurants/:id */
export async function getAdminRestaurant(id: string) {
  const { data } = await apiClient.get<ApiResponse<MyRestaurant>>(`/admin/restaurants/${id}`);
  return data;
}

/** PATCH /admin/restaurants/:id/status  { isActive } */
export async function setRestaurantActive(id: string, isActive: boolean) {
  const { data } = await apiClient.patch<ApiResponse>(`/admin/restaurants/${id}/status`, { isActive });
  return data;
}

/** GET /admin/orders */
export async function listAdminOrders() {
  const { data } = await apiClient.get<ApiResponse<OrderSummary[]>>("/admin/orders");
  return data;
}
