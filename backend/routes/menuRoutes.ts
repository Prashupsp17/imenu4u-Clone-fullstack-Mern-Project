import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { menuItemUpload } from "../middleware/upload";
import { getMenuItem, updateMenuItem, setMenuItemAvailability, deleteMenuItem } from "../controllers/menuController";

const router = Router();

router.use(requireAuth, requireRole("owner"));

router.get("/:id", getMenuItem);
router.patch("/:id", menuItemUpload, updateMenuItem);
router.patch("/:id/availability", setMenuItemAvailability);
router.delete("/:id", deleteMenuItem);

export default router;
