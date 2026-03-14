import { Router } from "express";
import { db, transfersTable, transferLinesTable, stockMovementsTable, productsTable, locationsTable, warehousesTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { requireAuth } from "../lib/auth.js";
import { CreateTransferBody, GetTransfersQueryParams, UpdateTransferStatusBody } from "@workspace/api-zod";

const router = Router();
router.use(requireAuth);

async function getStockAtLocation(productId: number, locationId: number): Promise<number> {
  const result = await db.execute(sql`
    SELECT COALESCE(
      SUM(CASE WHEN to_location_id = ${locationId} THEN quantity::numeric ELSE 0 END) -
      SUM(CASE WHEN from_location_id = ${locationId} THEN quantity::numeric ELSE 0 END), 0
    ) as stock
    FROM stock_movements
    WHERE product_id = ${productId} AND (to_location_id = ${locationId} OR from_location_id = ${locationId})
  `);
  return parseFloat((result.rows[0] as any)?.stock ?? "0");
}

async function getTransferWithLines(id: number) {
  const [transfer] = await db
    .select({
      id: transfersTable.id,
      referenceDocument: transfersTable.referenceDocument,
      status: transfersTable.status,
      warehouseId: transfersTable.warehouseId,
      warehouseName: warehousesTable.name,
      notes: transfersTable.notes,
      createdAt: transfersTable.createdAt,
    })
    .from(transfersTable)
    .leftJoin(warehousesTable, eq(transfersTable.warehouseId, warehousesTable.id))
    .where(eq(transfersTable.id, id));

  if (!transfer) return null;

  const lines = await db.execute(sql`
    SELECT tl.product_id, p.name as product_name, p.sku as product_sku,
           tl.quantity, tl.from_location_id, fl.name as from_location_name,
           tl.to_location_id, tl_loc.name as to_location_name
    FROM transfer_lines tl
    LEFT JOIN products p ON tl.product_id = p.id
    LEFT JOIN locations fl ON tl.from_location_id = fl.id
    LEFT JOIN locations tl_loc ON tl.to_location_id = tl_loc.id
    WHERE tl.transfer_id = ${id}
  `);

  return {
    id: transfer.id,
    referenceDocument: transfer.referenceDocument,
    status: transfer.status,
    warehouseId: transfer.warehouseId ?? null,
    warehouseName: transfer.warehouseName ?? null,
    notes: transfer.notes ?? null,
    createdAt: transfer.createdAt instanceof Date ? transfer.createdAt.toISOString() : transfer.createdAt,
    lines: (lines.rows as any[]).map(l => ({
      productId: Number(l.product_id),
      productName: l.product_name ?? null,
      productSku: l.product_sku ?? null,
      quantity: parseFloat(l.quantity),
      fromLocationId: l.from_location_id ? Number(l.from_location_id) : null,
      fromLocationName: l.from_location_name ?? null,
      toLocationId: l.to_location_id ? Number(l.to_location_id) : null,
      toLocationName: l.to_location_name ?? null,
    })),
  };
}

router.get("/", async (req, res) => {
  try {
    const query = GetTransfersQueryParams.parse(req.query);
    const rows = await db
      .select({
        id: transfersTable.id,
        referenceDocument: transfersTable.referenceDocument,
        status: transfersTable.status,
        warehouseId: transfersTable.warehouseId,
        warehouseName: warehousesTable.name,
        notes: transfersTable.notes,
        createdAt: transfersTable.createdAt,
      })
      .from(transfersTable)
      .leftJoin(warehousesTable, eq(transfersTable.warehouseId, warehousesTable.id))
      .orderBy(transfersTable.createdAt);

    let filtered = rows;
    if (query.status) filtered = filtered.filter(r => r.status === query.status);

    const result = await Promise.all(filtered.map(async (r) => {
      const lines = await db.execute(sql`
        SELECT tl.product_id, p.name as product_name, p.sku as product_sku,
               tl.quantity, tl.from_location_id, fl.name as from_location_name,
               tl.to_location_id, tl_loc.name as to_location_name
        FROM transfer_lines tl
        LEFT JOIN products p ON tl.product_id = p.id
        LEFT JOIN locations fl ON tl.from_location_id = fl.id
        LEFT JOIN locations tl_loc ON tl.to_location_id = tl_loc.id
        WHERE tl.transfer_id = ${r.id}
      `);
      return {
        ...r,
        warehouseName: r.warehouseName ?? null,
        notes: r.notes ?? null,
        createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : r.createdAt,
        lines: (lines.rows as any[]).map(l => ({
          productId: Number(l.product_id),
          productName: l.product_name ?? null,
          productSku: l.product_sku ?? null,
          quantity: parseFloat(l.quantity),
          fromLocationId: l.from_location_id ? Number(l.from_location_id) : null,
          fromLocationName: l.from_location_name ?? null,
          toLocationId: l.to_location_id ? Number(l.to_location_id) : null,
          toLocationName: l.to_location_name ?? null,
        })),
      };
    }));

    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const body = CreateTransferBody.parse(req.body);
    const warehouseId = req.body.warehouseId ? Number(req.body.warehouseId) : null;
    const notes = req.body.notes ?? null;

    const [transfer] = await db.insert(transfersTable).values({
      referenceDocument: body.referenceDocument ?? null,
      warehouseId,
      notes,
      status: "draft",
    }).returning();

    if (body.lines?.length) {
      await db.insert(transferLinesTable).values(
        body.lines.map(l => ({
          transferId: transfer.id,
          productId: l.productId,
          quantity: String(l.quantity),
          fromLocationId: l.fromLocationId ?? null,
          toLocationId: l.toLocationId ?? null,
        }))
      );
    }

    const formatted = await getTransferWithLines(transfer.id);
    res.status(201).json(formatted);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const transfer = await getTransferWithLines(id);
    if (!transfer) { res.status(404).json({ error: "Transfer not found" }); return; }
    res.json(transfer);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/:id/validate", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [transfer] = await db.select().from(transfersTable).where(eq(transfersTable.id, id));
    if (!transfer) { res.status(404).json({ error: "Transfer not found" }); return; }
    if (transfer.status === "done") { res.status(400).json({ error: "Already validated" }); return; }
    if (transfer.status === "canceled") { res.status(400).json({ error: "Cannot validate canceled transfer" }); return; }

    const lines = await db.select().from(transferLinesTable).where(eq(transferLinesTable.transferId, id));

    for (const line of lines) {
      if (line.fromLocationId) {
        const stock = await getStockAtLocation(line.productId, line.fromLocationId);
        if (stock < parseFloat(line.quantity as string)) {
          res.status(400).json({ error: `Insufficient stock for product ${line.productId}. Available: ${stock}, Required: ${line.quantity}` });
          return;
        }
      }
    }

    for (const line of lines) {
      await db.insert(stockMovementsTable).values({
        productId: line.productId,
        quantity: line.quantity,
        fromLocationId: line.fromLocationId,
        toLocationId: line.toLocationId,
        movementType: "TRANSFER",
        referenceDocument: transfer.referenceDocument ?? `TRF-${id}`,
      });
    }

    await db.update(transfersTable).set({ status: "done" }).where(eq(transfersTable.id, id));
    const formatted = await getTransferWithLines(id);
    res.json(formatted);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.patch("/:id/status", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const body = UpdateTransferStatusBody.parse(req.body);
    const [transfer] = await db.update(transfersTable).set({ status: body.status }).where(eq(transfersTable.id, id)).returning();
    if (!transfer) { res.status(404).json({ error: "Transfer not found" }); return; }
    const formatted = await getTransferWithLines(id);
    res.json(formatted);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
