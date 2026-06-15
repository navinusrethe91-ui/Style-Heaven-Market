import { Router, type IRouter } from "express";
import { db, sellersTable, usersTable, productsTable, ordersTable } from "@workspace/db";
import { eq, and, desc, count, sum } from "drizzle-orm";
import { requireSeller } from "../middlewares/auth";

const router: IRouter = Router();

router.get("/sellers/me", requireSeller, async (req, res): Promise<void> => {
  const [seller] = await db.select({ seller: sellersTable, user: usersTable })
    .from(sellersTable).innerJoin(usersTable, eq(sellersTable.userId, usersTable.id))
    .where(eq(sellersTable.userId, req.user!.id));
  if (!seller) { res.status(404).json({ error: "Seller not found" }); return; }
  const [productCount] = await db.select({ total: count() }).from(productsTable).where(eq(productsTable.sellerId, seller.seller.id));
  res.json({
    id: seller.seller.id, name: seller.user.name, shopName: seller.seller.shopName,
    email: seller.user.email, phone: seller.seller.phone ?? null, description: seller.seller.description ?? null,
    status: seller.seller.status, totalProducts: Number(productCount?.total ?? 0), totalSales: null,
    createdAt: seller.seller.createdAt.toISOString(),
  });
});

router.get("/sellers/me/products", requireSeller, async (req, res): Promise<void> => {
  const [seller] = await db.select().from(sellersTable).where(eq(sellersTable.userId, req.user!.id));
  if (!seller) { res.json([]); return; }
  const products = await db.select().from(productsTable).where(and(eq(productsTable.sellerId, seller.id), eq(productsTable.isActive, true)));
  res.json(products.map(p => ({
    id: p.id, name: p.name, description: p.description ?? null,
    price: parseFloat(String(p.price)), originalPrice: p.originalPrice ? parseFloat(String(p.originalPrice)) : null,
    discount: p.discount ? parseFloat(String(p.discount)) : null,
    stock: p.stock, images: p.images ?? [], categoryId: p.categoryId, categoryName: null,
    sellerId: p.sellerId ?? null, sellerName: null, rating: null, reviewCount: null,
    isFeatured: p.isFeatured, createdAt: p.createdAt.toISOString(),
  })));
});

router.get("/sellers/me/orders", requireSeller, async (req, res): Promise<void> => {
  const orders = await db.select().from(ordersTable).orderBy(desc(ordersTable.createdAt)).limit(50);
  res.json(orders.map(o => ({
    id: o.id, userId: o.userId, status: o.status, total: parseFloat(String(o.total)),
    discount: parseFloat(String(o.discount)), couponCode: o.couponCode ?? null, items: o.items,
    shippingAddress: o.shippingAddress ?? null, trackingNumber: o.trackingNumber ?? null,
    paymentStatus: o.paymentStatus, createdAt: o.createdAt.toISOString(), updatedAt: o.updatedAt.toISOString(),
  })));
});

router.get("/sellers/me/dashboard", requireSeller, async (req, res): Promise<void> => {
  const [seller] = await db.select().from(sellersTable).where(eq(sellersTable.userId, req.user!.id));
  const sellerId = seller?.id;
  const [productCount] = sellerId ? await db.select({ total: count() }).from(productsTable).where(eq(productsTable.sellerId, sellerId)) : [{ total: 0 }];
  const allOrders = await db.select().from(ordersTable).orderBy(desc(ordersTable.createdAt)).limit(100);
  const pendingOrders = allOrders.filter(o => o.status === "pending").length;
  const recentOrders = allOrders.slice(0, 5).map(o => ({
    id: o.id, userId: o.userId, status: o.status, total: parseFloat(String(o.total)),
    discount: parseFloat(String(o.discount)), couponCode: o.couponCode ?? null, items: o.items,
    shippingAddress: o.shippingAddress ?? null, trackingNumber: o.trackingNumber ?? null,
    paymentStatus: o.paymentStatus, createdAt: o.createdAt.toISOString(), updatedAt: o.updatedAt.toISOString(),
  }));
  const totalEarnings = allOrders.reduce((sum, o) => sum + parseFloat(String(o.total)), 0);
  res.json({ totalProducts: Number(productCount?.total ?? 0), totalOrders: allOrders.length, totalEarnings, pendingOrders, recentOrders });
});

export default router;
