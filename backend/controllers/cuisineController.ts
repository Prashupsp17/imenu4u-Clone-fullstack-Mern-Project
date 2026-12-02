import { Request, Response } from "express";
import mongoose from "mongoose";
import { Cuisine } from "../models/Cuisine";
import { Restaurant } from "../models/Restaurant";
import { loadForm, readFormValues, validateValues } from "../utils/formUtils";
import { escapeRegex } from "./categoryController";

const FORM_KEY = "cuisine_upsert";

const slugify = (text: string) =>
  text.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const notFound = (res: Response) => res.status(404).json({ success: false, message: "Cuisine not found" });

/** GET /cuisines (public: the home page filters and the onboarding dropdown use it) */
export const listCuisines = async (req: Request, res: Response) => {
  try {
    const cuisines = await Cuisine.find().sort({ name: 1 }).lean();
    return res.status(200).json({ success: true, data: cuisines });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/** GET /cuisines/:id (employee: used to fill the edit form) */
export const getCuisine = async (req: Request, res: Response) => {
  const cuisine = mongoose.isValidObjectId(req.params.id) ? await Cuisine.findById(req.params.id) : null;
  if (!cuisine) return notFound(res);
  return res.status(200).json({ success: true, data: cuisine });
};

/** Validates the form + unique name/slug. Sends the 400 itself and returns null on failure. */
async function readCuisine(req: Request, res: Response, ignoreId?: string) {
  const form = await loadForm(FORM_KEY);
  if (!form) {
    res.status(404).json({ success: false, message: "Form definition not found" });
    return null;
  }

  const values = readFormValues(form.fields, req.body);
  const errors = validateValues(form.fields, values);

  if (!errors.name) {
    values.slug = (values.slug as string | undefined) ?? slugify(String(values.name));
    const notSelf = ignoreId ? { _id: { $ne: ignoreId } } : {};
    if (await Cuisine.exists({ ...notSelf, name: new RegExp(`^${escapeRegex(String(values.name))}$`, "i") })) {
      errors.name = "This cuisine already exists";
    } else if (await Cuisine.exists({ ...notSelf, slug: values.slug })) {
      errors.slug = "This slug is already used";
    }
  }

  if (Object.keys(errors).length > 0) {
    res.status(400).json({ success: false, message: "Please fix the highlighted fields", errors });
    return null;
  }
  return values;
}

/** POST /cuisines */
export const createCuisine = async (req: Request, res: Response) => {
  try {
    const values = await readCuisine(req, res);
    if (!values) return;
    const cuisine = await Cuisine.create(values);
    return res.status(201).json({ success: true, message: "Cuisine created", data: cuisine });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/** PATCH /cuisines/:id */
export const updateCuisine = async (req: Request, res: Response) => {
  try {
    const cuisine = mongoose.isValidObjectId(req.params.id) ? await Cuisine.findById(req.params.id) : null;
    if (!cuisine) return notFound(res);

    const values = await readCuisine(req, res, req.params.id);
    if (!values) return;

    cuisine.set({ ...values, description: values.description });
    await cuisine.save();
    return res.status(200).json({ success: true, message: "Cuisine updated", data: cuisine });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/** DELETE /cuisines/:id (blocked while a restaurant still serves it) */
export const deleteCuisine = async (req: Request, res: Response) => {
  try {
    const cuisine = mongoose.isValidObjectId(req.params.id) ? await Cuisine.findById(req.params.id) : null;
    if (!cuisine) return notFound(res);

    const inUse = await Restaurant.countDocuments({ cuisineIds: cuisine._id });
    if (inUse > 0) {
      return res.status(409).json({ success: false, message: `${inUse} restaurant(s) still serve this cuisine, so it can't be deleted.` });
    }
    await cuisine.deleteOne();
    return res.status(200).json({ success: true, message: "Cuisine deleted" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};
