import { Response } from "express";
import mongoose from "mongoose";
import { AuthRequest } from "../middleware/auth";
import { fileUrl, removeStoredImage, removeUploaded } from "../middleware/upload";
import { Category } from "../models/Category";
import { MenuItem } from "../models/MenuItem";
import { loadForm, readFormValues, validateValues } from "../utils/formUtils";
import { myRestaurantId } from "./categoryController";

const FORM_KEY = "menu_item_upsert";

const notFound = (res: Response) => res.status(404).json({ success: false, message: "Menu item not found" });

async function findMyItem(req: AuthRequest) {
  const restaurantId = await myRestaurantId(req);
  if (!restaurantId || !mongoose.isValidObjectId(req.params.id)) return null;
  return MenuItem.findOne({ _id: req.params.id, restaurantId });
}

/** GET /owner/menus  (each item also carries its category name) */
export const listMyMenuItems = async (req: AuthRequest, res: Response) => {
  try {
    const restaurantId = await myRestaurantId(req);
    if (!restaurantId) return res.status(200).json({ success: true, data: [] });

    const [items, categories] = await Promise.all([
      MenuItem.find({ restaurantId }).sort({ createdAt: -1 }).lean(),
      Category.find({ restaurantId }).select("name").lean(),
    ]);
    const nameById = new Map(categories.map((c) => [String(c._id), c.name]));

    return res.status(200).json({
      success: true,
      data: items.map((item) => ({ ...item, categoryName: nameById.get(String(item.categoryId)) ?? "" })),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/** Validates the form, and that the category belongs to this owner. Sends the 400 itself on failure. */
async function readMenuItem(req: AuthRequest, res: Response, restaurantId: unknown) {
  const form = await loadForm(FORM_KEY);
  if (!form) {
    removeUploaded(req.file ? [req.file] : undefined);
    res.status(404).json({ success: false, message: "Form definition not found" });
    return null;
  }

  const values = readFormValues(form.fields, req.body);
  const errors = validateValues(form.fields, values);

  if (!errors.categoryId && values.categoryId) {
    const ok = await Category.exists({ _id: values.categoryId, restaurantId });
    if (!ok) errors.categoryId = "Choose one of your own categories";
  }

  if (Object.keys(errors).length > 0) {
    removeUploaded(req.file ? [req.file] : undefined);
    res.status(400).json({ success: false, message: "Please fix the highlighted fields", errors });
    return null;
  }
  return { values, formKey: form.formKey, formVersion: form.version };
}

/** POST /owner/menus (multipart, image field = "image") */
export const createMenuItem = async (req: AuthRequest, res: Response) => {
  try {
    const restaurantId = await myRestaurantId(req);
    if (!restaurantId) {
      removeUploaded(req.file ? [req.file] : undefined);
      return res.status(400).json({ success: false, message: "Create your restaurant first" });
    }

    const form = await readMenuItem(req, res, restaurantId);
    if (!form) return;

    const item = await MenuItem.create({
      restaurantId,
      ...form.values,
      imageUrl: req.file ? fileUrl(req, req.file.filename) : undefined,
      formKey: form.formKey,
      formVersion: form.formVersion,
    });
    return res.status(201).json({ success: true, message: "Menu item created", data: item });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/** GET /menus/:id */
export const getMenuItem = async (req: AuthRequest, res: Response) => {
  const item = await findMyItem(req);
  if (!item) return notFound(res);
  return res.status(200).json({ success: true, data: item });
};

/** PATCH /menus/:id (multipart, image field = "image", keep_image = existing url to keep) */
export const updateMenuItem = async (req: AuthRequest, res: Response) => {
  try {
    const item = await findMyItem(req);
    if (!item) {
      removeUploaded(req.file ? [req.file] : undefined);
      return notFound(res);
    }

    const form = await readMenuItem(req, res, item.restaurantId);
    if (!form) return;

    const oldImage = item.imageUrl as string | undefined;
    let imageUrl = oldImage;
    if (req.is("multipart/form-data")) {
      const keep = [].concat(req.body.keep_image ?? []).map(String);
      imageUrl = req.file ? fileUrl(req, req.file.filename) : keep.find((u) => u === oldImage);
    }

    item.set({
      ...form.values,
      description: form.values.description,
      imageUrl,
      formKey: form.formKey,
      formVersion: form.formVersion,
    });
    await item.save();
    if (oldImage && oldImage !== imageUrl) removeStoredImage(oldImage);

    return res.status(200).json({ success: true, message: "Menu item updated", data: item });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/** PATCH /menus/:id/availability  { isAvailable } (quick on/off switch in the table) */
export const setMenuItemAvailability = async (req: AuthRequest, res: Response) => {
  const item = await findMyItem(req);
  if (!item) return notFound(res);
  item.isAvailable = req.body.isAvailable === true || req.body.isAvailable === "true";
  await item.save();
  return res.status(200).json({ success: true, data: item });
};

/** DELETE /menus/:id */
export const deleteMenuItem = async (req: AuthRequest, res: Response) => {
  try {
    const item = await findMyItem(req);
    if (!item) return notFound(res);
    removeStoredImage(item.imageUrl);
    await item.deleteOne();
    return res.status(200).json({ success: true, message: "Menu item deleted" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};
