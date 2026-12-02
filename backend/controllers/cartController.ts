import { Response } from "express";
import mongoose from "mongoose";
import { AuthRequest } from "../middleware/auth";
import { Cart } from "../models/Cart";
import { MenuItem } from "../models/MenuItem";
import { Restaurant } from "../models/Restaurant";

const MAX_PER_LINE = 50;

/**
 * The cart is stored as ids + quantities only. Names and prices are looked up from the menu
 * every time, so the customer always sees the current price. Items that were deleted or
 * switched off are dropped from the result.
 */
export async function buildCart(userId: string) {
  const cart = await Cart.findOne({ userId });
  if (!cart || cart.items.length === 0 || !cart.restaurantId) {
    return { restaurantId: null, items: [] as any[] };
  }

  const [restaurant, menuItems] = await Promise.all([
    Restaurant.findById(cart.restaurantId).select("name isActive").lean(),
    MenuItem.find({ _id: { $in: cart.items.map((i: any) => i.menuItemId) } }).lean(),
  ]);
  if (!restaurant || !restaurant.isActive) return { restaurantId: null, items: [] as any[] };

  const byId = new Map(menuItems.map((m) => [String(m._id), m]));
  const items = cart.items
    .map((line: any) => {
      const menuItem = byId.get(String(line.menuItemId));
      if (!menuItem || menuItem.isAvailable === false) return null;
      return {
        menuItemId: String(menuItem._id),
        name: menuItem.name,
        price: menuItem.price,
        quantity: line.quantity,
        isVeg: menuItem.isVeg,
        imageUrl: menuItem.imageUrl,
      };
    })
    .filter(Boolean);

  return {
    restaurantId: items.length > 0 ? String(cart.restaurantId) : null,
    restaurantName: restaurant.name,
    items,
  };
}

const sendCart = async (req: AuthRequest, res: Response, status = 200) =>
  res.status(status).json({ success: true, data: await buildCart(req.userId!) });

/** GET /cart */
export const getCart = async (req: AuthRequest, res: Response) => {
  try {
    return await sendCart(req, res);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/** POST /cart/items  { menuItemId, quantity = 1, replace = false } */
export const addCartItem = async (req: AuthRequest, res: Response) => {
  try {
    const { menuItemId, replace } = req.body;
    const quantity = req.body.quantity === undefined ? 1 : Number(req.body.quantity);

    if (!mongoose.isValidObjectId(menuItemId) || !Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({ success: false, message: "A valid menuItemId and quantity are required" });
    }

    const menuItem = await MenuItem.findById(menuItemId);
    if (!menuItem) return res.status(404).json({ success: false, message: "Menu item not found" });
    if (menuItem.isAvailable === false) {
      return res.status(400).json({ success: false, message: "This item is not available right now" });
    }
    if (!(await Restaurant.exists({ _id: menuItem.restaurantId, isActive: true }))) {
      return res.status(400).json({ success: false, message: "This restaurant is not taking orders" });
    }

    let cart = await Cart.findOne({ userId: req.userId });
    if (!cart) cart = new Cart({ userId: req.userId, items: [] });

    const otherRestaurant = cart.items.length > 0 && String(cart.restaurantId) !== String(menuItem.restaurantId);
    if (otherRestaurant && replace !== true && replace !== "true") {
      return res.status(409).json({ success: false, message: "Your cart has items from another restaurant" });
    }
    if (otherRestaurant) cart.items = [];

    cart.restaurantId = menuItem.restaurantId;
    const line = cart.items.find((i: any) => String(i.menuItemId) === String(menuItem._id));
    if (line) line.quantity = Math.min(line.quantity + quantity, MAX_PER_LINE);
    else cart.items.push({ menuItemId: menuItem._id, quantity: Math.min(quantity, MAX_PER_LINE) });

    await cart.save();
    return await sendCart(req, res);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/** PATCH /cart/items/:menuItemId  { quantity }  (0 removes the line) */
export const updateCartItem = async (req: AuthRequest, res: Response) => {
  try {
    const quantity = Number(req.body.quantity);
    if (!Number.isInteger(quantity) || quantity < 0) {
      return res.status(400).json({ success: false, message: "Quantity must be 0 or more" });
    }

    const cart = await Cart.findOne({ userId: req.userId });
    const line = cart?.items.find((i: any) => String(i.menuItemId) === req.params.menuItemId);
    if (!cart || !line) return res.status(404).json({ success: false, message: "Item is not in your cart" });

    if (quantity === 0) cart.items = cart.items.filter((i: any) => String(i.menuItemId) !== req.params.menuItemId);
    else line.quantity = Math.min(quantity, MAX_PER_LINE);
    if (cart.items.length === 0) cart.restaurantId = null;

    await cart.save();
    return await sendCart(req, res);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/** DELETE /cart/items/:menuItemId */
export const removeCartItem = async (req: AuthRequest, res: Response) => {
  try {
    const cart = await Cart.findOne({ userId: req.userId });
    if (cart) {
      cart.items = cart.items.filter((i: any) => String(i.menuItemId) !== req.params.menuItemId);
      if (cart.items.length === 0) cart.restaurantId = null;
      await cart.save();
    }
    return await sendCart(req, res);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/** DELETE /cart */
export const clearCart = async (req: AuthRequest, res: Response) => {
  try {
    await Cart.deleteOne({ userId: req.userId });
    return await sendCart(req, res);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};
