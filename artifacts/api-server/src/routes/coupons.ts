import { Router, type IRouter } from "express";
import { db, couponsTable } from "@workspace/db";
import { eq, and, gt } from "drizzle-orm";
import { requireAdmin } from "../middlewares/auth";

const router: IRouter = Router();

function fmt(c: typeof couponsTable.$inferSelect) {
  return {
    id: c.id, code: c.code, discountType: c.discountType,
    discountValue: parseFloat(String(c.discountValue)),
    minOrderAmount: c.minOrderAmount ? parseFloat(String(c.minOrderAmount)) : null,
    maxUses: c.maxUses ?? null, usedCount: c.usedCount, isActive: c.isActive,
    expiresAt: c.expiresAt ? c.expiresAt.toISOString() : null,
  };
}

router.get("/coupons", requireAdmin, async (_req, res): Promise<void> => {
  const coupons = await db.select().from(couponsTable).orderBy(couponsTable.id);
  res.json(coupons.map(fmt));
});

router.post("/coupons", requireAdmin, async (req, res): Promise<void> => {
  const { code, discountType, discountValue, minOrderAmount, maxUses, isActive, expiresAt } = req.body;
  if (!code || !discountValue) { res.status(400).json({ error: "code and discountValue required" }); return; }
  const [c] = await db.insert(couponsTable).values({
    code: code.toUpperCase(), discountType: discountType ?? "percentage",
    discountValue: String(discountValue),
    minOrderAmount: minOrderAmount ? String(minOrderAmount) : null,
    maxUses: maxUses ?? null, isActive: isActive !== false,
    expiresAt: expiresAt ? new Date(expiresAt) : null,
  } as any).returning();
  res.status(201).json(fmt(c));
});

router.patch("/coupons/:id", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const { code, discountType, discountValue, minOrderAmount, maxUses, isActive, expiresAt } = req.body;
  const u: Record<string, unknown> = {};
  if (code !== undefined) u.code = code.toUpperCase();
  if (discountType !== undefined) u.discountType = discountType;
  if (discountValue !== undefined) u.discountValue = String(discountValue);
  if (minOrderAmount !== undefined) u.minOrderAmount = minOrderAmount ? String(minOrderAmount) : null;
  if (maxUses !== undefined) u.maxUses = maxUses;
  if (isActive !== undefined) u.isActive = isActive;
  if (expiresAt !== undefined) u.expiresAt = expiresAt ? new Date(expiresAt) : null;
  const [updated] = await db.update(couponsTable).set(u as any).where(eq(couponsTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Coupon not found" }); return; }
  res.json(fmt(updated));
});

router.delete("/coupons/:id", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.delete(couponsTable).where(eq(couponsTable.id, id));
  res.sendStatus(204);
});

router.post("/coupons/validate", async (req, res): Promise<void> => {
  const { code, orderAmount } = req.body;
  if (!code) { res.json({ valid: false, discountAmount: 0, message: "Coupon code required" }); return; }
  const [coupon] = await db.select().from(couponsTable).where(and(eq(couponsTable.code, code.toUpperCase()), eq(couponsTable.isActive, true)));
  if (!coupon) { res.json({ valid: false, discountAmount: 0, message: "Invalid or expired coupon" }); return; }
  if (coupon.expiresAt && coupon.expiresAt < new Date()) { res.json({ valid: false, discountAmount: 0, message: "Coupon expired" }); return; }
  if (coupon.maxUses && coupon.usedCount >= coupon.maxUses) { res.json({ valid: false, discountAmount: 0, message: "Coupon usage limit reached" }); return; }
  if (coupon.minOrderAmount && orderAmount < parseFloat(String(coupon.minOrderAmount))) {
    res.json({ valid: false, discountAmount: 0, message: `Minimum order amount is ₹${coupon.minOrderAmount}` }); return;
  }
  const discountValue = parseFloat(String(coupon.discountValue));
  const discountAmount = coupon.discountType === "percentage" ? (orderAmount * discountValue) / 100 : Math.min(discountValue, orderAmount);
  res.json({ valid: true, discountAmount, message: null });
});

export default router;
