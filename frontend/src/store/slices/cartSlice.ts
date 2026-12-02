import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { cartApi } from "@/lib/api";
import type { CartData, CartItem, MenuItem } from "@/types";
import { logout } from "./authSlice";

interface CartState {
  restaurantId: string | null;
  restaurantName: string | null;
  items: CartItem[];
  /** true once the cart has been fetched for the current login */
  loaded: boolean;
  loading: boolean;
  /** requests in flight; the server copy is only applied when the last one lands */
  inFlight: number;
  error: string | null;
}

const initialState: CartState = {
  restaurantId: null,
  restaurantName: null,
  items: [],
  loaded: false,
  loading: false,
  inFlight: 0,
  error: null,
};

type ThunkConfig = { rejectValue: string };

/** Accepts the backend's cart (or null for "no cart") and makes sure the shape is safe to render. */
function toCart(data: CartData | null | undefined): CartData {
  const items = Array.isArray(data?.items) ? data.items : [];
  return {
    restaurantId: items.length > 0 ? (data?.restaurantId ?? null) : null,
    restaurantName: data?.restaurantName,
    items,
  };
}

const FAILED = "Cart update failed";

export const fetchCart = createAsyncThunk<CartData, void, ThunkConfig>(
  "cart/fetch",
  async (_, { rejectWithValue }) => {
    const res = await cartApi.getCart();
    return res.success ? toCart(res.data) : rejectWithValue(res.message ?? "Cart unavailable");
  }
);

export interface AddToCartArg {
  restaurantId: string;
  restaurantName: string;
  item: Pick<MenuItem, "_id" | "name" | "price" | "isVeg" | "imageUrl">;
  /** true = empty the cart first (the customer agreed to switch restaurants) */
  replace?: boolean;
}

export const addToCart = createAsyncThunk<CartData, AddToCartArg, ThunkConfig>(
  "cart/add",
  async ({ item, replace }, { dispatch, rejectWithValue }) => {
    const res = await cartApi.addCartItem(item._id, 1, replace);
    if (res.success) return toCart(res.data);
    dispatch(fetchCart()); // undo the optimistic add
    return rejectWithValue(res.message ?? FAILED);
  }
);

/** Sets the quantity of one line (0 removes it). */
export const setItemQuantity = createAsyncThunk<
  CartData,
  { menuItemId: string; quantity: number },
  ThunkConfig
>("cart/setQuantity", async ({ menuItemId, quantity }, { dispatch, rejectWithValue }) => {
  const res =
    quantity <= 0
      ? await cartApi.removeCartItem(menuItemId)
      : await cartApi.updateCartItem(menuItemId, quantity);
  if (res.success) return toCart(res.data);
  dispatch(fetchCart()); // undo the optimistic change
  return rejectWithValue(res.message ?? FAILED);
});

export const clearCartThunk = createAsyncThunk<CartData, void, ThunkConfig>(
  "cart/clear",
  async (_, { rejectWithValue }) => {
    const res = await cartApi.clearCart();
    return res.success ? toCart(res.data) : rejectWithValue(res.message ?? FAILED);
  }
);
function applyServerCart(state: CartState, cart: CartData) {
  state.restaurantId = cart.restaurantId;
  state.restaurantName = cart.restaurantName ?? null;
  state.items = cart.items;
}

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCart.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchCart.fulfilled, (state, action) => {
        state.loading = false;
        state.loaded = true;
        if (state.inFlight === 0) applyServerCart(state, action.payload);
      })
      .addCase(fetchCart.rejected, (state, action) => {
        state.loading = false;
        state.loaded = true;
        state.error = action.payload ?? action.error.message ?? "Cart unavailable";
      })

      // Add: show it straight away, then take the server's version.
      .addCase(addToCart.pending, (state, action) => {
        const { restaurantId, restaurantName, item, replace } = action.meta.arg;
        state.inFlight += 1;
        state.error = null;
        if (replace || (state.restaurantId && state.restaurantId !== restaurantId)) {
          state.items = [];
        }
        state.restaurantId = restaurantId;
        state.restaurantName = restaurantName;
        const line = state.items.find((i) => i.menuItemId === item._id);
        if (line) line.quantity += 1;
        else {
          state.items.push({
            menuItemId: item._id,
            name: item.name,
            price: item.price,
            quantity: 1,
            isVeg: item.isVeg,
            imageUrl: item.imageUrl,
          });
        }
      })
      .addCase(addToCart.fulfilled, (state, action) => {
        state.inFlight -= 1;
        if (state.inFlight === 0) applyServerCart(state, action.payload);
      })
      .addCase(addToCart.rejected, (state, action) => {
        state.inFlight -= 1;
        state.error = action.payload ?? action.error.message ?? "Could not add to cart";
      })

      .addCase(setItemQuantity.pending, (state, action) => {
        const { menuItemId, quantity } = action.meta.arg;
        state.inFlight += 1;
        state.error = null;
        if (quantity <= 0) state.items = state.items.filter((i) => i.menuItemId !== menuItemId);
        else {
          const line = state.items.find((i) => i.menuItemId === menuItemId);
          if (line) line.quantity = quantity;
        }
        if (state.items.length === 0) state.restaurantId = null;
      })
      .addCase(setItemQuantity.fulfilled, (state, action) => {
        state.inFlight -= 1;
        if (state.inFlight === 0) applyServerCart(state, action.payload);
      })
      .addCase(setItemQuantity.rejected, (state, action) => {
        state.inFlight -= 1;
        state.error = action.payload ?? action.error.message ?? "Could not update cart";
      })

      .addCase(clearCartThunk.fulfilled, (state, action) => {
        applyServerCart(state, action.payload);
      })
      .addCase(clearCartThunk.rejected, (state, action) => {
        state.error = action.payload ?? action.error.message ?? "Could not clear cart";
      })

      .addCase(logout, () => initialState);
  },
});

export const selectCartCount = (state: { cart: CartState }) =>
  state.cart.items.reduce((sum, i) => sum + i.quantity, 0);
export const selectCartTotal = (state: { cart: CartState }) =>
  state.cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0);

export default cartSlice.reducer;
