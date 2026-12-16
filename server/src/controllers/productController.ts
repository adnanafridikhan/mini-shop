import type { Request, Response } from "express";
import type { Prisma } from "../generated/prisma/client";
import { prisma } from "../lib/prisma";
import { idParamSchema, listQuerySchema } from "../schemas/product";
import { HttpError } from "../utils/httpError";

// A product row from the database, together with its category.
type ProductRow = Prisma.ProductGetPayload<{ include: { category: true } }>;

// The database row is not exactly what the website wants, so we reshape it:
// the category becomes its name, and the Decimal price becomes a plain number.
function toDto(p: ProductRow) {
  return {
    id: p.id,
    name: p.name,
    category: p.category.name,
    price: Number(p.price),
    description: p.description,
  };
}

const orderByFor = {
  featured: { id: "asc" },
  price_asc: { price: "asc" },
  price_desc: { price: "desc" },
  name: { name: "asc" },
} as const;

// GET /api/products?search=lamp&category=Home&sort=price_asc&limit=4&ids=1,2
export async function listProducts(req: Request, res: Response) {
  const q = listQuerySchema.parse(req.query);

  // Build the "where" part step by step. Prisma turns it into safe SQL.
  const where: Prisma.ProductWhereInput = {};
  if (q.ids) {
    where.id = { in: q.ids.split(",").map(Number).filter((n) => n <= 2147483647) };
  }
  if (q.category) {
    where.category = { name: q.category };
  }
  if (q.search) {
    where.OR = [
      { name: { contains: q.search, mode: "insensitive" } },
      { description: { contains: q.search, mode: "insensitive" } },
    ];
  }

  // Two questions to the database at the same time: the rows, and how many match in total.
  const [rows, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: { category: true },
      orderBy: [orderByFor[q.sort], { id: "asc" }], // id breaks ties, so the order is stable
      take: q.limit,
    }),
    prisma.product.count({ where }),
  ]);

  res.json({ items: rows.map(toDto), total });
}

// GET /api/products/3
export async function getProduct(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const row = await prisma.product.findUnique({ where: { id }, include: { category: true } });
  if (!row) throw new HttpError(404, "Product not found");
  res.json({ item: toDto(row) });
}
