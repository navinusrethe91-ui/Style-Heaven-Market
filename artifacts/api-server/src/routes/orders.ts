import { Router, type IRouter } from "express";
import { db, ordersTable, cartTable, productsTable, couponsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { requireAuth, requireAdmin, requireSeller } from "../middlewares/auth";

const router: IRouter = Router();

interface OrderItemRow { productId: number; productName: string; productImage: string | null; quantity: number; price: number; }

function fmtOrder(o: typeof ordersTable.$inferSelect) {
  return {
    id: o.id, userId: o.userId, status: o.status,
    total: parseFloat(String(o.total)), discount: parseFloat(String(o.discount)),
    couponCode: o.couponCode ?? null, items: o.items as OrderItemRow[],
    shippingAddress: o.shippingAddress ?? null, trackingNumber: o.trackingNumber ?? null,
    paymentStatus: o.paymentStatus, createdAt: o.createdAt.toISOString(), updatedAt: o.updatedAt.toISOString(),
  };
}

router.get("/orders", requireAuth, async (req, res): Promise<void> => {
  const orders = await db.select().from(ordersTable).where(eq(ordersTable.userId, req.user!.id)).orderBy(desc(ordersTable.createdAt));
  res.json(orders.map(fmtOrder));
});

router.post("/orders", requireAuth, async (req, res): Promise<void> => {
  const { shippingAddress, paymentMethod, couponCode } = req.body;
  if (!shippingAddress) { res.status(400).json({ error: "shippingAddress required" }); return; }

  const [cart] = await db.select().from(cartTable).where(eq(cartTable.userId, req.user!.id));
  if (!cart || !(cart.items as unknown[]).length) {
    res.status(400).json({ error: "Cart is empty" });
    return;
  }

  const cartItems = cart.items as Array<{ productId: number; quantity: number }>;
  const orderItems: OrderItemRow[] = [];
  let subtotal = 0;

  for (const item of cartItems) {
    const [p] = await db.select().from(productsTable).where(eq(productsTable.id, item.productId));
    if (p) {
      const price = parseFloat(String(p.price));
      subtotal += price * item.quantity;
      orderItems.push({ productId: p.id, productName: p.name, productImage: p.images?.[0] ?? null, quantity: item.quantity, price });
    }
  }

  let discount = 0;
  const usedCoupon = couponCode ?? cart.couponCode;
  if (usedCoupon) {
    const [coupon] = await db.select().from(couponsTable).where(and(eq(couponsTable.code, usedCoupon), eq(couponsTable.isActive, true)));
    if (coupon && (!coupon.minOrderAmount || subtotal >= parseFloat(String(coupon.minOrderAmount)))) {
      discount = coupon.discountType === "percentage"
        ? (subtotal * parseFloat(String(coupon.discountValue))) / 100
        : Math.min(parseFloat(String(coupon.discountValue)), subtotal);
      await db.update(couponsTable).set({ usedCount: coupon.usedCount + 1 }).where(eq(couponsTable.id, coupon.id));
    }
  }

  const [order] = await db.insert(ordersTable).values({
    userId: req.user!.id,
    status: "pending",
    total: String(subtotal - discount),
    discount: String(discount),
    couponCode: usedCoupon ?? null,
    items: orderItems,
    shippingAddress,
    paymentStatus: paymentMethod === "online" ? "paid" : "pending",
    paymentMethod: paymentMethod ?? "cod",
  } as any).returning();

  await db.update(cartTable).set({ items: [], couponCode: null } as any).where(eq(cartTable.userId, req.user!.id));
  res.status(201).json(fmtOrder(order));
});

router.get("/orders/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, id));
  if (!order) { res.status(404).json({ error: "Order not found" }); return; }
  if (order.userId !== req.user!.id && req.user!.role !== "admin" && req.user!.role !== "seller") {
    res.status(403).json({ error: "Forbidden" }); return;
  }
  res.json(fmtOrder(order));
});

router.patch("/orders/:id/status", requireSeller, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const { status, trackingNumber } = req.body;
  const updates: Record<string, unknown> = { status };
  if (trackingNumber !== undefined) updates.trackingNumber = trackingNumber;
  const [updated] = await db.update(ordersTable).set(updates as any).where(eq(ordersTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Order not found" }); return; }
  res.json(fmtOrder(updated));
});

export default router;
