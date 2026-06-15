import { Router, type IRouter } from "express";
import { db, cartTable, productsTable, couponsTable } from "@workspace/db";
import { eq, and, gt } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

interface CartItemRow { productId: number; quantity: number; }

async function buildCartResponse(items: CartItemRow[], couponCode: string | null | undefined) {
  if (!items.length) {
    return { items: [], subtotal: 0, discount: 0, total: 0, couponCode: couponCode ?? null };
  }
  const productIds = items.map(i => i.productId);
  const products = await db.select().from(productsTable).where(eq(productsTable.id, productIds[0]));
  const allProducts = await Promise.all(productIds.map(id =>
    db.select().from(productsTable).where(eq(productsTable.id, id)).then(r => r[0])
  ));
  const productMap = Object.fromEntries(allProducts.filter(Boolean).map(p => [p.id, p]));

  const cartItems = items.map(item => {
    const p = productMap[item.productId];
    if (!p) return null;
    return {
      productId: item.productId,
      quantity: item.quantity,
      product: {
        id: p.id,
        name: p.name,
        description: p.description ?? null,
        price: parseFloat(String(p.price)),
        originalPrice: p.originalPrice ? parseFloat(String(p.originalPrice)) : null,
        discount: p.discount ? parseFloat(String(p.discount)) : null,
        stock: p.stock,
        images: p.images ?? [],
        categoryId: p.categoryId,
        categoryName: null,
        sellerId: p.sellerId ?? null,
        sellerName: null,
        rating: null,
        reviewCount: null,
        isFeatured: p.isFeatured,
        createdAt: p.createdAt.toISOString(),
      },
    };
  }).filter(Boolean);

  const subtotal = cartItems.reduce((sum, item) => sum! + item!.product.price * item!.quantity, 0) ?? 0;
  let discount = 0;

  if (couponCode) {
    const [coupon] = await db.select().from(couponsTable).where(and(eq(couponsTable.code, couponCode), eq(couponsTable.isActive, true)));
    if (coupon && (!coupon.minOrderAmount || subtotal >= parseFloat(String(coupon.minOrderAmount)))) {
      if (coupon.discountType === "percentage") {
        discount = (subtotal * parseFloat(String(coupon.discountValue))) / 100;
      } else {
        discount = Math.min(parseFloat(String(coupon.discountValue)), subtotal);
      }
    }
  }

  return { items: cartItems, subtotal, discount, total: subtotal - discount, couponCode: couponCode ?? null };
}

async function getUserCart(userId: number) {
  const [cart] = await db.select().from(cartTable).where(eq(cartTable.userId, userId));
  return cart;
}

router.get("/cart", requireAuth, async (req, res): Promise<void> => {
  const cart = await getUserCart(req.user!.id);
  const items: CartItemRow[] = cart ? (cart.items as CartItemRow[]) : [];
  res.json(await buildCartResponse(items, cart?.couponCode));
});

router.post("/cart", requireAuth, async (req, res): Promise<void> => {
  const { productId, quantity } = req.body;
  if (!productId || !quantity) { res.status(400).json({ error: "productId and quantity required" }); return; }

  const cart = await getUserCart(req.user!.id);
  let items: CartItemRow[] = cart ? (cart.items as CartItemRow[]) : [];
  const existing = items.find(i => i.productId === productId);
  if (existing) {
    existing.quantity += quantity;
  } else {
    items.push({ productId, quantity });
  }

  if (cart) {
    await db.update(cartTable).set({ items } as any).where(eq(cartTable.userId, req.user!.id));
  } else {
    await db.insert(cartTable).values({ userId: req.user!.id, items } as any);
  }
  res.json(await buildCartResponse(items, cart?.couponCode));
});

router.delete("/cart", requireAuth, async (req, res): Promise<void> => {
  await db.update(cartTable).set({ items: [], couponCode: null } as any).where(eq(cartTable.userId, req.user!.id));
  res.json({ message: "Cart cleared" });
});

router.patch("/cart/:productId", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.productId) ? req.params.productId[0] : req.params.productId;
  const productId = parseInt(raw, 10);
  const { quantity } = req.body;

  const cart = await getUserCart(req.user!.id);
  if (!cart) { res.status(404).json({ error: "Cart not found" }); return; }

  let items: CartItemRow[] = cart.items as CartItemRow[];
  if (quantity <= 0) {
    items = items.filter(i => i.productId !== productId);
  } else {
    const item = items.find(i => i.productId === productId);
    if (item) item.quantity = quantity;
  }

  await db.update(cartTable).set({ items } as any).where(eq(cartTable.userId, req.user!.id));
  res.json(await buildCartResponse(items, cart.couponCode));
});

router.delete("/cart/:productId", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.productId) ? req.params.productId[0] : req.params.productId;
  const productId = parseInt(raw, 10);

  const cart = await getUserCart(req.user!.id);
  if (!cart) { res.json(await buildCartResponse([], null)); return; }

  const items: CartItemRow[] = (cart.items as CartItemRow[]).filter(i => i.productId !== productId);
  await db.update(cartTable).set({ items } as any).where(eq(cartTable.userId, req.user!.id));
  res.json(await buildCartResponse(items, cart.couponCode));
});

export default router;
