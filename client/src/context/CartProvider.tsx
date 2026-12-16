import { useEffect, useMemo, useReducer, type ReactNode } from "react";
import { CartContext, type CartContextValue, type CartItem } from "./cart-context";

const STORAGE_KEY = "mini-shop-cart";
export const MAX_QUANTITY = 20;

type Action =
  | { type: "add"; productId: number; quantity: number }
  | { type: "set"; productId: number; quantity: number }
  | { type: "remove"; productId: number }
  | { type: "clear" };

// A reducer is one function that says: "given the old cart and an action, here is the new cart".
function reducer(items: CartItem[], action: Action): CartItem[] {
  switch (action.type) {
    case "add": {
      const exists = items.some((i) => i.productId === action.productId);
      if (exists) {
        return items.map((i) =>
          i.productId === action.productId
            ? { ...i, quantity: Math.min(i.quantity + action.quantity, MAX_QUANTITY) }
            : i,
        );
      }
      return [...items, { productId: action.productId, quantity: Math.min(action.quantity, MAX_QUANTITY) }];
    }
    case "set":
      if (action.quantity <= 0) return items.filter((i) => i.productId !== action.productId);
      return items.map((i) =>
        i.productId === action.productId ? { ...i, quantity: Math.min(action.quantity, MAX_QUANTITY) } : i,
      );
    case "remove":
      return items.filter((i) => i.productId !== action.productId);
    case "clear":
      return [];
  }
}

function isValidItem(x: unknown): x is CartItem {
  if (typeof x !== "object" || x === null) return false;
  const item = x as Record<string, unknown>;
  return (
    Number.isInteger(item.productId) &&
    Number.isInteger(item.quantity) &&
    (item.quantity as number) >= 1 &&
    (item.quantity as number) <= MAX_QUANTITY
  );
}

// Read the saved cart from the browser. Anything strange is ignored.
function loadCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) ? data.filter(isValidItem) : [];
  } catch {
    return [];
  }
}

export default function CartProvider({ children }: { children: ReactNode }) {
  const [items, dispatch] = useReducer(reducer, undefined, loadCart);

  // Save the cart each time it changes, so a refresh does not empty it.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Storage can be blocked (private mode). The cart still works until the page closes.
    }
  }, [items]);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count: items.reduce((sum, i) => sum + i.quantity, 0),
      add: (productId, quantity = 1) => dispatch({ type: "add", productId, quantity }),
      setQuantity: (productId, quantity) => dispatch({ type: "set", productId, quantity }),
      remove: (productId) => dispatch({ type: "remove", productId }),
      clear: () => dispatch({ type: "clear" }),
    }),
    [items],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
