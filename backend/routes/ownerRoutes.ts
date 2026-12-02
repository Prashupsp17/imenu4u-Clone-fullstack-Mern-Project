import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { restaurantUpload, menuItemUpload } from "../middleware/upload";
import {
  getMyRestaurant, createMyRestaurant, updateMyRestaurant, setMyCuisines, getOwnerDashboard,
} from "../controllers/ownerRestaurantController";
import { listMyCategories, createCategory } from "../controllers/categoryController";
import { listMyMenuItems, createMenuItem } from "../controllers/menuController";
import { listOwnerOrders, getOwnerOrder } from "../controllers/orderController";

const router = Router();

// everything here is for a logged-in restaurant owner
router.use(requireAuth, requireRole("owner"));

router.get("/dashboard", getOwnerDashboard);

router.get("/restaurant", getMyRestaurant);
router.post("/restaurant", restaurantUpload, createMyRestaurant);
router.patch("/restaurant", restaurantUpload, updateMyRestaurant);
router.put("/restaurant/cuisines", setMyCuisines);

router.get("/categories", listMyCategories);
router.post("/categories", createCategory);

router.get("/menus", listMyMenuItems);
router.post("/menus", menuItemUpload, createMenuItem);

router.get("/orders", listOwnerOrders);
router.get("/orders/:id", getOwnerOrder);

export default router;
