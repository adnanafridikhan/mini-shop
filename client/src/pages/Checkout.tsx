import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import FormField from "../components/FormField";
import { ErrorBox, LoadingBox } from "../components/Status";
import { useAuth } from "../context/auth-context";
import { useCart } from "../context/cart-context";
import { useApi } from "../hooks/useApi";
import { ApiError, createOrder, fetchProducts } from "../lib/api-client";
import { formatPrice } from "../lib/format";
import { computeTotals } from "../lib/money";
import { validateAddress, validateCity, validateName, validatePhone } from "../lib/validation";

type Errors = { name?: string; phone?: string; address?: string; city?: string };

export default function Checkout() {
  const { user } = useAuth();
  const { items, clear } = useCart();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Same trick as the cart page: the cart has only ids, so we ask the server for names and prices.
  const idList = items.map((i) => i.productId).sort((a, b) => a - b);
  const { data, error, loading, reload } = useApi(`checkout|${idList.join(",")}`, (signal) =>
    idList.length === 0 ? Promise.resolve({ items: [], total: 0 }) : fetchProducts({ ids: idList }, signal),
  );

  const lines = items.flatMap((item) => {
    const product = data?.items.find((p) => p.id === item.productId);
    return product ? [{ item, product }] : [];
  });
  const subtotal = lines.reduce((sum, l) => sum + l.product.price * l.item.quantity, 0);
  const totals = computeTotals(subtotal);

  if (items.length === 0 && !submitting) {
    return (
      <section>
        <h1 className="text-3xl font-bold text-slate-900">Checkout</h1>
        <div className="mt-6 rounded-xl border border-dashed border-slate-300 p-10 text-center">
          <p className="font-semibold text-slate-900">Your cart is empty</p>
          <Link to="/products" className="mt-4 inline-block text-sm font-semibold text-indigo-600 hover:underline">
            Browse products
          </Link>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section>
        <h1 className="text-3xl font-bold text-slate-900">Checkout</h1>
        <div className="mt-6">
          <ErrorBox message={error} onRetry={reload} />
        </div>
      </section>
    );
  }

  if (!data || (loading && lines.length === 0)) {
    return (
      <section>
        <h1 className="text-3xl font-bold text-slate-900">Checkout</h1>
        <div className="mt-6">
          <LoadingBox text="Loading your order..." />
        </div>
      </section>
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return; // protects against a double click

    const next: Errors = {
      name: validateName(name),
      phone: validatePhone(phone),
      address: validateAddress(address),
      city: validateCity(city),
    };
    setErrors(next);
    setServerError("");
    if (next.name || next.phone || next.address || next.city) return;

    setSubmitting(true);
    try {
      const { order } = await createOrder({
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        shipping: { name: name.trim(), phone: phone.trim(), address: address.trim(), city: city.trim() },
      });
      navigate(`/orders/${order.id}`, { replace: true, state: { justPlaced: true } });
      clear(); // the order is saved on the server, so the cart can be emptied
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setServerError("Your login has expired. Please log in again.");
      } else {
        setServerError(err instanceof Error ? err.message : "Could not place the order");
      }
      setSubmitting(false);
    }
  }

  return (
    <section>
      <h1 className="text-3xl font-bold text-slate-900">Checkout</h1>
      <p className="mt-1 text-sm text-slate-500">Where should we send your order?</p>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-3">
        <form onSubmit={handleSubmit} noValidate className="space-y-4 lg:col-span-2">
          <FormField id="name" label="Full name" autoComplete="name" value={name} onChange={setName} error={errors.name} />
          <FormField id="phone" label="Phone" type="tel" autoComplete="tel" placeholder="+971 50 123 4567" value={phone} onChange={setPhone} error={errors.phone} />
          <FormField id="address" label="Address" autoComplete="street-address" placeholder="Building, street, area" value={address} onChange={setAddress} error={errors.address} />
          <FormField id="city" label="City" autoComplete="address-level2" value={city} onChange={setCity} error={errors.city} />

          <div className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
            <p className="font-semibold text-slate-900">Payment</p>
            <p className="mt-1">
              This is a learning project, so no real payment is taken. Placing the order only saves it.
            </p>
          </div>

          {serverError && <ErrorBox message={serverError} />}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Placing order..." : `Place order (${formatPrice(totals.total)})`}
          </button>
        </form>

        <aside className="h-fit rounded-xl border border-slate-200 p-5">
          <h2 className="text-lg font-bold text-slate-900">Order summary</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {lines.map(({ item, product }) => (
              <li key={product.id} className="flex justify-between gap-3">
                <span className="text-slate-700">
                  {product.name} <span className="text-slate-400">x {item.quantity}</span>
                </span>
                <span className="whitespace-nowrap">{formatPrice(product.price * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-slate-200 pt-4 text-sm">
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
          <p className="mt-3 text-xs text-slate-500">The final total is calculated again by the server.</p>
        </aside>
      </div>
    </section>
  );
}
