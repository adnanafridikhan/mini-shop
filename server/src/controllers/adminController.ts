import type { Request, Response } from "express";
import { prisma } from "../lib/prisma";
import { adminListQuerySchema, updateStatusSchema } from "../schemas/admin";
import { idParamSchema } from "../schemas/product";
import { HttpError } from "../utils/httpError";
import { toDto } from "./orderController";

type Status = "PLACED" | "SHIPPED" | "DELIVERED" | "CANCELLED";

// The life of an order. Anything not listed here is refused.
//   PLACED -> SHIPPED or CANCELLED      SHIPPED -> DELIVERED      DELIVERED and CANCELLED are final
const NEXT: Record<Status, Status[]> = {
  PLACED: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

const withCustomer = {
  items: true,
  user: { select: { id: true, name: true, email: true } },
} as const;

// GET /api/admin/summary - the numbers at the top of the dashboard
export async function summary(_req: Request, res: Response) {
  const [groups, customers] = await Promise.all([
    prisma.order.groupBy({ by: ["status"], _count: { _all: true }, _sum: { total: true } }),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
  ]);

  const counts: Record<Status, number> = { PLACED: 0, SHIPPED: 0, DELIVERED: 0, CANCELLED: 0 };
  let revenue = 0;
  for (const g of groups) {
    counts[g.status] = g._count._all;
    if (g.status !== "CANCELLED") revenue += Number(g._sum.total ?? 0); // cancelled orders are not income
  }
  const orders = Object.values(counts).reduce((a, b) => a + b, 0);
  res.json({ orders, counts, revenue: Math.round(revenue * 100) / 100, customers });
}

// GET /api/admin/orders?status=PLACED&limit=50 - ALL orders of ALL customers, newest first
export async function listAllOrders(req: Request, res: Response) {
  const q = adminListQuerySchema.parse(req.query);
  const where = q.status ? { status: q.status } : {};
  const [rows, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: withCustomer,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: q.limit,
    }),
    prisma.order.count({ where }),
  ]);
  res.json({ items: rows.map((o) => ({ ...toDto(o), customer: o.user })), total });
}

// PATCH /api/admin/orders/:id/status   body: { status: "SHIPPED" }
export async function updateOrderStatus(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const { status } = updateStatusSchema.parse(req.body);

  const current = await prisma.order.findUnique({ where: { id }, select: { status: true } });
  if (!current) throw new HttpError(404, "Order not found");
  if (!NEXT[current.status].includes(status)) {
    throw new HttpError(409, `An order that is ${current.status} cannot become ${status}`);
  }

  // "Only change it if it is STILL in the status we just read." If two admins click at the same
  // moment, only one of them wins and the other gets a clear message.
  const result = await prisma.order.updateMany({ where: { id, status: current.status }, data: { status } });
  if (result.count === 0) throw new HttpError(409, "This order was just changed by someone else. Please refresh.");

  const updated = await prisma.order.findUniqueOrThrow({ where: { id }, include: withCustomer });
  res.json({ item: { ...toDto(updated), customer: updated.user } });
}
