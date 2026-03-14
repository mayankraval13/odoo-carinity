import { Router } from "express";
import {
  db,
  productsTable,
  warehousesTable,
  locationsTable,
  receiptsTable,
  receiptLinesTable,
  deliveriesTable,
  deliveryLinesTable,
  transfersTable,
  transferLinesTable,
  stockMovementsTable,
  suppliersTable,
  customersTable,
  adjustmentsTable,
  adjustmentLinesTable,
} from "@workspace/db";
import { eq, ilike, sql } from "drizzle-orm";
import { requireAuth } from "../lib/auth.js";
import { openai } from "@workspace/integrations-openai-ai-server";

const router = Router();
router.use(requireAuth);

// ── Helpers ────────────────────────────────────────────────────────────────

async function findOrCreateProduct(name: string, category?: string, sku?: string) {
  const [existing] = await db
    .select()
    .from(productsTable)
    .where(ilike(productsTable.name, name))
    .limit(1);
  if (existing) return existing;
  const safeSku = sku ?? name.toUpperCase().replace(/[^A-Z0-9]/g, "-").slice(0, 20) + "-" + Date.now().toString().slice(-4);
  const [created] = await db
    .insert(productsTable)
    .values({ name, sku: safeSku, category: category ?? "General", unitPrice: "0", costPrice: "0" })
    .returning();
  return created;
}

async function findOrCreateSupplier(name: string) {
  const [existing] = await db.select().from(suppliersTable).where(ilike(suppliersTable.name, name)).limit(1);
  if (existing) return existing;
  const [created] = await db.insert(suppliersTable).values({ name, email: null, phone: null, address: null }).returning();
  return created;
}

async function findOrCreateCustomer(name: string) {
  const [existing] = await db.select().from(customersTable).where(ilike(customersTable.name, name)).limit(1);
  if (existing) return existing;
  const [created] = await db.insert(customersTable).values({ name, email: null, phone: null, address: null }).returning();
  return created;
}

async function findOrCreateWarehouse(name: string) {
  const [existing] = await db.select().from(warehousesTable).where(ilike(warehousesTable.name, name)).limit(1);
  if (existing) return existing;
  const [created] = await db.insert(warehousesTable).values({ name, description: null }).returning();
  // auto-create a default rack
  await db.insert(locationsTable).values({ warehouseId: created.id, name: "Main Rack", description: "Default storage rack" });
  return created;
}

async function getFirstLocation(warehouseId: number) {
  const [loc] = await db.select().from(locationsTable).where(eq(locationsTable.warehouseId, warehouseId)).limit(1);
  return loc ?? null;
}

async function findLocationInWarehouse(warehouseName: string, locationName?: string) {
  const warehouse = await findOrCreateWarehouse(warehouseName);
  if (locationName) {
    const [loc] = await db
      .select()
      .from(locationsTable)
      .where(
        sql`warehouse_id = ${warehouse.id} AND name ILIKE ${locationName}`
      )
      .limit(1);
    if (loc) return { warehouse, location: loc };
  }
  const loc = await getFirstLocation(warehouse.id);
  if (!loc) {
    const [newLoc] = await db
      .insert(locationsTable)
      .values({ warehouseId: warehouse.id, name: "Main Rack", description: "Default storage rack" })
      .returning();
    return { warehouse, location: newLoc };
  }
  return { warehouse, location: loc };
}

// ── Action Executors ───────────────────────────────────────────────────────

type ActionResult = { label: string; detail: string };

async function execCreateProduct(step: any): Promise<ActionResult> {
  const product = await findOrCreateProduct(step.name, step.category, step.sku);
  return {
    label: `Create product "${product.name}"`,
    detail: `SKU: ${product.sku} | Category: ${product.category ?? "General"}`,
  };
}

async function execAdjustInventory(step: any): Promise<ActionResult> {
  const product = await findOrCreateProduct(step.productName, step.category);
  const warehouseName = step.warehouseName ?? "Main Warehouse";
  const { warehouse, location } = await findLocationInWarehouse(warehouseName, step.locationName);

  const ref = `AI-ADJ-${Date.now()}`;
  const [adj] = await db
    .insert(adjustmentsTable)
    .values({ referenceDocument: ref, notes: step.reason ?? "AI Automated Adjustment", status: "done" })
    .returning();

  await db.insert(adjustmentLinesTable).values({
    adjustmentId: adj.id,
    productId: product.id,
    locationId: location.id,
    quantity: String(step.quantity),
  });

  await db.insert(stockMovementsTable).values({
    productId: product.id,
    toLocationId: step.quantity > 0 ? location.id : null,
    fromLocationId: step.quantity < 0 ? location.id : null,
    quantity: String(Math.abs(step.quantity)),
    movementType: "ADJUSTMENT",
    referenceDocument: ref,
  });

  return {
    label: `Adjust inventory: "${product.name}" +${step.quantity} units`,
    detail: `Warehouse: ${warehouse.name} | Rack: ${location.name}`,
  };
}

async function execCreateWarehouse(step: any): Promise<ActionResult> {
  const [existing] = await db.select().from(warehousesTable).where(ilike(warehousesTable.name, step.name)).limit(1);
  if (existing) {
    return { label: `Warehouse "${existing.name}" already exists`, detail: "Skipped creation" };
  }
  const [warehouse] = await db.insert(warehousesTable).values({ name: step.name, description: step.description ?? null }).returning();
  const racks: string[] = step.racks ?? ["Main Rack"];
  if (racks.length > 0) {
    await db.insert(locationsTable).values(
      racks.map(r => ({ warehouseId: warehouse.id, name: r, description: null }))
    );
  }
  return {
    label: `Create warehouse "${warehouse.name}"`,
    detail: `Racks: ${racks.join(", ")}`,
  };
}

async function execCreateReceipt(step: any): Promise<ActionResult> {
  const supplier = await findOrCreateSupplier(step.supplierName ?? "Unknown Supplier");
  const warehouseName = step.warehouseName ?? "Main Warehouse";
  const { warehouse, location } = await findLocationInWarehouse(warehouseName, step.locationName);

  const ref = step.reference ?? `RCPT-AI-${Date.now()}`;
  const [receipt] = await db
    .insert(receiptsTable)
    .values({ referenceDocument: ref, supplierId: supplier.id, warehouseId: warehouse.id, status: step.status ?? "draft" })
    .returning();

  const lines: any[] = step.lines ?? [];
  for (const line of lines) {
    const product = await findOrCreateProduct(line.productName, line.category);
    const lineLocation = line.locationName
      ? (await findLocationInWarehouse(warehouseName, line.locationName)).location
      : location;
    await db.insert(receiptLinesTable).values({
      receiptId: receipt.id,
      productId: product.id,
      locationId: lineLocation.id,
      quantity: String(line.quantity ?? 1),
    });
  }

  return {
    label: `Create receipt "${ref}"`,
    detail: `Supplier: ${supplier.name} | Warehouse: ${warehouse.name} | ${lines.length} line(s)`,
  };
}

async function execCreateDelivery(step: any): Promise<ActionResult> {
  const warehouseName = step.fromWarehouseName ?? step.warehouseName ?? "Main Warehouse";
  const { warehouse, location } = await findLocationInWarehouse(warehouseName, step.locationName);

  let customerId: number | null = null;
  let toWarehouseId: number | null = null;

  if (step.toWarehouseName) {
    const toWh = await findOrCreateWarehouse(step.toWarehouseName);
    toWarehouseId = toWh.id;
  } else {
    const customer = await findOrCreateCustomer(step.customerName ?? "Walk-in Customer");
    customerId = customer.id;
  }

  const ref = step.reference ?? `DEL-AI-${Date.now()}`;
  const [delivery] = await db
    .insert(deliveriesTable)
    .values({
      referenceDocument: ref,
      customerId,
      warehouseId: warehouse.id,
      toWarehouseId,
      status: step.status ?? "draft",
      scheduledDate: null,
    })
    .returning();

  const lines: any[] = step.lines ?? [];
  for (const line of lines) {
    const product = await findOrCreateProduct(line.productName, line.category);
    await db.insert(deliveryLinesTable).values({
      deliveryId: delivery.id,
      productId: product.id,
      locationId: location.id,
      quantity: String(line.quantity ?? 1),
    });
  }

  const destLabel = step.toWarehouseName ?? step.customerName ?? "Customer";
  return {
    label: `Create delivery "${ref}"`,
    detail: `From: ${warehouse.name} → To: ${destLabel} | ${lines.length} line(s)`,
  };
}

async function execCreateTransfer(step: any): Promise<ActionResult> {
  const warehouseName = step.warehouseName ?? "Main Warehouse";
  const warehouse = await findOrCreateWarehouse(warehouseName);

  const ref = step.reference ?? `TRF-AI-${Date.now()}`;
  const [transfer] = await db
    .insert(transfersTable)
    .values({
      referenceDocument: ref,
      warehouseId: warehouse.id,
      notes: step.notes ?? null,
      status: "draft",
    })
    .returning();

  const lines: any[] = step.lines ?? [];
  for (const line of lines) {
    const product = await findOrCreateProduct(line.productName, line.category);
    const { location: fromLoc } = await findLocationInWarehouse(warehouseName, line.fromLocationName);
    const { location: toLoc } = await findLocationInWarehouse(warehouseName, line.toLocationName);
    await db.insert(transferLinesTable).values({
      transferId: transfer.id,
      productId: product.id,
      fromLocationId: fromLoc.id,
      toLocationId: toLoc.id,
      quantity: String(line.quantity ?? 1),
    });
  }

  return {
    label: `Create transfer "${ref}"`,
    detail: `Warehouse: ${warehouse.name} | ${lines.length} line(s)`,
  };
}

// ── System context ─────────────────────────────────────────────────────────

async function buildContext() {
  const [products, warehouses, suppliers, customers] = await Promise.all([
    db.select({ id: productsTable.id, name: productsTable.name, category: productsTable.category }).from(productsTable).limit(50),
    db.select({ id: warehousesTable.id, name: warehousesTable.name }).from(warehousesTable).limit(20),
    db.select({ id: suppliersTable.id, name: suppliersTable.name }).from(suppliersTable).limit(20),
    db.select({ id: customersTable.id, name: customersTable.name }).from(customersTable).limit(20),
  ]);
  return { products, warehouses, suppliers, customers };
}

// ── Main route ─────────────────────────────────────────────────────────────

router.post("/ai/command", async (req, res) => {
  const { prompt } = req.body as { prompt: string };
  if (!prompt?.trim()) {
    res.status(400).json({ error: "Prompt is required" });
    return;
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  const send = (data: object) => res.write(`data: ${JSON.stringify(data)}\n\n`);

  try {
    send({ type: "thinking", message: "Understanding your request…" });

    const ctx = await buildContext();

    const systemPrompt = `You are CoreInventory AI — an intelligent assistant that translates natural language into structured inventory operations.

Current system state:
- Products: ${ctx.products.length > 0 ? ctx.products.map(p => `${p.name} (${p.category ?? "General"})`).join(", ") : "none"}
- Warehouses: ${ctx.warehouses.length > 0 ? ctx.warehouses.map(w => w.name).join(", ") : "none"}
- Suppliers: ${ctx.suppliers.length > 0 ? ctx.suppliers.map(s => s.name).join(", ") : "none"}
- Customers: ${ctx.customers.length > 0 ? ctx.customers.map(c => c.name).join(", ") : "none"}

Your task: Parse the user's request and return a JSON array of steps to execute.

Available step types and their schemas:

1. create_product: { type: "create_product", name: string, category?: string, sku?: string }
2. adjust_inventory: { type: "adjust_inventory", productName: string, category?: string, quantity: number, warehouseName?: string, locationName?: string, reason?: string }
   - Use this when user mentions product quantities. Positive quantity = stock in, negative = stock out.
   - If a product is being created with a quantity, generate BOTH a create_product step AND an adjust_inventory step.
3. create_warehouse: { type: "create_warehouse", name: string, description?: string, racks?: string[] }
4. create_receipt: { type: "create_receipt", supplierName: string, warehouseName?: string, reference?: string, status?: "draft"|"waiting"|"ready", lines: [{ productName: string, category?: string, quantity: number, locationName?: string }] }
5. create_delivery: { type: "create_delivery", fromWarehouseName?: string, customerName?: string, toWarehouseName?: string, reference?: string, status?: "draft"|"waiting"|"ready", lines: [{ productName: string, category?: string, quantity: number }] }
   - Use customerName for warehouse→customer delivery, toWarehouseName for warehouse→warehouse delivery.
6. create_transfer: { type: "create_transfer", warehouseName: string, notes?: string, lines: [{ productName: string, category?: string, quantity: number, fromLocationName?: string, toLocationName?: string }] }

Rules:
- Always return a valid JSON array of steps, nothing else.
- For any product with a specified quantity, always include BOTH create_product and adjust_inventory steps (unless a receipt/delivery already handles the quantity).
- If warehouseName is not mentioned and one exists, use the first available warehouse. If none exists, create one named "Main Warehouse".
- Generate SKUs automatically if not mentioned (e.g., "LAPTOP-001").
- Be smart about categories: "electronics", "clothing", "food", "tools", "furniture", etc.
- Return ONLY the JSON array, no explanation, no markdown fences.`;

    const completion = await openai.chat.completions.create({
      model: "gpt-5-mini",
      max_completion_tokens: 4096,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt },
      ],
    });

    const rawPlan = completion.choices[0]?.message?.content?.trim() ?? "[]";

    let steps: any[];
    try {
      // Strip markdown fences if model accidentally includes them
      const clean = rawPlan.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "").trim();
      steps = JSON.parse(clean);
      if (!Array.isArray(steps)) steps = [steps];
    } catch {
      send({ type: "error", message: "Could not parse AI plan. Please rephrase your request." });
      res.end();
      return;
    }

    send({ type: "plan", total: steps.length, steps: steps.map((s: any) => s.type) });

    const results: { label: string; detail: string; status: string }[] = [];

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      send({ type: "step_start", index: i, total: steps.length, stepType: step.type });

      try {
        let result: ActionResult;
        switch (step.type) {
          case "create_product":      result = await execCreateProduct(step);      break;
          case "adjust_inventory":    result = await execAdjustInventory(step);    break;
          case "create_warehouse":    result = await execCreateWarehouse(step);    break;
          case "create_receipt":      result = await execCreateReceipt(step);      break;
          case "create_delivery":     result = await execCreateDelivery(step);     break;
          case "create_transfer":     result = await execCreateTransfer(step);     break;
          default:
            result = { label: `Unknown step: ${step.type}`, detail: "Skipped" };
        }
        results.push({ ...result, status: "done" });
        send({ type: "step_done", index: i, total: steps.length, label: result.label, detail: result.detail });
      } catch (err: any) {
        const label = `Failed: ${step.type}`;
        results.push({ label, detail: err.message, status: "error" });
        send({ type: "step_error", index: i, total: steps.length, label, detail: err.message });
      }
    }

    send({ type: "done", summary: `${results.filter(r => r.status === "done").length} of ${steps.length} operations completed successfully.` });
  } catch (err: any) {
    send({ type: "error", message: err.message });
  }
  res.end();
});

export default router;
