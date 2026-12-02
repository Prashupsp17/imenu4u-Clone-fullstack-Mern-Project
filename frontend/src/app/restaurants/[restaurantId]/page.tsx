import { RestaurantDetailClient } from "@/components/restaurants/RestaurantDetailClient";

export const revalidate = 60;

export default async function RestaurantDetailPage({
  params,
}: PageProps<"/restaurants/[restaurantId]">) {
  const { restaurantId } = await params;
  return <RestaurantDetailClient restaurantId={restaurantId} />;
}