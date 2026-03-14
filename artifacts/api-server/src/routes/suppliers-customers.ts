import { Router } from "express";
import { db, suppliersTable, customersTable } from "@workspace/db";
import { requireAuth } from "../lib/auth.js";
import { CreateSupplierBody, CreateCustomerBody } from "@workspace/api-zod";

const router = Router();
router.use(requireAuth);

router.get("/suppliers", async (_req, res) => {
  try {
    const suppliers = await db.select().from(suppliersTable).orderBy(suppliersTable.name);
    res.json(suppliers);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/suppliers", async (req, res) => {
  try {
    const body = CreateSupplierBody.parse(req.body);
    const [supplier] = await db.insert(suppliersTable).values(body).returning();
    res.status(201).json(supplier);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.get("/customers", async (_req, res) => {
  try {
    const customers = await db.select().from(customersTable).orderBy(customersTable.name);
    res.json(customers);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/customers", async (req, res) => {
  try {
    const body = CreateCustomerBody.parse(req.body);
    const [customer] = await db.insert(customersTable).values(body).returning();
    res.status(201).json(customer);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
