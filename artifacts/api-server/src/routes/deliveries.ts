import { Router } from "express";
import { db, deliveriesTable, deliveryLinesTable, stockMovementsTable, productsTable, customersTable, warehousesTable, locationsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { requireAuth } from "../lib/auth.js";
import { CreateDeliveryBody, GetDeliveriesQueryParams, UpdateDeliveryStatusBody } from "@workspace/api-zod";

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

const toWarehouseAlias = alias(warehousesTable, "to_warehouse");

async function getDeliveryWithLines(id: number) {
  const [delivery] = await db
    .select({
      id: deliveriesTable.id,
      referenceDocument: deliveriesTable.referenceDocument,
      status: deliveriesTable.status,
      customerId: deliveriesTable.customerId,
      customerName: customersTable.name,
      warehouseId: deliveriesTable.warehouseId,
      warehouseName: warehousesTable.name,
      toWarehouseId: deliveriesTable.toWarehouseId,
      toWarehouseName: toWarehouseAlias.name,
      scheduledDate: deliveriesTable.scheduledDate,
      createdAt: deliveriesTable.createdAt,
    })
    .from(deliveriesTable)
    .leftJoin(customersTable, eq(deliveriesTable.customerId, customersTable.id))
    .leftJoin(warehousesTable, eq(deliveriesTable.warehouseId, warehousesTable.id))
    .leftJoin(toWarehouseAlias, eq(deliveriesTable.toWarehouseId, toWarehouseAlias.id))
    .where(eq(deliveriesTable.id, id));

  if (!delivery) return null;

  const lines = await db
    .select({
      productId: deliveryLinesTable.productId,
      productName: productsTable.name,
      productSku: productsTable.sku,
      quantity: deliveryLinesTable.quantity,
      locationId: deliveryLinesTable.locationId,
      locationName: locationsTable.name,
    })
    .from(deliveryLinesTable)
    .leftJoin(productsTable, eq(deliveryLinesTable.productId, productsTable.id))
    .leftJoin(locationsTable, eq(deliveryLinesTable.locationId, locationsTable.id))
    .where(eq(deliveryLinesTable.deliveryId, id));

  return {
    id: delivery.id,
    referenceDocument: delivery.referenceDocument,
    status: delivery.status,
    customerId: delivery.customerId,
    customerName: delivery.customerName ?? null,
    warehouseId: delivery.warehouseId,
    warehouseName: delivery.warehouseName ?? null,
    toWarehouseId: delivery.toWarehouseId ?? null,
    toWarehouseName: delivery.toWarehouseName ?? null,
    scheduledDate: delivery.scheduledDate ?? null,
    createdAt: delivery.createdAt instanceof Date ? delivery.createdAt.toISOString() : delivery.createdAt,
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
    const query = GetDeliveriesQueryParams.parse(req.query);
    const rows = await db
      .select({
        id: deliveriesTable.id,
        referenceDocument: deliveriesTable.referenceDocument,
        status: deliveriesTable.status,
        customerId: deliveriesTable.customerId,
        customerName: customersTable.name,
        warehouseId: deliveriesTable.warehouseId,
        warehouseName: warehousesTable.name,
        toWarehouseId: deliveriesTable.toWarehouseId,
        toWarehouseName: toWarehouseAlias.name,
        scheduledDate: deliveriesTable.scheduledDate,
        createdAt: deliveriesTable.createdAt,
      })
      .from(deliveriesTable)
      .leftJoin(customersTable, eq(deliveriesTable.customerId, customersTable.id))
      .leftJoin(warehousesTable, eq(deliveriesTable.warehouseId, warehousesTable.id))
      .leftJoin(toWarehouseAlias, eq(deliveriesTable.toWarehouseId, toWarehouseAlias.id))
      .orderBy(deliveriesTable.createdAt);

    let filtered = rows;
    if (query.status) filtered = filtered.filter(r => r.status === query.status);
    if (query.warehouseId) filtered = filtered.filter(r => r.warehouseId === Number(query.warehouseId));

    const result = await Promise.all(filtered.map(async (r) => {
      const lines = await db
        .select({ productId: deliveryLinesTable.productId, productName: productsTable.name, productSku: productsTable.sku, quantity: deliveryLinesTable.quantity, locationId: deliveryLinesTable.locationId, locationName: locationsTable.name })
        .from(deliveryLinesTable)
        .leftJoin(productsTable, eq(deliveryLinesTable.productId, productsTable.id))
        .leftJoin(locationsTable, eq(deliveryLinesTable.locationId, locationsTable.id))
        .where(eq(deliveryLinesTable.deliveryId, r.id));
      return {
        ...r,
        toWarehouseName: r.toWarehouseName ?? null,
        scheduledDate: r.scheduledDate ?? null,
        createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : r.createdAt,
        lines: lines.map(l => ({ productId: l.productId, productName: l.productName, productSku: l.productSku, quantity: parseFloat(l.quantity as string), locationId: l.locationId, locationName: l.locationName })),
      };
    }));
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const body = CreateDeliveryBody.parse(req.body);
    const toWarehouseId = req.body.toWarehouseId ? Number(req.body.toWarehouseId) : null;
    const scheduledDate = req.body.scheduledDate ?? null;

    const [delivery] = await db.insert(deliveriesTable).values({
      customerId: body.customerId ?? null,
      warehouseId: body.warehouseId ?? null,
      toWarehouseId,
      scheduledDate,
      referenceDocument: body.referenceDocument ?? null,
      status: "draft",
    }).returning();

    if (body.lines?.length) {
      await db.insert(deliveryLinesTable).values(
        body.lines.map(l => ({
          deliveryId: delivery.id,
          productId: l.productId,
          quantity: String(l.quantity),
          locationId: l.locationId ?? null,
        }))
      );
    }

    const formatted = await getDeliveryWithLines(delivery.id);
    res.status(201).json(formatted);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const delivery = await getDeliveryWithLines(id);
    if (!delivery) { res.status(404).json({ error: "Delivery not found" }); return; }
    res.json(delivery);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/:id/validate", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [delivery] = await db.select().from(deliveriesTable).where(eq(deliveriesTable.id, id));
    if (!delivery) { res.status(404).json({ error: "Delivery not found" }); return; }
    if (delivery.status === "done") { res.status(400).json({ error: "Already validated" }); return; }
    if (delivery.status === "canceled") { res.status(400).json({ error: "Cannot validate canceled delivery" }); return; }

    const lines = await db.select().from(deliveryLinesTable).where(eq(deliveryLinesTable.deliveryId, id));

    for (const line of lines) {
      if (line.locationId) {
        const stock = await getStockAtLocation(line.productId, line.locationId);
        if (stock < parseFloat(line.quantity as string)) {
          res.status(400).json({ error: `Insufficient stock for product ${line.productId} at location ${line.locationId}. Available: ${stock}, Required: ${line.quantity}` });
          return;
        }
      }
    }

    for (const line of lines) {
      await db.insert(stockMovementsTable).values({
        productId: line.productId,
        quantity: String(-Math.abs(parseFloat(line.quantity as string))),
        fromLocationId: line.locationId,
        toLocationId: null,
        movementType: "DELIVERY",
        referenceDocument: delivery.referenceDocument ?? `DEL-${id}`,
      });
    }

    await db.update(deliveriesTable).set({ status: "done" }).where(eq(deliveriesTable.id, id));
    const formatted = await getDeliveryWithLines(id);
    res.json(formatted);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.patch("/:id/status", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const body = UpdateDeliveryStatusBody.parse(req.body);
    const [delivery] = await db.update(deliveriesTable).set({ status: body.status }).where(eq(deliveriesTable.id, id)).returning();
    if (!delivery) { res.status(404).json({ error: "Delivery not found" }); return; }
    const formatted = await getDeliveryWithLines(id);
    res.json(formatted);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
