import mongoose, { Schema } from "mongoose";

const cuisineSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, trim: true },
  },
  { timestamps: true }
);

export const Cuisine = mongoose.models.Cuisine || mongoose.model("Cuisine", cuisineSchema);
