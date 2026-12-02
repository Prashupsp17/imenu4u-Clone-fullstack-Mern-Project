import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import { cuisinesApi, likesApi, restaurantsApi } from "@/lib/api";
import type { RestaurantListParams, RestaurantSort } from "@/lib/api/services/restaurantsApi";
import type { Cuisine, FoodType, Restaurant } from "@/types";
import { logout } from "./authSlice";

export type CostRange = "any" | "budget" | "mid" | "premium";

/** Cost for two: budget = under ₹500, mid = ₹500–1000, premium = above ₹1000 */
export const COST_RANGES: { value: CostRange; label: string; min?: number; max?: number }[] = [
  { value: "any", label: "Any" },
  { value: "budget", label: "Under ₹500", max: 499 },
  { value: "mid", label: "₹500 – ₹1000", min: 500, max: 1000 },
  { value: "premium", label: "Above ₹1000", min: 1001 },
];

export interface Filters {
  search: string;
  cuisineIds: string[];
  foodTypes: FoodType[];
  delivery: boolean;
  pickup: boolean;
  costRange: CostRange;
  sort: RestaurantSort;
  /** Customers only; filtered in the browser using the liked ids. */
  likedOnly: boolean;
}

export const defaultFilters: Filters = {
  search: "",
  cuisineIds: [],
  foodTypes: [],
  delivery: false,
  pickup: false,
  costRange: "any",
  sort: "relevance",
  likedOnly: false,
};

interface RestaurantsState {
  list: Restaurant[];
  cuisines: Cuisine[];
  filters: Filters;
  likedIds: string[];
  /** true once the first list request has finished (success or failure) */
  loaded: boolean;
  loading: boolean;
  error: string | null;
  latestRequestId: string | null;
}

const initialState: RestaurantsState = {
  list: [],
  cuisines: [],
  filters: defaultFilters,
  likedIds: [],
  loaded: false,
  loading: false,
  error: null,
  latestRequestId: null,
};

function toParams(filters: Filters): RestaurantListParams {
  const range = COST_RANGES.find((r) => r.value === filters.costRange);
  return {
    search: filters.search,
    cuisineIds: filters.cuisineIds,
    foodTypes: filters.foodTypes,
    delivery: filters.delivery,
    pickup: filters.pickup,
    minCost: range?.min,
    maxCost: range?.max,
    sort: filters.sort,
  };
}

/** Loads the restaurant list using whatever filters are currently set. */
export const fetchRestaurants = createAsyncThunk<Restaurant[], void, { rejectValue: string }>(
  "restaurants/fetchList",
  async (_, { getState, rejectWithValue }) => {
    const { restaurants } = getState() as { restaurants: RestaurantsState };
    const res = await restaurantsApi.listRestaurants(toParams(restaurants.filters));
    if (!res.success || !Array.isArray(res.data)) {
      return rejectWithValue(res.message ?? "Could not load restaurants");
    }
    return res.data;
  }
);

export const fetchCuisines = createAsyncThunk("restaurants/fetchCuisines", async () => {
  const res = await cuisinesApi.listCuisines();
  return res.success && Array.isArray(res.data) ? res.data : [];
});

/** The ids of the restaurants the logged-in customer has liked. */
export const fetchLikes = createAsyncThunk("restaurants/fetchLikes", async () => {
  const res = await likesApi.getMyLikes();
  return res.success && Array.isArray(res.data) ? res.data : [];
});

/** Updates the heart straight away, and puts it back if the server says no. */
export const toggleLikeThunk = createAsyncThunk<
  void,
  { id: string; liked: boolean },
  { rejectValue: string }
>("restaurants/toggleLike", async ({ id, liked }, { rejectWithValue }) => {
  const res = await likesApi.setLike(id, liked);
  if (!res.success) return rejectWithValue(res.message ?? "Could not update like");
});

function setLiked(state: RestaurantsState, id: string, liked: boolean) {
  const without = state.likedIds.filter((x) => x !== id);
  state.likedIds = liked ? [...without, id] : without;
}

const restaurantsSlice = createSlice({
  name: "restaurants",
  initialState,
  reducers: {
    setFilters(state, action: PayloadAction<Partial<Filters>>) {
      state.filters = { ...state.filters, ...action.payload };
    },
    resetFilters(state) {
      state.filters = defaultFilters;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchRestaurants.pending, (state, action) => {
        state.loading = true;
        state.error = null;
        state.latestRequestId = action.meta.requestId;
      })
      .addCase(fetchRestaurants.fulfilled, (state, action) => {
        // A newer request is on its way: ignore this (older) answer.
        if (state.latestRequestId !== action.meta.requestId) return;
        state.loading = false;
        state.loaded = true;
        state.list = action.payload;
      })
      .addCase(fetchRestaurants.rejected, (state, action) => {
        if (state.latestRequestId !== action.meta.requestId) return;
        state.loading = false;
        state.loaded = true;
        state.list = [];
        state.error = action.payload ?? action.error.message ?? "Could not load restaurants";
      })
      .addCase(fetchCuisines.fulfilled, (state, action) => {
        state.cuisines = action.payload;
      })
      .addCase(fetchLikes.fulfilled, (state, action) => {
        state.likedIds = action.payload;
      })
      .addCase(toggleLikeThunk.pending, (state, action) => {
        setLiked(state, action.meta.arg.id, action.meta.arg.liked);
      })
      .addCase(toggleLikeThunk.rejected, (state, action) => {
        setLiked(state, action.meta.arg.id, !action.meta.arg.liked);
      })
      .addCase(logout, (state) => {
        state.likedIds = [];
        state.filters.likedOnly = false;
      });
  },
});

export const { setFilters, resetFilters } = restaurantsSlice.actions;
export default restaurantsSlice.reducer;
