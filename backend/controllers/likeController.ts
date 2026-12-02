import { Response } from "express";
import mongoose from "mongoose";
import { AuthRequest } from "../middleware/auth";
import { Like } from "../models/Like";
import { Restaurant } from "../models/Restaurant";

/** GET /me/likes -> ids of the restaurants this customer liked */
export const getMyLikes = async (req: AuthRequest, res: Response) => {
  const likes = await Like.find({ userId: req.userId }).select("restaurantId").lean();
  return res.status(200).json({ success: true, data: likes.map((l) => String(l.restaurantId)) });
};

/** POST /restaurants/:id/like */
export const likeRestaurant = async (req: AuthRequest, res: Response) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id) || !(await Restaurant.exists({ _id: req.params.id }))) {
      return res.status(404).json({ success: false, message: "Restaurant not found" });
    }
    // upsert: liking twice is harmless
    await Like.updateOne(
      { userId: req.userId, restaurantId: req.params.id },
      { $setOnInsert: { userId: req.userId, restaurantId: req.params.id } },
      { upsert: true }
    );
    return res.status(200).json({ success: true, message: "Liked" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/** DELETE /restaurants/:id/like */
export const unlikeRestaurant = async (req: AuthRequest, res: Response) => {
  if (mongoose.isValidObjectId(req.params.id)) {
    await Like.deleteOne({ userId: req.userId, restaurantId: req.params.id });
  }
  return res.status(200).json({ success: true, message: "Like removed" });
};
