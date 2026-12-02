# iMenu4u Clone — Frontend Screens & Forms

All routes, screens, primary UI elements, and **form fields** for v1.

**Note:** Field tables below are the **seed** for `formdefinitions` in MongoDB. UI renders via **DynamicForm** (`PROJECT_REQUIREMENTS.md` §4). See also `DATABASE.md` and `ARCHITECTURE.md`.

**Legend**

- **Public** — no login  
- **Customer** — role `customer`  
- **Owner** — role `restaurant_owner`  
- **Admin** — role `admin`  

---

## 1. Screen inventory (count)

| Area | Screen count |
|------|----------------|
| Auth | 4 |
| Customer (public + logged-in) | 6 |
| Restaurant Owner | 12 |
| Admin | 10 |
| Shared / utility | 3 |
| **Total (see §10)** | **32** pages if all forms are separate routes |

Utility: Not Found (404), Unauthorized (403), optional Loading/Splash.

---

## 2. Route map (summary)

```
/login
/register

/                          → Homepage
/restaurants/:restaurantId → Restaurant menu (accordion)
/cart
/checkout
/orders
/orders/:orderId

/owner
/owner/dashboard
/owner/restaurant          → Edit own restaurant
/owner/cuisines            → Link cuisines to restaurant
/owner/categories
/owner/categories/new
/owner/categories/:id/edit
/owner/menus
/owner/menus/new
/owner/menus/:id/edit
/owner/orders
/owner/orders/:orderId

/admin
/admin/dashboard
/admin/restaurants
/admin/restaurants/new     → Onboarding
/admin/restaurants/:id/edit
/admin/cuisines
/admin/cuisines/new
/admin/cuisines/:id/edit
/admin/orders                → optional list
```

---

## 3. Auth screens (4)

### 3.1 Login — `/login`

**Access:** Public (redirect if already logged in by role).

**Form fields**

| Field | Type | Required | Notes |
|-------|------|----------|--------|
| Email | email | Yes | |
| Password | password | Yes | Show/hide toggle |

**Actions**

- Submit → login API → redirect: Admin → `/admin`, Owner → `/owner`, Customer → `/` or `redirect` query.
- Link: “Register as customer” → `/register`.
- Optional: “Forgot password” (disabled v1 / placeholder).

---

### 3.2 Customer register — `/register`

**Access:** Public.

**Form fields**

| Field | Type | Required | Notes |
|-------|------|----------|--------|
| Full name | text | Yes | |
| Email | email | Yes | |
| Phone | tel | No | |
| Password | password | Yes | Min length hint |
| Confirm password | password | Yes | Must match |

**Actions**

- Submit → register customer → auto-login or redirect to login.
- Link: “Already have account?” → `/login`.

---

### 3.3 Unauthorized — `/403`

**Access:** Any.

**Content:** Message + buttons back to home or login.

---

### 3.4 Not Found — `*`

**Content:** 404 message + link home.

---

## 4. Customer screens (6)

### 4.1 Homepage — `/`

**Access:** Public (likes require Customer).

**UI (non-form)**

- Header: logo, search bar, cuisine filter (multi-select chips or dropdown), Login / Profile / Cart icon.
- Restaurant grid/list cards: cover image, name, cuisine chips, short address/city, **Like** heart (filled if liked + logged in).
- Empty state when no results.

**Search / filter (header controls — not separate screen)**

| Control | Type | Notes |
|---------|------|--------|
| Search | text | Debounced; restaurant name |
| Cuisine filter | multi-select | From `GET /cuisines` |
| Liked only | checkbox | Optional v1; customer only |

---

### 4.2 Restaurant detail — `/restaurants/:restaurantId`

**Access:** Public.

**UI**

- Hero: cover, logo, name, description, cuisines.
- **Search menu** input (filters accordion items client- or server-side).
- **Accordion:** Cuisine → Category → Menu rows (name, description, price, veg badge, **Add to cart**).
- Sticky mini-cart summary bar (item count, subtotal) → link to `/cart`.

**Search control**

| Field | Type | Required |
|-------|------|----------|
| Search menu items | text | No |

---

### 4.3 Cart — `/cart`

**Access:** Customer (guest: prompt login or local cart only — recommend login for v1).

**UI**

- Line items: image, name, unit price, quantity stepper, line total, remove.
- Subtotal, taxes/delivery (placeholder lines OK).
- Restaurant name banner (single-restaurant cart).
- Buttons: Continue browsing, **Proceed to checkout**.

**No create form** — quantity updates inline.

---

### 4.4 Checkout — `/checkout`

**Access:** Customer.

**Form fields**

| Field | Type | Required | Notes |
|-------|------|----------|--------|
| Delivery type | radio | Yes | `delivery` / `pickup` |
| Address line 1 | text | If delivery | |
| City | text | If delivery | |
| Pincode | text | If delivery | |
| Contact phone | tel | Yes | |
| Order notes | textarea | No | |
| Payment method | read-only | — | “Dummy payment (test)” |
| Confirm dummy pay | checkbox | Yes | “I understand this is a test payment” |

**Actions**

- Place order → dummy payment success → redirect `/orders/:orderId`.

---

### 4.5 My orders list — `/orders`

**Access:** Customer.

**UI**

- List: order id, date, restaurant name, total, status badge.
- Click → order detail.

---

### 4.6 Order detail — `/orders/:orderId`

**Access:** Customer (own orders).

**UI**

- Status timeline (simple steps).
- Items table, amounts, address, payment status (Paid - Test).
- No form v1.

---

## 5. Restaurant Owner screens (8)

All under layout: **Owner sidebar** — Dashboard, My Restaurant, Cuisines, Categories, Menus, Orders, Logout.

### 5.1 Owner dashboard — `/owner/dashboard`

**Access:** Owner.

**UI:** Cards — today’s orders count (stub OK), link to menus/categories/orders.

---

### 5.2 My restaurant — `/owner/restaurant`

**Access:** Owner.

**Form fields** (edit profile)

| Field | Type | Required |
|-------|------|----------|
| Restaurant name | text | Yes |
| Description | textarea | No |
| Phone | tel | Yes |
| Email | email | No |
| Address line 1 | text | Yes |
| City | text | Yes |
| Pincode | text | Yes |
| Logo URL | url | No |
| Cover image URL | url | No |
| Opening hours | text | No | e.g. "10:00 - 22:00" |

---

### 5.3 Link cuisines — `/owner/cuisines`

**Access:** Owner.

**UI:** Multi-select checklist of all cuisines (from master list). Save → `PUT` restaurant cuisines.

| Field | Type | Required |
|-------|------|----------|
| Cuisines | checkbox group | At least one recommended |

---

### 5.4 Categories list — `/owner/categories`

**Access:** Owner.

**UI:** Table — name, cuisine, sort order, actions Edit/Delete. Button **Add category**.

---

### 5.5 Category create — `/owner/categories/new`

**Form fields**

| Field | Type | Required |
|-------|------|----------|
| Name | text | Yes |
| Description | textarea | No |
| Cuisine | select | Yes | Only cuisines linked to restaurant |
| Sort order | number | No | Default 0 |

---

### 5.6 Category edit — `/owner/categories/:id/edit`

Same fields as create, prefilled.

---

### 5.7 Menus list — `/owner/menus`

**Access:** Owner.

**UI:** Table — name, category, price, available, veg, actions. Filters by category. **Add menu item**.

---

### 5.8 Menu create / edit — `/owner/menus/new`, `/owner/menus/:id/edit`

**Form fields**

| Field | Type | Required |
|-------|------|----------|
| Name | text | Yes |
| Description | textarea | No |
| Category | select | Yes |
| Price | number | Yes | Min 0, 2 decimals |
| Image URL | url | No |
| Vegetarian | checkbox | No | `isVeg` |
| Available | checkbox | Yes default true | `isAvailable` |
| Tags | text | No | Comma-separated v1 |

---

### 5.9 Owner orders list — `/owner/orders`

**UI:** Table with status filter, date, customer name/phone, total.

---

### 5.10 Owner order detail — `/owner/orders/:orderId`

**Form / actions**

| Field | Type | Required |
|-------|------|----------|
| Order status | select | Yes | pending, confirmed, preparing, ready, delivered, cancelled |

Button: Update status.

---

## 6. Admin screens (9)

Layout: **Admin sidebar** — Dashboard, Restaurants, Cuisines, Orders (optional), Logout.

### 6.1 Admin dashboard — `/admin/dashboard`

**UI:** Stats cards — total restaurants, pending approval, orders today (stub).

---

### 6.2 Restaurants list — `/admin/restaurants`

**UI:** Table — name, owner email, city, approved, active, actions Edit/Deactivate.

**Filters (inline)**

| Field | Type |
|-------|------|
| Search | text |
| Status | select | pending / approved / all |

---

### 6.3 Restaurant onboarding — `/admin/restaurants/new`

**Access:** Admin.

**Section A — Restaurant**

| Field | Type | Required |
|-------|------|----------|
| Restaurant name | text | Yes |
| Description | textarea | No |
| Phone | tel | Yes |
| Email | email | No |
| Address line 1 | text | Yes |
| City | text | Yes |
| Pincode | text | Yes |
| Logo URL | url | No |
| Cover image URL | url | No |
| Active | checkbox | Default true |
| Approved | checkbox | Default true on onboard |

**Section B — Owner account**

| Field | Type | Required |
|-------|------|----------|
| Owner mode | radio | Yes | Create new / Link existing |
| Owner name | text | If new |
| Owner email | email | If new |
| Owner password | password | If new |
| Existing owner | select | If link | User id with role owner |

**Section C — Cuisines (optional on create)**

| Field | Type | Required |
|-------|------|----------|
| Cuisines | multi-select | No | Can assign on owner screen later |

---

### 6.4 Restaurant edit (admin) — `/admin/restaurants/:id/edit`

Same restaurant fields as onboarding + approve/reject toggles + change owner (optional v1).

---

### 6.5 Cuisines list (master) — `/admin/cuisines`

**UI:** Table — name, slug, active, Edit/Delete. **Add cuisine**.

---

### 6.6 Cuisine create — `/admin/cuisines/new`

| Field | Type | Required |
|-------|------|----------|
| Name | text | Yes |
| Slug | text | No | Auto from name |
| Description | textarea | No |
| Image URL | url | No |

---

### 6.7 Cuisine edit — `/admin/cuisines/:id/edit`

Same as create.

---

### 6.8 Admin orders list — `/admin/orders` (optional v1)

Read-only table, all restaurants.

---

### 6.9 Admin login entry

Admin uses same **`/login`**; no separate admin login screen.

---

## 7. Shared layout components (not separate routes)

| Component | Used in |
|-----------|---------|
| `CustomerHeader` | Home, restaurant, cart |
| `AdminLayout` + sidebar | Admin routes |
| `OwnerLayout` + sidebar | Owner routes |
| `ProtectedRoute` | Role guards |
| `Toast` / notifications | Global |

---

## 8. Form validation rules (client — common)

| Field | Rule |
|-------|------|
| Email | Valid email format |
| Password | Min 8 chars (project standard) |
| Price | > 0, max 2 decimal places |
| Phone | 10 digits or E.164 (pick one) |
| URLs | Valid URL if provided |
| Required selects | Must have value |

---

## 9. Screen ↔ API quick reference

| Screen | Primary APIs |
|--------|----------------|
| Login | `POST /auth/login` |
| Register | `POST /auth/register/customer` |
| Homepage | `GET /restaurants`, `GET /cuisines`, like endpoints |
| Restaurant detail | `GET /restaurants/:id`, `GET .../menu-tree` |
| Cart | `/cart/*` |
| Checkout | `POST /orders/checkout` |
| Orders | `GET /orders`, `GET /orders/:id` |
| Owner CRUD | categories, menus, `PATCH /restaurants/:id` |
| Admin onboard | `POST /admin/restaurants`, cuisines CRUD |

---

## 10. Revised screen count (with create/edit pages)

| Area | Screens |
|------|---------|
| Auth + errors | 4 |
| Customer | 6 |
| Owner (list + 2 forms categories + 2 forms menus + orders detail) | 12 |
| Admin (list + onboard + edit + cuisine list + 2 cuisine forms + dashboard + orders) | 10 |
| **Total distinct pages** | **32** |

Use **32** for planning if every list has dedicated create/edit routes; use **30** if some forms open as modals instead of routes (your choice during implementation).

---

## 11. Next.js implementation (App Router)

**Project path:** `frontend/src/app/`

| Route | Page file | Rendering |
|-------|-----------|-----------|
| `/` | `app/page.tsx` | ISR (`revalidate = 60`) |
| `/login` | `app/login/page.tsx` | CSR + `formKey: login` |
| `/register` | `app/register/page.tsx` | CSR + `formKey: customer_register` |
| `/forbidden` | `app/forbidden/page.tsx` | Static (403) |
| `/restaurants/[restaurantId]` | `app/restaurants/[restaurantId]/page.tsx` | ISR |
| `/cart` | `app/cart/page.tsx` | CSR |
| `/checkout` | `app/checkout/page.tsx` | CSR + `formKey: checkout` |
| `/orders` | `app/orders/page.tsx` | CSR |
| `/orders/[orderId]` | `app/orders/[orderId]/page.tsx` | CSR |
| `/admin/dashboard` | `app/admin/dashboard/page.tsx` | CSR |
| `/admin/restaurants` | `app/admin/restaurants/page.tsx` | CSR |
| `/admin/restaurants/new` | `app/admin/restaurants/new/page.tsx` | CSR + `restaurant_onboard` |
| `/admin/restaurants/[id]/edit` | `app/admin/restaurants/[id]/edit/page.tsx` | CSR |
| `/admin/cuisines` | `app/admin/cuisines/page.tsx` | CSR |
| `/admin/cuisines/new` | `app/admin/cuisines/new/page.tsx` | CSR + `cuisine_upsert` |
| `/admin/cuisines/[id]/edit` | `app/admin/cuisines/[id]/edit/page.tsx` | CSR + `cuisine_upsert` |
| `/admin/orders` | `app/admin/orders/page.tsx` | CSR |
| `/owner/dashboard` | `app/owner/dashboard/page.tsx` | CSR |
| `/owner/restaurant` | `app/owner/restaurant/page.tsx` | CSR + `restaurant_profile` |
| `/owner/cuisines` | `app/owner/cuisines/page.tsx` | CSR |
| `/owner/categories` | `app/owner/categories/page.tsx` | CSR |
| `/owner/categories/new` | `app/owner/categories/new/page.tsx` | CSR + `category_upsert` |
| `/owner/categories/[id]/edit` | `app/owner/categories/[id]/edit/page.tsx` | CSR + `category_upsert` |
| `/owner/menus` | `app/owner/menus/page.tsx` | CSR |
| `/owner/menus/new` | `app/owner/menus/new/page.tsx` | CSR + `menu_item_upsert` |
| `/owner/menus/[id]/edit` | `app/owner/menus/[id]/edit/page.tsx` | CSR + `menu_item_upsert` |
| `/owner/orders` | `app/owner/orders/page.tsx` | CSR |
| `/owner/orders/[orderId]` | `app/owner/orders/[orderId]/page.tsx` | CSR |

Layouts: `app/admin/layout.tsx`, `app/owner/layout.tsx`. Customer header in `CustomerHeader` on public/customer routes.

---

## 12. Rendering cheat sheet

1. **ISR** — homepage, restaurant detail (SEO + cached refresh).
2. **CSR** — login, register, cart, checkout, orders, admin, owner, all dynamic forms.
3. **Client components** — `DynamicForm`, cart, likes, accordion, protected layouts.
4. **Do not cache** — authenticated JSON; use `cache: 'no-store'` on server fetches for user-specific data later.

---

## 13. Related documents

| Document | Description |
|----------|-------------|
| `PROJECT_REQUIREMENTS.md` | F01–F08, APIs, §5.1 rendering |
| `DATABASE.md` | Collections and auth flows |
| `ARCHITECTURE.md` | MERN + Next.js communication |