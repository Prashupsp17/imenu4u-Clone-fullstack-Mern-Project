import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { checkout, listMyOrders, getMyOrder, cancelMyOrder, updateOrderStatus } from "../controllers/orderController";

const router = Router();

// restaurant owner (their orders) or employee
router.patch("/:id/status", requireAuth, requireRole("owner", "admin"), updateOrderStatus);

// customer
router.post("/checkout", requireAuth, requireRole("customer"), checkout);
router.get("/", requireAuth, requireRole("customer"), listMyOrders);
router.get("/:id", requireAuth, requireRole("customer"), getMyOrder);
router.post("/:id/cancel", requireAuth, requireRole("customer"), cancelMyOrder);

export default router;
