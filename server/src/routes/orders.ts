import { Router } from "express";
import { createOrder, getMyOrder, listMyOrders } from "../controllers/orderController";
import { requireAuth } from "../middleware/auth";

const router = Router();

router.use(requireAuth); // every order route needs a logged-in user

router.post("/", createOrder);
router.get("/", listMyOrders);
router.get("/:id", getMyOrder);

export default router;
