import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { getCart, addCartItem, updateCartItem, removeCartItem, clearCart } from "../controllers/cartController";

const router = Router();

router.use(requireAuth, requireRole("customer"));

router.get("/", getCart);
router.post("/items", addCartItem);
router.patch("/items/:menuItemId", updateCartItem);
router.delete("/items/:menuItemId", removeCartItem);
router.delete("/", clearCart);

export default router;
