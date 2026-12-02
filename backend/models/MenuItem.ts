import mongoose, { Schema } from "mongoose";

const menuItemSchema = new Schema(
  {
    restaurantId: { type: Schema.Types.ObjectId, ref: "Restaurant", required: true, index: true },
    categoryId: { type: Schema.Types.ObjectId, ref: "Category", required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    price: { type: Number, required: true, min: 0 },
    isVeg: { type: Boolean, default: true },
    isAvailable: { type: Boolean, default: true },
    imageUrl: String,
    formKey: String,
    formVersion: Number,
  },
  { timestamps: true }
);

export const MenuItem = mongoose.models.MenuItem || mongoose.model("MenuItem", menuItemSchema);
