import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { getCategory, updateCategory, deleteCategory } from "../controllers/categoryController";

const router = Router();

router.use(requireAuth, requireRole("owner"));

router.get("/:id", getCategory);
router.patch("/:id", updateCategory);
router.delete("/:id", deleteCategory);

export default router;
