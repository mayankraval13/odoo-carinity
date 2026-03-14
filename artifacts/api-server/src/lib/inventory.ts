import { db } from "@workspace/db";
import { stockMovementsTable, locationsTable, warehousesTable } from "@workspace/db";
import { eq, sql, and } from "drizzle-orm";

export async function getStockForProductAtLocation(productId: number, locationId: number): Promise<number> {
  const result = await db
    .select({ total: sql<string>`COALESCE(SUM(CASE WHEN to_location_id = ${locationId} THEN quantity::numeric ELSE 0 END) - SUM(CASE WHEN from_location_id = ${locationId} THEN quantity::numeric ELSE 0 END), 0)` })
    .from(stockMovementsTable)
    .where(
      sql`(${stockMovementsTable.toLocationId} = ${locationId} OR ${stockMovementsTable.fromLocationId} = ${locationId}) AND ${stockMovementsTable.productId} = ${productId}`
    );
  return parseFloat(result[0]?.total ?? "0");
}

export async function getStockByLocation(productId: number) {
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
  return result.rows.map((r: any) => ({
    locationId: Number(r.location_id),
    locationName: r.location_name as string,
    warehouseId: Number(r.warehouse_id),
    warehouseName: r.warehouse_name as string,
    quantity: parseFloat(r.quantity),
  }));
}
