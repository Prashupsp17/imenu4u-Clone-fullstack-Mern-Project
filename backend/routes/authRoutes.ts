import {Router} from "express";
import { registerMerchant, loginMerchant, registerCustomer, getMe, logout } from "../controllers/authController";
import { requireAuth } from "../middleware/auth";

const router = Router();

router.post("/register",registerMerchant);
router.post("/register/customer",registerCustomer);
router.post("/login",loginMerchant);
router.get("/me",requireAuth,getMe);
router.post("/logout",logout);

export default router;
