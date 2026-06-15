import { Router, type IRouter } from "express";
import { db, bannersTable } from "@workspace/db";
import { eq, asc } from "drizzle-orm";
import { requireAdmin } from "../middlewares/auth";

const router: IRouter = Router();

function fmt(b: typeof bannersTable.$inferSelect) {
  return { id: b.id, title: b.title, subtitle: b.subtitle ?? null, imageUrl: b.imageUrl, linkUrl: b.linkUrl ?? null, isActive: b.isActive, sortOrder: b.sortOrder };
}

router.get("/banners", async (_req, res): Promise<void> => {
  const banners = await db.select().from(bannersTable).where(eq(bannersTable.isActive, true)).orderBy(asc(bannersTable.sortOrder));
  res.json(banners.map(fmt));
});

router.post("/banners", requireAdmin, async (req, res): Promise<void> => {
  const { title, subtitle, imageUrl, linkUrl, isActive, sortOrder } = req.body;
  if (!title || !imageUrl) { res.status(400).json({ error: "title and imageUrl required" }); return; }
  const [b] = await db.insert(bannersTable).values({ title, subtitle: subtitle ?? null, imageUrl, linkUrl: linkUrl ?? null, isActive: isActive !== false, sortOrder: sortOrder ?? 0 }).returning();
  res.status(201).json(fmt(b));
});

router.patch("/banners/:id", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const { title, subtitle, imageUrl, linkUrl, isActive, sortOrder } = req.body;
  const u: Record<string, unknown> = {};
  if (title !== undefined) u.title = title;
  if (subtitle !== undefined) u.subtitle = subtitle;
  if (imageUrl !== undefined) u.imageUrl = imageUrl;
  if (linkUrl !== undefined) u.linkUrl = linkUrl;
  if (isActive !== undefined) u.isActive = isActive;
  if (sortOrder !== undefined) u.sortOrder = sortOrder;
  const [updated] = await db.update(bannersTable).set(u).where(eq(bannersTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Banner not found" }); return; }
  res.json(fmt(updated));
});

router.delete("/banners/:id", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.delete(bannersTable).where(eq(bannersTable.id, id));
  res.sendStatus(204);
});

export default router;
