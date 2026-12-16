import { createContext, useContext } from "react";

// The cart stores ONLY the product id and the quantity.
// Prices are always read from the product list, never saved in the cart.
// (Later the server will do the same: it ignores prices sent by the browser.)
export type CartItem = {
  productId: number;
  quantity: number;
};

export type CartContextValue = {
  items: CartItem[];
  count: number; // total number of pieces, for the little number on the Cart link
  add: (productId: number, quantity?: number) => void;
  setQuantity: (productId: number, quantity: number) => void;
  remove: (productId: number) => void;
  clear: () => void;
};

export const CartContext = createContext<CartContextValue | null>(null);

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
