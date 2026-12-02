import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDb from "../config/database";

dotenv.config();

/**
 * Prints how many documents each collection has, plus what the demo users created.
 * Run from the backend folder:  npx ts-node scripts/showData.ts
 */
async function showData() {
    try {
        await connectDb();
        const db = mongoose.connection;

        const names = ["users", "formdefinitions", "cuisines", "restaurants", "categories", "menuitems", "likes", "carts", "orders"];
        console.log("\nDocuments per collection:");
        for (const name of names) {
            console.log(`  ${name.padEnd(16)} ${await db.collection(name).countDocuments()}`);
        }

        const demoUsers = await db.collection("users").find({ email: /^demo\./ }).toArray();
        console.log("\nDemo users:");
        demoUsers.forEach((u) => console.log(`  ${u.role.padEnd(9)} ${u.email}`));

        const owners = demoUsers.filter((u) => u.role === "owner").map((u) => u._id);
        const restaurants = await db.collection("restaurants").find({ ownerId: { $in: owners } }).toArray();
        for (const r of restaurants) {
            console.log(`\nRestaurant "${r.name}" (${r._id}) formKey=${r.formKey} v${r.formVersion} active=${r.isActive}`);
            const categories = await db.collection("categories").find({ restaurantId: r._id }).toArray();
            for (const c of categories) {
                const items = await db.collection("menuitems").find({ categoryId: c._id }).toArray();
                console.log(`  category ${c.name}: ${items.map((i) => `${i.name} Rs.${i.price}`).join(", ") || "(no items)"}`);
            }
            const orders = await db.collection("orders").find({ restaurantId: r._id }).sort({ createdAt: 1 }).toArray();
            orders.forEach((o) => console.log(`  order ${String(o._id).slice(-6).toUpperCase()}  ${o.status.padEnd(10)} ${o.deliveryType.padEnd(8)} Rs.${o.total}`));
        }
    } catch (error) {
        console.error(error);
    } finally {
        await mongoose.disconnect();
    }
}

showData();
