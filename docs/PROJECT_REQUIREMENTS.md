# iMenu4u Clone — Project Requirements

MERN stack food ordering platform.

**Roles:** Admin · Restaurant Owner · Customer  
**Forms:** All data-entry flows use **dynamic forms** (definitions in MongoDB).  
**Related docs:** `FRONTEND_SCREENS.md` · `DATABASE.md` · `ARCHITECTURE.md`

---

## Document map

| # | Section | Contents |
|---|---------|----------|
| 1 | [Roles & access](#1-roles--access) | Permissions, auth model |
| 2 | [Feature list (index)](#2-feature-list-index) | All product features numbered |
| 3 | [Feature details](#3-feature-details) | F01–F08 breakdown |
| 4 | [Dynamic forms policy](#4-dynamic-forms-policy-f07) | Definitions vs values |
| 5 | [Frontend notes](#5-frontend-notes) | React, routing, DynamicForm |
| 6 | [Backend notes](#6-backend-notes) | Express, API conventions |
| 7 | [API catalogue](#7-api-catalogue) | REST endpoints by group |
| 8 | [Non-functional](#8-non-functional-requirements-v1) | Security, env |
| 9 | [Out of scope](#9-out-of-scope-v1) | v1 exclusions |
| 10 | [Build order](#10-suggested-build-order) | Implementation sequence |

---

## 1. Roles & access

### 1.1 Roles

| Role | Key | Responsibilities |
|------|-----|------------------|
| **Admin** | `admin` | Platform setup, restaurant onboarding, master cuisines, oversight, form definitions |
| **Restaurant Owner** | `restaurant_owner` | Own restaurant profile, link cuisines, categories, menus, order status updates |
| **Customer** | `customer` | Browse, like, cart, checkout, order history |

### 1.2 Authentication

- Login with **email + password** (dynamic form `login`).
- Customer signup via **dynamic form** `customer_register` (public).
- **Owner accounts** created by admin during onboarding (not public self-signup).
- **JWT** access token returned on login; stored client-side; sent as `Authorization: Bearer <token>`.
- Optional refresh token (v1.1); v1 can use longer-lived access token for simplicity.

### 1.3 Authorization

- **Backend:** middleware chain — `authenticate` → `authorize(roles[])`.
- **Frontend:** `ProtectedRoute` by role; redirect to `/login` or `/403`.
- **Owner scope:** mutations only when `restaurant.ownerId === user._id`.
- **Customer scope:** cart, likes, orders tied to `user._id`.

---

## 2. Feature list (index)

| ID | Feature | Priority |
|----|---------|----------|
| **F01** | Admin panel | Build first |
| **F02** | Restaurant onboarding | High |
| **F03** | Cuisines, categories, menus (CRUD) | High |
| **F04** | Homepage (search, cuisine filter, likes) | High |
| **F05** | Restaurant detail (`/:restaurantId`) | High |
| **F06** | Cart & orders (dummy payment) | High |
| **F07** | Dynamic forms (all data-entry) | Cross-cutting |
| **F08** | Auth (login, register, JWT, RBAC) | Foundation |

---

## 3. Feature details

### F01 — Admin panel

**Goals**

- Admin-only area after login.
- Dashboard with summary counts (restaurants, pending approval, orders — stubs OK in early v1).
- Navigation to onboarding, cuisines, restaurants, orders, form definitions (optional v1 UI).

**Requirements**

1. All `/admin/*` routes require role `admin`.
2. List all restaurants with filters (search, approved, active).
3. Approve, reject, or deactivate a restaurant.
4. Access global cuisine CRUD and optional all-orders view.

**Backend**

- Admin middleware on `/api/admin/*`.
- `GET /admin/dashboard`, `GET /admin/restaurants`, etc. (see §7).

---

### F02 — Restaurant onboarding

**Goals**

- Admin creates a restaurant and assigns a **Restaurant Owner**.
- Owner edits own restaurant via dynamic form `restaurant_profile`.

**Requirements**

1. Onboarding uses dynamic form `restaurant_onboard`.
2. Owner assignment: create new user (`restaurant_owner`) or link existing `ownerId`.
3. Restaurant must support: name, description, address, city, pincode, phone, email, logo/cover URLs, hours, `isActive`, `isApproved`.
4. Owner reference stored on restaurant document (`ownerId`).

**Flows**

1. Admin submits onboard form → restaurant + owner created/linked.
2. Owner logs in → lands on `/owner` → edits profile.

---

### F03 — Cuisines, categories, menus (CRUD)

**Product rules**

1. One **restaurant** → **many cuisines** (link to master cuisine list).
2. One **restaurant** → **many categories**; each category has one **cuisine** (for accordion grouping).
3. One **category** → **many menu items**.

**Screens (separate)**

1. **Cuisines (master):** admin list/create/edit — form `cuisine_upsert`.
2. **Owner link cuisines:** multi-select against master list for own restaurant.
3. **Categories:** owner list/create/edit — form `category_upsert`.
4. **Menus:** owner list/create/edit — form `menu_item_upsert`.

**Who can CRUD**

| Entity | Admin | Owner |
|--------|-------|-------|
| Master cuisine | Yes | No (link only) |
| Category | Yes (any) | Own restaurant |
| Menu item | Yes (any) | Own restaurant |

---

### F04 — Homepage

**Goals**

1. List **active + approved** restaurants.
2. **Search** by name (city/description optional).
3. **Filter** by one or more **cuisines**.
4. **Like** restaurant (customer only, per user per restaurant).

**Behaviour**

1. Guests can browse; like requires customer login.
2. Restaurant card: cover, name, cuisine chips, city, like control.

---

### F05 — Restaurant detail (`/:restaurantId`)

**Goals**

1. Show restaurant header (from `GET /restaurants/:id`).
2. Load **menu tree:** cuisines → categories → menu items (`GET .../menu-tree`).
3. **Search** items on page (query param or client filter).
4. **Accordion UI** with **Add to cart** on each item.

**Rules**

1. Only `isAvailable` menu items shown.
2. **Single-restaurant cart** in v1 (reject add from another restaurant).

---

### F06 — Cart & orders (dummy payment)

**Goals**

1. Server-side **cart** for logged-in customer.
2. Checkout via dynamic form `checkout`.
3. **Dummy payment** always succeeds; `paymentStatus: paid`.
4. Order statuses: `pending` → `confirmed` → `preparing` → `ready` / `delivered` / `cancelled`.

**Roles on orders**

1. **Customer:** create via checkout, view own orders.
2. **Owner:** list/update status for own `restaurantId`.
3. **Admin:** view all (v1).

**Note**

- Cart line items are **structured API** (not dynamic form rows).
- Checkout fields (address, delivery type, notes, dummy ack) are **dynamic form**.

---

### F08 — Auth (login, register, JWT, RBAC)

**Goals**

1. **Register:** only customer, dynamic `customer_register`.
2. **Login:** all roles, dynamic `login` → JWT + user profile incl. `role`.
3. **Owner:** no public register; created at onboard.
4. **Admin:** seed user in DB for v1.

**Post-login redirect**

- `admin` → `/admin`
- `restaurant_owner` → `/owner`
- `customer` → `/` or `?redirect=` target

*(F07 documented in §4.)*

---

## 4. Dynamic forms policy (F07)

**Decision:** **Dynamic forms only** for all data-entry (login, register, onboard, profile, cuisine/category/menu, checkout). List/search/cart actions stay structured APIs.

### 4.1 Two layers

| Layer | Stored in | Purpose |
|-------|-----------|---------|
| **Form definition** | `formdefinitions` collection | Fields, types, validation, `mapsTo`, layout |
| **Form values** | Entity documents + optional `customFields` | Source of truth for business data |

### 4.2 Definition fields (summary)

1. `formKey`, `version`, `isActive`, `targetEntity`, `allowedRoles`
2. `fields[]`: `key`, `type`, `label`, `required`, `options`, validation, `mapsTo`, `order`, `section`, `visibleWhen`

### 4.3 Submit payload (all entities)

```json
{
  "formKey": "menu_item_upsert",
  "formVersion": 2,
  "values": { "name": "...", "price": 199 }
}
```

### 4.4 Server save rules

1. Load definition by `formKey` + `formVersion`.
2. Validate each `values[key]` against `fields`.
3. Write `mapsTo` → top-level entity field.
4. No `mapsTo` → `customFields[key]`.
5. Set `lastFormKey`, `lastFormVersion` on entity.

### 4.5 Form keys (v1)

| formKey | Screen / flow |
|---------|----------------|
| `login` | `/login` |
| `customer_register` | `/register` |
| `restaurant_onboard` | Admin onboard |
| `restaurant_profile` | Owner/admin edit restaurant |
| `cuisine_upsert` | Admin cuisine CRUD |
| `category_upsert` | Owner category CRUD |
| `menu_item_upsert` | Owner menu CRUD |
| `checkout` | Customer checkout |

### 4.6 Admin management

1. v1: seed definitions from `FRONTEND_SCREENS.md`.
2. Admin `PUT /forms/:formKey` to activate new versions.
3. Visual form builder: later.

### 4.7 Principles (avoid pitfalls)

1. **Queryable fields** (`name`, `price`, `city`, `isApproved`) must use `mapsTo` — not only `customFields`.
2. Cart, likes, menu-tree remain **normal** REST resources.
3. Same validation rules on **client** (UX) and **server** (security).

*Full collection shapes: `DATABASE.md`. Flow: `ARCHITECTURE.md`.*

---

## 5. Frontend notes

1. **Stack:** **Next.js** (App Router), **TypeScript**, Tailwind CSS.
2. **State:** Auth context + cart context (client).
3. **Routes:** file-based under `frontend/src/app` — see `FRONTEND_SCREENS.md`.
4. **`DynamicForm`:** client component; `GET /forms/:formKey`; submit `{ formKey, formVersion, values }`.
5. **Edit screens:** `GET /forms/:formKey` + `GET /entity/:id` → prefill via `mapsTo` / `customFields`.
6. **API client:** `fetch`/`axios` + `NEXT_PUBLIC_API_URL`; JWT interceptor; 401 → `/login`.
7. **Screen inventory:** see `FRONTEND_SCREENS.md` (seeds for form definitions).

### 5.1 Next.js rendering (SSR / ISR / CSR)

| Page / area | Strategy | Notes |
|-------------|----------|--------|
| `/` homepage | **ISR** (`revalidate` 60s) | Server fetch restaurants/cuisines; client: search, filters, likes |
| `/restaurants/[id]` | **ISR** or **SSR** | Server fetch header + menu-tree; client: search, accordion, cart |
| `/login`, `/register` | **CSR** | `DynamicForm`; forms from API |
| `/cart`, `/checkout`, `/orders/*` | **CSR** (dynamic, no cache) | Customer auth |
| `/admin/*`, `/owner/*` | **CSR** (protected layout) | All CRUD + `DynamicForm` |
| `/403`, `not-found` | Static | Error pages |

**Rules:** never SSG/cache cart, checkout, or auth payloads; dynamic forms always **`'use client'`**; public discovery uses **Server Components + ISR** where noted in `FRONTEND_SCREENS.md` §12.

---

## 6. Backend notes

1. **Stack:** Node.js, Express, Mongoose.
2. **Base path:** `/api`.
3. **Response shape:** `{ success, data, message, errors? }`.
4. **Pagination:** `page`, `limit`, `sort`.
5. **Images v1:** URL strings only.
6. **Layers:** routes → controllers → services → models; `validateForm(definition, values)` shared helper.

---

## 7. API catalogue

**Base:** `/api` · **Auth header:** `Bearer <token>` unless **Public**.

### 7.0 Dynamic forms

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/forms` | Admin | List form metadata |
| GET | `/forms/:formKey` | Per `allowedRoles` | Active definition |
| GET | `/forms/:formKey/versions` | Admin | Version list |
| GET | `/forms/:formKey/versions/:version` | Admin | Specific version |
| PUT | `/forms/:formKey` | Admin | Create/activate version |
| POST | `/forms/:formKey/validate` | Per form | Dry-run validation |

### 7.1 Auth

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/forms/login` | Public | Login form definition |
| GET | `/forms/customer_register` | Public | Register form definition |
| POST | `/auth/register/customer` | Public | Body: `{ formKey, formVersion, values }` |
| POST | `/auth/login` | Public | Body: `{ formKey, formVersion, values }` |
| POST | `/auth/register/owner` | Admin | Create owner (onboard assist) |
| POST | `/auth/logout` | Auth | Optional |
| GET | `/auth/me` | Auth | Profile |
| PATCH | `/auth/me` | Auth | Profile update |

### 7.2 Admin

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/admin/dashboard` | Admin | Stats |
| GET | `/admin/restaurants` | Admin | List |
| POST | `/admin/restaurants` | Admin | Onboard + owner |
| GET | `/admin/restaurants/:id` | Admin | Detail |
| PATCH | `/admin/restaurants/:id` | Admin | Update / approve |
| DELETE | `/admin/restaurants/:id` | Admin | Deactivate |
| GET | `/admin/users` | Admin | Optional v1 |
| GET | `/admin/orders` | Admin | All orders |

### 7.3 Cuisines

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/cuisines` | Public | Master list |
| GET | `/cuisines/:id` | Public | Detail |
| POST | `/cuisines` | Admin | Dynamic submit |
| PATCH | `/cuisines/:id` | Admin | Dynamic submit |
| DELETE | `/cuisines/:id` | Admin | Soft delete |
| GET | `/restaurants/:restaurantId/cuisines` | Public | Linked cuisines |
| PUT | `/restaurants/:restaurantId/cuisines` | Admin, Owner | Set cuisine IDs |

### 7.4 Categories

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/restaurants/:restaurantId/categories` | Public | List |
| GET | `/categories/:id` | Public | Detail |
| POST | `/restaurants/:restaurantId/categories` | Admin, Owner | Dynamic submit |
| PATCH | `/categories/:id` | Admin, Owner | Dynamic submit |
| DELETE | `/categories/:id` | Admin, Owner | Delete |

### 7.5 Menus

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/restaurants/:restaurantId/menu-tree` | Public | Accordion data |
| GET | `/menus/:id` | Public | Single item |
| POST | `/categories/:categoryId/menus` | Admin, Owner | Dynamic submit |
| PATCH | `/menus/:id` | Admin, Owner | Dynamic submit |
| DELETE | `/menus/:id` | Admin, Owner | Delete / unavailable |

### 7.6 Restaurants

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/restaurants` | Public | Homepage (`search`, `cuisineId`) |
| GET | `/restaurants/:restaurantId` | Public | Header |
| PATCH | `/restaurants/:restaurantId` | Owner, Admin | Dynamic `restaurant_profile` |
| GET | `/owner/restaurant` | Owner | Own restaurant |

### 7.7 Likes

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/me/likes` | Customer | My likes |
| POST | `/restaurants/:restaurantId/like` | Customer | Like |
| DELETE | `/restaurants/:restaurantId/like` | Customer | Unlike |
| GET | `/restaurants/:restaurantId/like` | Customer | Liked? |

### 7.8 Cart

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/cart` | Customer | Get cart |
| POST | `/cart/items` | Customer | Add item |
| PATCH | `/cart/items/:itemId` | Customer | Quantity |
| DELETE | `/cart/items/:itemId` | Customer | Remove line |
| DELETE | `/cart` | Customer | Clear |

### 7.9 Orders

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/orders/checkout` | Customer | Cart + dynamic checkout |
| GET | `/orders` | Customer | My orders |
| GET | `/orders/:orderId` | Customer, Owner, Admin | Detail |
| PATCH | `/orders/:orderId/status` | Owner, Admin | Status |
| GET | `/owner/orders` | Owner | Restaurant orders |

### 7.10 Search

1. Restaurants: `GET /restaurants?search=&cuisineId=`
2. Menu: `GET /restaurants/:id/menu-tree?search=`

---

## 8. Non-functional requirements (v1)

1. Passwords: bcrypt.
2. Validate dynamic forms server-side always.
3. CORS for frontend origin.
4. Env: `MONGO_URI`, `JWT_SECRET`, `PORT`, `CLIENT_URL`.
5. Central error handler; no stack traces in production.

---

## 9. Out of scope (v1)

1. Real payment gateway.
2. Maps / live delivery tracking.
3. Reviews and ratings.
4. Multi-restaurant cart.
5. Email / push notifications.
6. Multipart image upload (URLs only).
7. `formsubmissions` audit collection (optional later).

---

## 10. Suggested build order

1. **F08** Auth + seed admin + JWT middleware.
2. **F07** FormDefinitions seed, `DynamicForm`, server validator.
3. **F01** Admin shell + dashboard stub.
4. **F02** Restaurant onboard (dynamic).
5. **F03** Cuisines → categories → menus.
6. **F04** Homepage + likes.
7. **F05** Restaurant detail + menu-tree.
8. **F06** Cart + checkout + orders.

---

## 11. Related documents

| Document | Description |
|----------|-------------|
| `FRONTEND_SCREENS.md` | Routes, screens, initial form field seeds |
| `DATABASE.md` | MongoDB collections, ER diagrams, auth data flow |
| `ARCHITECTURE.md` | MERN stack layout, request flows, diagrams |