import { Request, Response } from "express";
import mongoose from "mongoose";
import { Restaurant } from "../models/Restaurant";
import { Order } from "../models/Order";
import { User } from "../models/User";
import { MenuItem } from "../models/MenuItem";
import { Cuisine } from "../models/Cuisine";

/** GET /admin/dashboard */
export const getDashboard = async (req: Request, res: Response) => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const [restaurants, inactive, owners, customers, cuisines, menuItems, orders, ordersToday] = await Promise.all([
      Restaurant.countDocuments(),
      Restaurant.countDocuments({ isActive: false }),
      User.countDocuments({ role: "owner" }),
      User.countDocuments({ role: "customer" }),
      Cuisine.countDocuments(),
      MenuItem.countDocuments(),
      Order.countDocuments(),
      Order.countDocuments({ createdAt: { $gte: startOfDay } }),
    ]);

    return res.status(200).json({
      success: true,
      data: { restaurants, inactiveRestaurants: inactive, owners, customers, cuisines, menuItems, orders, ordersToday },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/** GET /admin/restaurants  (with the owner's name and email: this is the "join" with users) */
export const listRestaurants = async (req: Request, res: Response) => {
  try {
    const restaurants = await Restaurant.find().sort({ name: 1 }).populate("ownerId", "name email").lean();
    return res.status(200).json({
      success: true,
      data: restaurants.map((r: any) => {
        const { ownerId, ...rest } = r;
        return { ...rest, owner: ownerId ? { name: ownerId.name, email: ownerId.email } : null };
      }),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/** PATCH /admin/restaurants/:id/status  { isActive } (switch a restaurant on or off) */
export const setRestaurantActive = async (req: Request, res: Response) => {
  try {
    const restaurant = mongoose.isValidObjectId(req.params.id) ? await Restaurant.findById(req.params.id) : null;
    if (!restaurant) return res.status(404).json({ success: false, message: "Restaurant not found" });

    restaurant.isActive = req.body.isActive === true || req.body.isActive === "true";
    await restaurant.save();
    return res.status(200).json({ success: true, message: restaurant.isActive ? "Restaurant activated" : "Restaurant deactivated", data: restaurant });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};
