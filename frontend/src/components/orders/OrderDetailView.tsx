import { StatusBadge, formatDateTime } from "@/components/ui/common";
import { formatPrice } from "@/lib/restaurantUtils";
import type { Order } from "@/types";

const STEPS = ["placed", "accepted", "preparing", "ready", "completed"];

/** Read-only order: progress, items, totals, delivery details. Used by customer, owner and employee pages. */
export function OrderDetailView({ order }: { order: Order }) {
  const cancelled = order.status === "cancelled";
  const stepIndex = STEPS.indexOf(order.status);

  return (
    <div className="space-y-6 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-medium">{order.restaurantName}</p>
          <p className="text-xs text-zinc-500">
            Order {order._id.slice(-6).toUpperCase()} · {formatDateTime(order.createdAt)}
          </p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      {!cancelled ? (
        <ol className="flex items-center gap-2 text-xs">
          {STEPS.map((s, i) => (
            <li key={s} className="flex items-center gap-2">
              <span
                className={`rounded-full px-2 py-0.5 capitalize ${
                  i <= stepIndex ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900" : "bg-zinc-100 text-zinc-500 dark:bg-zinc-900"
                }`}
              >
                {s}
              </span>
              {i < STEPS.length - 1 ? <span className="text-zinc-400">→</span> : null}
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-xs text-red-600">This order was cancelled.</p>
      )}

      <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200 dark:divide-zinc-900 dark:border-zinc-800">
        {order.items.map((item) => (
          <li key={item.menuItemId} className="flex items-center justify-between px-4 py-2">
            <span>
              {item.name} <span className="text-zinc-500">× {item.quantity}</span>
            </span>
            <span>{formatPrice(item.price * item.quantity)}</span>
          </li>
        ))}
        <li className="flex items-center justify-between px-4 py-2 font-semibold">
          <span>Total</span>
          <span>{formatPrice(order.total)}</span>
        </li>
      </ul>

      <dl className="grid gap-3 sm:grid-cols-2">
        <div>
          <dt className="text-xs text-zinc-500">Type</dt>
          <dd className="capitalize">{order.deliveryType}</dd>
        </div>
        <div>
          <dt className="text-xs text-zinc-500">Payment</dt>
          <dd>{order.paymentStatus ?? "—"}</dd>
        </div>
        <div>
          <dt className="text-xs text-zinc-500">Phone</dt>
          <dd>{order.phone}</dd>
        </div>
        {order.deliveryType === "delivery" ? (
          <div>
            <dt className="text-xs text-zinc-500">Address</dt>
            <dd>{[order.address?.line1, order.address?.city, order.address?.pincode].filter(Boolean).join(", ") || "—"}</dd>
          </div>
        ) : null}
        {order.customer ? (
          <div>
            <dt className="text-xs text-zinc-500">Customer</dt>
            <dd>
              {order.customer.name}
              {order.customer.email ? <span className="text-zinc-500"> · {order.customer.email}</span> : null}
            </dd>
          </div>
        ) : null}
        {order.notes ? (
          <div className="sm:col-span-2">
            <dt className="text-xs text-zinc-500">Notes</dt>
            <dd>{order.notes}</dd>
          </div>
        ) : null}
      </dl>
    </div>
  );
}
