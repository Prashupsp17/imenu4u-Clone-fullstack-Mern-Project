"use client";

import { OrdersTable } from "@/components/orders/OrdersTable";
import { ClientStubPage } from "@/components/pages/ClientStubPage";
import { LoadState } from "@/components/ui/common";
import { adminApi } from "@/lib/api";
import { useLoad } from "@/lib/useLoad";

export default function AdminOrdersPage() {
  const { data: orders, loading, error } = useLoad(adminApi.listAdminOrders);

  return (
    <ClientStubPage title="All orders" description="The latest orders across every restaurant (read-only).">
      <LoadState loading={loading} error={error} empty={!orders || orders.length === 0} emptyText="No orders yet.">
        <OrdersTable orders={orders ?? []} showCustomer />
      </LoadState>
    </ClientStubPage>
  );
}
