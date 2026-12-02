import { Request, Response } from "express";
import mongoose from "mongoose";
import { AuthRequest } from "../middleware/auth";
import { Cart } from "../models/Cart";
import { Order } from "../models/Order";
import { Restaurant } from "../models/Restaurant";
import { loadForm, readFormValues, validateValues } from "../utils/formUtils";
import { buildCart } from "./cartController";

const notFound = (res: Response) => res.status(404).json({ success: false, message: "Order not found" });

// What an order can become next. Anything not listed is a dead end (completed, cancelled).
const NEXT_STATUS: Record<string, string[]> = {
  placed: ["accepted", "cancelled"],
  accepted: ["preparing", "cancelled"],
  preparing: ["ready"],
  ready: ["completed"],
};

const summary = (order: any) => ({
  _id: order._id,
  restaurantId: order.restaurantId,
  restaurantName: order.restaurantName,
  total: order.total,
  status: order.status,
  deliveryType: order.deliveryType,
  itemCount: (order.items ?? []).reduce((sum: number, i: any) => sum + i.quantity, 0),
  createdAt: order.createdAt,
});

// ------------------------------------------------------------------ customer

/** POST /orders/checkout  { formKey, formVersion, values: {...} } */
export const checkout = async (req: AuthRequest, res: Response) => {
  try {
    const form = await loadForm("checkout");
    if (!form) return res.status(404).json({ success: false, message: "Form definition not found" });

    const values = readFormValues(form.fields, req.body);
    const errors = validateValues(form.fields, values);

    // these are only needed when the order is delivered
    if (values.deliveryType === "delivery") {
      for (const [key, label] of [["line1", "Delivery address"], ["city", "City"], ["pincode", "Pincode"]] as const) {
        if (!values[key] && !errors[key]) errors[key] = `${label} is required for delivery`;
      }
    }

    const cart = await buildCart(req.userId!);
    if (!cart.restaurantId || cart.items.length === 0) {
      return res.status(400).json({ success: false, message: "Your cart is empty" });
    }

    const restaurant = await Restaurant.findById(cart.restaurantId).lean();
    if (!restaurant || !restaurant.isActive) {
      return res.status(400).json({ success: false, message: "This restaurant is not taking orders" });
    }
    if (values.deliveryType === "delivery" && !restaurant.deliveryAvailable) {
      errors.deliveryType = "This restaurant does not deliver. Choose pickup.";
    }
    if (values.deliveryType === "pickup" && !restaurant.pickupAvailable) {
      errors.deliveryType = "This restaurant does not offer pickup. Choose delivery.";
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ success: false, message: "Please fix the highlighted fields", errors });
    }

    const subtotal = cart.items.reduce((sum: number, i: any) => sum + i.price * i.quantity, 0);
    const order = await Order.create({
      customerId: req.userId,
      restaurantId: restaurant._id,
      restaurantName: restaurant.name,
      items: cart.items.map((i: any) => ({ menuItemId: i.menuItemId, name: i.name, price: i.price, quantity: i.quantity, isVeg: i.isVeg })),
      subtotal,
      total: subtotal,
      deliveryType: values.deliveryType,
      address: values.deliveryType === "delivery" ? { line1: values.line1, city: values.city, pincode: values.pincode } : undefined,
      phone: values.phone,
      notes: values.notes,
      formKey: form.formKey,
      formVersion: form.version,
    });

    await Cart.deleteOne({ userId: req.userId });
    return res.status(201).json({
      success: true,
      message: "Order placed",
      data: { orderId: order._id, status: order.status, total: order.total },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/** GET /orders */
export const listMyOrders = async (req: AuthRequest, res: Response) => {
  const orders = await Order.find({ customerId: req.userId }).sort({ createdAt: -1 }).lean();
  return res.status(200).json({ success: true, data: orders.map(summary) });
};

/** GET /orders/:id */
export const getMyOrder = async (req: AuthRequest, res: Response) => {
  const order = mongoose.isValidObjectId(req.params.id)
    ? await Order.findOne({ _id: req.params.id, customerId: req.userId }).lean()
    : null;
  if (!order) return notFound(res);
  return res.status(200).json({ success: true, data: order });
};

/** POST /orders/:id/cancel (customers can cancel until the restaurant accepts) */
export const cancelMyOrder = async (req: AuthRequest, res: Response) => {
  const order = mongoose.isValidObjectId(req.params.id)
    ? await Order.findOne({ _id: req.params.id, customerId: req.userId })
    : null;
  if (!order) return notFound(res);
  if (order.status !== "placed") {
    return res.status(409).json({ success: false, message: "The restaurant has already accepted this order, so it can't be cancelled." });
  }
  order.status = "cancelled";
  await order.save();
  return res.status(200).json({ success: true, message: "Order cancelled", data: order });
};

// ------------------------------------------------------------------ owner

/** GET /owner/orders?status=placed */
export const listOwnerOrders = async (req: AuthRequest, res: Response) => {
  const restaurant = await Restaurant.findOne({ ownerId: req.userId }).select("_id");
  if (!restaurant) return res.status(200).json({ success: true, data: [] });

  const filter: Record<string, unknown> = { restaurantId: restaurant._id };
  if (typeof req.query.status === "string" && req.query.status) filter.status = req.query.status;

  const orders = await Order.find(filter).sort({ createdAt: -1 }).populate("customerId", "name phone").lean();
  return res.status(200).json({
    success: true,
    data: orders.map((o: any) => ({ ...summary(o), customerName: o.customerId?.name ?? "Customer" })),
  });
};

/** GET /owner/orders/:id */
export const getOwnerOrder = async (req: AuthRequest, res: Response) => {
  const restaurant = await Restaurant.findOne({ ownerId: req.userId }).select("_id");
  const order =
    restaurant && mongoose.isValidObjectId(req.params.id)
      ? await Order.findOne({ _id: req.params.id, restaurantId: restaurant._id }).populate("customerId", "name phone email").lean()
      : null;
  if (!order) return notFound(res);

  const { customerId, ...rest } = order as any;
  return res.status(200).json({
    success: true,
    data: { ...rest, customer: customerId ? { name: customerId.name, phone: customerId.phone, email: customerId.email } : null, nextStatuses: NEXT_STATUS[order.status] ?? [] },
  });
};

/** PATCH /orders/:id/status  { status }  (restaurant owner of that order, or an employee) */
export const updateOrderStatus = async (req: AuthRequest, res: Response) => {
  try {
    const order = mongoose.isValidObjectId(req.params.id) ? await Order.findById(req.params.id) : null;
    if (!order) return notFound(res);

    if (req.role === "owner") {
      const mine = await Restaurant.exists({ _id: order.restaurantId, ownerId: req.userId });
      if (!mine) return notFound(res);
    }

    const next = String(req.body.status ?? "");
    if (!(NEXT_STATUS[order.status] ?? []).includes(next)) {
      return res.status(400).json({ success: false, message: `An order that is "${order.status}" can't change to "${next}"` });
    }
    order.status = next;
    await order.save();
    return res.status(200).json({ success: true, message: "Status updated", data: { _id: order._id, status: order.status, nextStatuses: NEXT_STATUS[order.status] ?? [] } });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// ------------------------------------------------------------------ employee

/** GET /admin/orders */
export const listAllOrders = async (req: Request, res: Response) => {
  const orders = await Order.find().sort({ createdAt: -1 }).limit(200).populate("customerId", "name").lean();
  return res.status(200).json({
    success: true,
    data: orders.map((o: any) => ({ ...summary(o), customerName: o.customerId?.name ?? "Customer" })),
  });
};
