import { Request, Response } from "express";
import mongoose from "mongoose";
import { AuthRequest } from "../middleware/auth";
import { fileUrl, removeStoredImage, removeUploaded } from "../middleware/upload";
import { Restaurant } from "../models/Restaurant";
import { Cuisine } from "../models/Cuisine";
import { Category } from "../models/Category";
import { MenuItem } from "../models/MenuItem";
import { Order } from "../models/Order";
import { loadForm, readFormValues, validateValues } from "../utils/formUtils";

type UploadedFiles = Record<string, Express.Multer.File[]>;

const toArray = (value: unknown): string[] =>
  value === undefined || value === null || value === "" ? [] : (Array.isArray(value) ? value : [value]).map(String);

/**
 * Shared by the owner (own restaurant) and the employee (any restaurant):
 * validates the form, works out the final images, then creates or updates the restaurant.
 */
async function saveRestaurant(req: Request, res: Response, existing: any | null, ownerId: string) {
  const form = await loadForm("restaurant_onboard");
  if (!form) {
    removeUploaded(req.files as UploadedFiles);
    return res.status(404).json({ success: false, message: "Form definition not found" });
  }

  // 1. text values + validation using the rules stored in the form definition
  const values = readFormValues(form.fields, req.body);
  const errors = validateValues(form.fields, values);

  // 2. every chosen cuisine must really exist
  const cuisineIds = (values.cuisineIds as string[]) ?? [];
  if (cuisineIds.length > 0 && !errors.cuisineIds) {
    const found = await Cuisine.countDocuments({ _id: { $in: cuisineIds } });
    if (found !== new Set(cuisineIds).size) errors.cuisineIds = "One of the selected cuisines does not exist";
  }

  if (Object.keys(errors).length > 0) {
    removeUploaded(req.files as UploadedFiles);
    return res.status(400).json({ success: false, message: "Please fix the highlighted fields", errors });
  }

  // 3. images: new uploads win, otherwise keep_<field> urls that really belong to this restaurant
  const files = (req.files ?? {}) as UploadedFiles;
  const sentFiles = !!req.is("multipart/form-data");
  const old = {
    logoUrl: existing?.logoUrl as string | undefined,
    coverImageUrl: existing?.coverImageUrl as string | undefined,
    galleryUrls: (existing?.galleryUrls ?? []) as string[],
  };

  const single = (field: string, current?: string) => {
    if (!sentFiles) return current;
    if (files[field]?.[0]) return fileUrl(req, files[field][0].filename);
    return toArray(req.body[`keep_${field}`]).find((url) => url === current);
  };
  const logoUrl = single("logo", old.logoUrl);
  const coverImageUrl = single("coverImage", old.coverImageUrl);

  let galleryUrls = old.galleryUrls;
  if (sentFiles) {
    const kept = toArray(req.body.keep_gallery).filter((url) => old.galleryUrls.includes(url));
    galleryUrls = [...kept, ...(files.gallery ?? []).map((f) => fileUrl(req, f.filename))].slice(0, 5);
  }

  // 4. save
  const data: Record<string, unknown> = { ...values, logoUrl, coverImageUrl, galleryUrls, formKey: form.formKey, formVersion: form.version };
  delete data.termsAndConditions; // just an "I agree" tick, not stored

  let saved;
  if (existing) {
    // optional fields the user cleared are removed
    for (const field of form.fields) {
      if (field.type !== "image" && field.type !== "images" && !(field.key in values)) data[field.key] = undefined;
    }
    existing.set(data);
    saved = await existing.save();
    [old.logoUrl, old.coverImageUrl, ...old.galleryUrls].forEach((url) => {
      if (![logoUrl, coverImageUrl, ...galleryUrls].includes(url)) removeStoredImage(url);
    });
  } else {
    saved = await Restaurant.create({ ownerId, ...data });
  }

  return res.status(existing ? 200 : 201).json({
    success: true,
    message: existing ? "Restaurant updated" : "Restaurant created",
    data: saved,
  });
}

// ---------------------------------------------------------------- owner routes

export const getMyRestaurant = async (req: AuthRequest, res: Response) => {
  const restaurant = await Restaurant.findOne({ ownerId: req.userId });
  // "no restaurant yet" is normal: the frontend then shows the onboarding form
  return res.status(200).json({ success: true, data: restaurant });
};

export const createMyRestaurant = async (req: AuthRequest, res: Response) => {
  try {
    if (await Restaurant.exists({ ownerId: req.userId })) {
      removeUploaded(req.files as UploadedFiles);
      return res.status(409).json({ success: false, message: "You already have a restaurant. Edit it instead." });
    }
    return await saveRestaurant(req, res, null, req.userId!);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const updateMyRestaurant = async (req: AuthRequest, res: Response) => {
  try {
    const restaurant = await Restaurant.findOne({ ownerId: req.userId });
    if (!restaurant) {
      removeUploaded(req.files as UploadedFiles);
      return res.status(404).json({ success: false, message: "Create your restaurant first" });
    }
    return await saveRestaurant(req, res, restaurant, req.userId!);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/** PUT /owner/restaurant/cuisines  { cuisineIds: [...] }  (the "Link cuisines" page) */
export const setMyCuisines = async (req: AuthRequest, res: Response) => {
  try {
    const restaurant = await Restaurant.findOne({ ownerId: req.userId });
    if (!restaurant) return res.status(404).json({ success: false, message: "Create your restaurant first" });

    const ids = toArray(req.body.cuisineIds);
    if (ids.some((id) => !mongoose.isValidObjectId(id))) {
      return res.status(400).json({ success: false, message: "Invalid cuisine id" });
    }
    if ((await Cuisine.countDocuments({ _id: { $in: ids } })) !== new Set(ids).size) {
      return res.status(400).json({ success: false, message: "One of the selected cuisines does not exist" });
    }
    restaurant.cuisineIds = ids;
    await restaurant.save();
    return res.status(200).json({ success: true, message: "Cuisines saved", data: restaurant });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/** GET /owner/dashboard */
export const getOwnerDashboard = async (req: AuthRequest, res: Response) => {
  try {
    const restaurant = await Restaurant.findOne({ ownerId: req.userId });
    if (!restaurant) {
      return res.status(200).json({ success: true, data: { hasRestaurant: false } });
    }

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const restaurantId = restaurant._id;

    const [categories, menuItems, totalOrders, ordersToday, openOrders, revenue] = await Promise.all([
      Category.countDocuments({ restaurantId }),
      MenuItem.countDocuments({ restaurantId }),
      Order.countDocuments({ restaurantId }),
      Order.countDocuments({ restaurantId, createdAt: { $gte: startOfDay } }),
      Order.countDocuments({ restaurantId, status: { $in: ["placed", "accepted", "preparing", "ready"] } }),
      Order.aggregate([
        { $match: { restaurantId, status: "completed" } },
        { $group: { _id: null, total: { $sum: "$total" } } },
      ]),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        hasRestaurant: true,
        restaurantName: restaurant.name,
        categories,
        menuItems,
        totalOrders,
        ordersToday,
        openOrders,
        revenue: revenue[0]?.total ?? 0,
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// ---------------------------------------------------------------- employee routes

/** GET /admin/restaurants/:id */
export const adminGetRestaurant = async (req: Request, res: Response) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: "Restaurant not found" });
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant) return res.status(404).json({ success: false, message: "Restaurant not found" });
  return res.status(200).json({ success: true, data: restaurant });
};

/** PATCH /admin/restaurants/:id (same form as the owner uses) */
export const adminUpdateRestaurant = async (req: Request, res: Response) => {
  try {
    const restaurant = mongoose.isValidObjectId(req.params.id) ? await Restaurant.findById(req.params.id) : null;
    if (!restaurant) {
      removeUploaded(req.files as UploadedFiles);
      return res.status(404).json({ success: false, message: "Restaurant not found" });
    }
    return await saveRestaurant(req, res, restaurant, String(restaurant.ownerId));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};
