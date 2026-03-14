import { Router } from "express";
import { db, receiptsTable, receiptLinesTable, stockMovementsTable, productsTable, suppliersTable, warehousesTable, locationsTable } from "@workspace/db";
import { eq, and, inArray } from "drizzle-orm";
import { requireAuth } from "../lib/auth.js";
import { CreateReceiptBody, GetReceiptsQueryParams, UpdateReceiptStatusBody } from "@workspace/api-zod";

const router = Router();
router.use(requireAuth);

async function formatReceipt(receipt: any, lines: any[]) {
  return {
    id: receipt.id,
    referenceDocument: receipt.referenceDocument,
    status: receipt.status,
    supplierId: receipt.supplierId,
    supplierName: receipt.supplierName ?? null,
    warehouseId: receipt.warehouseId,
    warehouseName: receipt.warehouseName ?? null,
    createdAt: receipt.createdAt instanceof Date ? receipt.createdAt.toISOString() : receipt.createdAt,
    lines: lines.map(l => ({
      productId: l.productId,
      productName: l.productName ?? null,
      productSku: l.productSku ?? null,
      quantity: parseFloat(l.quantity),
      locationId: l.locationId ?? null,
      locationName: l.locationName ?? null,
    })),
  };
}

async function getReceiptWithLines(id: number) {
  const [receipt] = await db
    .select({
      id: receiptsTable.id,
      referenceDocument: receiptsTable.referenceDocument,
      status: receiptsTable.status,
      supplierId: receiptsTable.supplierId,
      supplierName: suppliersTable.name,
      warehouseId: receiptsTable.warehouseId,
      warehouseName: warehousesTable.name,
      createdAt: receiptsTable.createdAt,
    })
    .from(receiptsTable)
    .leftJoin(suppliersTable, eq(receiptsTable.supplierId, suppliersTable.id))
    .leftJoin(warehousesTable, eq(receiptsTable.warehouseId, warehousesTable.id))
    .where(eq(receiptsTable.id, id));

  if (!receipt) return null;

  const lines = await db
    .select({
      productId: receiptLinesTable.productId,
      productName: productsTable.name,
      productSku: productsTable.sku,
      quantity: receiptLinesTable.quantity,
      locationId: receiptLinesTable.locationId,
      locationName: locationsTable.name,
    })
    .from(receiptLinesTable)
    .leftJoin(productsTable, eq(receiptLinesTable.productId, productsTable.id))
    .leftJoin(locationsTable, eq(receiptLinesTable.locationId, locationsTable.id))
    .where(eq(receiptLinesTable.receiptId, id));

  return formatReceipt(receipt, lines);
}

router.get("/", async (req, res) => {
  try {
    const query = GetReceiptsQueryParams.parse(req.query);
    const rows = await db
      .select({
        id: receiptsTable.id,
        referenceDocument: receiptsTable.referenceDocument,
        status: receiptsTable.status,
        supplierId: receiptsTable.supplierId,
        supplierName: suppliersTable.name,
        warehouseId: receiptsTable.warehouseId,
        warehouseName: warehousesTable.name,
        createdAt: receiptsTable.createdAt,
      })
      .from(receiptsTable)
      .leftJoin(suppliersTable, eq(receiptsTable.supplierId, suppliersTable.id))
      .leftJoin(warehousesTable, eq(receiptsTable.warehouseId, warehousesTable.id))
      .orderBy(receiptsTable.createdAt);

    let filtered = rows;
    if (query.status) filtered = filtered.filter(r => r.status === query.status);
    if (query.warehouseId) filtered = filtered.filter(r => r.warehouseId === Number(query.warehouseId));

    const result = await Promise.all(filtered.map(async (r) => {
      const lines = await db
        .select({ productId: receiptLinesTable.productId, productName: productsTable.name, productSku: productsTable.sku, quantity: receiptLinesTable.quantity, locationId: receiptLinesTable.locationId, locationName: locationsTable.name })
        .from(receiptLinesTable)
        .leftJoin(productsTable, eq(receiptLinesTable.productId, productsTable.id))
        .leftJoin(locationsTable, eq(receiptLinesTable.locationId, locationsTable.id))
        .where(eq(receiptLinesTable.receiptId, r.id));
      return formatReceipt(r, lines);
    }));

    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const body = CreateReceiptBody.parse(req.body);
    const [receipt] = await db.insert(receiptsTable).values({
      supplierId: body.supplierId ?? null,
      warehouseId: body.warehouseId,
      referenceDocument: body.referenceDocument ?? null,
      status: "draft",
    }).returning();

    if (body.lines?.length) {
      await db.insert(receiptLinesTable).values(
        body.lines.map(l => ({
          receiptId: receipt.id,
          productId: l.productId,
          quantity: String(l.quantity),
          locationId: l.locationId ?? null,
        }))
      );
    }

    const formatted = await getReceiptWithLines(receipt.id);
    res.status(201).json(formatted);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const receipt = await getReceiptWithLines(id);
    if (!receipt) { res.status(404).json({ error: "Receipt not found" }); return; }
    res.json(receipt);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/:id/validate", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [receipt] = await db.select().from(receiptsTable).where(eq(receiptsTable.id, id));
    if (!receipt) { res.status(404).json({ error: "Receipt not found" }); return; }
    if (receipt.status === "done") { res.status(400).json({ error: "Already validated" }); return; }
    if (receipt.status === "canceled") { res.status(400).json({ error: "Cannot validate canceled receipt" }); return; }

    const lines = await db.select().from(receiptLinesTable).where(eq(receiptLinesTable.receiptId, id));

    // Get warehouse default location or use provided location
    for (const line of lines) {
      let toLocationId = line.locationId;
      if (!toLocationId) {
        // Try to find first location in warehouse
        const [loc] = await db.select().from(locationsTable).where(eq(locationsTable.warehouseId, receipt.warehouseId)).limit(1);
        toLocationId = loc?.id ?? null;
      }
      await db.insert(stockMovementsTable).values({
        productId: line.productId,
        quantity: line.quantity,
        fromLocationId: null,
        toLocationId,
        movementType: "RECEIPT",
        referenceDocument: receipt.referenceDocument ?? `REC-${id}`,
      });
    }

    await db.update(receiptsTable).set({ status: "done" }).where(eq(receiptsTable.id, id));
    const formatted = await getReceiptWithLines(id);
    res.json(formatted);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.patch("/:id/status", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const body = UpdateReceiptStatusBody.parse(req.body);
    const [receipt] = await db.update(receiptsTable).set({ status: body.status }).where(eq(receiptsTable.id, id)).returning();
    if (!receipt) { res.status(404).json({ error: "Receipt not found" }); return; }
    const formatted = await getReceiptWithLines(id);
    res.json(formatted);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
