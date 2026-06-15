import { Router, type IRouter } from "express";
import { db, reviewsTable, usersTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../middlewares/auth";

const router: IRouter = Router();

router.get("/products/:id/reviews", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const productId = parseInt(raw, 10);
  const reviews = await db.select({ review: reviewsTable, user: usersTable })
    .from(reviewsTable)
    .innerJoin(usersTable, eq(reviewsTable.userId, usersTable.id))
    .where(eq(reviewsTable.productId, productId))
    .orderBy(desc(reviewsTable.createdAt));
  res.json(reviews.map(r => ({
    id: r.review.id, productId: r.review.productId, userId: r.review.userId,
    userName: r.user.name, rating: r.review.rating, comment: r.review.comment ?? null,
    createdAt: r.review.createdAt.toISOString(),
  })));
});

router.post("/products/:id/reviews", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const productId = parseInt(raw, 10);
  const { rating, comment } = req.body;
  if (!rating || rating < 1 || rating > 5) { res.status(400).json({ error: "rating must be 1-5" }); return; }
  const [review] = await db.insert(reviewsTable).values({ productId, userId: req.user!.id, rating: parseInt(String(rating), 10), comment: comment ?? null }).returning();
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.user!.id));
  res.status(201).json({ id: review.id, productId: review.productId, userId: review.userId, userName: user?.name ?? "", rating: review.rating, comment: review.comment ?? null, createdAt: review.createdAt.toISOString() });
});

router.delete("/reviews/:id", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.delete(reviewsTable).where(eq(reviewsTable.id, id));
  res.sendStatus(204);
});

export default router;
