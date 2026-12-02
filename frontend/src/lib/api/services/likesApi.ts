import type { ApiResponse } from "@/types";
import { apiClient } from "../client";

/** GET /me/likes → data: string[] (ids of the restaurants this customer liked) */
export async function getMyLikes() {
  const { data } = await apiClient.get<ApiResponse<string[]>>("/me/likes");
  return data;
}

/** POST /restaurants/:id/like  |  DELETE /restaurants/:id/like */
export async function setLike(restaurantId: string, liked: boolean) {
  const url = `/restaurants/${restaurantId}/like`;
  const { data } = liked
    ? await apiClient.post<ApiResponse>(url)
    : await apiClient.delete<ApiResponse>(url);
  return data;
}
