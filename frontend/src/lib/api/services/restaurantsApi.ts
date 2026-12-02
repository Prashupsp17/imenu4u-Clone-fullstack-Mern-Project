import type { ApiResponse, FoodType, MenuTree, Restaurant } from "@/types";
import { apiClient } from "../client";

export type RestaurantSort = "relevance" | "cost_asc" | "cost_desc" | "name";

/**
 * Query for GET /restaurants. Arrays are sent comma-separated, e.g. `?cuisineIds=a,b&foodTypes=veg,seafood`.
 * `foodTypes` matches a restaurant serving ANY of the chosen types; `cuisineIds` likewise.
 * `search` should match restaurant name, city and description.
 */
export interface RestaurantListParams {
  search?: string;
  cuisineIds?: string[];
  foodTypes?: FoodType[];
  delivery?: boolean;
  pickup?: boolean;
  /** avgCostForTwo range */
  minCost?: number;
  maxCost?: number;
  sort?: RestaurantSort;
}

function toQuery(params?: RestaurantListParams) {
  if (!params) return {};
  const query: Record<string, string> = {};
  if (params.search?.trim()) query.search = params.search.trim();
  if (params.cuisineIds?.length) query.cuisineIds = params.cuisineIds.join(",");
  if (params.foodTypes?.length) query.foodTypes = params.foodTypes.join(",");
  if (params.delivery) query.delivery = "true";
  if (params.pickup) query.pickup = "true";
  if (params.minCost !== undefined) query.minCost = String(params.minCost);
  if (params.maxCost !== undefined) query.maxCost = String(params.maxCost);
  if (params.sort && params.sort !== "relevance") query.sort = params.sort;
  return query;
}

/** GET /restaurants → data: Restaurant[] */
export async function listRestaurants(params?: RestaurantListParams) {
  const { data } = await apiClient.get<ApiResponse<Restaurant[]>>("/restaurants", {
    params: toQuery(params),
  });
  return data;
}

/** GET /restaurants/:id → data: Restaurant */
export async function getRestaurant(restaurantId: string) {
  const { data } = await apiClient.get<ApiResponse<Restaurant>>(`/restaurants/${restaurantId}`);
  return data;
}

/** GET /restaurants/:id/menu-tree → data: { categories: [{ _id, name, items: [...] }] } */
export async function getMenuTree(restaurantId: string) {
  const { data } = await apiClient.get<ApiResponse<MenuTree>>(
    `/restaurants/${restaurantId}/menu-tree`
  );
  return data;
}
