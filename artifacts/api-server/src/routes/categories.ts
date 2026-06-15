import { Router, type IRouter } from "express";
import { db, categoriesTable, productsTable } from "@workspace/db";
import { eq, count } from "drizzle-orm";
import { requireAdmin } from "../middlewares/auth";

const router: IRouter = Router();

router.get("/categories", async (_req, res): Promise<void> => {
  const cats = await db.select().from(categoriesTable).orderBy(categoriesTable.name);
  const counts = await db.select({ categoryId: productsTable.categoryId, total: count() }).from(productsTable).where(eq(productsTable.isActive, true)).groupBy(productsTable.categoryId);
  const countMap = Object.fromEntries(counts.map(c => [c.categoryId, Number(c.total)]));
  res.json(cats.map(c => ({ id: c.id, name: c.name, imageUrl: c.imageUrl ?? null, productCount: countMap[c.id] ?? 0 })));
});

router.post("/categories", requireAdmin, async (req, res): Promise<void> => {
  const { name, imageUrl } = req.body;
  if (!name) { res.status(400).json({ error: "name is required" }); return; }
  const [cat] = await db.insert(categoriesTable).values({ name, imageUrl: imageUrl ?? null }).returning();
  res.status(201).json({ id: cat.id, name: cat.name, imageUrl: cat.imageUrl ?? null, productCount: 0 });
});

router.patch("/categories/:id", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const { name, imageUrl } = req.body;
  const updates: Record<string, unknown> = {};
  if (name !== undefined) updates.name = name;
  if (imageUrl !== undefined) updates.imageUrl = imageUrl;
  const [updated] = await db.update(categoriesTable).set(updates).where(eq(categoriesTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Category not found" }); return; }
  res.json({ id: updated.id, name: updated.name, imageUrl: updated.imageUrl ?? null, productCount: 0 });
});

router.delete("/categories/:id", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.delete(categoriesTable).where(eq(categoriesTable.id, id));
  res.sendStatus(204);
});

export default router;
