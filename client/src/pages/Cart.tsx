import { Link } from "react-router";
import { useCart, type CartItem } from "../context/cart-context";
import { MAX_QUANTITY } from "../context/CartProvider";
import { ErrorBox, LoadingBox } from "../components/Status";
import { useApi } from "../hooks/useApi";
import { fetchProducts } from "../lib/api-client";
import { tintFor } from "../lib/category-style";
import { formatPrice } from "../lib/format";
import type { Product } from "../types/product";
import { computeTotals, FREE_SHIPPING_FROM } from "../lib/money";

type Line = { item: CartItem; product: Product };

export default function Cart() {
  const { items, setQuantity, remove, clear } = useCart();

  // The cart only knows ids and quantities. We ask the server for the real names and prices.
  const idList = items.map((i) => i.productId).sort((a, b) => a - b);
  const { data, error, loading, reload } = useApi(`cart|${idList.join(",")}`, (signal) =>
    idList.length === 0 ? Promise.resolve({ items: [] as Product[], total: 0 }) : fetchProducts({ ids: idList }, signal),
  );

  // Join each cart item with its product. Items whose product no longer exists are skipped.
  const lines: Line[] = items.flatMap((item) => {
    const product = data?.items.find((p) => p.id === item.productId);
    return product ? [{ item, product }] : [];
  });

  const subtotal = lines.reduce((sum, l) => sum + l.product.price * l.item.quantity, 0);
  const totals = computeTotals(subtotal);

  if (error) {
    return (
      <section>
        <h1 className="text-3xl font-bold text-slate-900">Your cart</h1>
        <div className="mt-6">
          <ErrorBox message={error} onRetry={reload} />
        </div>
      </section>
    );
  }

  if (items.length > 0 && (!data || (loading && lines.length === 0))) {
    return (
      <section>
        <h1 className="text-3xl font-bold text-slate-900">Your cart</h1>
        <div className="mt-6">
          <LoadingBox text="Loading your cart..." />
        </div>
      </section>
    );
  }

  if (lines.length === 0) {
    return (
      <section>
        <h1 className="text-3xl font-bold text-slate-900">Your cart</h1>
        <div className="mt-6 rounded-xl border border-dashed border-slate-300 p-10 text-center">
          <p className="font-semibold text-slate-900">Your cart is empty</p>
          <p className="mt-1 text-sm text-slate-500">Add something you like and it shows up here.</p>
          <Link
            to="/products"
            className="mt-4 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Browse products
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section>
      <div className="flex items-end justify-between">
        <h1 className="text-3xl font-bold text-slate-900">Your cart</h1>
        <button type="button" onClick={clear} className="text-sm font-medium text-slate-500 hover:text-red-600">
          Empty cart
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-3">
        <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 lg:col-span-2">
          {lines.map(({ item, product }) => (
            <li key={product.id} className="flex items-center gap-4 p-4">
              <Link
                to={`/products/${product.id}`}
                className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-lg text-3xl font-bold ${tintFor(product.category)}`}
                aria-hidden="true"
                tabIndex={-1}
              >
                {product.name.charAt(0)}
              </Link>

              <div className="min-w-0 flex-1">
                <Link to={`/products/${product.id}`} className="font-semibold text-slate-900 hover:underline">
                  {product.name}
                </Link>
                <p className="text-sm text-slate-500">{formatPrice(product.price)} each</p>

                <div className="mt-2 flex items-center gap-3">
                  <div className="inline-flex items-center rounded-lg border border-slate-300">
                    <button
                      type="button"
                      onClick={() => setQuantity(product.id, item.quantity - 1)}
                      aria-label={`Decrease quantity of ${product.name}`}
                      className="px-3 py-1 text-lg text-slate-700 hover:bg-slate-100"
                    >
                      −
                    </button>
                    <span className="min-w-8 text-center text-sm font-medium" aria-live="polite">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity(product.id, item.quantity + 1)}
                      disabled={item.quantity >= MAX_QUANTITY}
                      aria-label={`Increase quantity of ${product.name}`}
                      className="px-3 py-1 text-lg text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-300"
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(product.id)}
                    className="text-sm font-medium text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              </div>

              <p className="whitespace-nowrap text-sm font-semibold text-slate-900 sm:text-base">
                {formatPrice(product.price * item.quantity)}
              </p>
            </li>
          ))}
        </ul>

        <aside className="h-fit rounded-xl border border-slate-200 p-5">
          <h2 className="text-lg font-bold text-slate-900">Order summary</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-600">Subtotal</dt>
              <dd>{formatPrice(totals.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Shipping</dt>
              <dd>{totals.shipping === 0 ? "Free" : formatPrice(totals.shipping)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">VAT (5%)</dt>
              <dd>{formatPrice(totals.vat)}</dd>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
              <dt>Total</dt>
              <dd>{formatPrice(totals.total)}</dd>
            </div>
          </dl>

          {totals.shipping > 0 && (
            <p className="mt-3 text-xs text-slate-500">
              Add {formatPrice(FREE_SHIPPING_FROM - subtotal)} more for free shipping.
            </p>
          )}

          <Link
            to="/checkout"
            className="mt-5 block w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Checkout
          </Link>
        </aside>
      </div>
    </section>
  );
}
