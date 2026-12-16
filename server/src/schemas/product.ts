import { z } from "zod";

// Everything that comes from the browser is untrusted. We check its shape here
// before we use it. If a check fails, zod throws and the error handler answers 400.

const MAX_DB_INT = 2147483647; // the biggest number a PostgreSQL "integer" column can hold

export const listQuerySchema = z.object({
  search: z.string().trim().max(80).optional(),
  category: z.string().trim().min(1).max(40).optional(),
  sort: z.enum(["featured", "price_asc", "price_desc", "name"]).default("featured"),
  // "ids=1,2,3" lets the cart ask for several products at once
  ids: z
    .string()
    .regex(/^\d+(,\d+)*$/, "ids must be numbers separated by commas")
    .max(200)
    .optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive().max(MAX_DB_INT),
});
