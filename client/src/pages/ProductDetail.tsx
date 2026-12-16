import { Link, useParams } from "react-router";
import AddToCartButton from "../components/AddToCartButton";
import { ErrorBox, LoadingBox } from "../components/Status";
import { useApi } from "../hooks/useApi";
import { fetchProduct } from "../lib/api-client";
import { tintFor } from "../lib/category-style";
import { formatPrice } from "../lib/format";

export default function ProductDetail() {
  // useParams reads the :id part of the address, for example /products/3 gives id = "3"
  const { id = "" } = useParams();
  const { data, error, loading, reload } = useApi(`product|${id}`, (signal) => fetchProduct(id, signal));

  const back = (
    <Link to="/products" className="text-sm text-indigo-600 hover:underline">
      ← Back to all products
    </Link>
  );

  if (error) {
    return (
      <section>
        {back}
        <div className="mt-4">
          <ErrorBox message={error} onRetry={error === "Product not found" ? undefined : reload} />
        </div>
      </section>
    );
  }

  // `data` may still hold the previous product while a new one loads, so check the id too.
  const product = data?.item.id === Number(id) ? data.item : undefined;

  if (!product || loading) {
    return (
      <section>
        {back}
        <div className="mt-4">
          <LoadingBox text="Loading product..." />
        </div>
      </section>
    );
  }

  return (
    <section>
      {back}

      <div className="mt-4 grid gap-8 md:grid-cols-2">
        <div
          className={`flex aspect-square items-center justify-center rounded-2xl text-9xl font-bold ${tintFor(product.category)}`}
          aria-hidden="true"
        >
          {product.name.charAt(0)}
        </div>

        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {product.category}
          </p>
          <h1 className="mt-1 text-3xl font-bold text-slate-900">{product.name}</h1>
          <p className="mt-3 text-2xl font-bold text-slate-900">{formatPrice(product.price)}</p>
          <p className="mt-4 text-slate-600">{product.description}</p>
          <div className="mt-6">
            <AddToCartButton productId={product.id} size="large" />
          </div>
        </div>
      </div>
    </section>
  );
}
