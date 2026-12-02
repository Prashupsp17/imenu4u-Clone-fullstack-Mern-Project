export type UserRole = "admin" | "restaurant_owner" | "customer";

export interface User {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
}

export type FormFieldType =
  | "text"
  | "email"
  | "password"
  | "tel"
  | "textarea"
  | "number"
  | "url"
  | "checkbox"
  | "radio"
  | "select"
  | "multi-select"
  | "date"
  | "time"
  /** one image file */
  | "image"
  /** several image files (`max` = how many, default 5) */
  | "images";

export interface FormFieldDefinition {
  key: string;
  label: string;
  type: FormFieldType;
  required?: boolean;
  placeholder?: string;
  helpText?: string;
  defaultValue?: unknown;
  options?: { label: string; value: string }[];
  /** Load options from the API instead of `options`, e.g. "cuisines". */
  optionsSource?: string;
  min?: number;
  max?: number;
  /** Regex source the value must match, e.g. "^[0-9]{10}$". */
  pattern?: string;
  minLength?: number;
  maxLength?: number;
  /** Message shown when `pattern` fails, e.g. "Phone must be 10 digits". */
  errorMessage?: string;
  order?: number;
  section?: string;
}

export interface FormDefinition {
  formKey: string;
  version: number;
  fields: FormFieldDefinition[];
}

export type FoodType =
  | "veg"
  | "non-veg"
  | "seafood"
  | "eggetarian"
  | "vegan"
  | "jain"
  | "halal";

export interface Cuisine {
  _id: string;
  name: string;
  slug: string;
}

/** Restaurant as returned by GET /restaurants and GET /restaurants/:id. */
export interface Restaurant {
  _id: string;
  name: string;
  description?: string;
  foodTypes: FoodType[];
  cuisineIds: string[];
  phone?: string;
  email?: string;
  addressLine?: string;
  city: string;
  state?: string;
  pincode?: string;
  openingTime?: string;
  closingTime?: string;
  avgCostForTwo?: number;
  deliveryAvailable?: boolean;
  pickupAvailable?: boolean;
  logoUrl?: string;
  coverImageUrl?: string;
  galleryUrls?: string[];
}

export interface MenuItem {
  _id: string;
  name: string;
  description?: string;
  price: number;
  isVeg?: boolean;
  isAvailable?: boolean;
  imageUrl?: string;
}

export interface MenuCategory {
  _id: string;
  name: string;
  description?: string;
  items: MenuItem[];
}

/** GET /restaurants/:id/menu-tree */
export interface MenuTree {
  categories: MenuCategory[];
}

export interface CartItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  isVeg?: boolean;
  imageUrl?: string;
}

/** What every /cart endpoint returns in `data`. */
export interface CartData {
  restaurantId: string | null;
  restaurantName?: string;
  items: CartItem[];
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: Record<string, string>;
}
export type OrderStatus = "placed" | "accepted" | "preparing" | "ready" | "completed" | "cancelled";

export interface OrderSummary {
  _id: string;
  restaurantId: string;
  restaurantName: string;
  total: number;
  status: OrderStatus;
  deliveryType: "delivery" | "pickup";
  itemCount: number;
  createdAt: string;
  /** Only on owner / employee lists. */
  customerName?: string;
}

export interface OrderLine {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  isVeg?: boolean;
}

/** GET /orders/:id and GET /owner/orders/:id */
export interface Order {
  _id: string;
  restaurantId: string;
  restaurantName: string;
  items: OrderLine[];
  subtotal: number;
  total: number;
  deliveryType: "delivery" | "pickup";
  address?: { line1?: string; city?: string; pincode?: string };
  phone: string;
  notes?: string;
  status: OrderStatus;
  paymentStatus?: string;
  createdAt: string;
  /** Owner view only. */
  customer?: { name: string; phone?: string; email?: string } | null;
  nextStatuses?: OrderStatus[];
}

export interface Category {
  _id: string;
  name: string;
  description?: string;
  sortOrder?: number;
  isActive?: boolean;
  itemCount?: number;
}

export interface OwnerMenuItem extends MenuItem {
  categoryId: string;
  categoryName?: string;
}

export interface OwnerDashboard {
  hasRestaurant: boolean;
  restaurantName?: string;
  categories?: number;
  menuItems?: number;
  totalOrders?: number;
  ordersToday?: number;
  openOrders?: number;
  revenue?: number;
}

export interface AdminDashboard {
  restaurants: number;
  inactiveRestaurants: number;
  owners: number;
  customers: number;
  cuisines: number;
  menuItems: number;
  orders: number;
  ordersToday: number;
}

export interface AdminRestaurant extends Restaurant {
  isActive: boolean;
  owner: { name: string; email: string } | null;
}
