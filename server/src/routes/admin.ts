import { Router } from "express";
import { listAllOrders, summary, updateOrderStatus } from "../controllers/adminController";
import { requireAuth, requireRole } from "../middleware/auth";

const router = Router();

// Two locks on every admin route: first "are you logged in?", then "are you an admin?"
router.use(requireAuth, requireRole("ADMIN"));

router.get("/summary", summary);
router.get("/orders", listAllOrders);
router.patch("/orders/:id/status", updateOrderStatus);

export default router;
