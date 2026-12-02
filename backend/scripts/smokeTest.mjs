// End-to-end API check. Needs the backend running (npm run dev). Run from the backend folder:
//   node scripts/smokeTest.mjs
// It creates demo.* accounts and data (see cleanupDemo.ts to remove them again).

const BASE = process.env.API_URL ?? "http://localhost:5001/api";
const PASSWORD = "Test@1234";

// 1x1 PNG, used as the "uploaded" image
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);
const png = (name) => new File([PNG], name, { type: "image/png" });

let passed = 0;
let failed = 0;
function check(label, ok, detail = "") {
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? "  PASS" : "  FAIL"}  ${label}${!ok && detail ? `  -> ${detail}` : ""}`);
}
const section = (title) => console.log(`\n== ${title}`);

/** Tiny HTTP client that remembers the login cookie, like a browser. */
function client() {
  let cookie = "";
  async function call(method, path, body) {
    const headers = {};
    if (cookie) headers.cookie = cookie;
    let payload;
    if (body instanceof FormData) payload = body;
    else if (body !== undefined) {
      headers["content-type"] = "application/json";
      payload = JSON.stringify(body);
    }
    const res = await fetch(BASE + path, { method, headers, body: payload });
    const set = res.headers.getSetCookie?.() ?? [];
    for (const line of set) {
      const pair = line.split(";")[0];
      if (pair.startsWith("token=")) cookie = pair.length > 6 ? pair : "";
    }
    let json = null;
    try {
      json = await res.json();
    } catch {}
    return { status: res.status, ...(json ?? {}) };
  }
  return {
    get: (p) => call("GET", p),
    post: (p, b) => call("POST", p, b),
    patch: (p, b) => call("PATCH", p, b),
    put: (p, b) => call("PUT", p, b),
    del: (p) => call("DELETE", p),
  };
}

function restaurantForm(cuisineIds, overrides = {}) {
  const v = {
    name: "Demo Bistro",
    description: "A demo restaurant created by the smoke test.",
    phone: "9876543210",
    email: "hello@demobistro.example.com",
    addressLine: "21 Test Street",
    city: "Pune",
    state: "Maharashtra",
    pincode: "411001",
    openingTime: "10:00",
    closingTime: "23:00",
    avgCostForTwo: "650",
    deliveryAvailable: "true",
    pickupAvailable: "true",
    termsAndConditions: "true",
    ...overrides,
  };
  const fd = new FormData();
  fd.append("formKey", "restaurant_onboard");
  fd.append("formVersion", "1");
  for (const [k, val] of Object.entries(v)) fd.append(k, val);
  for (const t of overrides.foodTypes ?? ["veg", "non-veg", "seafood"]) fd.append("foodTypes", t);
  for (const id of cuisineIds) fd.append("cuisineIds", id);
  return fd;
}

async function main() {
  const anon = client();
  const owner = client();
  const customer = client();
  const employee = client();

  // ------------------------------------------------------------------ public
  section("Public APIs");
  const cuisines = await anon.get("/cuisines");
  check("GET /cuisines returns the seeded cuisines", cuisines.data?.length >= 11, JSON.stringify(cuisines).slice(0, 120));
  const list = await anon.get("/restaurants");
  check("GET /restaurants returns 20+ restaurants", list.data?.length >= 20);
  const seafood = await anon.get("/restaurants?foodTypes=seafood");
  check("filter foodTypes=seafood returns only seafood places", seafood.data?.length >= 2 && seafood.data.every((r) => r.foodTypes.includes("seafood")));
  const cheap = await anon.get("/restaurants?maxCost=499&sort=cost_asc");
  check("filter maxCost=499 sorted cost_asc", cheap.data?.length > 0 && cheap.data.every((r) => r.avgCostForTwo <= 499) && cheap.data[0].avgCostForTwo <= cheap.data.at(-1).avgCostForTwo);
  const dish = await anon.get("/restaurants?search=pani%20puri");
  check("search finds restaurants by dish name", dish.data?.length >= 1, JSON.stringify(dish.data?.map((r) => r.name)));
  const delivery = await anon.get("/restaurants?delivery=true&pickup=true");
  check("filter delivery + pickup", delivery.data?.every((r) => r.deliveryAvailable && r.pickupAvailable));
  const north = cuisines.data.find((c) => c.slug === "north-indian");
  const byCuisine = await anon.get(`/restaurants?cuisineIds=${north._id}`);
  check("filter by cuisine id", byCuisine.data?.length > 0 && byCuisine.data.every((r) => r.cuisineIds.includes(north._id)));
  const form = await anon.get("/forms/restaurant_onboard");
  check("GET /forms/restaurant_onboard returns the form", form.data?.fields?.some((f) => f.key === "foodTypes" && f.type === "multi-select"), JSON.stringify(form).slice(0, 100));
  check("no cookie -> 401 on /auth/me", (await anon.get("/auth/me")).status === 401);
  check("no cookie -> 401 on /cart", (await anon.get("/cart")).status === 401);

  // ---------------------------------------------------------------- owner auth
  section("Owner: register, login");
  let res = await owner.post("/auth/register", { name: "Demo Owner", email: "demo.owner@imenu4u.test", phone: "9000011111", password: PASSWORD, confirmPassword: PASSWORD });
  check("register merchant (201)", res.status === 201, res.message);
  check("duplicate email rejected (409)", (await anon.post("/auth/register", { name: "x", email: "demo.owner@imenu4u.test", password: PASSWORD, confirmPassword: PASSWORD })).status === 409);
  res = await owner.get("/auth/me");
  check("GET /auth/me works with the cookie", res.data?.email === "demo.owner@imenu4u.test" && res.data?.role === "owner", JSON.stringify(res));
  check("owner has no restaurant yet (data null)", (await owner.get("/owner/restaurant")).data === null);
  check("owner dashboard before restaurant", (await owner.get("/owner/dashboard")).data?.hasRestaurant === false);

  // ------------------------------------------------------ restaurant onboarding
  section("Owner: restaurant onboarding form");
  const cuisineIds = ["north-indian", "chinese"].map((s) => cuisines.data.find((c) => c.slug === s)._id);

  const bad = new FormData();
  bad.append("formKey", "restaurant_onboard");
  bad.append("name", "A");
  bad.append("phone", "123");
  bad.append("foodTypes", "pizza");
  res = await owner.post("/owner/restaurant", bad);
  check("invalid form -> 400 with field errors", res.status === 400 && res.errors?.name && res.errors?.phone && res.errors?.foodTypes && res.errors?.addressLine && res.errors?.termsAndConditions, JSON.stringify(res.errors));

  const withCuisineGone = restaurantForm(["64b64b64b64b64b64b64b64b"]);
  res = await owner.post("/owner/restaurant", withCuisineGone);
  check("unknown cuisine id rejected", res.status === 400 && res.errors?.cuisineIds, JSON.stringify(res.errors));

  const create = restaurantForm(cuisineIds);
  create.append("logo", png("logo.png"));
  create.append("coverImage", png("cover.png"));
  create.append("gallery", png("g1.png"));
  create.append("gallery", png("g2.png"));
  res = await owner.post("/owner/restaurant", create);
  check("create restaurant (201)", res.status === 201 && res.data?.name === "Demo Bistro", JSON.stringify(res).slice(0, 200));
  const restaurant = res.data;
  check("restaurant has ownerId, formKey, formVersion", !!restaurant?.ownerId && restaurant.formKey === "restaurant_onboard" && restaurant.formVersion === 1);
  check("restaurant stores 3 food types and 2 cuisines", restaurant?.foodTypes?.length === 3 && restaurant?.cuisineIds?.length === 2);
  check("logo, cover and 2 gallery images saved as urls", !!restaurant?.logoUrl && !!restaurant?.coverImageUrl && restaurant?.galleryUrls?.length === 2);
  const img = restaurant?.logoUrl ? await fetch(restaurant.logoUrl) : { status: 0 };
  check("uploaded image is served at /uploads", img.status === 200 && img.headers?.get("content-type")?.startsWith("image/"), String(img.status));
  check("duplicate create -> 409", (await owner.post("/owner/restaurant", restaurantForm(cuisineIds))).status === 409);

  const notImage = restaurantForm(cuisineIds);
  notImage.append("logo", new File([Buffer.from("hello")], "x.txt", { type: "text/plain" }));
  check("non-image upload rejected (400)", (await owner.patch("/owner/restaurant", notImage)).status === 400);

  const edit = restaurantForm(cuisineIds, { name: "Demo Bistro & Grill", avgCostForTwo: "700", pickupAvailable: "false" });
  edit.append("keep_logo", restaurant.logoUrl);
  edit.append("keep_gallery", restaurant.galleryUrls[0]);
  res = await owner.patch("/owner/restaurant", edit);
  check("edit restaurant (200): name, cost, pickup changed", res.status === 200 && res.data?.name === "Demo Bistro & Grill" && res.data?.avgCostForTwo === 700 && res.data?.pickupAvailable === false, JSON.stringify(res).slice(0, 200));
  check("edit keeps logo, drops cover and one gallery image", res.data?.logoUrl === restaurant.logoUrl && !res.data?.coverImageUrl && res.data?.galleryUrls?.length === 1);
  const mine = await owner.get("/owner/restaurant");
  check("GET /owner/restaurant returns the saved restaurant", mine.data?._id === restaurant._id);
  res = await owner.put("/owner/restaurant/cuisines", { cuisineIds: [cuisineIds[0]] });
  check("PUT /owner/restaurant/cuisines links cuisines", res.status === 200 && res.data?.cuisineIds?.length === 1);
  // put the pickup option back on for the ordering tests
  const restore = restaurantForm(cuisineIds, { name: "Demo Bistro & Grill", avgCostForTwo: "700" });
  restore.append("keep_logo", restaurant.logoUrl);
  restore.append("keep_gallery", restaurant.galleryUrls[0]);
  res = await owner.patch("/owner/restaurant", restore);
  check("restaurant saved again with delivery + pickup", res.data?.pickupAvailable === true && res.data?.deliveryAvailable === true);

  // ----------------------------------------------------------------- categories
  section("Owner: categories (category_upsert form)");
  res = await owner.post("/owner/categories", { formKey: "category_upsert", formVersion: 1, values: { name: "S" } });
  check("category with too-short name -> 400", res.status === 400 && res.errors?.name, JSON.stringify(res.errors));
  res = await owner.post("/owner/categories", { formKey: "category_upsert", formVersion: 1, values: { name: "Starters", description: "Light bites", sortOrder: 1, isActive: true } });
  check("create category Starters (201)", res.status === 201 && String(res.data?.restaurantId) === restaurant._id, JSON.stringify(res).slice(0, 160));
  const starters = res.data;
  res = await owner.post("/owner/categories", { formKey: "category_upsert", formVersion: 1, values: { name: "Main Course", sortOrder: 2, isActive: true } });
  const mains = res.data;
  check("create category Main Course", res.status === 201);
  res = await owner.post("/owner/categories", { formKey: "category_upsert", formVersion: 1, values: { name: "starters" } });
  check("duplicate category name -> 400", res.status === 400 && res.errors?.name);
  res = await owner.post("/owner/categories", { formKey: "category_upsert", formVersion: 1, values: { name: "Temporary" } });
  const temp = res.data;
  res = await owner.patch(`/categories/${starters._id}`, { formKey: "category_upsert", formVersion: 1, values: { name: "Starters & Snacks", description: "Light bites", sortOrder: 1, isActive: true } });
  check("edit category name", res.status === 200 && res.data?.name === "Starters & Snacks");
  check("delete empty category", (await owner.del(`/categories/${temp._id}`)).status === 200);
  res = await owner.get("/owner/categories");
  check("list categories (2 left)", res.data?.length === 2 && res.data.every((c) => c.itemCount === 0));

  // ----------------------------------------------------------------- menu items
  section("Owner: menu items (menu_item_upsert form, with image)");
  function menuForm(values, withImage) {
    const fd = new FormData();
    fd.append("formKey", "menu_item_upsert");
    fd.append("formVersion", "1");
    for (const [k, v] of Object.entries(values)) fd.append(k, String(v));
    if (withImage) fd.append("image", png("dish.png"));
    return fd;
  }
  res = await owner.post("/owner/menus", menuForm({ name: "P", categoryId: starters._id, price: 0, isVeg: "true", isAvailable: "true" }));
  check("invalid menu item -> 400 (name, price)", res.status === 400 && res.errors?.name && res.errors?.price, JSON.stringify(res.errors));
  res = await owner.post("/owner/menus", menuForm({ name: "Spring Rolls", categoryId: "64b64b64b64b64b64b64b64b", price: 150, isVeg: "true", isAvailable: "true" }));
  check("category that is not yours -> 400", res.status === 400 && res.errors?.categoryId, JSON.stringify(res.errors));

  res = await owner.post("/owner/menus", menuForm({ name: "Veg Spring Rolls", description: "Crispy rolls", categoryId: starters._id, price: 150, isVeg: "true", isAvailable: "true" }, true));
  check("create menu item with image (201)", res.status === 201 && !!res.data?.imageUrl && res.data?.price === 150, JSON.stringify(res).slice(0, 160));
  const rolls = res.data;
  res = await owner.post("/owner/menus", menuForm({ name: "Chicken Wings", categoryId: starters._id, price: 280, isVeg: "false", isAvailable: "true" }));
  const wings = res.data;
  res = await owner.post("/owner/menus", menuForm({ name: "Paneer Butter Masala", categoryId: mains._id, price: 320, isVeg: "true", isAvailable: "true" }, true));
  const paneer = res.data;
  res = await owner.post("/owner/menus", menuForm({ name: "Butter Chicken", categoryId: mains._id, price: 380, isVeg: "false", isAvailable: "true" }));
  check("created 4 menu items", [rolls, wings, paneer, res.data].every((m) => m?._id));

  const editItem = menuForm({ name: "Veg Spring Rolls", description: "Crispy rolls", categoryId: starters._id, price: 170, isVeg: "true", isAvailable: "true" });
  editItem.append("keep_image", rolls.imageUrl);
  res = await owner.patch(`/menus/${rolls._id}`, editItem);
  check("edit menu item price 150 -> 170, keeps image", res.status === 200 && res.data?.price === 170 && res.data?.imageUrl === rolls.imageUrl);
  res = await owner.patch(`/menus/${wings._id}/availability`, { isAvailable: false });
  check("switch an item off (availability)", res.status === 200 && res.data?.isAvailable === false);
  res = await owner.patch(`/menus/${wings._id}/availability`, { isAvailable: true });
  res = await owner.get("/owner/menus");
  check("list menu items with category names", res.data?.length === 4 && res.data.every((m) => m.categoryName));
  res = await owner.get("/owner/categories");
  check("category item counts (2 + 2)", res.data?.every((c) => c.itemCount === 2), JSON.stringify(res.data?.map((c) => c.itemCount)));
  check("cannot delete a category that has items (409)", (await owner.del(`/categories/${starters._id}`)).status === 409);

  const tree = await anon.get(`/restaurants/${restaurant._id}/menu-tree`);
  check("public menu-tree: 2 categories with items", tree.data?.categories?.length === 2 && tree.data.categories.every((c) => c.items.length === 2));

  // ------------------------------------------------------------------- customer
  section("Customer: register, like, cart");
  res = await customer.post("/auth/register/customer", { name: "Demo Customer", email: "demo.customer@imenu4u.test", phone: "9000022222", password: PASSWORD });
  check("register customer (201)", res.status === 201 && res.data?.user?.role === "customer", res.message);
  check("customer cannot open owner API (403)", (await customer.get("/owner/restaurant")).status === 403);
  check("owner cannot use the cart (403)", (await owner.get("/cart")).status === 403);

  check("like restaurant", (await customer.post(`/restaurants/${restaurant._id}/like`)).status === 200);
  await customer.post(`/restaurants/${restaurant._id}/like`);
  res = await customer.get("/me/likes");
  check("GET /me/likes has it once", res.data?.filter((id) => id === restaurant._id).length === 1);
  await customer.del(`/restaurants/${restaurant._id}/like`);
  res = await customer.get("/me/likes");
  check("unlike removes it", !res.data?.includes(restaurant._id));
  await customer.post(`/restaurants/${restaurant._id}/like`);

  res = await customer.get("/cart");
  check("cart starts empty", res.data?.restaurantId === null && res.data?.items?.length === 0);
  res = await customer.post("/cart/items", { menuItemId: rolls._id, quantity: 1 });
  check("add to cart", res.status === 200 && res.data?.items?.[0]?.name === "Veg Spring Rolls" && res.data?.restaurantName === "Demo Bistro & Grill", JSON.stringify(res).slice(0, 200));
  res = await customer.post("/cart/items", { menuItemId: rolls._id, quantity: 1 });
  check("adding the same item raises quantity to 2", res.data?.items?.[0]?.quantity === 2);
  await customer.post("/cart/items", { menuItemId: paneer._id });
  res = await customer.patch(`/cart/items/${paneer._id}`, { quantity: 3 });
  check("PATCH quantity to 3", res.data?.items?.find((i) => i.menuItemId === paneer._id)?.quantity === 3);

  const other = (await anon.get("/restaurants?search=Dosa Junction")).data[0];
  const otherMenu = (await anon.get(`/restaurants/${other._id}/menu-tree`)).data.categories[0].items[0];
  res = await customer.post("/cart/items", { menuItemId: otherMenu._id });
  check("item from another restaurant -> 409", res.status === 409, res.message);
  res = await customer.post("/cart/items", { menuItemId: otherMenu._id, replace: true });
  check("replace:true starts a new cart", res.status === 200 && res.data?.restaurantId === other._id && res.data?.items?.length === 1);
  check("DELETE /cart empties it", (await customer.del("/cart")).data?.items?.length === 0);
  await customer.post("/cart/items", { menuItemId: rolls._id, quantity: 2 });
  await customer.post("/cart/items", { menuItemId: paneer._id, quantity: 1 });
  res = await customer.del(`/cart/items/${paneer._id}`);
  check("DELETE a single line", res.data?.items?.length === 1);
  res = await customer.post("/cart/items", { menuItemId: paneer._id, quantity: 1 });
  await customer.post("/cart/items", { menuItemId: wings._id, quantity: 1 });
  res = await customer.get("/cart");
  const expectedTotal = 170 * 2 + 320 + 280;
  check("cart lines use current prices", res.data?.items?.reduce((s, i) => s + i.price * i.quantity, 0) === expectedTotal, JSON.stringify(res.data?.items));

  // ------------------------------------------------------------------- checkout
  section("Customer: checkout form -> order");
  const bareOrder = { formKey: "checkout", formVersion: 1, values: { deliveryType: "delivery", phone: "123", dummyPayAck: false } };
  res = await customer.post("/orders/checkout", bareOrder);
  check("bad checkout -> 400 (phone, address, payment ack)", res.status === 400 && res.errors?.phone && res.errors?.line1 && res.errors?.dummyPayAck, JSON.stringify(res.errors));
  res = await customer.post("/orders/checkout", { formKey: "checkout", formVersion: 1, values: { deliveryType: "delivery", line1: "12 MG Road", city: "Pune", pincode: "411001", phone: "9000022222", notes: "No onions please", dummyPayAck: true } });
  check("place delivery order (201)", res.status === 201 && !!res.data?.orderId && res.data?.total === expectedTotal, JSON.stringify(res));
  const orderId = res.data?.orderId;
  check("cart is empty after checkout", (await customer.get("/cart")).data?.items?.length === 0);
  check("empty cart cannot be checked out (400)", (await customer.post("/orders/checkout", bareOrder)).status === 400);

  res = await customer.get("/orders");
  check("GET /orders lists it as 'placed'", res.data?.[0]?._id === orderId && res.data[0].status === "placed" && res.data[0].itemCount === 4, JSON.stringify(res.data?.[0]));
  res = await customer.get(`/orders/${orderId}`);
  check("GET /orders/:id has items, address, notes", res.data?.items?.length === 3 && res.data?.address?.line1 === "12 MG Road" && res.data?.notes === "No onions please");

  // a second order to cancel
  await customer.post("/cart/items", { menuItemId: wings._id, quantity: 1 });
  res = await customer.post("/orders/checkout", { formKey: "checkout", formVersion: 1, values: { deliveryType: "pickup", phone: "9000022222", dummyPayAck: true } });
  const order2 = res.data?.orderId;
  check("place pickup order (no address needed)", res.status === 201 && !!order2);
  res = await customer.post(`/orders/${order2}/cancel`);
  check("customer cancels a 'placed' order", res.status === 200 && res.data?.status === "cancelled");

  // ----------------------------------------------------------------- owner orders
  section("Owner: manage orders");
  res = await owner.get("/owner/orders");
  check("owner sees both orders with customer name", res.data?.length === 2 && res.data.every((o) => o.customerName === "Demo Customer"), JSON.stringify(res.data));
  res = await owner.get(`/owner/orders/${orderId}`);
  check("owner order detail shows customer and next statuses", res.data?.customer?.name === "Demo Customer" && res.data?.nextStatuses?.includes("accepted"));
  res = await owner.patch(`/orders/${orderId}/status`, { status: "completed" });
  check("skipping a step is rejected (400)", res.status === 400, res.message);
  for (const status of ["accepted", "preparing", "ready", "completed"]) {
    res = await owner.patch(`/orders/${orderId}/status`, { status });
    check(`status -> ${status}`, res.status === 200 && res.data?.status === status, res.message);
  }
  res = await customer.post(`/orders/${orderId}/cancel`);
  check("customer can't cancel a completed order (409)", res.status === 409);
  res = await owner.get("/owner/dashboard");
  check("owner dashboard: 2 categories, 4 items, 2 orders, revenue = completed order", res.data?.categories === 2 && res.data?.menuItems === 4 && res.data?.totalOrders === 2 && res.data?.revenue === expectedTotal, JSON.stringify(res.data));
  const strangerOwner = client();
  await strangerOwner.post("/auth/register", { name: "Demo Other Owner", email: "demo.owner2@imenu4u.test", password: PASSWORD, confirmPassword: PASSWORD });
  check("another owner can't see this order (404)", (await strangerOwner.get(`/owner/orders/${orderId}`)).status === 404);
  check("another owner can't change it (404)", (await strangerOwner.patch(`/orders/${orderId}/status`, { status: "cancelled" })).status === 404);

  // --------------------------------------------------------------------- employee
  section("Employee (admin role): dashboard, restaurants, cuisines, orders");
  res = await employee.post("/auth/login", { email: "employee@imenu4u.test", password: PASSWORD });
  check("employee login", res.status === 200 && res.data?.user?.role === "admin", res.message);
  check("customer cannot open admin API (403)", (await customer.get("/admin/dashboard")).status === 403);
  res = await employee.get("/admin/dashboard");
  check("admin dashboard counts", res.data?.restaurants >= 21 && res.data?.owners >= 21 && res.data?.orders >= 2, JSON.stringify(res.data));
  res = await employee.get("/admin/restaurants");
  const demoRow = res.data?.find((r) => r._id === restaurant._id);
  check("admin restaurant list joins the owner (name + email)", res.data?.length >= 21 && demoRow?.owner?.email === "demo.owner@imenu4u.test", JSON.stringify(demoRow?.owner));
  res = await employee.patch(`/admin/restaurants/${restaurant._id}/status`, { isActive: false });
  check("employee deactivates the restaurant", res.status === 200 && res.data?.isActive === false);
  check("deactivated restaurant is hidden from the public list", !(await anon.get("/restaurants")).data.some((r) => r._id === restaurant._id));
  check("deactivated restaurant detail is 404", (await anon.get(`/restaurants/${restaurant._id}`)).status === 404);
  await employee.patch(`/admin/restaurants/${restaurant._id}/status`, { isActive: true });
  check("reactivated restaurant is public again", (await anon.get(`/restaurants/${restaurant._id}`)).status === 200);

  const adminEdit = restaurantForm(cuisineIds, { name: "Demo Bistro & Grill", description: "Edited by an employee." });
  adminEdit.append("keep_logo", restaurant.logoUrl);
  res = await employee.patch(`/admin/restaurants/${restaurant._id}`, adminEdit);
  check("employee edits a restaurant through the same form", res.status === 200 && res.data?.description === "Edited by an employee." && String(res.data?.ownerId) === restaurant.ownerId);

  res = await employee.post("/cuisines", { formKey: "cuisine_upsert", formVersion: 1, values: { name: "Demo Fusion", slug: "demo-fusion", description: "Smoke test cuisine" } });
  check("create cuisine (201)", res.status === 201 && res.data?.slug === "demo-fusion", JSON.stringify(res));
  const fusion = res.data;
  res = await employee.post("/cuisines", { formKey: "cuisine_upsert", formVersion: 1, values: { name: "demo fusion" } });
  check("duplicate cuisine name -> 400", res.status === 400 && res.errors?.name);
  res = await employee.post("/cuisines", { formKey: "cuisine_upsert", formVersion: 1, values: { name: "Bad Slug", slug: "Not A Slug!" } });
  check("invalid slug -> 400 with the form's message", res.status === 400 && res.errors?.slug === "Use lowercase letters, numbers and hyphens only", JSON.stringify(res.errors));
  res = await employee.patch(`/cuisines/${fusion._id}`, { formKey: "cuisine_upsert", formVersion: 1, values: { name: "Demo Fusion Kitchen", slug: "demo-fusion", description: "Updated" } });
  check("edit cuisine", res.status === 200 && res.data?.name === "Demo Fusion Kitchen");
  check("cuisine in use cannot be deleted (409)", (await employee.del(`/cuisines/${north._id}`)).status === 409);
  check("unused cuisine can be deleted", (await employee.del(`/cuisines/${fusion._id}`)).status === 200);
  check("customer cannot create a cuisine (403)", (await customer.post("/cuisines", { values: { name: "Nope" } })).status === 403);

  res = await employee.get("/admin/orders");
  check("employee sees all orders", res.data?.some((o) => o._id === orderId) && res.data.some((o) => o._id === order2));

  // ------------------------------------------------------------------------ logout
  section("Logout");
  check("POST /auth/logout", (await customer.post("/auth/logout")).status === 200);

  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
