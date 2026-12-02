"use client";

import { OrdersTable } from "@/components/orders/OrdersTable";
import { ClientStubPage } from "@/components/pages/ClientStubPage";
import { LoadState } from "@/components/ui/common";
import { ordersApi } from "@/lib/api";
import { useLoad } from "@/lib/useLoad";

export default function OwnerOrdersPage() {
  const { data: orders, loading, error } = useLoad(ordersApi.listOwnerOrders);

  return (
    <ClientStubPage title="Orders" description="Orders placed at your restaurant, newest first.">
      <LoadState
        loading={loading}
        error={error}
        empty={!orders || orders.length === 0}
        emptyText="No orders yet."
      >
        <OrdersTable orders={orders ?? []} basePath="/owner/orders" showCustomer showRestaurant={false} />
      </LoadState>
    </ClientStubPage>
  );
}
