import { Link } from "react-router";
import OrderStatusBadge from "../components/OrderStatusBadge";
import { ErrorBox, LoadingBox } from "../components/Status";
import { useApi } from "../hooks/useApi";
import { fetchOrders } from "../lib/api-client";
import { formatDateTime, formatPrice } from "../lib/format";

export default function Orders() {
  const { data, error, loading, reload } = useApi("orders", (signal) => fetchOrders(signal));

  return (
    <section>
      <h1 className="text-3xl font-bold text-slate-900">My orders</h1>

      <div className="mt-6">
        {error ? (
          <ErrorBox message={error} onRetry={reload} />
        ) : loading || !data ? (
          <LoadingBox text="Loading your orders..." />
        ) : data.items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center">
            <p className="font-semibold text-slate-900">No orders yet</p>
            <p className="mt-1 text-sm text-slate-500">When you place an order, it shows up here.</p>
            <Link
              to="/products"
              className="mt-4 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Browse products
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200">
            {data.items.map((o) => {
              const pieces = o.items.reduce((sum, i) => sum + i.quantity, 0);
              return (
                <li key={o.id}>
                  <Link to={`/orders/${o.id}`} className="flex items-center justify-between gap-4 p-4 hover:bg-slate-50">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900">Order #{o.id}</p>
                      <p className="text-sm text-slate-500">
                        {formatDateTime(o.createdAt)} · {pieces} {pieces === 1 ? "item" : "items"}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="font-semibold text-slate-900">{formatPrice(o.total)}</span>
                      <OrderStatusBadge status={o.status} />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
