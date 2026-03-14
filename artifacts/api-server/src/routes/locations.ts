import { Router } from "express";
import { db, locationsTable, warehousesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth.js";
import { CreateLocationBody, GetLocationsQueryParams } from "@workspace/api-zod";

const router = Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  try {
    const query = GetLocationsQueryParams.parse(req.query);
    const rows = await db
      .select({
        id: locationsTable.id,
        name: locationsTable.name,
        warehouseId: locationsTable.warehouseId,
        description: locationsTable.description,
        warehouseName: warehousesTable.name,
      })
      .from(locationsTable)
      .leftJoin(warehousesTable, eq(locationsTable.warehouseId, warehousesTable.id))
      .orderBy(warehousesTable.name, locationsTable.name);
    const filtered = query.warehouseId
      ? rows.filter(r => r.warehouseId === Number(query.warehouseId))
      : rows;
    res.json(filtered);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const body = CreateLocationBody.parse(req.body);
    const [location] = await db.insert(locationsTable).values(body).returning();
    res.status(201).json(location);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const body = CreateLocationBody.parse(req.body);
    const [location] = await db.update(locationsTable).set(body).where(eq(locationsTable.id, id)).returning();
    if (!location) { res.status(404).json({ error: "Location not found" }); return; }
    res.json(location);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(locationsTable).where(eq(locationsTable.id, id));
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
