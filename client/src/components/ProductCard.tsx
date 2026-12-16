import { Link } from "react-router";
import type { Product } from "../types/product";
import { tintFor } from "../lib/category-style";
import { formatPrice } from "../lib/format";
import AddToCartButton from "./AddToCartButton";

type Props = {
  product: Product;
};

export default function ProductCard({ product }: Props) {
  return (
    <article className="overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:shadow-md">
      <Link to={`/products/${product.id}`}>
        {/* Picture placeholder: a colored block with the first letter. Real pictures come later. */}
        <div
          className={`flex aspect-square items-center justify-center text-6xl font-bold ${tintFor(product.category)}`}
          aria-hidden="true"
        >
          {product.name.charAt(0)}
        </div>
      </Link>

      <div className="p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
          {product.category}
        </p>
        <h3 className="mt-1 font-semibold text-slate-900">
          <Link to={`/products/${product.id}`} className="hover:underline">
            {product.name}
          </Link>
        </h3>
        <p className="mt-1 text-lg font-bold text-slate-900">{formatPrice(product.price)}</p>
        <AddToCartButton productId={product.id} />
      </div>
    </article>
  );
}
