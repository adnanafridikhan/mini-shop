import type { Request, Response } from "express";
import { prisma } from "../lib/prisma";

// GET /api/categories
export async function listCategories(_req: Request, res: Response) {
  const items = await prisma.category.findMany({ orderBy: { id: "asc" } });
  res.json({ items });
}
