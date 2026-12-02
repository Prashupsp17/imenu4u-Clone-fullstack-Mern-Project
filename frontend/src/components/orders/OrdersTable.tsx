import Link from "next/link";
import { StatusBadge, Table, Td, formatDateTime } from "@/components/ui/common";
import { formatPrice } from "@/lib/restaurantUtils";
import type { OrderSummary } from "@/types";

/** One table for all three order lists. `basePath` is where a row's "View" link goes. */
export function OrdersTable({
  orders,
  basePath,
  showCustomer,
  showRestaurant = true,
}: {
  orders: OrderSummary[];
  basePath?: string;
  showCustomer?: boolean;
  showRestaurant?: boolean;
}) {
  const head = ["Order", "When"];
  if (showRestaurant) head.push("Restaurant");
  if (showCustomer) head.push("Customer");
  head.push("Items", "Type", "Total", "Status");
  if (basePath) head.push("");

  return (
    <Table head={head}>
      {orders.map((o) => (
        <tr key={o._id}>
          <Td className="font-mono text-xs">{o._id.slice(-6).toUpperCase()}</Td>
          <Td>{formatDateTime(o.createdAt)}</Td>
          {showRestaurant ? <Td>{o.restaurantName}</Td> : null}
          {showCustomer ? <Td>{o.customerName}</Td> : null}
          <Td>{o.itemCount}</Td>
          <Td className="capitalize">{o.deliveryType}</Td>
          <Td>{formatPrice(o.total)}</Td>
          <Td>
            <StatusBadge status={o.status} />
          </Td>
          {basePath ? (
            <Td>
              <Link href={`${basePath}/${o._id}`} className="text-blue-700 underline">
                View
              </Link>
            </Td>
          ) : null}
        </tr>
      ))}
    </Table>
  );
}
