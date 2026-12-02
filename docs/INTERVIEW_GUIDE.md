# iMenu4u – Complete Interview Guide (Frontend + Backend)

How to read this: every section has a **"Say it in plain English"** box you can speak almost word for word, then the technical detail and a diagram behind it. Everything described here is **built and tested** (see section 11).

Contents

0. Short answers to common questions
1. The big idea
2. Collections in MongoDB
3. Relationships (the "joins")
4. How the form system works
5. Backend building blocks (model, auth, upload, validation)
6. API reference (every endpoint)
7. Feature by feature (what, where, how)
8. Diagrams: order status, cart, checkout
9. Frontend map (pages and shared pieces)
10. Security
11. How we tested (and how you can see the data in MongoDB)
12. Status and honest limitations
13. Likely interview questions
14. One-minute summary
15. Production: running the form seeds and importing old data from Excel

---

## 0. Short answers to common questions

| Question | Answer |
|---|---|
| Did we use joins? | **MongoDB has no SQL joins.** One document stores the `_id` of another (a **reference**). A join only happens when a query uses Mongoose `populate()` or `$lookup`. We use `populate` for "restaurant + its owner" (employee list) and "order + customer" (owner order list). The menu tree and cart are built with two simple queries and grouped in code. |
| Are menu items for one restaurant? | **Yes.** Every menu item has `restaurantId` (and `categoryId`). |
| Are categories joined with restaurants? | **Yes.** `categories.restaurantId`. A category belongs to one restaurant. |
| Are categories joined with cuisines? | **No.** |
| Are cuisines joined with menus? | **No.** Cuisines describe the **restaurant**: `restaurants.cuisineIds[]` (many-to-many). The menu is organised by the owner's categories. |
| Where is form data saved? | The **form structure** is in `formdefinitions`. The **answers** are saved by the API into the real collection (`restaurants`, `categories`, `menuitems`, `cuisines`, `orders`), stamped with `formKey` and `formVersion`. |
| Are all five forms really used? | Yes. `restaurant_onboard`, `category_upsert`, `menu_item_upsert`, `cuisine_upsert` and `checkout` are all rendered by `DynamicForm` and validated again on the server. |

The correct chain is:
**user (owner) → restaurant → categories → menu items**, **restaurant → cuisines** on the side, and **customer → cart / likes / orders → restaurant**.

---

## 1. The big idea

> **Say it in plain English:**
> "Instead of hard-coding the forms in React, I store each form as a document in MongoDB. The document lists the fields: label, type, required, validation rules, dropdown options. The frontend asks the API for the form by name, and one generic `DynamicForm` component draws it. If I want to add a field or change a validation I update the database, not the frontend. When the user submits, the backend loads the same form, validates the values again, saves them in the real collection, and records which form and version they came from."

Why it is good:
1. One component renders every form (restaurant, category, menu item, cuisine, checkout).
2. Change a form without redeploying the frontend.
3. `formVersion` is stored on every saved record, so old records still make sense after a form changes.
4. Validation is data too: `required`, `minLength`, `pattern`, `errorMessage` travel with the form, and the **same rules run in the browser and on the server**.

---

## 2. Collections in MongoDB

Database: `restaurant_app` on MongoDB Atlas.

| Collection | What it holds | Written by |
|---|---|---|
| `formdefinitions` | The 5 form templates | seed scripts |
| `users` | employees (`admin`), owners (`owner`), customers (`customer`) | register APIs, `seedData.ts` |
| `cuisines` | North Indian, Chinese, ... | employee (`cuisine_upsert` form), seed |
| `restaurants` | One per owner | owner/employee (`restaurant_onboard` form) |
| `categories` | Sections of a restaurant's menu | owner (`category_upsert`) |
| `menuitems` | Dishes | owner (`menu_item_upsert`) |
| `likes` | A customer's favourite restaurants | customer like button |
| `carts` | One cart per customer (ids + quantities only) | cart APIs |
| `orders` | Placed orders (prices copied in) | checkout (`checkout` form) |

Mongoose models exist for all of them in `backend/models`.

### Forms stored (in `formdefinitions`)

| formKey | Saves into | Who can use it |
|---|---|---|
| `restaurant_onboard` | `restaurants` | owner (and employee when editing) |
| `category_upsert` | `categories` | owner |
| `menu_item_upsert` | `menuitems` | owner |
| `cuisine_upsert` | `cuisines` | employee |
| `checkout` | `orders` | customer |

---

## 3. Relationships (the "joins")

### 3.1 ER diagram

```mermaid
erDiagram
    USERS ||--o| RESTAURANTS : "owns (restaurants.ownerId)"
    RESTAURANTS }o--o{ CUISINES : "serves (restaurants.cuisineIds[])"
    RESTAURANTS ||--o{ CATEGORIES : "has (categories.restaurantId)"
    CATEGORIES ||--o{ MENUITEMS : "contains (menuitems.categoryId)"
    RESTAURANTS ||--o{ MENUITEMS : "sells (menuitems.restaurantId)"
    USERS ||--o{ LIKES : "likes (likes.userId)"
    RESTAURANTS ||--o{ LIKES : "liked (likes.restaurantId)"
    USERS ||--o| CARTS : "has one (carts.userId)"
    CARTS }o--|| RESTAURANTS : "from one restaurant (carts.restaurantId)"
    CARTS }o--o{ MENUITEMS : "items[].menuItemId"
    USERS ||--o{ ORDERS : "places (orders.customerId)"
    RESTAURANTS ||--o{ ORDERS : "receives (orders.restaurantId)"
    FORMDEFINITIONS ||--o{ RESTAURANTS : "formKey + formVersion"

    USERS {
        ObjectId _id
        string name
        string email
        string passwordHash
        string role "admin | owner | customer"
    }
    RESTAURANTS {
        ObjectId _id
        ObjectId ownerId "unique -> users"
        ObjectId[] cuisineIds "-> cuisines"
        string name
        string[] foodTypes
        boolean isActive
        string formKey
        number formVersion
    }
    CATEGORIES {
        ObjectId restaurantId
        string name
        number sortOrder
        boolean isActive
    }
    MENUITEMS {
        ObjectId restaurantId
        ObjectId categoryId
        string name
        number price
        boolean isVeg
        boolean isAvailable
    }
    LIKES {
        ObjectId userId
        ObjectId restaurantId
    }
    CARTS {
        ObjectId userId "unique"
        ObjectId restaurantId
        object[] items "menuItemId, quantity"
    }
    ORDERS {
        ObjectId customerId
        ObjectId restaurantId
        object[] items "name, price, quantity copied"
        number total
        string status
        string deliveryType
    }
```

### 3.2 Every reference, one by one

| From (field) | To | Type | Meaning |
|---|---|---|---|
| `restaurants.ownerId` | `users._id` | one-to-one (unique) | Who owns this restaurant |
| `restaurants.cuisineIds[]` | `cuisines._id` | **many-to-many** | Cuisines served |
| `categories.restaurantId` | `restaurants._id` | many-to-one | Menu section of that restaurant |
| `menuitems.restaurantId` | `restaurants._id` | many-to-one | Which restaurant sells it |
| `menuitems.categoryId` | `categories._id` | many-to-one | Which section it sits in |
| `likes.userId` + `likes.restaurantId` | users, restaurants | unique pair | A customer likes a restaurant once |
| `carts.userId` | `users._id` | one-to-one (unique) | One cart per customer |
| `carts.items[].menuItemId` | `menuitems._id` | many | Cart lines (only id + quantity) |
| `orders.customerId` / `orders.restaurantId` | users / restaurants | many-to-one | Who ordered, from where |
| `*.formKey` + `*.formVersion` | `formdefinitions` | soft link | Which form created the record |

Why `menuitems` has **both** `restaurantId` and `categoryId`: "all items of this restaurant" is one query, and the category link groups them. A small, deliberate duplication for speed.

### 3.3 Where each join (populate) is used

| Place | Code idea | Why |
|---|---|---|
| Employee restaurant list | `Restaurant.find().populate("ownerId", "name email")` | Show owner name and email next to each restaurant |
| Owner order list and detail | `Order.find(...).populate("customerId", "name phone")` | Show who ordered |
| Employee order list | same populate | Same |
| Restaurant menu | `Category.find({restaurantId})` + `MenuItem.find({restaurantId})`, then group in code | Simple and easy to explain |
| Owner dashboard revenue | `Order.aggregate([{ $match }, { $group: { total: { $sum: "$total" } } }])` | Sum of completed orders |
| Search by dish name | find matching `MenuItem` names, collect their `restaurantId`s, then find those restaurants | Search "paneer" and get restaurants that sell it |

Interview line: *"MongoDB doesn't enforce foreign keys. The link is just a stored ObjectId, and I join with populate or $lookup only when I need it."*

> **Say it in plain English:**
> "An owner owns one restaurant. The restaurant has a list of cuisine ids because it can serve several cuisines and a cuisine is shared by many restaurants. It has its own categories and each category has its menu items. A customer has one cart, can like restaurants, and places orders. An order copies the item names and prices at that moment, so later menu changes don't rewrite history."

---

## 4. How the form system works

### Step 1 – Describe the form as data

One document in `formdefinitions`:

```json
{
  "formKey": "restaurant_onboard",
  "version": 1,
  "isActive": true,
  "targetEntity": "restaurant",
  "allowedRoles": ["owner"],
  "fields": [
    { "key": "name", "type": "text", "label": "Restaurant name",
      "required": true, "minLength": 2, "section": "Basic details", "order": 1 },
    { "key": "foodTypes", "type": "multi-select", "label": "Food types served",
      "required": true,
      "options": [ { "label": "Veg", "value": "veg" }, { "label": "Seafood", "value": "seafood" } ] },
    { "key": "cuisineIds", "type": "multi-select", "label": "Cuisines", "optionsSource": "cuisines" },
    { "key": "phone", "type": "tel", "label": "Phone",
      "pattern": "^[0-9]{10}$", "errorMessage": "Phone must be exactly 10 digits" }
  ]
}
```

Field properties: `key`, `type`, `label`, `required`, `placeholder`, `helpText`, `defaultValue`, `options`, `optionsSource`, `min`, `max`, `minLength`, `maxLength`, `pattern`, `errorMessage`, `section`, `order`, `visibleWhen`, `mapsTo`.

- **`options`**: fixed choices stored inside the form (Veg, Non-veg, Seafood, Eggetarian, Vegan, Jain, Halal).
- **`optionsSource`**: choices come from the database at runtime. `"cuisines"` calls `GET /cuisines`; `"categories"` calls `GET /owner/categories` (so a menu item can only be put in the logged-in owner's own categories).

### Step 2 – Seed the form (upsert)

`backend/scripts/seedForm.ts` and `seedOtherForms.ts` use an **upsert** (update if it exists, insert if not), so you can run them again safely:

```
npx ts-node scripts/seedForm.ts
npx ts-node scripts/seedOtherForms.ts
npx ts-node scripts/seedData.ts      (cuisines, 20 owners + restaurants, categories, menu items, customers, employee)
```

### Step 3 – Serve the form

`GET /api/forms/:formKey` returns the active form with the highest version (404 if none): `findOne({ formKey, isActive: true }).sort({ version: -1 })`.

### Step 4 – Frontend draws and validates the form

```mermaid
sequenceDiagram
    participant U as User (browser)
    participant F as DynamicForm (React)
    participant A as Express API
    participant D as MongoDB

    U->>F: Opens "My restaurant"
    F->>A: GET /api/forms/restaurant_onboard
    A->>D: formdefinitions.findOne(latest version)
    D-->>A: form document
    A-->>F: JSON
    F->>A: GET /api/cuisines (optionsSource)
    A-->>F: cuisine list
    F-->>U: Draws sections, inputs, checkboxes, dropdowns, image pickers
    U->>F: Types values (zod validation as you go)
    U->>F: Clicks Save
    F->>A: POST /api/owner/restaurant (multipart: formKey, formVersion, values, images)
    A->>D: validate against the form, then insert into restaurants
    D-->>A: saved restaurant
    A-->>F: success + data (or 400 + errors per field)
```

Field types supported: text, email, tel, number, textarea, checkbox, radio, select, multi-select, time, date, image, images.

**Image fields:** the form is sent as `multipart/form-data`. Text fields are flat, arrays repeat the key, booleans are `"true"/"false"`, new files go under the field key, and existing images the user kept go under `keep_<fieldKey>` (so editing a restaurant doesn't lose its photos).

### Step 5 – Validation happens twice

- **Frontend:** `src/lib/forms/formSchema.ts` builds a **zod** schema from each field's rules.
- **Backend:** `backend/utils/formUtils.ts` loads the same form (`loadForm`), reads the values (`readFormValues`) and checks them (`validateValues`): required, number min/max, option membership, ObjectId validity, min/max length, pattern with the form's own `errorMessage`, email, time `HH:MM`. Errors come back as `{ success:false, errors:{ field: message } }` and `DynamicForm` shows each message under the right field.

> **Say it in plain English:**
> "The validation rules are part of the form document, so the frontend builds a zod schema from them on the fly. The backend repeats the check with the same definition, because the browser can always be bypassed. If the server finds a problem it returns errors keyed by field name, and the form shows them under the correct input."

### Step 6 – Save and stamp

The controller: reads the user from the JWT cookie, validates, writes the document with `formKey` and `formVersion`, and handles images.

```mermaid
flowchart LR
    FD[("formdefinitions<br/>restaurant_onboard v1")] -- describes --> UI["DynamicForm<br/>(one React component)"]
    UI -- "values + formKey + formVersion" --> API["POST /owner/restaurant"]
    JWT["JWT cookie<br/>(userId, role)"] -- "ownerId" --> API
    API -- "insert / update" --> R[("restaurants<br/>ownerId, cuisineIds[], foodTypes[],<br/>formKey, formVersion")]
    R -. "cuisineIds[]" .-> C[("cuisines")]
    R -. "ownerId" .-> U[("users")]
```

```mermaid
flowchart TB
    subgraph Forms["formdefinitions (templates)"]
        F1[restaurant_onboard]
        F2[category_upsert]
        F3[menu_item_upsert]
        F4[cuisine_upsert]
        F5[checkout]
    end
    F1 --> R[(restaurants)]
    F2 --> CA[(categories)]
    F3 --> M[(menuitems)]
    F4 --> CU[(cuisines)]
    F5 --> O[(orders)]
```

---

## 5. Backend building blocks

### Request flow (one request, left to right)

```mermaid
flowchart LR
    B["Browser<br/>(multipart or JSON)"] --> R["Route<br/>e.g. POST /api/owner/menus"]
    R --> M1["requireAuth<br/>cookie -> userId, role"]
    M1 --> M2["requireRole('owner')"]
    M2 --> M3["multer upload<br/>files -> /uploads"]
    M3 --> C["Controller<br/>loadForm, validate, save"]
    C --> DB[("MongoDB")]
    C --> B
```

Middleware = a function that runs before the controller. Each one rejects the request (401, 403, 400) or calls `next()`.

| File | Job |
|---|---|
| `models/*.ts` | One Mongoose schema per collection (User, FormDefinition, Restaurant, Cuisine, Category, MenuItem, Like, Cart, Order) |
| `middleware/auth.ts` | `requireAuth` reads the JWT from the `token` cookie and sets `req.userId` and `req.role` (401 if missing). `requireRole(...)` returns 403 for the wrong role. |
| `middleware/upload.ts` | multer: `restaurantUpload` (logo, coverImage, gallery up to 5), `menuItemUpload` (image). JPG/PNG/WebP only, 2 MB each, random file names, JSON 400 errors. Helpers `fileUrl`, `removeUploaded`, `removeStoredImage`. |
| `utils/formUtils.ts` | `loadForm`, `readFormValues`, `validateValues` (server-side form validation) |
| `controllers/*.ts` | The logic for each feature |
| `routes/*.ts` | Maps URLs to middleware + controllers |
| `app.ts` | Mounts all routers and serves `/uploads` with `express.static` |

Images: only the **URL** is stored in MongoDB (`logoUrl`, `coverImageUrl`, `galleryUrls`, `imageUrl`). When an image is replaced or an item is deleted, the old file is removed from disk. In production I would use S3 or Cloudinary.

---

## 6. API reference

Auth column: **public** = no login, otherwise the role that is allowed.

### Auth

| Method and URL | Auth | What it does |
|---|---|---|
| `POST /api/auth/register` | public | Register a merchant (role `owner`), sets cookie |
| `POST /api/auth/register/customer` | public | Register a customer, sets cookie |
| `POST /api/auth/login` | public | Login any role, sets cookie |
| `GET /api/auth/me` | any logged-in | Who am I |
| `POST /api/auth/logout` | any | Clears the cookie |

### Forms and cuisines

| Method and URL | Auth | What it does |
|---|---|---|
| `GET /api/forms/:formKey` | public | Latest active form definition |
| `GET /api/cuisines` | public | All cuisines |
| `GET /api/cuisines/:id` | employee | One cuisine |
| `POST /api/cuisines` | employee | Create (form `cuisine_upsert`, slug auto-made from the name if empty) |
| `PATCH /api/cuisines/:id` | employee | Edit |
| `DELETE /api/cuisines/:id` | employee | Delete (409 if a restaurant uses it) |

### Customer browsing

| Method and URL | Auth | What it does |
|---|---|---|
| `GET /api/restaurants` | public | List active restaurants. Query: `search` (name, city, description or dish name), `cuisineIds`, `foodTypes` (any match), `delivery`, `pickup`, `minCost`, `maxCost`, `sort` (`cost_asc`, `cost_desc`, `name`) |
| `GET /api/restaurants/:id` | public | One active restaurant (404 if switched off) |
| `GET /api/restaurants/:id/menu-tree` | public | `{ categories: [{ ...category, items }] }`, only active categories that have items |
| `POST /api/restaurants/:id/like` | customer | Like (upsert, safe to repeat) |
| `DELETE /api/restaurants/:id/like` | customer | Unlike |
| `GET /api/me/likes` | customer | My liked restaurants |

### Cart and orders (customer)

| Method and URL | Auth | What it does |
|---|---|---|
| `GET /api/cart` | customer | The cart with live names and prices |
| `POST /api/cart/items` | customer | Add `{ menuItemId, quantity }`. 409 if the item is from another restaurant, unless `replace: true` |
| `PATCH /api/cart/items/:menuItemId` | customer | Set quantity (0 removes) |
| `DELETE /api/cart/items/:menuItemId` | customer | Remove a line |
| `DELETE /api/cart` | customer | Empty the cart |
| `POST /api/orders/checkout` | customer | Form `checkout` -> creates the order, empties the cart |
| `GET /api/orders` | customer | My orders |
| `GET /api/orders/:id` | customer | One of my orders |
| `POST /api/orders/:id/cancel` | customer | Cancel (only while `placed`) |

### Owner (merchant)

| Method and URL | Auth | What it does |
|---|---|---|
| `GET /api/owner/dashboard` | owner | Counts, orders today, open orders, revenue |
| `GET /api/owner/restaurant` | owner | My restaurant (`data: null` if none) |
| `POST /api/owner/restaurant` | owner | Create (409 if I already have one) |
| `PATCH /api/owner/restaurant` | owner | Edit |
| `PUT /api/owner/restaurant/cuisines` | owner | Replace my cuisines `{ cuisineIds }` |
| `GET /api/owner/categories` | owner | My categories with `itemCount` |
| `POST /api/owner/categories` | owner | Create category |
| `GET / PATCH / DELETE /api/categories/:id` | owner | Read, edit, delete (409 if it still has items) |
| `GET /api/owner/menus` | owner | My menu items with `categoryName` |
| `POST /api/owner/menus` | owner | Create menu item (with image) |
| `GET / PATCH / DELETE /api/menus/:id` | owner | Read, edit, delete |
| `PATCH /api/menus/:id/availability` | owner | Switch a dish on or off |
| `GET /api/owner/orders` | owner | Orders of my restaurant (with customer name) |
| `GET /api/owner/orders/:id` | owner | Order detail with customer and `nextStatuses` |
| `PATCH /api/orders/:id/status` | owner, employee | Move an order forward `{ status }` |

### Employee (role `admin`)

| Method and URL | Auth | What it does |
|---|---|---|
| `GET /api/admin/dashboard` | employee | Platform counts |
| `GET /api/admin/restaurants` | employee | All restaurants **with owner name and email** (populate) |
| `GET /api/admin/restaurants/:id` | employee | One restaurant (even if switched off) |
| `PATCH /api/admin/restaurants/:id` | employee | Edit using the same form as the owner |
| `PATCH /api/admin/restaurants/:id/status` | employee | Switch on or off `{ isActive }` |
| `GET /api/admin/orders` | employee | Latest 200 orders, all restaurants |

---

## 7. Feature by feature

For each feature: **frontend page → API → collection → how it works**.

### 7.1 Authentication and roles
- Pages: `/register` (customer), `/register/merchant`, `/login`, `/login/merchant`, `/login/employee`.
- API: `/auth/register`, `/auth/register/customer`, `/auth/login`, `/auth/me`, `/auth/logout`. Collection: `users`.
- bcrypt hashes passwords. A **JWT** `{ userId, role }` is stored in an **httpOnly** cookie (`sameSite: lax`, 7 days) so JavaScript can't steal it.
- DB roles are `admin`, `owner`, `customer`. The frontend maps `owner` to `restaurant_owner`. "Employee" = role `admin`.
- Frontend `RoleGate` redirects: not logged in goes to the right login page, wrong role goes to `/forbidden`.

### 7.2 Restaurant onboarding (owner)
- Page: `/owner/restaurant`. API: `GET/POST/PATCH /owner/restaurant`. Collection: `restaurants`.
- If the owner has no restaurant the page shows the form to **create**; otherwise the form is prefilled to **edit** (`restaurantToFormValues` maps the saved restaurant to the field keys).
- One restaurant per owner (`ownerId` unique, 409 on a second create). Terms checkbox is required on create and not stored.
- Unknown cuisine ids are rejected. Logo, cover and up to 5 gallery images are uploaded; on edit, kept images come as `keep_*` and removed ones are deleted from disk.

### 7.3 Link cuisines (owner)
- Page: `/owner/cuisines`. API: `PUT /owner/restaurant/cuisines`. A checklist of all cuisines, save replaces `restaurants.cuisineIds`. (The same list is also inside the onboarding form.)

### 7.4 Categories (owner)
- Pages: `/owner/categories` (list), `/new`, `/:id/edit`. API: `GET/POST /owner/categories`, `GET/PATCH/DELETE /categories/:id`. Collection: `categories`.
- Duplicate name for the same restaurant is rejected. Delete is refused (409) while the category has menu items. The list shows how many items each category holds.
- Owner can only touch categories of **their own** restaurant (the restaurant is found from `ownerId = req.userId`).

### 7.5 Menu items (owner)
- Pages: `/owner/menus` (list with on/off switch), `/new`, `/:id/edit`. Collection: `menuitems`.
- The category dropdown comes from `optionsSource: "categories"` and the server checks that the category belongs to the owner.
- Image is optional (multer). On/off uses `PATCH /menus/:id/availability`. Switched-off dishes are shown but can't be ordered.

### 7.6 Home feed, search and filters (customer)
- Page: `/` (`HomePageClient`). API: `GET /restaurants?...`, `GET /cuisines`.
- Filters: search text, food type chips (any match), cuisine chips, cost range, delivery, pickup, sort. The filters live in Redux (`restaurantsSlice`) and each change calls the API again.
- Switched-off restaurants never appear.

### 7.7 Restaurant page (customer)
- Page: `/restaurants/:id`. API: `GET /restaurants/:id` and `/menu-tree`.
- Hero images with a lightbox, food-type tags, opening hours, menu grouped by category with category jump links, menu search and "Veg only" switch, add to cart with a quantity stepper, sticky "View cart" bar.

### 7.8 Likes (customer)
- Heart button on cards and the detail page. API: `POST/DELETE /restaurants/:id/like`, `GET /me/likes`. Collection: `likes` with a unique `(userId, restaurantId)` index, so liking twice does nothing.
- The UI updates **optimistically** (heart changes at once, rolls back if the API fails).

### 7.9 Cart (customer)
- Pages: header cart badge, `/cart`. API: `/cart` endpoints. Collection: `carts`.
- The cart stores only `menuItemId` and `quantity`. Names and prices are looked up **live**, so price changes are always correct.
- One cart = one restaurant. Adding from another restaurant returns **409**; the UI asks "Start a new cart?" and retries with `replace: true`.
- Every cart endpoint returns the whole updated cart, so the UI just shows the response.

```mermaid
flowchart TD
    A["Tap Add on a dish"] --> B{"Cart has items from another restaurant?"}
    B -- "No" --> C["Add or raise quantity"]
    B -- "Yes" --> D["409 Conflict"]
    D --> E{"User says Start new cart?"}
    E -- "Yes" --> F["POST again with replace:true<br/>old cart cleared, new item added"]
    E -- "No" --> G["Nothing changes"]
    C --> H["Server returns full cart"]
    F --> H
```

### 7.10 Checkout and placing the order (customer)
- Page: `/checkout` (order summary on top, then the `checkout` form). API: `POST /orders/checkout`. Collection: `orders`.
- Form fields: delivery or pickup, address (required for delivery), phone (10 digits), notes, "I understand this is a test payment".
- The server: validates the form, rejects an empty cart (dishes that were deleted or switched off are already dropped from the cart), checks the restaurant is active and really offers delivery or pickup, **copies names and prices into the order**, sets status `placed`, `paymentStatus: "paid (test)"`, empties the cart, and returns the order id. The page then opens the order.

```mermaid
sequenceDiagram
    participant C as Customer
    participant F as Checkout page
    participant A as API
    participant D as MongoDB
    C->>F: Fill checkout form, Submit
    F->>A: POST /orders/checkout {formKey, formVersion, values}
    A->>D: load form + cart + live menu items
    A->>A: validate form, check restaurant, add up the total
    A->>D: insert order (items copied with prices)
    A->>D: empty the cart
    A-->>F: { orderId, status: placed, total }
    F->>F: refresh cart badge, go to /orders/:id
```

### 7.11 My orders and cancel (customer)
- Pages: `/orders` (table), `/orders/:id` (progress steps, items, address, status badge). API: `GET /orders`, `GET /orders/:id`, `POST /orders/:id/cancel`.
- Cancel only while the status is `placed`; after the restaurant accepts it, the API answers 409.

### 7.12 Managing orders (owner)
- Pages: `/owner/orders` (table with customer), `/owner/orders/:id`. API: `GET /owner/orders`, `GET /owner/orders/:id`, `PATCH /orders/:id/status`.
- The detail page shows only the **buttons that are allowed next** (`nextStatuses` from the server): Accept, Cancel, Start preparing, Mark ready, Mark completed.
- A skipped step gets a 400. Another owner's order gets a 404 (they can't even tell it exists).

### 7.13 Owner dashboard
- Page: `/owner/dashboard`. API: `GET /owner/dashboard`: orders today, open orders (placed, accepted, preparing, ready), all orders, categories, menu items, revenue from completed orders (`$group` / `$sum`). Before a restaurant exists it shows a "Set up my restaurant" button.

### 7.14 Employee (admin)
- Login: `/login/employee`. Pages: `/admin/dashboard`, `/admin/restaurants`, `/admin/restaurants/:id/edit`, `/admin/cuisines` (+ new, edit), `/admin/orders`.
- Restaurant list shows the owner (the `populate` join) and a **Switch off / Switch on** button (`isActive`). A switched-off restaurant disappears from the customer app and its page returns 404.
- Employee edits a restaurant with the **same `restaurant_onboard` form** as the owner.
- Cuisine CRUD with the `cuisine_upsert` form: slug must match `^[a-z0-9]+(?:-[a-z0-9]+)*$` (message comes from the form), names and slugs are unique, a cuisine used by a restaurant can't be deleted.
- Restaurants are created by owners themselves, so the old "onboard from admin" page was removed.

---

## 8. Order status state machine

```mermaid
stateDiagram-v2
    [*] --> placed
    placed --> accepted: owner accepts
    placed --> cancelled: owner or customer cancels
    accepted --> preparing: owner
    accepted --> cancelled: owner
    preparing --> ready: owner
    ready --> completed: owner
    completed --> [*]
    cancelled --> [*]
```

Server-side map (one place, easy to explain):

```ts
const NEXT_STATUS = {
  placed:    ["accepted", "cancelled"],
  accepted:  ["preparing", "cancelled"],
  preparing: ["ready"],
  ready:     ["completed"],
  completed: [],
  cancelled: [],
};
```

The customer can cancel only while the status is `placed`.

---

## 9. Frontend map

Stack: Next.js 16 (App Router), TypeScript, Tailwind, Redux Toolkit, axios, zod.

| Area | Pages |
|---|---|
| Customer | `/`, `/restaurants/:id`, `/cart`, `/checkout`, `/orders`, `/orders/:id`, `/login`, `/register` |
| Owner | `/owner/dashboard`, `/owner/restaurant`, `/owner/cuisines`, `/owner/categories` (+ new, edit), `/owner/menus` (+ new, edit), `/owner/orders`, `/owner/orders/:id`, `/login/merchant`, `/register/merchant` |
| Employee | `/admin/dashboard`, `/admin/restaurants` (+ edit), `/admin/cuisines` (+ new, edit), `/admin/orders`, `/login/employee` |

Shared pieces worth mentioning:

| Piece | What it does |
|---|---|
| `DynamicForm` | Renders any form definition, validates with zod, sends JSON or multipart, shows server errors by field |
| `EditFormPage` | Loads a record, prefills `DynamicForm`, PATCHes, goes back to the list (used by category, menu, cuisine and restaurant edit) |
| `ClientFormPage` | "Create" pages (new category, new menu item, new cuisine, checkout) |
| `useLoad` | Tiny hook: call an API when the page opens, give `data`, `loading`, `error`, `reload` |
| `OrdersTable`, `OrderDetailView`, `StatusBadge` | Shared order UI for customer, owner and employee |
| `OwnerShell`, `AdminShell`, `RoleGate` | Layouts with a role check |
| Redux slices | `auth`, `restaurants` (filters, likes), `cart` (optimistic add and quantity) |
| `apiClient` | axios with `withCredentials` so the cookie travels, and an interceptor that turns errors into the same `{ success, message, errors }` shape |

Cart and likes are **optimistic**: the screen changes first, the API call runs in the background, and the real server cart replaces the local one when the last request finishes.

---

## 10. Security

- bcrypt password hashes; JWT in an **httpOnly** cookie (`sameSite: lax`); CORS limited to the frontend origin with credentials.
- `requireAuth` (401) and `requireRole` (403) on every private route.
- **Ownership checks:** the restaurant is always found by `ownerId = req.userId`; orders are looked up with the owner's restaurant id (404 for others); cart, likes and orders always use `req.userId`. Ids from the request body are never trusted.
- Server-side form validation for every form, plus an ObjectId check on every `:id`.
- Uploads: allow-list of mime types, 2 MB limit, random file names (the extension comes from the mime type), only URLs stored.
- Prices come from the database at checkout, never from the browser.

---

## 11. How we tested

### 11.1 API smoke test (`backend/scripts/smokeTest.mjs`)
A script that behaves like a browser (cookie jar, multipart uploads). It runs about 100 checks and prints PASS/FAIL. **Last run: 98 passed, 0 failed.**

What it covers: public APIs and every filter; owner register; form validation errors; restaurant create with 4 images; duplicate (409); non-image rejected; edit with `keep_` images; cuisines; category and menu CRUD with images; the 409 when deleting a category with items; customer register, like and unlike; cart (add, raise quantity, 409 for another restaurant, `replace:true`, remove, clear); checkout (bad then good, pickup, cancel); owner status changes in order; skipping a step rejected; cross-owner 404; employee dashboard, restaurant list with owner join, switch off and on, edit, cuisine CRUD and delete rules; role 403s; logout.

```
cd backend
node scripts/smokeTest.mjs            (backend must be running on port 5001)
npx ts-node scripts/showData.ts       (counts per collection + what the demo users created)
npx ts-node scripts/cleanupDemo.ts    (removes everything the test created; run it before re-running the test)
```

### 11.1b Postman collection (`docs/postman`)
Import `iMenu4u.postman_collection.json` and `iMenu4u.local.postman_environment.json` into Postman (the environment sets `baseUrl` to `http://localhost:5001/api`). The collection has every endpoint in five folders: Auth, Public, Customer, Owner, Employee. Postman keeps the httpOnly login cookie by itself, so each folder starts with its own login request. Ids (`restaurantId`, `cuisineId`, `categoryId`, `menuItemId`, `orderId`) are filled in by small test scripts, so run a folder from top to bottom. The Owner folder uses its own test owner (`postman.owner@imenu4u.test`), so the seeded restaurants are not overwritten. Remove the test data afterwards with the cleanup script or by deleting the `postman.*` users.

### 11.2 UI test in the browser (real backend)
Done by hand-driving the running app: customer sign-up, liking a restaurant, adding to cart, empty and filled checkout (validation, then success), the new order on `/orders/:id`, merchant login, accepting that order from `/owner/orders/:id`, creating a category and a menu item, saving cuisines, employee login, all employee pages, cuisine slug validation message then create, and saving the restaurant edit form (multipart) without losing the logo.

### 11.3 What you will see in MongoDB Atlas (database `restaurant_app`)
- `users`: `demo.owner@`, `demo.owner2@`, `demo.customer@`, `demo.ui.customer@imenu4u.test` (password `Test@1234`).
- `restaurants`: **Demo Bistro & Grill** with `formKey: "restaurant_onboard"`, `formVersion: 1`, `ownerId`, `cuisineIds`, image URLs.
- `categories` and `menuitems`: Starters & Snacks, Main Course, Desserts (Gulab Jamun was added from the UI).
- `orders`: 3 orders: completed, cancelled and accepted (the accepted one was placed from the UI).
- `cuisines`: one extra cuisine, "Thai", created from the employee screen.
- `likes`: the UI customer's like.

### Demo accounts (all password `Test@1234`)

| Role | Login URL | Email |
|---|---|---|
| Employee | `/login/employee` | `employee@imenu4u.test` |
| Owner | `/login/merchant` | `owner01@imenu4u.test` to `owner20@imenu4u.test` |
| Customer | `/login` | `customer01@imenu4u.test` to `customer20@imenu4u.test` |

---

## 12. Status and honest limitations

| Area | Status |
|---|---|
| Form definitions stored and served | Done |
| Dynamic form + frontend and backend validation | Done |
| Auth (register, login, me, logout, roles) | Done |
| Restaurant create/edit with images, cuisines | Done |
| Categories, menu items (CRUD, images, on/off) | Done |
| Browse, search, filters, restaurant page | Done |
| Likes | Done |
| Cart (one restaurant rule) | Done |
| Checkout, order history, cancel | Done |
| Owner order management with status machine | Done |
| Owner dashboard | Done |
| Employee dashboard, restaurants (switch off, edit), cuisines, orders | Done |
| Automated API test | Done (98 checks) |

Honest limitations (say these before they ask):
- **Payment is a dummy** ("paid (test)"); no gateway.
- **Images are stored on the server disk** (`backend/uploads`). For production use S3 or Cloudinary.
- No email or SMS notifications, no real-time order updates (the page refreshes on action), no pagination on lists yet (employee orders are capped at 200).
- No password reset or email verification.
- No automated browser tests; the UI was tested by hand and the API by script.

---

## 13. Likely interview questions

**Why store forms in the database?**
Change fields, labels, options and validation without redeploying the frontend; one renderer for every form; keep versions.

**What if the form changes after data was saved?**
Each record stores `formKey` and `formVersion`. I add a new version instead of editing the old one, and the form API returns the highest active version.

**Where is validation done?**
Twice. The frontend builds a zod schema from the form rules for quick feedback. The backend loads the same form and validates again because the browser can be bypassed. Errors return per field.

**Why not SQL?**
Restaurants have arrays (`foodTypes`, `cuisineIds`, `galleryUrls`) and forms are flexible and nested. A document model fits that. I still model relationships with ids.

**Why references instead of embedding menu items in the restaurant?**
Menus are edited often and can be big. Separate collections let me edit one dish without rewriting the restaurant and query by category or item.

**Is cuisine linked to menu items?**
No. Cuisine describes the restaurant (discovery and filters). The menu is organised by the owner's categories.

**Does MongoDB enforce relationships?**
No. The application does, for example it checks that the `categoryId` belongs to the logged-in owner's restaurant and refuses to delete a category that still has items.

**How do you get a restaurant with its owner's name?**
`populate("ownerId", "name email")` (that is what the employee list does), or `$lookup` in an aggregation.

**Where does the owner id come from when saving?**
From the verified JWT cookie, never from the request body, so nobody can create or edit someone else's restaurant.

**401 vs 403?**
401: I don't know who you are (no or bad cookie). 403: I know you, but your role isn't allowed.

**How do you stop one owner seeing another owner's orders?**
The query includes the owner's own `restaurantId`. For someone else's order the API answers 404, so it doesn't reveal that the order exists.

**How do you handle image uploads?**
Multipart form, parsed by multer. Only JPG, PNG, WebP up to 2 MB, random file names, files on disk, only the URL in MongoDB. On edit, `keep_<field>` tells the server which old images to keep and the rest are deleted. In production: S3 or Cloudinary.

**What is middleware?**
A function that runs before the controller and either stops the request or calls `next()`. I chain `requireAuth`, `requireRole`, and the upload middleware.

**Why does the cart store only ids and quantities?**
Prices and names are looked up live, so a price change never leaves a stale cart. At checkout the final prices are copied into the order, so history stays correct later.

**Why can the cart hold only one restaurant?**
One order goes to one restaurant. If the customer adds from another restaurant the API returns 409 and the UI asks whether to start a new cart (`replace: true`).

**How does the order status work?**
A small state machine (`NEXT_STATUS`) on the server. Only the allowed next steps are accepted and the owner screen shows only those buttons. The customer can cancel only while it is `placed`.

**What is an optimistic update?**
The UI changes first (heart, cart quantity), the API call runs in the background, and the UI rolls back or syncs with the server answer. It feels instant.

**What is an upsert?**
Update if a matching document exists, insert if not. I used it so seed scripts are safe to re-run, and for likes so double clicks don't create duplicates.

**How do you test it?**
`scripts/smokeTest.mjs` runs about 100 checks against the real API (including uploads, permissions and the status machine). I also tested the screens in a browser against the real backend.

---

## 14. One-minute summary

"iMenu4u is a restaurant discovery and ordering app on the MERN stack. Forms are not hard-coded: restaurant onboarding, category, menu item, cuisine and checkout are stored in MongoDB as form definitions, and one DynamicForm component renders and validates them, with the same validation repeated on the server. Owners register, create their restaurant with images, link cuisines, and manage categories and menu items. Customers browse and filter restaurants, like them, add dishes to a one-restaurant cart, check out with a dummy payment and track the order. Owners move orders through a status machine, and employees manage restaurants, cuisines and see all orders. The data uses references: owner to restaurant to categories to menu items, restaurant to cuisines, and customer to cart, likes and orders, with populate where a join is needed. Auth is bcrypt plus a JWT in an httpOnly cookie with admin, owner and customer roles, and every private route checks role and ownership. I tested the API with a 98-check script and the UI in the browser against the live database."

---

## 15. Production: running the form seeds and importing old data from Excel

This section is the plan (no new code is needed to explain it). It answers two questions an interviewer will ask: "How do the forms get into the production database?" and "You already have real customers, how do you bring their old data in?"

### 15.1 Running the form seed scripts in production

**What the seed scripts really are:** `seedForm.ts` and `seedOtherForms.ts` only write to the `formdefinitions` collection, using an **upsert** on `{ formKey, version }`. That means they are safe to run in production and safe to run again: they never create duplicates.

**Which scripts are safe in production**

| Script | Production? | Why |
|---|---|---|
| `seedForm.ts`, `seedOtherForms.ts` | **Yes** | Only writes the 5 form templates (upsert) |
| `seedData.ts` | **No, never** | Creates fake owners, customers and restaurants with the known password `Test@1234` |
| `smokeTest.mjs`, `cleanupDemo.ts` | **No** | Test tools, they create and delete demo users |

**Steps**

1. **Separate database.** Production has its own Atlas cluster or database (not `restaurant_app` used for development), its own database user, and the Atlas IP access list allows only the server (and your IP for the moment you run the script).
2. **Take a backup** (Atlas snapshot) before touching anything.
3. **Point the script at production using the environment variable.** The scripts connect with `process.env.MONGO_URI` (`config/database.ts` + `dotenv`). The production connection string is never committed to git. You set `MONGO_URI` for that one command (a CI secret, the server's environment, or a temporary shell variable), then run from the `backend` folder:
   ```
   npx ts-node scripts/seedForm.ts
   npx ts-node scripts/seedOtherForms.ts
   ```
   Where to run it: (a) from your laptop with the production `MONGO_URI` set, (b) on the production server after a deploy, or (c) as a step in the deploy pipeline (CI/CD) after the build. Option (c) is the cleanest because it is repeatable. If the server only has the compiled JavaScript, run the compiled version of the same scripts with `node`.
4. **Verify.** Open `GET /api/forms/restaurant_onboard` (and the other four keys) on the production API. You should get the form, and the Atlas collection `formdefinitions` should show 5 active documents.
5. **Check the other production settings at the same time:** a strong `JWT_SECRET`, `CORS` origin set to the real frontend URL, cookie `secure: true` (HTTPS), and the real image storage (S3 or Cloudinary instead of the local `uploads` folder).

**Changing a form later (very important rule)**
- Small fix (a label, a placeholder): edit the seed file and run the script again. The upsert on the **same version** overwrites it.
- A change that affects saved data (a new required field, a renamed key): **add a new `version`** (v2), do not overwrite v1. The form API serves the highest active version, and old records keep `formVersion: 1`, so nothing breaks. Because forms are data, **no frontend deploy is needed**.
- Order of a release: deploy backend, run the form seed, then deploy the frontend if it also changed.

> **Say it in plain English:**
> "The form templates are data, so on production I run the form seed scripts once against the production database by setting the connection string as an environment variable. They use upsert, so running them twice is harmless. I never run the sample-data seed in production because it creates fake users. When a form changes in a way that affects saved data I add a new version instead of editing the old one, so old records keep working."

### 15.2 Bringing the old customer data (Excel sheets) into the database

**The situation:** the business already has customers (and maybe restaurants, menus, past orders) in Excel. The new app must start with that data in MongoDB.

**Golden rules**
1. **Never import straight into production first.** Try it on a copy (staging database), check the result, then run on production after a backup.
2. **Import through the same Mongoose models and rules as the app**, not by pasting raw JSON, so defaults, lowercase emails, unique indexes and field names are the same as everything else.
3. **The import must be repeatable (idempotent).** Match each row by a natural key (for example the customer's email), and use upsert. Running it twice must not create duplicates.
4. **Do a dry run.** A mode that reads, validates and prints "would insert 480, skip 12" without writing anything.

**Step by step**

1. **Clean the sheet:** one sheet per collection (customers, restaurants, categories, menu items, orders). One header row, one row per record. Fix obvious problems in Excel first: duplicate emails, phone numbers stored as numbers (they lose the leading 0 or become `9.8E+09`), mixed date formats.
2. **Export to CSV or XLSX.** CSV is simplest, and a Node library such as `xlsx` or `exceljs` can read `.xlsx` directly.
3. **Write one import script (run once, from the backend folder, like the seed scripts):** it reads each file row by row.
4. **Map columns to our field names.** Example for customers: `Full Name` -> `name`, `Email` -> `email` (trim and lowercase), `Mobile` -> `phone` (10 digits), and `role` is always `customer`.
5. **Validate every row with the same rules as the forms** (email format, phone pattern, required fields). Bad rows are **not** inserted; they are written to a "rejected rows" file with the reason, so someone can fix them in Excel and import only those again.
6. **Insert in dependency order,** because of the references: `cuisines` -> `users` -> `restaurants` -> `categories` -> `menuitems` -> `orders`.
7. **Turn names into ids with lookup maps.** Excel has names, MongoDB needs ObjectIds. While importing, keep a map in memory, for example owner email -> `ownerId`, cuisine name -> `cuisineId`, (restaurant, category name) -> `categoryId`. A row whose reference can't be found is rejected with a clear reason.
8. **Passwords (the sensitive part).** Excel normally has no usable passwords, and we must **never store plain-text passwords**.
   - If the old system gave you bcrypt hashes, import them into `passwordHash`.
   - Otherwise import the customer **without a login password** and let them set one with a "forgot password / set password" email. (That reset flow is not built yet, so it is on the to-do list before go-live. Alternative: generate a random temporary password per customer, hash it, and send it by email.)
9. **Stamp the origin** of imported records (for example `formKey: "import"`) so you can find or roll them back later.
10. **Images:** upload the old photos to the image storage first, then put the resulting URLs in the sheet or script. Only URLs are stored in MongoDB.
11. **Old orders:** copy item names and prices into the order (same as live orders do), match the customer by email and the restaurant by name or id, and set the real historical status (usually `completed`).
12. **Verify:** compare counts (rows in the sheet vs documents inserted + rejected), spot-check a few records in Atlas, log in as an imported customer, and open the old orders.
13. **Rollback plan:** you have the pre-import backup, and the origin stamp lets you delete just the imported documents.

**The no-code alternative:** MongoDB Compass can import a CSV or JSON file into one collection (and `mongoimport` does the same from the command line). That is fine for flat data such as the cuisines list, but it **cannot resolve references** (names to ids), hash passwords or validate rows. So for customers linked to restaurants and orders, a small import script is the safer choice.

```mermaid
flowchart LR
    X["Excel sheets<br/>customers, restaurants,<br/>menus, orders"] --> C["Clean and export<br/>CSV / XLSX"]
    C --> S["Import script<br/>(dry run first)"]
    S --> V{"Row valid?<br/>same rules as the forms"}
    V -- "No" --> R["rejected-rows file<br/>fix in Excel, import again"]
    V -- "Yes" --> L["Resolve names to ids<br/>(owner email, cuisine, category)"]
    L --> U["Upsert with Mongoose models<br/>in dependency order"]
    U --> DB[("MongoDB production")]
    DB --> Q["Verify counts and spot-check<br/>backup = rollback"]
```

> **Say it in plain English:**
> "We already have customers in Excel, so I would write a one-time import script. It reads each sheet, validates every row with the same rules as the forms, turns names such as owner email or cuisine name into ObjectIds, and upserts the records with our Mongoose models in the right order: cuisines, users, restaurants, categories, menu items, orders. Bad rows go to a rejected file instead of breaking the run, and a dry run shows what would happen first. I test on a copy, take a backup before the real run, and never store plain-text passwords: imported customers either keep their old hashes or set a new password through a reset email."

### 15.3 Questions an interviewer may ask about this

**Is it safe to run the seed script twice in production?**
Yes for the form seeds, because they upsert by `formKey` and `version`. No for `seedData.ts`, which creates fake users and must never run in production.

**How do you change a form in production without breaking old data?**
Add a new version. Old records keep their `formVersion`, and the form API returns the highest active version. No frontend deployment is needed.

**How do you import 5,000 customers from Excel?**
Export to CSV, run an import script that validates each row, upserts by email through the Mongoose models, rejects bad rows into a report, and verifies the counts. First on staging, then production after a backup.

**What about the passwords of imported users?**
Plain text is never stored. Import existing bcrypt hashes if they exist, or create the accounts without a password and let users set one through a reset link.

**Why not just use Compass import?**
Compass is good for a flat list like cuisines. It can't turn names into ObjectIds, hash passwords or validate against our rules, so linked data needs a script.

**How do you avoid duplicates if the import is run twice?**
Use a natural key (email for customers, name plus owner for restaurants) and upsert, so a second run updates instead of inserting again.

**How do you undo a bad import?**
Restore the backup, or delete the documents carrying the import stamp.
