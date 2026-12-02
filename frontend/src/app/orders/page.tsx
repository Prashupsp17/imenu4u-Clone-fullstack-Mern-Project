"use client";

import Link from "next/link";
import { RoleGate } from "@/components/auth/RoleGate";
import { CustomerHeader } from "@/components/layout/CustomerHeader";
import { OrdersTable } from "@/components/orders/OrdersTable";
import { ClientStubPage } from "@/components/pages/ClientStubPage";
import { LoadState } from "@/components/ui/common";
import { ordersApi } from "@/lib/api";
import { useLoad } from "@/lib/useLoad";

export default function OrdersPage() {
  const { data: orders, loading, error } = useLoad(ordersApi.listOrders);

  return (
    <RoleGate allowed={["customer"]}>
      <CustomerHeader />
      <ClientStubPage title="My orders" description="Everything you have ordered, newest first.">
        <LoadState
          loading={loading}
          error={error}
          empty={!orders || orders.length === 0}
          emptyText="You have not placed any orders yet."
        >
          <OrdersTable orders={orders ?? []} basePath="/orders" />
        </LoadState>
        <Link href="/" className="mt-4 inline-block text-sm text-blue-700 underline">
          Browse restaurants
        </Link>
      </ClientStubPage>
    </RoleGate>
  );
}
