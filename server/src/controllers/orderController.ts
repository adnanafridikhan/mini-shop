import type { Request, Response } from "express";
import type { Prisma } from "../generated/prisma/client";
import { prisma } from "../lib/prisma";
import { computeTotals, fromFils, toFils } from "../lib/money";
import { createOrderSchema } from "../schemas/order";
import { idParamSchema } from "../schemas/product";
import { HttpError } from "../utils/httpError";

export type OrderRow = Prisma.OrderGetPayload<{ include: { items: true } }>;

// Reshape a database row into what the website needs (plain numbers, tidy names).
export function toDto(o: OrderRow) {
  return {
    id: o.id,
    status: o.status,
    createdAt: o.createdAt.toISOString(),
    subtotal: Number(o.subtotal),
    shippingFee: Number(o.shipping),
    vat: Number(o.vat),
    total: Number(o.total),
    shipTo: { name: o.shipName, phone: o.shipPhone, address: o.shipAddress, city: o.shipCity },
    items: [...o.items]
      .sort((a, b) => a.id - b.id)
      .map((i) => ({
        productId: i.productId,
        name: i.productName,
        unitPrice: Number(i.unitPrice),
        quantity: i.quantity,
        lineTotal: Number(i.unitPrice) * i.quantity,
      })),
  };
}

// POST /api/orders   (login required)
// body: { items: [{ productId, quantity }], shipping: { name, phone, address, city } }
export async function createOrder(req: Request, res: Response) {
  const user = req.user!; // requireAuth ran before us
  const { items, shipping } = createOrderSchema.parse(req.body);

  // Read the REAL prices from our database. We never trust a price from the browser.
  const ids = items.map((i) => i.productId);
  const products = await prisma.product.findMany({ where: { id: { in: ids } } });
  const byId = new Map(products.map((p) => [p.id, p]));
  if (byId.size !== ids.length) {
    throw new HttpError(400, "Some products in your cart are no longer available. Please check your cart.");
  }

  const lines = items.map((i) => {
    const product = byId.get(i.productId)!;
    return { productId: product.id, productName: product.name, unitFils: toFils(product.price), quantity: i.quantity };
  });
  const subtotalFils = lines.reduce((sum, l) => sum + l.unitFils * l.quantity, 0);
  const totals = computeTotals(subtotalFils);

  // One create call = one database transaction: the order and all its lines are saved together or not at all.
  const order = await prisma.order.create({
    data: {
      userId: user.id,
      subtotal: fromFils(totals.subtotal),
      shipping: fromFils(totals.shipping),
      vat: fromFils(totals.vat),
      total: fromFils(totals.total),
      shipName: shipping.name,
      shipPhone: shipping.phone,
      shipAddress: shipping.address,
      shipCity: shipping.city,
      items: {
        create: lines.map((l) => ({
          productId: l.productId,
          productName: l.productName,
          unitPrice: fromFils(l.unitFils),
          quantity: l.quantity,
        })),
      },
    },
    include: { items: true },
  });

  res.status(201).json({ order: toDto(order) });
}

// GET /api/orders   (login required) - only MY orders, newest first
export async function listMyOrders(req: Request, res: Response) {
  const rows = await prisma.order.findMany({
    where: { userId: req.user!.id },
    include: { items: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 100,
  });
  res.json({ items: rows.map(toDto), total: rows.length });
}

// GET /api/orders/:id   (login required) - only if it is MY order
export async function getMyOrder(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const row = await prisma.order.findFirst({
    where: { id, userId: req.user!.id }, // someone else's order looks exactly like a missing one
    include: { items: true },
  });
  if (!row) throw new HttpError(404, "Order not found");
  res.json({ item: toDto(row) });
}
