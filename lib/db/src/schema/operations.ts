import { pgTable, serial, text, timestamp, integer, numeric, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { productsTable } from "./products";
import { warehousesTable, locationsTable } from "./warehouses";
import { suppliersTable } from "./suppliers-customers";
import { customersTable } from "./suppliers-customers";

export const operationStatusEnum = pgEnum("operation_status", ["draft", "waiting", "ready", "done", "canceled"]);
export const movementTypeEnum = pgEnum("movement_type", ["RECEIPT", "DELIVERY", "TRANSFER", "ADJUSTMENT"]);

export const receiptsTable = pgTable("receipts", {
  id: serial("id").primaryKey(),
  referenceDocument: text("reference_document"),
  status: operationStatusEnum("status").notNull().default("draft"),
  supplierId: integer("supplier_id").references(() => suppliersTable.id),
  warehouseId: integer("warehouse_id").notNull().references(() => warehousesTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const receiptLinesTable = pgTable("receipt_lines", {
  id: serial("id").primaryKey(),
  receiptId: integer("receipt_id").notNull().references(() => receiptsTable.id, { onDelete: "cascade" }),
  productId: integer("product_id").notNull().references(() => productsTable.id),
  quantity: numeric("quantity", { precision: 12, scale: 3 }).notNull(),
  locationId: integer("location_id").references(() => locationsTable.id),
});

export const deliveriesTable = pgTable("deliveries", {
  id: serial("id").primaryKey(),
  referenceDocument: text("reference_document"),
  status: operationStatusEnum("status").notNull().default("draft"),
  customerId: integer("customer_id").references(() => customersTable.id),
  warehouseId: integer("warehouse_id").references(() => warehousesTable.id),
  toWarehouseId: integer("to_warehouse_id").references(() => warehousesTable.id),
  scheduledDate: text("scheduled_date"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const deliveryLinesTable = pgTable("delivery_lines", {
  id: serial("id").primaryKey(),
  deliveryId: integer("delivery_id").notNull().references(() => deliveriesTable.id, { onDelete: "cascade" }),
  productId: integer("product_id").notNull().references(() => productsTable.id),
  quantity: numeric("quantity", { precision: 12, scale: 3 }).notNull(),
  locationId: integer("location_id").references(() => locationsTable.id),
});

export const transfersTable = pgTable("transfers", {
  id: serial("id").primaryKey(),
  referenceDocument: text("reference_document"),
  status: operationStatusEnum("status").notNull().default("draft"),
  warehouseId: integer("warehouse_id").references(() => warehousesTable.id),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const transferLinesTable = pgTable("transfer_lines", {
  id: serial("id").primaryKey(),
  transferId: integer("transfer_id").notNull().references(() => transfersTable.id, { onDelete: "cascade" }),
  productId: integer("product_id").notNull().references(() => productsTable.id),
  quantity: numeric("quantity", { precision: 12, scale: 3 }).notNull(),
  fromLocationId: integer("from_location_id").references(() => locationsTable.id),
  toLocationId: integer("to_location_id").references(() => locationsTable.id),
});

export const adjustmentsTable = pgTable("adjustments", {
  id: serial("id").primaryKey(),
  referenceDocument: text("reference_document"),
  status: operationStatusEnum("status").notNull().default("draft"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const adjustmentLinesTable = pgTable("adjustment_lines", {
  id: serial("id").primaryKey(),
  adjustmentId: integer("adjustment_id").notNull().references(() => adjustmentsTable.id, { onDelete: "cascade" }),
  productId: integer("product_id").notNull().references(() => productsTable.id),
  quantity: numeric("quantity", { precision: 12, scale: 3 }).notNull(),
  locationId: integer("location_id").references(() => locationsTable.id),
});

export const stockMovementsTable = pgTable("stock_movements", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull().references(() => productsTable.id),
  quantity: numeric("quantity", { precision: 12, scale: 3 }).notNull(),
  fromLocationId: integer("from_location_id").references(() => locationsTable.id),
  toLocationId: integer("to_location_id").references(() => locationsTable.id),
  movementType: movementTypeEnum("movement_type").notNull(),
  referenceDocument: text("reference_document"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertStockMovementSchema = createInsertSchema(stockMovementsTable).omit({ id: true, createdAt: true });
export type InsertStockMovement = z.infer<typeof insertStockMovementSchema>;
export type StockMovement = typeof stockMovementsTable.$inferSelect;
