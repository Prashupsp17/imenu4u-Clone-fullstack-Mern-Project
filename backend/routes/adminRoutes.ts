import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { restaurantUpload } from "../middleware/upload";
import { getDashboard, listRestaurants, setRestaurantActive } from "../controllers/adminController";
import { adminGetRestaurant, adminUpdateRestaurant } from "../controllers/ownerRestaurantController";
import { listAllOrders } from "../controllers/orderController";

const router = Router();

// employees only (role "admin" in the database)
router.use(requireAuth, requireRole("admin"));

router.get("/dashboard", getDashboard);

router.get("/restaurants", listRestaurants);
router.get("/restaurants/:id", adminGetRestaurant);
router.patch("/restaurants/:id", restaurantUpload, adminUpdateRestaurant);
router.patch("/restaurants/:id/status", setRestaurantActive);

router.get("/orders", listAllOrders);

export default router;
