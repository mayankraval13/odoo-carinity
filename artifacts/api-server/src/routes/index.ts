import { Router } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import productsRouter from "./products.js";
import warehousesRouter from "./warehouses.js";
import locationsRouter from "./locations.js";
import supplierCustomerRouter from "./suppliers-customers.js";
import receiptsRouter from "./receipts.js";
import deliveriesRouter from "./deliveries.js";
import transfersRouter from "./transfers.js";
import adjustmentsRouter from "./adjustments.js";
import movementsRouter from "./movements.js";
import aiCommandRouter from "./ai-command.js";

const router = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/products", productsRouter);
router.use("/warehouses", warehousesRouter);
router.use("/locations", locationsRouter);
router.use(supplierCustomerRouter);
router.use("/receipts", receiptsRouter);
router.use("/deliveries", deliveriesRouter);
router.use("/transfers", transfersRouter);
router.use("/adjustments", adjustmentsRouter);
router.use(movementsRouter);
router.use(aiCommandRouter);

export default router;
