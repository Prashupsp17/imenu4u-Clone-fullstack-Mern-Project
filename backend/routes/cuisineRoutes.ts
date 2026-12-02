import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { listCuisines, getCuisine, createCuisine, updateCuisine, deleteCuisine } from "../controllers/cuisineController";

const router = Router();
const employeeOnly = [requireAuth, requireRole("admin")];

router.get("/", listCuisines); // public
router.get("/:id", ...employeeOnly, getCuisine);
router.post("/", ...employeeOnly, createCuisine);
router.patch("/:id", ...employeeOnly, updateCuisine);
router.delete("/:id", ...employeeOnly, deleteCuisine);

export default router;
