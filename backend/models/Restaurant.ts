import mongoose, { Schema } from "mongoose";

const restaurantSchema = new Schema(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },

    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    foodTypes: { type: [String], default: [] },
    cuisineIds: [{ type: Schema.Types.ObjectId, ref: "Cuisine" }],

    phone: { type: String, required: true },
    email: { type: String, trim: true },

    addressLine: { type: String, required: true },
    city: { type: String, required: true },
    state: String,
    pincode: { type: String, required: true },

    openingTime: String,
    closingTime: String,
    avgCostForTwo: Number,
    deliveryAvailable: { type: Boolean, default: false },
    pickupAvailable: { type: Boolean, default: false },

    logoUrl: String,
    coverImageUrl: String,
    galleryUrls: { type: [String], default: [] },

    isActive: { type: Boolean, default: true },
    formKey: String,
    formVersion: Number,
  },
  { timestamps: true }
);

export const Restaurant =
  mongoose.models.Restaurant || mongoose.model("Restaurant", restaurantSchema);
