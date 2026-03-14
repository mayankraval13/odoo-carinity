import { Router } from "express";
import { db, adjustmentsTable, adjustmentLinesTable, stockMovementsTable, productsTable, locationsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth.js";
import { CreateAdjustmentBody, GetAdjustmentsQueryParams } from "@workspace/api-zod";

const router = Router();
router.use(requireAuth);

async function getAdjustmentWithLines(id: number) {
  const [adjustment] = await db.select().from(adjustmentsTable).where(eq(adjustmentsTable.id, id));
  if (!adjustment) return null;

  const lines = await db
    .select({
      productId: adjustmentLinesTable.productId,
      productName: productsTable.name,
      productSku: productsTable.sku,
      quantity: adjustmentLinesTable.quantity,
      locationId: adjustmentLinesTable.locationId,
      locationName: locationsTable.name,
    })
    .from(adjustmentLinesTable)
    .leftJoin(productsTable, eq(adjustmentLinesTable.productId, productsTable.id))
    .leftJoin(locationsTable, eq(adjustmentLinesTable.locationId, locationsTable.id))
    .where(eq(adjustmentLinesTable.adjustmentId, id));

  return {
    id: adjustment.id,
    referenceDocument: adjustment.referenceDocument,
    status: adjustment.status,
    notes: adjustment.notes,
    createdAt: adjustment.createdAt instanceof Date ? adjustment.createdAt.toISOString() : adjustment.createdAt,
    lines: lines.map(l => ({
      productId: l.productId,
      productName: l.productName ?? null,
      productSku: l.productSku ?? null,
      quantity: parseFloat(l.quantity as string),
      locationId: l.locationId ?? null,
      locationName: l.locationName ?? null,
    })),
  };
}

router.get("/", async (req, res) => {
  try {
    const query = GetAdjustmentsQueryParams.parse(req.query);
    let adjustments = await db.select().from(adjustmentsTable).orderBy(adjustmentsTable.createdAt);
    if (query.status) adjustments = adjustments.filter(a => a.status === query.status);
    const result = await Promise.all(adjustments.map(a => getAdjustmentWithLines(a.id)));
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const body = CreateAdjustmentBody.parse(req.body);
    const [adjustment] = await db.insert(adjustmentsTable).values({
      referenceDocument: body.referenceDocument ?? null,
      notes: body.notes ?? null,
      status: "draft",
    }).returning();

    if (body.lines?.length) {
      await db.insert(adjustmentLinesTable).values(
        body.lines.map(l => ({
          adjustmentId: adjustment.id,
          productId: l.productId,
          quantity: String(l.quantity),
          locationId: l.locationId ?? null,
        }))
      );
    }

    const formatted = await getAdjustmentWithLines(adjustment.id);
    res.status(201).json(formatted);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const adjustment = await getAdjustmentWithLines(id);
    if (!adjustment) { res.status(404).json({ error: "Adjustment not found" }); return; }
    res.json(adjustment);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/:id/validate", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [adjustment] = await db.select().from(adjustmentsTable).where(eq(adjustmentsTable.id, id));
    if (!adjustment) { res.status(404).json({ error: "Adjustment not found" }); return; }
    if (adjustment.status === "done") { res.status(400).json({ error: "Already validated" }); return; }
    if (adjustment.status === "canceled") { res.status(400).json({ error: "Cannot validate canceled adjustment" }); return; }

    const lines = await db.select().from(adjustmentLinesTable).where(eq(adjustmentLinesTable.adjustmentId, id));

    for (const line of lines) {
      const qty = parseFloat(line.quantity as string);
      await db.insert(stockMovementsTable).values({
        productId: line.productId,
        quantity: String(qty),
        fromLocationId: qty < 0 ? line.locationId : null,
        toLocationId: qty >= 0 ? line.locationId : null,
        movementType: "ADJUSTMENT",
        referenceDocument: adjustment.referenceDocument ?? `ADJ-${id}`,
      });
    }

    await db.update(adjustmentsTable).set({ status: "done" }).where(eq(adjustmentsTable.id, id));
    const formatted = await getAdjustmentWithLines(id);
    res.json(formatted);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
