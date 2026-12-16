import { useState } from "react";
import OrderStatusBadge from "../components/OrderStatusBadge";
import { ErrorBox, LoadingBox } from "../components/Status";
import { useApi } from "../hooks/useApi";
import {
  fetchAdminOrders,
  fetchAdminSummary,
  updateOrderStatus,
  type AdminOrder,
  type OrderStatus,
} from "../lib/api-client";
import { formatDateTime, formatPrice } from "../lib/format";

const TABS: { label: string; status?: OrderStatus }[] = [
  { label: "All" },
  { label: "Placed", status: "PLACED" },
  { label: "Shipped", status: "SHIPPED" },
  { label: "Delivered", status: "DELIVERED" },
  { label: "Cancelled", status: "CANCELLED" },
];

// Which buttons an order gets. The server checks the same rules again.
function actionsFor(status: OrderStatus): { label: string; next: OrderStatus; danger?: boolean }[] {
  if (status === "PLACED") {
    return [
      { label: "Mark shipped", next: "SHIPPED" },
      { label: "Cancel order", next: "CANCELLED", danger: true },
    ];
  }
  if (status === "SHIPPED") return [{ label: "Mark delivered", next: "DELIVERED" }];
  return [];
}

function StatCard({ label, value, wide }: { label: string; value: string | number; wide?: boolean }) {
  return (
    <div className={`min-w-0 rounded-xl border border-slate-200 p-4 ${wide ? "col-span-2 lg:col-span-1" : ""}`}>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 break-words text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}

export default function Admin() {
  const [filter, setFilter] = useState<OrderStatus | undefined>(undefined);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [actionError, setActionError] = useState("");

  const summary = useApi("admin-summary", (signal) => fetchAdminSummary(signal));
  const orders = useApi(`admin-orders|${filter ?? "all"}`, (signal) => fetchAdminOrders(filter, signal));

  async function change(order: AdminOrder, next: OrderStatus) {
    if (next === "CANCELLED" && !window.confirm(`Cancel order #${order.id}? This cannot be undone.`)) return;
    setBusyId(order.id);
    setActionError("");
    try {
      await updateOrderStatus(order.id, next);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not change the status");
    } finally {
      setBusyId(null);
      summary.reload(); // numbers at the top and the list both change, so load both again
      orders.reload();
    }
  }

  const s = summary.data;

  return (
    <section>
      <h1 className="text-3xl font-bold text-slate-900">Admin dashboard</h1>
      <p className="mt-1 text-sm text-slate-500">All orders from all customers.</p>

      <div className="mt-6">
        {summary.error ? (
          <ErrorBox message={summary.error} onRetry={summary.reload} />
        ) : !s ? (
          <LoadingBox text="Loading the numbers..." />
        ) : (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Orders" value={s.orders} />
            <StatCard label="Revenue (without cancelled)" value={formatPrice(s.revenue)} wide />
            <StatCard label="Waiting to ship" value={s.counts.PLACED} />
            <StatCard label="Customers" value={s.customers} />
          </div>
        )}
      </div>

      <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Filter orders by status">
        {TABS.map((t) => {
          const active = t.status === filter;
          const count = s ? (t.status ? s.counts[t.status] : s.orders) : null;
          return (
            <button
              key={t.label}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(t.status)}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium ${
                active
                  ? "border-indigo-600 bg-indigo-600 text-white"
                  : "border-slate-300 text-slate-700 hover:bg-slate-50"
              }`}
            >
              {t.label}
              {count !== null && <span className="ml-1.5 opacity-80">{count}</span>}
            </button>
          );
        })}
      </div>

      {actionError && (
        <div className="mt-4">
          <ErrorBox message={actionError} />
        </div>
      )}

      <div className="mt-4">
        {orders.error ? (
          <ErrorBox message={orders.error} onRetry={orders.reload} />
        ) : !orders.data ? (
          <LoadingBox text="Loading orders..." />
        ) : orders.data.items.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
            No orders here.
          </p>
        ) : (
          <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200">
            {orders.data.items.map((o) => (
              <li key={o.id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900">
                      Order #{o.id} <OrderStatusBadge status={o.status} />
                    </p>
                    <p className="truncate text-sm text-slate-600">
                      {o.customer.name} · {o.customer.email}
                    </p>
                    <p className="text-sm text-slate-500">{formatDateTime(o.createdAt)}</p>
                  </div>
                  <p className="text-lg font-bold text-slate-900">{formatPrice(o.total)}</p>
                </div>

                <details className="mt-2 text-sm text-slate-700">
                  <summary className="cursor-pointer font-medium text-indigo-600">
                    Items and address ({o.items.reduce((n, i) => n + i.quantity, 0)} pcs)
                  </summary>
                  <ul className="mt-2 space-y-1">
                    {o.items.map((i) => (
                      <li key={i.productId} className="flex justify-between gap-3">
                        <span>
                          {i.name} <span className="text-slate-400">x {i.quantity}</span>
                        </span>
                        <span>{formatPrice(i.lineTotal)}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-slate-500">
                    Ship to: {o.shipTo.name}, {o.shipTo.address}, {o.shipTo.city} · {o.shipTo.phone}
                  </p>
                </details>

                {actionsFor(o.status).length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {actionsFor(o.status).map((a) => (
                      <button
                        key={a.next}
                        type="button"
                        disabled={busyId === o.id}
                        onClick={() => change(o, a.next)}
                        className={`rounded-lg px-3 py-1.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60 ${
                          a.danger
                            ? "border border-red-300 text-red-700 hover:bg-red-50"
                            : "bg-indigo-600 text-white hover:bg-indigo-700"
                        }`}
                      >
                        {a.label}
                      </button>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
