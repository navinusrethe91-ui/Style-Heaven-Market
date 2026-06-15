import { Router, type IRouter } from "express";
import { db, wishlistTable, productsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

function fmtProduct(p: typeof productsTable.$inferSelect) {
  return {
    id: p.id, name: p.name, description: p.description ?? null,
    price: parseFloat(String(p.price)), originalPrice: p.originalPrice ? parseFloat(String(p.originalPrice)) : null,
    discount: p.discount ? parseFloat(String(p.discount)) : null,
    stock: p.stock, images: p.images ?? [], categoryId: p.categoryId, categoryName: null,
    sellerId: p.sellerId ?? null, sellerName: null, rating: null, reviewCount: null,
    isFeatured: p.isFeatured, createdAt: p.createdAt.toISOString(),
  };
}

router.get("/wishlist", requireAuth, async (req, res): Promise<void> => {
  const items = await db.select({ product: productsTable }).from(wishlistTable)
    .innerJoin(productsTable, eq(wishlistTable.productId, productsTable.id))
    .where(eq(wishlistTable.userId, req.user!.id));
  res.json(items.map(i => fmtProduct(i.product)));
});

router.post("/wishlist", requireAuth, async (req, res): Promise<void> => {
  const { productId } = req.body;
  if (!productId) { res.status(400).json({ error: "productId required" }); return; }
  const existing = await db.select().from(wishlistTable).where(and(eq(wishlistTable.userId, req.user!.id), eq(wishlistTable.productId, productId)));
  if (existing.length === 0) {
    await db.insert(wishlistTable).values({ userId: req.user!.id, productId });
  }
  res.json({ message: "Added to wishlist" });
});

router.delete("/wishlist/:productId", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.productId) ? req.params.productId[0] : req.params.productId;
  const productId = parseInt(raw, 10);
  await db.delete(wishlistTable).where(and(eq(wishlistTable.userId, req.user!.id), eq(wishlistTable.productId, productId)));
  res.json({ message: "Removed from wishlist" });
});

export default router;
