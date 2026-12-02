import { Request, Response } from "express";
import mongoose from "mongoose";
import { Restaurant } from "../models/Restaurant";
import { Category } from "../models/Category";
import { MenuItem } from "../models/MenuItem";
import { escapeRegex } from "./categoryController";

const csv = (value: unknown): string[] =>
  typeof value === "string" ? value.split(",").map((v) => v.trim()).filter(Boolean) : [];

/**
 * GET /restaurants
 * ?search=  name, city, description or a dish name
 * ?cuisineIds=a,b   ?foodTypes=veg,seafood  (any match)
 * ?delivery=true  ?pickup=true  ?minCost=  ?maxCost=  ?sort=cost_asc|cost_desc|name
 */
export const listRestaurants = async (req: Request, res: Response) => {
  try {
    const { search, delivery, pickup, minCost, maxCost, sort } = req.query as Record<string, string | undefined>;
    const filter: Record<string, any> = { isActive: true };

    const cuisineIds = csv(req.query.cuisineIds).filter((id) => mongoose.isValidObjectId(id));
    if (cuisineIds.length) filter.cuisineIds = { $in: cuisineIds };

    const foodTypes = csv(req.query.foodTypes);
    if (foodTypes.length) filter.foodTypes = { $in: foodTypes };

    if (delivery === "true") filter.deliveryAvailable = true;
    if (pickup === "true") filter.pickupAvailable = true;

    if (minCost || maxCost) {
      filter.avgCostForTwo = {};
      if (minCost && !Number.isNaN(Number(minCost))) filter.avgCostForTwo.$gte = Number(minCost);
      if (maxCost && !Number.isNaN(Number(maxCost))) filter.avgCostForTwo.$lte = Number(maxCost);
    }

    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), "i");
      // also match restaurants that sell a dish with this name
      const dishRestaurantIds = await MenuItem.distinct("restaurantId", { name: regex });
      filter.$or = [{ name: regex }, { city: regex }, { description: regex }, { _id: { $in: dishRestaurantIds } }];
    }

    const order: Record<string, 1 | -1> =
      sort === "cost_asc" ? { avgCostForTwo: 1, name: 1 } : sort === "cost_desc" ? { avgCostForTwo: -1, name: 1 } : { name: 1 };

    const restaurants = await Restaurant.find(filter).sort(order).lean();
    return res.status(200).json({ success: true, data: restaurants });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/** GET /restaurants/:id */
export const getRestaurant = async (req: Request, res: Response) => {
  try {
    const restaurant = mongoose.isValidObjectId(req.params.id)
      ? await Restaurant.findOne({ _id: req.params.id, isActive: true }).lean()
      : null;
    if (!restaurant) return res.status(404).json({ success: false, message: "Restaurant not found" });
    return res.status(200).json({ success: true, data: restaurant });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/** GET /restaurants/:id/menu-tree -> { categories: [{ ...category, items: [...] }] } */
export const getMenuTree = async (req: Request, res: Response) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id) || !(await Restaurant.exists({ _id: req.params.id, isActive: true }))) {
      return res.status(404).json({ success: false, message: "Restaurant not found" });
    }
    const restaurantId = req.params.id;

    const [categories, items] = await Promise.all([
      Category.find({ restaurantId, isActive: true }).sort({ sortOrder: 1, name: 1 }).lean(),
      MenuItem.find({ restaurantId }).sort({ name: 1 }).lean(),
    ]);

    const tree = categories
      .map((category) => ({
        ...category,
        items: items.filter((item) => String(item.categoryId) === String(category._id)),
      }))
      .filter((category) => category.items.length > 0);

    return res.status(200).json({ success: true, data: { categories: tree } });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};
