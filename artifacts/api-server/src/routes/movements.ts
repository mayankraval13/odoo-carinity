import { Router } from "express";
import { db, stockMovementsTable, productsTable, locationsTable, warehousesTable, receiptsTable, deliveriesTable, transfersTable, adjustmentsTable } from "@workspace/db";
import { eq, sql, and, gte, lte } from "drizzle-orm";
import { requireAuth } from "../lib/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/movements", async (req, res) => {
  try {
    const { productId, warehouseId, movementType, dateFrom, dateTo, limit = "50", offset = "0" } = req.query as Record<string, string>;

    let whereClause = sql`1=1`;
    if (productId) whereClause = sql`${whereClause} AND sm.product_id = ${parseInt(productId)}`;
    if (movementType) whereClause = sql`${whereClause} AND sm.movement_type = ${movementType}`;
    if (dateFrom) whereClause = sql`${whereClause} AND sm.created_at >= ${new Date(dateFrom)}`;
    if (dateTo) whereClause = sql`${whereClause} AND sm.created_at <= ${new Date(dateTo)}`;
    if (warehouseId) {
      whereClause = sql`${whereClause} AND (
        EXISTS (SELECT 1 FROM locations l WHERE l.id = sm.to_location_id AND l.warehouse_id = ${parseInt(warehouseId)})
        OR EXISTS (SELECT 1 FROM locations l WHERE l.id = sm.from_location_id AND l.warehouse_id = ${parseInt(warehouseId)})
      )`;
    }

    const totalResult = await db.execute(sql`
      SELECT COUNT(*) as count FROM stock_movements sm WHERE ${whereClause}
    `);
    const total = parseInt((totalResult.rows[0] as any).count);

    const movements = await db.execute(sql`
      SELECT 
        sm.id, sm.product_id, p.name as product_name, p.sku as product_sku,
        sm.quantity, sm.from_location_id, fl.name as from_location_name,
        sm.to_location_id, tl.name as to_location_name,
        sm.movement_type, sm.reference_document, sm.created_at
      FROM stock_movements sm
      LEFT JOIN products p ON sm.product_id = p.id
      LEFT JOIN locations fl ON sm.from_location_id = fl.id
      LEFT JOIN locations tl ON sm.to_location_id = tl.id
      WHERE ${whereClause}
      ORDER BY sm.created_at DESC
      LIMIT ${parseInt(limit)} OFFSET ${parseInt(offset)}
    `);

    res.json({
      movements: (movements.rows as any[]).map(m => ({
        id: Number(m.id),
        productId: Number(m.product_id),
        productName: m.product_name ?? null,
        productSku: m.product_sku ?? null,
        quantity: parseFloat(m.quantity),
        fromLocationId: m.from_location_id ? Number(m.from_location_id) : null,
        fromLocationName: m.from_location_name ?? null,
        toLocationId: m.to_location_id ? Number(m.to_location_id) : null,
        toLocationName: m.to_location_name ?? null,
        movementType: m.movement_type,
        referenceDocument: m.reference_document ?? null,
        createdAt: m.created_at instanceof Date ? m.created_at.toISOString() : m.created_at,
      })),
      total,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/inventory/product/:id", async (req, res) => {
  try {
    const productId = parseInt(req.params.id);
    const result = await db.execute(sql`
      SELECT 
        l.id as location_id,
        l.name as location_name,
        w.id as warehouse_id,
        w.name as warehouse_name,
        COALESCE(
          SUM(CASE WHEN sm.to_location_id = l.id AND sm.product_id = ${productId} THEN sm.quantity::numeric ELSE 0 END) -
          SUM(CASE WHEN sm.from_location_id = l.id AND sm.product_id = ${productId} THEN sm.quantity::numeric ELSE 0 END),
          0
        ) as quantity
      FROM locations l
      JOIN warehouses w ON l.warehouse_id = w.id
      LEFT JOIN stock_movements sm ON (sm.to_location_id = l.id OR sm.from_location_id = l.id) AND sm.product_id = ${productId}
      GROUP BY l.id, l.name, w.id, w.name
      HAVING COALESCE(
        SUM(CASE WHEN sm.to_location_id = l.id AND sm.product_id = ${productId} THEN sm.quantity::numeric ELSE 0 END) -
        SUM(CASE WHEN sm.from_location_id = l.id AND sm.product_id = ${productId} THEN sm.quantity::numeric ELSE 0 END),
        0
      ) != 0
      ORDER BY w.name, l.name
    `);

    res.json((result.rows as any[]).map(r => ({
      locationId: Number(r.location_id),
      locationName: r.location_name,
      warehouseId: Number(r.warehouse_id),
      warehouseName: r.warehouse_name,
      quantity: parseFloat(r.quantity),
    })));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/inventory/summary", async (_req, res) => {
  try {
    const totalProductsResult = await db.execute(sql`SELECT COUNT(*) as count FROM products`);

    // Low stock: products with total stock between 1 and 10
    const lowStockResult = await db.execute(sql`
      SELECT COUNT(*) as count FROM (
        SELECT product_id,
          COALESCE(SUM(CASE WHEN to_location_id IS NOT NULL THEN quantity::numeric ELSE 0 END) -
          SUM(CASE WHEN from_location_id IS NOT NULL THEN quantity::numeric ELSE 0 END), 0) as total
        FROM stock_movements
        GROUP BY product_id
        HAVING COALESCE(SUM(CASE WHEN to_location_id IS NOT NULL THEN quantity::numeric ELSE 0 END) -
          SUM(CASE WHEN from_location_id IS NOT NULL THEN quantity::numeric ELSE 0 END), 0) BETWEEN 1 AND 10
      ) as low
    `);

    const [
      pendingReceiptsResult,
      pendingDeliveriesResult,
      pendingTransfersResult,
      totalReceiptsResult,
      totalDeliveriesResult,
      totalTransfersResult,
      doneReceiptsResult,
      doneDeliveriesResult,
      receiptsByStatusResult,
      deliveriesByStatusResult,
      movementsByDayResult,
    ] = await Promise.all([
      db.execute(sql`SELECT COUNT(*) as count FROM receipts WHERE status IN ('draft','waiting','ready')`),
      db.execute(sql`SELECT COUNT(*) as count FROM deliveries WHERE status IN ('draft','waiting','ready')`),
      db.execute(sql`SELECT COUNT(*) as count FROM transfers WHERE status IN ('draft','waiting','ready')`),
      db.execute(sql`SELECT COUNT(*) as count FROM receipts`),
      db.execute(sql`SELECT COUNT(*) as count FROM deliveries`),
      db.execute(sql`SELECT COUNT(*) as count FROM transfers`),
      db.execute(sql`SELECT COUNT(*) as count FROM receipts WHERE status = 'done'`),
      db.execute(sql`SELECT COUNT(*) as count FROM deliveries WHERE status = 'done'`),
      db.execute(sql`SELECT status, COUNT(*) as count FROM receipts GROUP BY status`),
      db.execute(sql`SELECT status, COUNT(*) as count FROM deliveries GROUP BY status`),
      db.execute(sql`
        SELECT
          TO_CHAR(DATE_TRUNC('day', created_at), 'Dy') as day,
          DATE_TRUNC('day', created_at) as day_date,
          SUM(CASE WHEN quantity::numeric > 0 THEN quantity::numeric ELSE 0 END) as inbound,
          SUM(CASE WHEN quantity::numeric < 0 THEN ABS(quantity::numeric) ELSE 0 END) as outbound
        FROM stock_movements
        WHERE created_at >= NOW() - INTERVAL '7 days'
        GROUP BY DATE_TRUNC('day', created_at), TO_CHAR(DATE_TRUNC('day', created_at), 'Dy')
        ORDER BY day_date ASC
      `),
    ]);

    const recentMovements = await db.execute(sql`
      SELECT sm.id, sm.product_id, p.name as product_name, p.sku as product_sku,
             sm.quantity, sm.from_location_id, fl.name as from_location_name,
             sm.to_location_id, tl.name as to_location_name,
             sm.movement_type, sm.reference_document, sm.created_at
      FROM stock_movements sm
      LEFT JOIN products p ON sm.product_id = p.id
      LEFT JOIN locations fl ON sm.from_location_id = fl.id
      LEFT JOIN locations tl ON sm.to_location_id = tl.id
      ORDER BY sm.created_at DESC
      LIMIT 10
    `);

    const toStatusMap = (rows: any[]) => {
      const m: Record<string, number> = { draft: 0, waiting: 0, ready: 0, done: 0, canceled: 0 };
      rows.forEach((r: any) => { m[r.status] = parseInt(r.count); });
      return m;
    };

    res.json({
      totalProducts: parseInt((totalProductsResult.rows[0] as any).count),
      lowStockProducts: parseInt((lowStockResult.rows[0] as any).count),
      totalStockValue: 0,
      pendingReceipts: parseInt((pendingReceiptsResult.rows[0] as any).count),
      pendingDeliveries: parseInt((pendingDeliveriesResult.rows[0] as any).count),
      pendingTransfers: parseInt((pendingTransfersResult.rows[0] as any).count),
      totalReceipts: parseInt((totalReceiptsResult.rows[0] as any).count),
      totalDeliveries: parseInt((totalDeliveriesResult.rows[0] as any).count),
      totalTransfers: parseInt((totalTransfersResult.rows[0] as any).count),
      doneReceipts: parseInt((doneReceiptsResult.rows[0] as any).count),
      doneDeliveries: parseInt((doneDeliveriesResult.rows[0] as any).count),
      receiptsByStatus: toStatusMap(receiptsByStatusResult.rows as any[]),
      deliveriesByStatus: toStatusMap(deliveriesByStatusResult.rows as any[]),
      movementsByDay: (movementsByDayResult.rows as any[]).map(r => ({
        day: r.day,
        inbound: parseFloat(r.inbound ?? '0'),
        outbound: parseFloat(r.outbound ?? '0'),
      })),
      recentMovements: (recentMovements.rows as any[]).map(m => ({
        id: Number(m.id),
        productId: Number(m.product_id),
        productName: m.product_name ?? null,
        productSku: m.product_sku ?? null,
        quantity: parseFloat(m.quantity),
        fromLocationId: m.from_location_id ? Number(m.from_location_id) : null,
        fromLocationName: m.from_location_name ?? null,
        toLocationId: m.to_location_id ? Number(m.to_location_id) : null,
        toLocationName: m.to_location_name ?? null,
        movementType: m.movement_type,
        referenceDocument: m.reference_document ?? null,
        createdAt: m.created_at instanceof Date ? m.created_at.toISOString() : m.created_at,
      })),
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/stocks/low-stock", async (_req, res) => {
  try {
    const result = await db.execute(sql`
      SELECT
        p.id,
        p.name,
        p.sku,
        p.category,
        p.unit_of_measure,
        COALESCE(
          SUM(CASE WHEN sm.to_location_id IS NOT NULL THEN sm.quantity::numeric ELSE 0 END) -
          SUM(CASE WHEN sm.from_location_id IS NOT NULL THEN sm.quantity::numeric ELSE 0 END),
          0
        ) AS available
      FROM products p
      LEFT JOIN stock_movements sm ON sm.product_id = p.id
      GROUP BY p.id, p.name, p.sku, p.category, p.unit_of_measure
      HAVING (
        COALESCE(
          SUM(CASE WHEN sm.to_location_id IS NOT NULL THEN sm.quantity::numeric ELSE 0 END) -
          SUM(CASE WHEN sm.from_location_id IS NOT NULL THEN sm.quantity::numeric ELSE 0 END),
          0
        )
      ) <= 10 AND (
        COALESCE(
          SUM(CASE WHEN sm.to_location_id IS NOT NULL THEN sm.quantity::numeric ELSE 0 END) -
          SUM(CASE WHEN sm.from_location_id IS NOT NULL THEN sm.quantity::numeric ELSE 0 END),
          0
        )
      ) >= 0
      ORDER BY available ASC
      LIMIT 20
    `);

    res.json((result.rows as any[]).map(r => ({
      id: Number(r.id),
      name: r.name,
      sku: r.sku,
      category: r.category ?? null,
      unitOfMeasure: r.unit_of_measure,
      available: parseFloat(r.available ?? '0'),
    })));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/stocks", async (req, res) => {
  try {
    const warehouseId = req.query.warehouseId ? Number(req.query.warehouseId) : null;

    if (!warehouseId) {
      res.status(400).json({ error: "warehouseId query parameter is required" });
      return;
    }

    const result = await db.execute(sql`
      SELECT
        p.id,
        p.name,
        p.sku,
        p.category,
        p.unit_of_measure,
        p.cost_price,
        COALESCE(
          SUM(CASE WHEN sm.to_location_id IS NOT NULL AND tl.warehouse_id = ${warehouseId} THEN sm.quantity::numeric ELSE 0 END) -
          SUM(CASE WHEN sm.from_location_id IS NOT NULL AND fl.warehouse_id = ${warehouseId} THEN sm.quantity::numeric ELSE 0 END),
          0
        ) AS available,
        COALESCE(
          (
            SELECT SUM(dl.quantity::numeric)
            FROM delivery_lines dl
            JOIN deliveries d ON dl.delivery_id = d.id
            WHERE dl.product_id = p.id
              AND d.status IN ('draft', 'waiting', 'ready')
              AND d.warehouse_id = ${warehouseId}
          ), 0
        ) AS reserved
      FROM products p
      LEFT JOIN stock_movements sm ON sm.product_id = p.id
      LEFT JOIN locations tl ON tl.id = sm.to_location_id
      LEFT JOIN locations fl ON fl.id = sm.from_location_id
      GROUP BY p.id, p.name, p.sku, p.category, p.unit_of_measure, p.cost_price
      HAVING (
        COALESCE(
          SUM(CASE WHEN sm.to_location_id IS NOT NULL AND tl.warehouse_id = ${warehouseId} THEN sm.quantity::numeric ELSE 0 END) -
          SUM(CASE WHEN sm.from_location_id IS NOT NULL AND fl.warehouse_id = ${warehouseId} THEN sm.quantity::numeric ELSE 0 END),
          0
        )
      ) > 0
      ORDER BY p.name
    `);

    res.json((result.rows as any[]).map(r => {
      const available = parseFloat(r.available ?? '0');
      const reserved = parseFloat(r.reserved ?? '0');
      return {
        id: Number(r.id),
        name: r.name,
        sku: r.sku,
        category: r.category ?? null,
        unitOfMeasure: r.unit_of_measure,
        costPrice: r.cost_price ? parseFloat(r.cost_price) : null,
        available,
        reserved,
        freeToUse: Math.max(0, available - reserved),
      };
    }));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/search", async (req, res) => {
  try {
    const q = (req.query.q as string ?? "").trim();
    if (!q || q.length < 2) {
      res.json({ products: [], warehouses: [], receipts: [], deliveries: [], transfers: [] });
      return;
    }

    const pattern = `%${q}%`;

    const [products, warehouses, receipts, deliveries, transfers] = await Promise.all([
      db.execute(sql`
        SELECT id, name, sku, category, unit_of_measure FROM products
        WHERE name ILIKE ${pattern} OR sku ILIKE ${pattern} OR category ILIKE ${pattern}
        LIMIT 5
      `),
      db.execute(sql`
        SELECT id, name, address FROM warehouses
        WHERE name ILIKE ${pattern} OR address ILIKE ${pattern}
        LIMIT 5
      `),
      db.execute(sql`
        SELECT id, reference_document, status FROM receipts
        WHERE reference_document ILIKE ${pattern}
        LIMIT 5
      `),
      db.execute(sql`
        SELECT id, reference_document, status FROM deliveries
        WHERE reference_document ILIKE ${pattern}
        LIMIT 5
      `),
      db.execute(sql`
        SELECT id, reference_document, status FROM transfers
        WHERE reference_document ILIKE ${pattern}
        LIMIT 5
      `),
    ]);

    res.json({
      products: (products.rows as any[]).map(r => ({
        id: Number(r.id), name: r.name, sku: r.sku, category: r.category,
        unitOfMeasure: r.unit_of_measure, type: 'product',
        url: `/products/${r.id}`, label: `${r.name} (${r.sku})`
      })),
      warehouses: (warehouses.rows as any[]).map(r => ({
        id: Number(r.id), name: r.name, type: 'warehouse',
        url: `/warehouses/${r.id}`, label: r.name
      })),
      receipts: (receipts.rows as any[]).map(r => ({
        id: Number(r.id), reference: r.reference_document, status: r.status, type: 'receipt',
        url: `/operations/receipts/${r.id}`, label: r.reference_document ?? `Receipt #${r.id}`
      })),
      deliveries: (deliveries.rows as any[]).map(r => ({
        id: Number(r.id), reference: r.reference_document, status: r.status, type: 'delivery',
        url: `/operations/deliveries/${r.id}`, label: r.reference_document ?? `Delivery #${r.id}`
      })),
      transfers: (transfers.rows as any[]).map(r => ({
        id: Number(r.id), reference: r.reference_document, status: r.status, type: 'transfer',
        url: `/operations/transfers/${r.id}`, label: r.reference_document ?? `Transfer #${r.id}`
      })),
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
