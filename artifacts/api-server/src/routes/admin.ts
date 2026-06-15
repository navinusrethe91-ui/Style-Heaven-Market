import { Router, type IRouter } from "express";
import { db, usersTable, sellersTable, productsTable, ordersTable, categoriesTable } from "@workspace/db";
import { eq, count, sum, desc, gte } from "drizzle-orm";
import { requireAdmin } from "../middlewares/auth";

const router: IRouter = Router();

router.get("/admin/dashboard", requireAdmin, async (_req, res): Promise<void> => {
  const [totalCustomers] = await db.select({ total: count() }).from(usersTable).where(eq(usersTable.role, "customer"));
  const [totalSellers] = await db.select({ total: count() }).from(usersTable).where(eq(usersTable.role, "seller"));
  const [totalProducts] = await db.select({ total: count() }).from(productsTable).where(eq(productsTable.isActive, true));
  const allOrders = await db.select().from(ordersTable).orderBy(desc(ordersTable.createdAt));
  const totalRevenue = allOrders.reduce((s, o) => s + parseFloat(String(o.total)), 0);
  const pendingOrders = allOrders.filter(o => o.status === "pending").length;
  const recentOrders = allOrders.slice(0, 5).map(o => ({
    id: o.id, userId: o.userId, status: o.status, total: parseFloat(String(o.total)),
    discount: parseFloat(String(o.discount)), couponCode: o.couponCode ?? null, items: o.items,
    shippingAddress: o.shippingAddress ?? null, trackingNumber: o.trackingNumber ?? null,
    paymentStatus: o.paymentStatus, createdAt: o.createdAt.toISOString(), updatedAt: o.updatedAt.toISOString(),
  }));
  const cats = await db.select().from(categoriesTable).limit(5);
  const topCategories = cats.map(c => ({ id: c.id, name: c.name, imageUrl: c.imageUrl ?? null, productCount: null }));
  res.json({
    totalSales: allOrders.length,
    totalRevenue,
    totalOrders: allOrders.length,
    totalCustomers: Number(totalCustomers?.total ?? 0),
    totalSellers: Number(totalSellers?.total ?? 0),
    totalProducts: Number(totalProducts?.total ?? 0),
    pendingOrders,
    recentOrders,
    topCategories,
  });
});

router.get("/admin/users", requireAdmin, async (_req, res): Promise<void> => {
  const users = await db.select().from(usersTable).where(eq(usersTable.role, "customer")).orderBy(desc(usersTable.createdAt));
  res.json(users.map(u => ({ id: u.id, name: u.name, email: u.email, role: u.role, phone: u.phone ?? null, avatarUrl: u.avatarUrl ?? null, createdAt: u.createdAt.toISOString() })));
});

router.get("/admin/sellers", requireAdmin, async (_req, res): Promise<void> => {
  const sellers = await db.select({ seller: sellersTable, user: usersTable })
    .from(sellersTable).innerJoin(usersTable, eq(sellersTable.userId, usersTable.id))
    .orderBy(desc(sellersTable.createdAt));
  const counts = await db.select({ sellerId: productsTable.sellerId, total: count() }).from(productsTable).where(eq(productsTable.isActive, true)).groupBy(productsTable.sellerId);
  const countMap = Object.fromEntries(counts.map(c => [c.sellerId, Number(c.total)]));
  res.json(sellers.map(s => ({
    id: s.seller.id, name: s.user.name, shopName: s.seller.shopName,
    email: s.user.email, phone: s.seller.phone ?? null, description: s.seller.description ?? null,
    status: s.seller.status, totalProducts: countMap[s.seller.id] ?? 0, totalSales: null,
    createdAt: s.seller.createdAt.toISOString(),
  })));
});

router.patch("/admin/sellers/:id/status", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const { status } = req.body;
  const [updated] = await db.update(sellersTable).set({ status }).where(eq(sellersTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Seller not found" }); return; }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, updated.userId));
  res.json({ id: updated.id, name: user?.name ?? "", shopName: updated.shopName, email: user?.email ?? "", phone: updated.phone ?? null, description: updated.description ?? null, status: updated.status, totalProducts: 0, totalSales: null, createdAt: updated.createdAt.toISOString() });
});

router.get("/admin/orders", requireAdmin, async (_req, res): Promise<void> => {
  const orders = await db.select().from(ordersTable).orderBy(desc(ordersTable.createdAt));
  res.json(orders.map(o => ({
    id: o.id, userId: o.userId, status: o.status, total: parseFloat(String(o.total)),
    discount: parseFloat(String(o.discount)), couponCode: o.couponCode ?? null, items: o.items,
    shippingAddress: o.shippingAddress ?? null, trackingNumber: o.trackingNumber ?? null,
    paymentStatus: o.paymentStatus, createdAt: o.createdAt.toISOString(), updatedAt: o.updatedAt.toISOString(),
  })));
});

router.get("/admin/analytics/revenue", requireAdmin, async (_req, res): Promise<void> => {
  const orders = await db.select().from(ordersTable).orderBy(ordersTable.createdAt);
  const byDate: Record<string, { revenue: number; orders: number }> = {};
  for (const order of orders) {
    const date = order.createdAt.toISOString().split("T")[0];
    if (!byDate[date]) byDate[date] = { revenue: 0, orders: 0 };
    byDate[date].revenue += parseFloat(String(order.total));
    byDate[date].orders += 1;
  }
  // Fill last 30 days
  const result = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const date = d.toISOString().split("T")[0];
    result.push({ date, revenue: byDate[date]?.revenue ?? 0, orders: byDate[date]?.orders ?? 0 });
  }
  res.json(result);
});

router.get("/admin/analytics/top-products", requireAdmin, async (_req, res): Promise<void> => {
  const orders = await db.select().from(ordersTable);
  const productSales: Record<number, { name: string; totalSold: number; revenue: number; imageUrl: string | null }> = {};
  for (const order of orders) {
    const items = order.items as Array<{ productId: number; productName: string; productImage: string | null; quantity: number; price: number }>;
    for (const item of items) {
      if (!productSales[item.productId]) productSales[item.productId] = { name: item.productName, totalSold: 0, revenue: 0, imageUrl: item.productImage };
      productSales[item.productId].totalSold += item.quantity;
      productSales[item.productId].revenue += item.price * item.quantity;
    }
  }
  const top = Object.entries(productSales)
    .map(([id, data]) => ({ productId: parseInt(id, 10), ...data }))
    .sort((a, b) => b.totalSold - a.totalSold)
    .slice(0, 10);
  res.json(top);
});

export default router;
