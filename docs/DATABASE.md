# iMenu4u Clone — Database Design (MongoDB)

MongoDB via **Mongoose**. References use `ObjectId` unless noted.

**Related:** `PROJECT_REQUIREMENTS.md` (F07 dynamic forms) · `ARCHITECTURE.md` (request flows)

---

## 1. Collection count

| # | Collection | Purpose |
|---|------------|---------|
| 1 | `users` | Accounts, roles, auth credentials |
| 2 | `formdefinitions` | Dynamic form blueprints |
| 3 | `restaurants` | Restaurant profiles + owner link |
| 4 | `cuisines` | Global cuisine master list |
| 5 | `categories` | Menu categories per restaurant |
| 6 | `menuitems` | Menu items per category |
| 7 | `restaurantlikes` | Customer ↔ restaurant likes |
| 8 | `carts` | Active cart per customer |
| 9 | `orders` | Orders + embedded line items |

**Total: 9 collections** (v1).

**Not in v1:** `formsubmissions` (audit snapshots), `refreshtokens` (if you add refresh later).

---

## 2. Entity relationship diagram

```mermaid
erDiagram
    USERS ||--o| RESTAURANTS : "owns (ownerId)"
    USERS ||--o{ RESTAURANTLIKES : "customerId"
    USERS ||--o| CARTS : "userId"
    USERS ||--o{ ORDERS : "customerId"

    RESTAURANTS ||--o{ CATEGORIES : "restaurantId"
    RESTAURANTS }o--o{ CUISINES : "cuisineIds[]"
    RESTAURANTS ||--o{ RESTAURANTLIKES : "restaurantId"
    RESTAURANTS ||--o{ ORDERS : "restaurantId"

    CUISINES ||--o{ CATEGORIES : "cuisineId"
    CATEGORIES ||--o{ MENUITEMS : "categoryId"

    CARTS ||--o{ MENUITEMS : "menuItemId in items[]"
    ORDERS ||--o{ MENUITEMS : "menuItemId in items[]"

    FORMDEFINITIONS }o--|| USERS : "managed by admin (API only)"

    USERS {
        ObjectId _id
        string email
        string passwordHash
        enum role
    }
    RESTAURANTS {
        ObjectId _id
        ObjectId ownerId
        ObjectId[] cuisineIds
    }
    CATEGORIES {
        ObjectId _id
        ObjectId restaurantId
        ObjectId cuisineId
    }
    MENUITEMS {
        ObjectId _id
        ObjectId categoryId
        ObjectId restaurantId
    }
```

---

## 3. Relationship rules (plain language)

1. **User → Restaurant:** one owner user per restaurant (`restaurant.ownerId`); owner role users have at most one restaurant in v1.
2. **Restaurant → Cuisines:** many-to-many via `restaurant.cuisineIds[]` → `cuisines._id` (no junction collection in v1).
3. **Restaurant → Categories:** one-to-many; every category has `restaurantId`.
4. **Cuisine → Categories:** category carries `cuisineId` for accordion grouping (category belongs to one cuisine + one restaurant).
5. **Category → MenuItems:** one-to-many; item has `categoryId` and denormalized `restaurantId` for faster queries.
6. **Customer → Likes:** `restaurantlikes` unique compound `(customerId, restaurantId)`.
7. **Customer → Cart:** one cart document per `userId` (customer).
8. **Customer → Orders:** many orders; each order one `restaurantId` (v1 single-restaurant order).

---

## 4. Collection schemas (fields)

### 4.1 `users`

| Field | Type | Notes |
|-------|------|-------|
| `name` | String | |
| `email` | String | unique, indexed |
| `passwordHash` | String | never return in API |
| `phone` | String | optional |
| `role` | String | `admin` \| `restaurant_owner` \| `customer` |
| `isActive` | Boolean | default true |
| `customFields` | Object | from dynamic forms |
| `lastFormKey` / `lastFormVersion` | String / Number | optional |
| `createdAt` / `updatedAt` | Date | timestamps |

**Indexes:** `{ email: 1 }` unique.

---

### 4.2 `formdefinitions`

| Field | Type | Notes |
|-------|------|-------|
| `formKey` | String | e.g. `menu_item_upsert` |
| `version` | Number | |
| `isActive` | Boolean | one active per formKey |
| `targetEntity` | String | `user`, `restaurant`, `category`, `menuItem`, `cuisine`, `order` |
| `allowedRoles` | [String] | |
| `fields` | [Object] | key, type, label, required, mapsTo, validation, order, section |
| `createdAt` | Date | |

**Indexes:** `{ formKey: 1, version: 1 }` unique; `{ formKey: 1, isActive: 1 }`.

---

### 4.3 `restaurants`

| Field | Type | Notes |
|-------|------|-------|
| `name` | String | indexed text search |
| `slug` | String | optional unique |
| `description` | String | |
| `address` | Object | line1, city, pincode |
| `phone` / `email` | String | |
| `logoUrl` / `coverUrl` | String | |
| `openingHours` | String | |
| `ownerId` | ObjectId → users | |
| `cuisineIds` | [ObjectId] → cuisines | |
| `isActive` | Boolean | |
| `isApproved` | Boolean | homepage gate |
| `customFields` | Object | |
| `lastFormKey` / `lastFormVersion` | | |

**Indexes:** `{ ownerId: 1 }`, `{ cuisineIds: 1 }`, `{ isActive: 1, isApproved: 1 }`, text on `name`.

---

### 4.4 `cuisines`

| Field | Type | Notes |
|-------|------|-------|
| `name` | String | |
| `slug` | String | unique |
| `description` | String | |
| `imageUrl` | String | |
| `isActive` | Boolean | |
| `customFields` | Object | |

---

### 4.5 `categories`

| Field | Type | Notes |
|-------|------|-------|
| `name` | String | |
| `description` | String | |
| `restaurantId` | ObjectId | |
| `cuisineId` | ObjectId | accordion group |
| `sortOrder` | Number | |
| `customFields` | Object | |

**Indexes:** `{ restaurantId: 1, cuisineId: 1 }`.

---

### 4.6 `menuitems`

| Field | Type | Notes |
|-------|------|-------|
| `name` | String | |
| `description` | String | |
| `price` | Number | |
| `imageUrl` | String | |
| `isVeg` | Boolean | |
| `isAvailable` | Boolean | |
| `tags` | [String] | |
| `categoryId` | ObjectId | |
| `restaurantId` | ObjectId | denormalized |
| `customFields` | Object | |

**Indexes:** `{ restaurantId: 1, categoryId: 1 }`, text on `name`.

---

### 4.7 `restaurantlikes`

| Field | Type | Notes |
|-------|------|-------|
| `customerId` | ObjectId → users | |
| `restaurantId` | ObjectId → restaurants | |
| `createdAt` | Date | |

**Indexes:** `{ customerId: 1, restaurantId: 1 }` **unique**.

---

### 4.8 `carts`

| Field | Type | Notes |
|-------|------|-------|
| `userId` | ObjectId | unique per customer |
| `restaurantId` | ObjectId | single-restaurant v1 |
| `items` | [Object] | `menuItemId`, `quantity`, `priceSnapshot`, `nameSnapshot` |
| `updatedAt` | Date | |

**Indexes:** `{ userId: 1 }` unique.

---

### 4.9 `orders`

| Field | Type | Notes |
|-------|------|-------|
| `customerId` | ObjectId | |
| `restaurantId` | ObjectId | |
| `items` | [Object] | snapshots like cart |
| `subtotal` / `total` | Number | |
| `deliveryType` | String | delivery \| pickup |
| `address` | Object | checkout |
| `notes` | String | |
| `status` | String | workflow enum |
| `paymentMethod` | String | `dummy` |
| `paymentStatus` | String | `paid` |
| `customFields` | Object | extra checkout fields |
| `lastFormKey` / `lastFormVersion` | | checkout form |
| `createdAt` | Date | |

**Indexes:** `{ customerId: 1, createdAt: -1 }`, `{ restaurantId: 1, status: 1 }`.

---

## 5. Dynamic forms ↔ database

```mermaid
flowchart LR
    subgraph definitions [formdefinitions]
        FD[fields + mapsTo]
    end
    subgraph submit [POST with values]
        V[values object]
    end
    subgraph entity [Target collection]
        CORE[Top-level fields]
        CF[customFields]
    end
    FD -->|GET /forms/:formKey| UI[React DynamicForm]
    UI --> V
    V -->|validate| SVC[Form validator]
    SVC -->|mapsTo| CORE
    SVC -->|no mapsTo| CF
```

1. **Read path:** `GET /forms/:formKey` reads `formdefinitions` where `isActive: true`.
2. **Write path:** entity API loads same definition, validates `values`, writes entity.
3. **No separate “form answers” collection** in v1 — answers live on `users`, `restaurants`, `menuitems`, `orders`, etc.

---

## 6. Authentication & authorization — data flow

### 6.1 Customer signup

```mermaid
sequenceDiagram
    participant C as Client
    participant API as Express API
    participant FD as formdefinitions
    participant U as users

    C->>API: GET /forms/customer_register
    API->>FD: find formKey active
    FD-->>API: fields
    API-->>C: form definition

    C->>API: POST /auth/register/customer { formKey, formVersion, values }
    API->>FD: load definition
    API->>API: validate values
    API->>U: insert user role=customer passwordHash
    U-->>API: user
    API->>API: sign JWT
    API-->>C: token + user
```

### 6.2 Login (all roles)

```mermaid
sequenceDiagram
    participant C as Client
    participant API as Express API
    participant FD as formdefinitions
    participant U as users

    C->>API: GET /forms/login
    API-->>C: definition

    C->>API: POST /auth/login { formKey, formVersion, values }
    API->>FD: load definition
    API->>API: validate email password fields
    API->>U: find by email
  API->>API: bcrypt compare
    alt invalid or inactive
        API-->>C: 401
    else ok
        API->>API: JWT payload sub role
        API-->>C: token + user minus passwordHash
    end
```

### 6.3 Protected API request

```mermaid
sequenceDiagram
    participant C as Client
    participant API as Express API
    participant U as users

    C->>API: GET /owner/orders Authorization Bearer
    API->>API: verify JWT
    API->>API: authorize restaurant_owner
    API->>U: optional load user isActive
    API->>API: scope by restaurant.ownerId
    API-->>C: data or 403
```

### 6.4 JWT payload (v1)

| Claim | Value |
|-------|--------|
| `sub` | `user._id` |
| `role` | `admin` \| `restaurant_owner` \| `customer` |
| `exp` | expiry |

**Not stored in DB:** JWT itself (stateless v1). Store only `passwordHash` on user.

### 6.5 Authorization matrix (data access)

| Action | admin | restaurant_owner | customer |
|--------|-------|------------------|----------|
| CRUD `formdefinitions` | ✓ | ✗ | ✗ |
| Onboard restaurant | ✓ | ✗ | ✗ |
| Edit own restaurant | ✓ | ✓ own | ✗ |
| CRUD categories/menus | ✓ any | ✓ own `restaurantId` | ✗ |
| Like restaurant | ✗ | ✗ | ✓ |
| Cart / checkout | ✗ | ✗ | ✓ |
| View order | ✓ all | ✓ own restaurant | ✓ own |

---

## 7. Menu tree query (F05) — logical flow

```mermaid
flowchart TB
    R[restaurants by id]
    R --> CI[cuisineIds populate cuisines]
    R --> CAT[categories find restaurantId]
    CAT --> M[menuitems find restaurantId]
    CI --> TREE[Build accordion JSON]
    CAT --> TREE
    M --> TREE
```

**API:** `GET /restaurants/:id/menu-tree` returns nested structure grouped by cuisine → category → items (server-side assembly).

---

## 8. Order creation (F06) — data flow

```mermaid
sequenceDiagram
    participant C as Client
    participant API as Express API
    participant Cart as carts
    participant FD as formdefinitions
    participant O as orders

    C->>API: POST /orders/checkout { formKey, formVersion, values }
    API->>API: auth customer
    API->>Cart: load cart by userId
    API->>FD: load checkout definition
    API->>API: validate values + dummy payment
    API->>O: insert order items snapshot
    API->>Cart: clear cart
    API-->>C: orderId status paid
```

---

## 9. Referencing vs embedding

| Data | Strategy | Why |
|------|----------|-----|
| Order line items | **Embed** in `orders.items[]` | Historical snapshot; menu price can change |
| Cart items | **Embed** in `carts.items[]` | Mutable cart |
| Restaurant ↔ cuisines | **Reference** array `cuisineIds` | Master list reused |
| Category → restaurant | **Reference** `restaurantId` | CRUD per restaurant |
| Form fields | **Embed** in `formdefinitions.fields[]` | Versioned with definition |

---

## 10. Seed data (v1)

1. One `users` document: `role: admin`.
2. All `formdefinitions` from `FRONTEND_SCREENS.md` field tables.
3. Optional sample cuisines for local dev.

---

## 11. Related documents

| Document | Description |
|----------|-------------|
| `PROJECT_REQUIREMENTS.md` | Features F01–F08, APIs |
| `ARCHITECTURE.md` | Layered MERN communication |