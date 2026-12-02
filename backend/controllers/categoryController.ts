import { Response } from "express";
import mongoose from "mongoose";
import { AuthRequest } from "../middleware/auth";
import { Restaurant } from "../models/Restaurant";
import { Category } from "../models/Category";
import { MenuItem } from "../models/MenuItem";
import { loadForm, readFormValues, validateValues } from "../utils/formUtils";

const FORM_KEY = "category_upsert";

/** The logged-in owner's restaurant id (null if they haven't created one). */
export async function myRestaurantId(req: AuthRequest) {
  const restaurant = await Restaurant.findOne({ ownerId: req.userId }).select("_id");
  return restaurant ? restaurant._id : null;
}

const noRestaurant = (res: Response) =>
  res.status(400).json({ success: false, message: "Create your restaurant first" });

const notFound = (res: Response) => res.status(404).json({ success: false, message: "Category not found" });

/** Finds a category only if it belongs to this owner's restaurant. */
async function findMyCategory(req: AuthRequest) {
  const restaurantId = await myRestaurantId(req);
  if (!restaurantId || !mongoose.isValidObjectId(req.params.id)) return null;
  return Category.findOne({ _id: req.params.id, restaurantId });
}

/** GET /owner/categories */
export const listMyCategories = async (req: AuthRequest, res: Response) => {
  try {
    const restaurantId = await myRestaurantId(req);
    if (!restaurantId) return res.status(200).json({ success: true, data: [] });

    const categories = await Category.find({ restaurantId }).sort({ sortOrder: 1, name: 1 }).lean();
    const counts = await MenuItem.aggregate([
      { $match: { restaurantId } },
      { $group: { _id: "$categoryId", count: { $sum: 1 } } },
    ]);
    const countById = new Map(counts.map((c) => [String(c._id), c.count]));

    return res.status(200).json({
      success: true,
      data: categories.map((c) => ({ ...c, itemCount: countById.get(String(c._id)) ?? 0 })),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/** Validates the body against category_upsert; returns the values or sends the 400 itself. */
async function readCategory(req: AuthRequest, res: Response) {
  const form = await loadForm(FORM_KEY);
  if (!form) {
    res.status(404).json({ success: false, message: "Form definition not found" });
    return null;
  }
  const values = readFormValues(form.fields, req.body);
  const errors = validateValues(form.fields, values);
  if (Object.keys(errors).length > 0) {
    res.status(400).json({ success: false, message: "Please fix the highlighted fields", errors });
    return null;
  }
  return { values, formKey: form.formKey, formVersion: form.version };
}

/** POST /owner/categories */
export const createCategory = async (req: AuthRequest, res: Response) => {
  try {
    const restaurantId = await myRestaurantId(req);
    if (!restaurantId) return noRestaurant(res);

    const form = await readCategory(req, res);
    if (!form) return;

    const duplicate = await Category.exists({ restaurantId, name: new RegExp(`^${escapeRegex(String(form.values.name))}$`, "i") });
    if (duplicate) {
      return res.status(400).json({ success: false, message: "Please fix the highlighted fields", errors: { name: "You already have a category with this name" } });
    }

    const category = await Category.create({ restaurantId, ...form.values, formKey: form.formKey, formVersion: form.formVersion });
    return res.status(201).json({ success: true, message: "Category created", data: category });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/** GET /categories/:id */
export const getCategory = async (req: AuthRequest, res: Response) => {
  const category = await findMyCategory(req);
  if (!category) return notFound(res);
  return res.status(200).json({ success: true, data: category });
};

/** PATCH /categories/:id */
export const updateCategory = async (req: AuthRequest, res: Response) => {
  try {
    const category = await findMyCategory(req);
    if (!category) return notFound(res);

    const form = await readCategory(req, res);
    if (!form) return;

    const duplicate = await Category.exists({
      restaurantId: category.restaurantId,
      _id: { $ne: category._id },
      name: new RegExp(`^${escapeRegex(String(form.values.name))}$`, "i"),
    });
    if (duplicate) {
      return res.status(400).json({ success: false, message: "Please fix the highlighted fields", errors: { name: "You already have a category with this name" } });
    }

    category.set({ ...form.values, description: form.values.description, formKey: form.formKey, formVersion: form.formVersion });
    await category.save();
    return res.status(200).json({ success: true, message: "Category updated", data: category });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/** DELETE /categories/:id (only when it has no menu items) */
export const deleteCategory = async (req: AuthRequest, res: Response) => {
  try {
    const category = await findMyCategory(req);
    if (!category) return notFound(res);

    if (await MenuItem.exists({ categoryId: category._id })) {
      return res.status(409).json({ success: false, message: "This category still has menu items. Move or delete them first." });
    }
    await category.deleteOne();
    return res.status(200).json({ success: true, message: "Category deleted" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
