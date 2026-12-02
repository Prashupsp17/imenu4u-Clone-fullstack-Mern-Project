import type { ApiResponse, Order, OrderSummary } from "@/types";
import { apiClient } from "../client";

/** GET /orders → the logged-in customer's orders */
export async function listOrders() {
  const { data } = await apiClient.get<ApiResponse<OrderSummary[]>>("/orders");
  return data;
}

/** GET /orders/:id */
export async function getOrder(orderId: string) {
  const { data } = await apiClient.get<ApiResponse<Order>>(`/orders/${orderId}`);
  return data;
}

/** POST /orders/:id/cancel (only while the order is still "placed") */
export async function cancelOrder(orderId: string) {
  const { data } = await apiClient.post<ApiResponse<Order>>(`/orders/${orderId}/cancel`);
  return data;
}

/** POST /orders/checkout → data: { orderId, status, total } */
export async function checkout(values: Record<string, unknown>) {
  const { data } = await apiClient.post<ApiResponse<{ orderId: string; status: string; total: number }>>(
    "/orders/checkout",
    { formKey: "checkout", formVersion: 1, values }
  );
  return data;
}

// ---- restaurant owner

/** GET /owner/orders */
export async function listOwnerOrders() {
  const { data } = await apiClient.get<ApiResponse<OrderSummary[]>>("/owner/orders");
  return data;
}

/** GET /owner/orders/:id */
export async function getOwnerOrder(orderId: string) {
  const { data } = await apiClient.get<ApiResponse<Order>>(`/owner/orders/${orderId}`);
  return data;
}

/** PATCH /orders/:id/status  { status } */
export async function updateOrderStatus(orderId: string, status: string) {
  const { data } = await apiClient.patch<ApiResponse<{ _id: string; status: string; nextStatuses: string[] }>>(
    `/orders/${orderId}/status`,
    { status }
  );
  return data;
}
