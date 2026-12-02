import type { ApiResponse, Cuisine } from "@/types";
import { apiClient } from "../client";

/** GET /cuisines → data: Cuisine[] (public) */
export async function listCuisines() {
  const { data } = await apiClient.get<ApiResponse<Cuisine[]>>("/cuisines");
  return data;
}

/** GET /cuisines/:id (employee) */
export async function getCuisine(id: string) {
  const { data } = await apiClient.get<ApiResponse<Cuisine>>(`/cuisines/${id}`);
  return data;
}

/** DELETE /cuisines/:id (employee; refused while a restaurant serves it) */
export async function deleteCuisine(id: string) {
  const { data } = await apiClient.delete<ApiResponse>(`/cuisines/${id}`);
  return data;
}
