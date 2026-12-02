import mongoose, { Schema } from "mongoose";

const likeSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    restaurantId: { type: Schema.Types.ObjectId, ref: "Restaurant", required: true },
  },
  { timestamps: true }
);

// A customer can like a restaurant only once.
likeSchema.index({ userId: 1, restaurantId: 1 }, { unique: true });

export const Like = mongoose.models.Like || mongoose.model("Like", likeSchema);
