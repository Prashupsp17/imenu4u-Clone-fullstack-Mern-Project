/**
 * Express entry point (TypeScript).
 * `npm run build` emits `dist/app.js` — that is your compiled entry.
 *
 * You implement: MongoDB config, models, routes, auth middleware, etc.
 */
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import connectDb from './config/database';
import http from "http";
import path from "path";
import cookieParser from "cookie-parser";
import authRouter from "./routes/authRoutes";
import formRouter from "./routes/formRoutes";
import cuisineRouter from "./routes/cuisineRoutes";
import restaurantRouter from "./routes/restaurantRoutes";
import meRouter from "./routes/meRoutes";
import cartRouter from "./routes/cartRoutes";
import orderRouter from "./routes/orderRoutes";
import categoryRouter from "./routes/categoryRoutes";
import menuRouter from "./routes/menuRoutes";
import ownerRouter from "./routes/ownerRoutes";
import adminRouter from "./routes/adminRoutes";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const clientUrl = process.env.CLIENT_URL || "http://localhost:3000";

const server = http.createServer(app);

app.use(
  cors({
    origin: clientUrl,
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use("/api/auth",authRouter);
app.use("/api/forms",formRouter);
app.use("/api/cuisines",cuisineRouter);
app.use("/api/restaurants",restaurantRouter);
app.use("/api/me",meRouter);
app.use("/api/cart",cartRouter);
app.use("/api/orders",orderRouter);
app.use("/api/categories",categoryRouter);
app.use("/api/menus",menuRouter);
app.use("/api/owner",ownerRouter);
app.use("/api/admin",adminRouter);

connectDb()
.then(() => {
  console.log("Database connected successfully");
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  })
})
.catch((error) => {
  console.log(error);
})

export default app;