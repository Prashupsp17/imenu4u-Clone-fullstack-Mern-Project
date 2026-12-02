import type { MyRestaurant } from "@/lib/api/services/ownerRestaurantApi";

/** Maps a saved restaurant onto the `restaurant_onboard` form's field keys (used by owner and employee edit pages). */
export function restaurantToFormValues(r: MyRestaurant): Record<string, unknown> {
  return {
    name: r.name,
    description: r.description,
    foodTypes: r.foodTypes,
    cuisineIds: r.cuisineIds,
    phone: r.phone,
    email: r.email,
    addressLine: r.addressLine,
    city: r.city,
    state: r.state,
    pincode: r.pincode,
    openingTime: r.openingTime,
    closingTime: r.closingTime,
    avgCostForTwo: r.avgCostForTwo,
    deliveryAvailable: r.deliveryAvailable,
    pickupAvailable: r.pickupAvailable,
    logo: r.logoUrl,
    coverImage: r.coverImageUrl,
    gallery: r.galleryUrls,
    // The owner already accepted the terms when the restaurant was created.
    termsAndConditions: true,
  };
}
