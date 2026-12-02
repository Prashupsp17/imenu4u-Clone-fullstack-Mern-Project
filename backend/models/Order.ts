import mongoose, { Schema } from "mongoose";

export const ORDER_STATUSES = ["placed", "accepted", "preparing", "ready", "completed", "cancelled"] as const;

const orderSchema = new Schema(
  {
    customerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    restaurantId: { type: Schema.Types.ObjectId, ref: "Restaurant", required: true, index: true },
    restaurantName: { type: String, required: true },
    // Prices are copied into the order so later menu changes don't rewrite history.
    items: [
      {
        _id: false,
        menuItemId: { type: Schema.Types.ObjectId, ref: "MenuItem" },
        name: String,
        price: Number,
        quantity: Number,
        isVeg: Boolean,
      },
    ],
    subtotal: { type: Number, required: true },
    total: { type: Number, required: true },
    deliveryType: { type: String, enum: ["delivery", "pickup"], required: true },
    address: { line1: String, city: String, pincode: String },
    phone: { type: String, required: true },
    notes: String,
    status: { type: String, enum: ORDER_STATUSES, default: "placed" },
    paymentStatus: { type: String, default: "paid (test)" },
    formKey: String,
    formVersion: Number,
  },
  { timestamps: true }
);

export const Order = mongoose.models.Order || mongoose.model("Order", orderSchema);
