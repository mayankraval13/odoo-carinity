import { Router } from "express";
import { db, productsTable } from "@workspace/db";
import { eq, ilike, or } from "drizzle-orm";
import { requireAuth } from "../lib/auth.js";
import { getStockByLocation } from "../lib/inventory.js";
import { CreateProductBody, GetProductsQueryParams } from "@workspace/api-zod";

const router = Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  try {
    const query = GetProductsQueryParams.parse(req.query);
    let products = await db.select().from(productsTable).orderBy(productsTable.name);
    if (query.search) {
      const s = `%${query.search}%`;
      products = products.filter(p =>
        p.name.toLowerCase().includes(query.search!.toLowerCase()) ||
        p.sku.toLowerCase().includes(query.search!.toLowerCase())
      );
    }
    if (query.category) {
      products = products.filter(p => p.category === query.category);
    }
    res.json(products.map(p => ({ ...p, createdAt: p.createdAt.toISOString() })));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const body = CreateProductBody.parse(req.body);
    const [product] = await db.insert(productsTable).values(body).returning();
    res.status(201).json({ ...product, createdAt: product.createdAt.toISOString() });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [product] = await db.select().from(productsTable).where(eq(productsTable.id, id));
    if (!product) { res.status(404).json({ error: "Product not found" }); return; }
    res.json({ ...product, createdAt: product.createdAt.toISOString() });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const body = CreateProductBody.parse(req.body);
    const [product] = await db.update(productsTable).set(body).where(eq(productsTable.id, id)).returning();
    if (!product) { res.status(404).json({ error: "Product not found" }); return; }
    res.json({ ...product, createdAt: product.createdAt.toISOString() });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(productsTable).where(eq(productsTable.id, id));
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/:id/stock", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const stock = await getStockByLocation(id);
    res.json(stock);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
