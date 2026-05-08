import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import storesRouter from "./stores";
import productsRouter from "./products";
import inventoryRouter from "./inventory";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(usersRouter);
router.use(storesRouter);
router.use(productsRouter);
router.use(inventoryRouter);
router.use(dashboardRouter);

export default router;
