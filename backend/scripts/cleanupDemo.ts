import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDb from "../config/database";

dotenv.config();

/**
 * Removes everything created by scripts/smokeTest.mjs:
 * the demo.* users and their restaurant, categories, menu items, carts, likes, orders,
 * and the extra "Demo Fusion" cuisine. The seeded sample data is not touched.
 * Run from the backend folder:  npx ts-node scripts/cleanupDemo.ts
 */
async function cleanupDemo() {
    try {
        await connectDb();
        const db = mongoose.connection;

        const users = await db.collection("users").find({ email: /^demo\./ }).toArray();
        const userIds = users.map((u) => u._id);
        const restaurants = await db.collection("restaurants").find({ ownerId: { $in: userIds } }).toArray();
        const restaurantIds = restaurants.map((r) => r._id);

        const results = {
            orders: (await db.collection("orders").deleteMany({ $or: [{ customerId: { $in: userIds } }, { restaurantId: { $in: restaurantIds } }] })).deletedCount,
            carts: (await db.collection("carts").deleteMany({ userId: { $in: userIds } })).deletedCount,
            likes: (await db.collection("likes").deleteMany({ $or: [{ userId: { $in: userIds } }, { restaurantId: { $in: restaurantIds } }] })).deletedCount,
            menuitems: (await db.collection("menuitems").deleteMany({ restaurantId: { $in: restaurantIds } })).deletedCount,
            categories: (await db.collection("categories").deleteMany({ restaurantId: { $in: restaurantIds } })).deletedCount,
            restaurants: (await db.collection("restaurants").deleteMany({ _id: { $in: restaurantIds } })).deletedCount,
            users: (await db.collection("users").deleteMany({ _id: { $in: userIds } })).deletedCount,
            cuisines: (await db.collection("cuisines").deleteMany({ slug: /^demo-/ })).deletedCount,
        };
        console.log("Deleted:", results);
        process.exit(0);
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
}

cleanupDemo();
