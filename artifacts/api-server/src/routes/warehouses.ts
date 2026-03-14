import { Router } from "express";
import { db, warehousesTable, locationsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth.js";
import { CreateWarehouseBody, CreateLocationBody, GetLocationsQueryParams } from "@workspace/api-zod";

const router = Router();
router.use(requireAuth);

async function getWarehouseWithLocations(id: number) {
  const [warehouse] = await db.select().from(warehousesTable).where(eq(warehousesTable.id, id));
  if (!warehouse) return null;
  const locations = await db.select().from(locationsTable).where(eq(locationsTable.warehouseId, id));
  return {
    ...warehouse,
    createdAt: warehouse.createdAt.toISOString(),
    locations: locations.map(l => ({ id: l.id, name: l.name, description: l.description, warehouseId: l.warehouseId })),
  };
}

router.get("/", async (_req, res) => {
  try {
    const warehouses = await db.select().from(warehousesTable).orderBy(warehousesTable.name);
    const result = await Promise.all(warehouses.map(async (w) => {
      const locations = await db.select().from(locationsTable).where(eq(locationsTable.warehouseId, w.id));
      return {
        ...w,
        createdAt: w.createdAt.toISOString(),
        locations: locations.map(l => ({ id: l.id, name: l.name, description: l.description })),
      };
    }));
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const body = CreateWarehouseBody.parse(req.body);
    const [warehouse] = await db.insert(warehousesTable).values(body).returning();

    const racks: { name: string; description?: string }[] = Array.isArray(req.body.locations) ? req.body.locations : [];
    if (racks.length > 0) {
      await db.insert(locationsTable).values(
        racks
          .filter(r => r.name && r.name.trim())
          .map(r => ({
            warehouseId: warehouse.id,
            name: r.name.trim(),
            description: r.description?.trim() || null,
          }))
      );
    }

    const result = await getWarehouseWithLocations(warehouse.id);
    res.status(201).json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const result = await getWarehouseWithLocations(id);
    if (!result) { res.status(404).json({ error: "Warehouse not found" }); return; }
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const body = CreateWarehouseBody.parse(req.body);
    const [warehouse] = await db.update(warehousesTable).set(body).where(eq(warehousesTable.id, id)).returning();
    if (!warehouse) { res.status(404).json({ error: "Warehouse not found" }); return; }
    const result = await getWarehouseWithLocations(id);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(warehousesTable).where(eq(warehousesTable.id, id));
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
