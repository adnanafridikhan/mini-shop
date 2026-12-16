import { Link, useLocation, useParams } from "react-router";
import OrderStatusBadge from "../components/OrderStatusBadge";
import { ErrorBox, LoadingBox } from "../components/Status";
import { useApi } from "../hooks/useApi";
import { fetchOrder } from "../lib/api-client";
import { formatDateTime, formatPrice } from "../lib/format";

export default function OrderDetail() {
  const { id = "" } = useParams();
  const location = useLocation();
  const justPlaced = (location.state as { justPlaced?: boolean } | null)?.justPlaced === true;
  const { data, error, loading, reload } = useApi(`order|${id}`, (signal) => fetchOrder(id, signal));

  if (error) {
    return (
      <section>
        <Link to="/orders" className="text-sm font-medium text-indigo-600 hover:underline">
          ← My orders
        </Link>
        <div className="mt-6">
          <ErrorBox message={error} onRetry={reload} />
        </div>
      </section>
    );
  }
  if (loading || !data) {
    return (
      <section>
        <LoadingBox text="Loading your order..." />
      </section>
    );
  }

  const o = data.item;
  return (
    <section>
      <Link to="/orders" className="text-sm font-medium text-indigo-600 hover:underline">
        ← My orders
      </Link>

      {justPlaced && (
        <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800" role="status">
          Thank you! Your order was placed.
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-bold text-slate-900">Order #{o.id}</h1>
        <OrderStatusBadge status={o.status} />
      </div>
      <p className="mt-1 text-sm text-slate-500">Placed on {formatDateTime(o.createdAt)}</p>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-3">
        <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 lg:col-span-2">
          {o.items.map((i) => (
            <li key={i.productId} className="flex items-center justify-between gap-4 p-4">
              <div className="min-w-0">
                <Link to={`/products/${i.productId}`} className="font-semibold text-slate-900 hover:underline">
                  {i.name}
                </Link>
                <p className="text-sm text-slate-500">
                  {formatPrice(i.unitPrice)} x {i.quantity}
                </p>
              </div>
              <p className="whitespace-nowrap font-semibold text-slate-900">{formatPrice(i.lineTotal)}</p>
            </li>
          ))}
        </ul>

        <aside className="h-fit space-y-6">
          <div className="rounded-xl border border-slate-200 p-5">
            <h2 className="text-lg font-bold text-slate-900">Totals</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-600">Subtotal</dt>
                <dd>{formatPrice(o.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">Shipping</dt>
                <dd>{o.shippingFee === 0 ? "Free" : formatPrice(o.shippingFee)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">VAT (5%)</dt>
                <dd>{formatPrice(o.vat)}</dd>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
                <dt>Total</dt>
                <dd>{formatPrice(o.total)}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-slate-200 p-5 text-sm text-slate-700">
            <h2 className="text-lg font-bold text-slate-900">Ship to</h2>
            <p className="mt-3 font-medium">{o.shipTo.name}</p>
            <p>{o.shipTo.address}</p>
            <p>{o.shipTo.city}</p>
            <p className="text-slate-500">{o.shipTo.phone}</p>
          </div>
        </aside>
      </div>
    </section>
  );
}
