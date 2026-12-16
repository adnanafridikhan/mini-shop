import { z } from "zod";

export const MAX_QUANTITY = 20; // same limit as the cart in the browser

const item = z.object({
  productId: z.number().int().positive().max(2147483647),
  quantity: z.number().int("Quantity must be a whole number").min(1, "Quantity must be at least 1").max(MAX_QUANTITY, `You can buy at most ${MAX_QUANTITY} of one product`),
});

// NOTE: there is no price here on purpose. The browser tells us WHAT it wants,
// the server decides what it costs.
export const createOrderSchema = z.object({
  items: z
    .array(item)
    .min(1, "Your cart is empty")
    .max(50, "Too many different products in one order")
    .refine((list) => new Set(list.map((i) => i.productId)).size === list.length, "Each product can appear only once"),
  shipping: z.object({
    name: z.string().trim().min(2, "Enter your full name").max(80, "Name is too long"),
    phone: z.string().trim().regex(/^[0-9+()\-\s]{7,20}$/, "Enter a valid phone number"),
    address: z.string().trim().min(5, "Enter your full address").max(200, "Address is too long"),
    city: z.string().trim().min(2, "Enter your city").max(60, "City name is too long"),
  }),
});
