import type { ApiResponse, FoodType, OwnerDashboard } from "@/types";
import { apiClient } from "../client";



/**
 * Restaurant as returned by GET/POST/PATCH /owner/restaurant.
 * Saving goes through the dynamic form (`restaurant_onboard`) with POST/PATCH /owner/restaurant.
 */
export interface MyRestaurant {
  _id: string;
  name: string;
  description?: string;
  foodTypes: FoodType[];
  cuisineIds?: string[];
  phone: string;
  email?: string;
  addressLine: string;
  city: string;
  state?: string;
  pincode: string;
  openingTime?: string;
  closingTime?: string;
  avgCostForTwo?: number;
  deliveryAvailable?: boolean;
  pickupAvailable?: boolean;
  logoUrl?: string;
  coverImageUrl?: string;
  galleryUrls?: string[];
}

/** The logged-in owner's restaurant, or a failure response when they have none yet. */
export async function getMyRestaurant() {
  const { data } = await apiClient.get<ApiResponse<MyRestaurant | null>>("/owner/restaurant");
  return data;
}

/** GET /owner/dashboard */
export async function getOwnerDashboard() {
  const { data } = await apiClient.get<ApiResponse<OwnerDashboard>>("/owner/dashboard");
  return data;
}

/** PUT /owner/restaurant/cuisines  { cuisineIds } */
export async function setMyCuisines(cuisineIds: string[]) {
  const { data } = await apiClient.put<ApiResponse>("/owner/restaurant/cuisines", { cuisineIds });
  return data;
}

