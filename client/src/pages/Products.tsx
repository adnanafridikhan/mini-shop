import { useState } from "react";
import { ErrorBox, LoadingBox } from "../components/Status";
import ProductCard from "../components/ProductCard";
import { useApi } from "../hooks/useApi";
import { useDebounce } from "../hooks/useDebounce";
import { fetchProducts, type SortOption } from "../lib/api-client";
import { CATEGORIES } from "../lib/category-style";

const categories = ["All", ...CATEGORIES];

const sortOptions: { value: SortOption; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "name", label: "Name: A to Z" },
];

export default function Products() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState<SortOption>("featured");

  // Wait until the user stops typing for 300 ms, then ask the server.
  const search = useDebounce(query.trim(), 300);

  // The SERVER does the searching, filtering and sorting now.
  const { data, error, loading, reload } = useApi(`products|${search}|${category}|${sort}`, (signal) =>
    fetchProducts({ search, category: category === "All" ? undefined : category, sort }, signal),
  );

  function clearFilters() {
    setQuery("");
    setCategory("All");
    setSort("featured");
  }

  return (
    <section>
      <h1 className="text-3xl font-bold text-slate-900">All products</h1>

      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              aria-pressed={category === c}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium ${
                category === c
                  ? "border-indigo-600 bg-indigo-600 text-white"
                  : "border-slate-300 bg-white text-slate-700 hover:border-slate-400"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <div>
            <label htmlFor="search" className="sr-only">
              Search products
            </label>
            <input
              id="search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm sm:w-64"
            />
          </div>
          <div>
            <label htmlFor="sort" className="sr-only">
              Sort products
            </label>
            <select
              id="sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortOption)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {sortOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="mt-4">
        {error ? (
          <ErrorBox message={error} onRetry={reload} />
        ) : !data ? (
          <LoadingBox text="Loading products..." />
        ) : (
          <>
            <p className="text-sm text-slate-500" aria-live="polite">
              {data.total} {data.total === 1 ? "item" : "items"}
              {loading && " (updating...)"}
            </p>

            {data.items.length > 0 ? (
              <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                {data.items.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div className="mt-6 rounded-xl border border-dashed border-slate-300 p-10 text-center">
                <p className="font-semibold text-slate-900">No products found</p>
                <p className="mt-1 text-sm text-slate-500">Try a different word or category.</p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Clear filters
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
