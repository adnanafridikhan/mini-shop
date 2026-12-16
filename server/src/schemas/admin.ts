import { z } from "zod";

export const orderStatus = z.enum(["PLACED", "SHIPPED", "DELIVERED", "CANCELLED"]);

export const adminListQuerySchema = z.object({
  status: orderStatus.optional(),
  limit: z.coerce.number().int().min(1).max(200).default(100),
});

export const updateStatusSchema = z.object({ status: orderStatus });
