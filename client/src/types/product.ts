// The shape of a product as the API sends it.
export type Product = {
  id: number;
  name: string;
  category: string;
  price: number; // AED
  description: string;
};
