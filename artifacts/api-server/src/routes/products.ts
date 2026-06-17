import { Router, type IRouter } from "express";
import { db, productsTable, categoriesTable, sellersTable, usersTable, reviewsTable } from "@workspace/db";
import { eq, ilike, gte, lte, and, ne, desc, avg, count, sql } from "drizzle-orm";
import { requireAuth, requireAdmin, requireSeller, optionalAuth } from "../middlewares/auth";

const router: IRouter = Router();

// ─── Slug utilities ───────────────────────────────────────────────────────────

function generateBaseSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")      // remove special chars except hyphen
    .replace(/[\s_]+/g, "-")        // spaces/underscores → hyphen
    .replace(/-+/g, "-")            // collapse multiple hyphens
    .replace(/^-+|-+$/g, "")        // strip leading/trailing hyphens
    .substring(0, 80);              // max 80 chars
}

async function generateUniqueSlug(name: string, excludeId?: number): Promise<string> {
  const base = generateBaseSlug(name) || "product";
  let candidate = base;
  let counter = 2;

  while (true) {
    const existing = await db
      .select({ id: productsTable.id })
      .from(productsTable)
      .where(eq(productsTable.slug, candidate))
      .limit(1);

    const conflict = existing[0];
    if (!conflict || (excludeId && conflict.id === excludeId)) {
      return candidate;
    }
    candidate = `${base}-${counter++}`;
  }
}

// ─── Format helper ────────────────────────────────────────────────────────────

function formatProduct(
  p: typeof productsTable.$inferSelect,
  extra?: { categoryName?: string; sellerName?: string; rating?: number; reviewCount?: number }
) {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug ?? null,
    description: p.description ?? null,
    price: parseFloat(p.price as unknown as string),
    originalPrice: p.originalPrice ? parseFloat(p.originalPrice as unknown as string) : null,
    discount: p.discount ? parseFloat(p.discount as unknown as string) : null,
    stock: p.stock,
    images: p.images ?? [],
    categoryId: p.categoryId,
    categoryName: extra?.categoryName ?? null,
    sellerId: p.sellerId ?? null,
    sellerName: extra?.sellerName ?? null,
    rating: extra?.rating ?? null,
    reviewCount: extra?.reviewCount ?? null,
    isFeatured: p.isFeatured,
    createdAt: p.createdAt.toISOString(),
  };
}

// ─── Helper: enrich a product with rating + seller ───────────────────────────

async function enrichProduct(product: typeof productsTable.$inferSelect) {
  const [cat] = await db.select().from(categoriesTable).where(eq(categoriesTable.id, product.categoryId));
  let sellerName: string | undefined;
  if (product.sellerId) {
    const [seller] = await db
      .select({ name: usersTable.name })
      .from(sellersTable)
      .innerJoin(usersTable, eq(sellersTable.userId, usersTable.id))
      .where(eq(sellersTable.id, product.sellerId));
    sellerName = seller?.name;
  }
  const [ratingData] = await db
    .select({ avg: avg(reviewsTable.rating), cnt: count() })
    .from(reviewsTable)
    .where(eq(reviewsTable.productId, product.id));
  return formatProduct(product, {
    categoryName: cat?.name,
    sellerName,
    rating: ratingData?.avg ? parseFloat(String(ratingData.avg)) : undefined,
    reviewCount: Number(ratingData?.cnt ?? 0),
  });
}

// ─── Routes ──────────────────────────────────────────────────────────────────

router.get("/products/featured", async (_req, res): Promise<void> => {
  const products = await db
    .select()
    .from(productsTable)
    .where(and(eq(productsTable.isFeatured, true), eq(productsTable.isActive, true)))
    .limit(12);
  const cats = await db.select().from(categoriesTable);
  const catMap = Object.fromEntries(cats.map(c => [c.id, c.name]));
  res.json(products.map(p => formatProduct(p, { categoryName: catMap[p.categoryId] })));
});

router.get("/products", optionalAuth, async (req, res): Promise<void> => {
  const { search, categoryId, minPrice, maxPrice, page = "1", limit = "20", sort } = req.query as Record<string, string>;
  const pageNum = parseInt(page, 10) || 1;
  const limitNum = Math.min(parseInt(limit, 10) || 20, 100);
  const offset = (pageNum - 1) * limitNum;

  const conditions = [eq(productsTable.isActive, true)];
  if (search) conditions.push(ilike(productsTable.name, `%${search}%`));
  if (categoryId) conditions.push(eq(productsTable.categoryId, parseInt(categoryId, 10)));
  if (minPrice) conditions.push(gte(productsTable.price, minPrice));
  if (maxPrice) conditions.push(lte(productsTable.price, maxPrice));

  const whereClause = and(...conditions);
  const [{ total }] = await db.select({ total: count() }).from(productsTable).where(whereClause);
  const orderCol =
    sort === "price_asc" ? productsTable.price :
    sort === "price_desc" ? desc(productsTable.price) :
    desc(productsTable.createdAt);

  const products = await db
    .select()
    .from(productsTable)
    .where(whereClause)
    .orderBy(orderCol as any)
    .limit(limitNum)
    .offset(offset);
  const cats = await db.select().from(categoriesTable);
  const catMap = Object.fromEntries(cats.map(c => [c.id, c.name]));

  res.json({
    products: products.map(p => formatProduct(p, { categoryName: catMap[p.categoryId] })),
    total: Number(total),
    page: pageNum,
    totalPages: Math.ceil(Number(total) / limitNum),
  });
});

router.post("/products", requireSeller, async (req, res): Promise<void> => {
  const { name, description, price, originalPrice, discount, stock, images, categoryId, isFeatured } = req.body;
  if (!name || !price || !categoryId) {
    res.status(400).json({ error: "name, price, and categoryId are required" });
    return;
  }

  let sellerId: number | null = null;
  if (req.user!.role === "seller") {
    const [seller] = await db.select().from(sellersTable).where(eq(sellersTable.userId, req.user!.id));
    if (seller) sellerId = seller.id;
  }

  const slug = await generateUniqueSlug(name);

  const [product] = await db
    .insert(productsTable)
    .values({
      name,
      slug,
      description: description ?? null,
      price: String(price),
      originalPrice: originalPrice ? String(originalPrice) : null,
      discount: discount ? String(discount) : null,
      stock: stock ?? 0,
      images: images ?? [],
      categoryId: parseInt(String(categoryId), 10),
      sellerId,
      isFeatured: isFeatured ?? false,
    } as any)
    .returning();

  res.status(201).json(formatProduct(product));
});

// GET by slug — must come before /:id to avoid "slug" being parsed as an id
router.get("/products/slug/:slug", optionalAuth, async (req, res): Promise<void> => {
  const slug = String(req.params["slug"] ?? "");
  const [product] = await db
    .select()
    .from(productsTable)
    .where(and(eq(productsTable.slug, slug), eq(productsTable.isActive, true)));
  if (!product) { res.status(404).json({ error: "Product not found" }); return; }
  res.json(await enrichProduct(product));
});

router.get("/products/:id", optionalAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, id));
  if (!product) { res.status(404).json({ error: "Product not found" }); return; }
  res.json(await enrichProduct(product));
});

router.patch("/products/:id", requireSeller, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const { name, description, price, originalPrice, discount, stock, images, categoryId, isFeatured } = req.body;

  const updates: Record<string, unknown> = {};
  if (name !== undefined) {
    updates.name = name;
    // Regenerate slug when name changes
    updates.slug = await generateUniqueSlug(name, id);
  }
  if (description !== undefined) updates.description = description;
  if (price !== undefined) updates.price = String(price);
  if (originalPrice !== undefined) updates.originalPrice = originalPrice ? String(originalPrice) : null;
  if (discount !== undefined) updates.discount = discount ? String(discount) : null;
  if (stock !== undefined) updates.stock = stock;
  if (images !== undefined) updates.images = images;
  if (categoryId !== undefined) updates.categoryId = parseInt(String(categoryId), 10);
  if (isFeatured !== undefined) updates.isFeatured = isFeatured;

  const [updated] = await db
    .update(productsTable)
    .set(updates as any)
    .where(eq(productsTable.id, id))
    .returning();
  if (!updated) { res.status(404).json({ error: "Product not found" }); return; }
  res.json(formatProduct(updated));
});

router.delete("/products/:id", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.update(productsTable).set({ isActive: false }).where(eq(productsTable.id, id));
  res.sendStatus(204);
});

router.get("/products/:id/related", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, id));
  if (!product) { res.json([]); return; }

  const related = await db
    .select()
    .from(productsTable)
    .where(and(eq(productsTable.categoryId, product.categoryId), ne(productsTable.id, id), eq(productsTable.isActive, true)))
    .limit(8);
  res.json(related.map(p => formatProduct(p)));
});

// Backfill slugs for existing products that don't have one yet
router.post("/products/backfill-slugs", requireAdmin, async (_req, res): Promise<void> => {
  const products = await db
    .select({ id: productsTable.id, name: productsTable.name, slug: productsTable.slug })
    .from(productsTable)
    .where(sql`${productsTable.slug} IS NULL`);

  let count2 = 0;
  for (const p of products) {
    const slug = await generateUniqueSlug(p.name, p.id);
    await db.update(productsTable).set({ slug } as any).where(eq(productsTable.id, p.id));
    count2++;
  }
  res.json({ backfilled: count2 });
});

export default router;
