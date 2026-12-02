import type { ApiResponse, CartData } from "@/types";
import { apiClient } from "../client";

// Every endpoint returns the updated cart in `data` (see CartData).

/** GET /cart → data: { restaurantId: null, items: [] } when the cart is empty */
export async function getCart() {
  const { data } = await apiClient.get<ApiResponse<CartData>>("/cart");
  return data;
}

/**
 * POST /cart/items  { menuItemId, quantity, replace }
 * Adds `quantity` to the line. If the cart holds another restaurant's items, the backend
 * should reject it unless `replace` is true (then it empties the cart first).
 */
export async function addCartItem(menuItemId: string, quantity = 1, replace = false) {
  const { data } = await apiClient.post<ApiResponse<CartData>>("/cart/items", {
    menuItemId,
    quantity,
    replace,
  });
  return data;
}

/** PATCH /cart/items/:menuItemId  { quantity }  (sets the quantity; 0 removes the line) */
export async function updateCartItem(menuItemId: string, quantity: number) {
  const { data } = await apiClient.patch<ApiResponse<CartData>>(`/cart/items/${menuItemId}`, {
    quantity,
  });
  return data;
}

/** DELETE /cart/items/:menuItemId */
export async function removeCartItem(menuItemId: string) {
  const { data } = await apiClient.delete<ApiResponse<CartData>>(`/cart/items/${menuItemId}`);
  return data;
}

/** DELETE /cart */
export async function clearCart() {
  const { data } = await apiClient.delete<ApiResponse<CartData>>("/cart");
  return data;
}
