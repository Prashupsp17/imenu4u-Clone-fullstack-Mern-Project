import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { getMyLikes } from "../controllers/likeController";

const router = Router();

router.get("/likes", requireAuth, requireRole("customer"), getMyLikes);

export default router;
