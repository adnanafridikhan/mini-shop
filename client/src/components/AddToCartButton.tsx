import { useEffect, useState } from "react";
import { useCart } from "../context/cart-context";

type Props = {
  productId: number;
  size?: "small" | "large";
};

export default function AddToCartButton({ productId, size = "small" }: Props) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);

  // Show "Added" for 1.5 seconds, then go back to normal.
  useEffect(() => {
    if (!added) return;
    const timer = setTimeout(() => setAdded(false), 1500);
    return () => clearTimeout(timer);
  }, [added]);

  const sizeClass = size === "large" ? "px-6 py-3" : "mt-3 w-full px-3 py-2 text-sm";

  return (
    <button
      type="button"
      onClick={() => {
        add(productId);
        setAdded(true);
      }}
      className={`rounded-lg font-semibold text-white ${sizeClass} ${
        added ? "bg-emerald-600" : "bg-indigo-600 hover:bg-indigo-700"
      }`}
    >
      {added ? "Added to cart" : "Add to cart"}
    </button>
  );
}
