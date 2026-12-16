import { Link } from "react-router";
import { ErrorBox, LoadingBox } from "../components/Status";
import ProductCard from "../components/ProductCard";
import { useApi } from "../hooks/useApi";
import { fetchProducts } from "../lib/api-client";

export default function Home() {
  const { data, error, loading, reload } = useApi("home-featured", (signal) =>
    fetchProducts({ limit: 4 }, signal),
  );

  return (
    <>
      <section className="rounded-2xl bg-indigo-600 px-8 py-14 text-white">
        <h1 className="text-4xl font-bold">Shop smart. Learn fast.</h1>
        <p className="mt-3 max-w-xl text-indigo-100">
          A small online shop built step by step with React, Express and PostgreSQL.
        </p>
        <Link
          to="/products"
          className="mt-6 inline-block rounded-lg bg-white px-5 py-2.5 font-semibold text-indigo-700 hover:bg-indigo-50"
        >
          Browse products
        </Link>
      </section>

      <section className="mt-10">
        <div className="flex items-end justify-between">
          <h2 className="text-2xl font-bold text-slate-900">Featured products</h2>
          <Link to="/products" className="text-sm font-medium text-indigo-600 hover:underline">
            See all
          </Link>
        </div>

        <div className="mt-4">
          {error ? (
            <ErrorBox message={error} onRetry={reload} />
          ) : loading && !data ? (
            <LoadingBox text="Loading products..." />
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {data?.items.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
