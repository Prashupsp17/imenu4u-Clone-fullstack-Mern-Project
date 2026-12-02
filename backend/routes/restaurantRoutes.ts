import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { listRestaurants, getRestaurant, getMenuTree } from "../controllers/restaurantController";
import { likeRestaurant, unlikeRestaurant } from "../controllers/likeController";

const router = Router();

// public
router.get("/", listRestaurants);
router.get("/:id", getRestaurant);
router.get("/:id/menu-tree", getMenuTree);

// customers only
router.post("/:id/like", requireAuth, requireRole("customer"), likeRestaurant);
router.delete("/:id/like", requireAuth, requireRole("customer"), unlikeRestaurant);

export default router;
