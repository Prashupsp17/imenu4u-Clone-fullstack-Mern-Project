# iMenu4u Clone — System Architecture

How the **MERN** stack is structured, how parts communicate, and how **auth**, **dynamic forms**, and **business features** flow end-to-end.

**Related:** `PROJECT_REQUIREMENTS.md` · `DATABASE.md`

---

## 1. High-level system context

```mermaid
flowchart TB
    subgraph client [Client tier]
        Browser[Browser]
        SPA[React SPA]
        Browser --> SPA
    end

    subgraph server [Application tier]
        API[Express REST API]
        AUTH[JWT Auth Middleware]
        RBAC[Role Authorization]
        FORM[Form Validator Service]
        API --> AUTH --> RBAC
        API --> FORM
    end

    subgraph data [Data tier]
        MONGO[(MongoDB)]
    end

    SPA -->|HTTPS JSON /api| API
    API -->|Mongoose| MONGO
```

---

## 2. Repository layout (recommended monorepo)

```text
iMenu4u-clone/
├── frontend/               # Next.js App Router + TypeScript
│   ├── src/app/            # file-based routes (see FRONTEND_SCREENS §11)
│   ├── src/components/     # DynamicForm, layouts, RoleGate
│   └── src/lib/api.ts      # axios → NEXT_PUBLIC_API_URL
├── backend/                # Express + TypeScript
│   ├── app.ts              # entry (you implement; builds to dist/app.js)
│   ├── config/             # db, env (you implement)
│   ├── models/             # Mongoose (you implement)
│   ├── routes/             # you implement
│   └── middleware/         # you implement
├── docs/
└── package.json            # optional root scripts
```

---

## 3. Frontend architecture

### 3.1 Layer diagram

```mermaid
flowchart TB
    subgraph pages [Pages]
        HP[Homepage F04]
        RD[RestaurantDetail F05]
        AD[Admin F01-F02]
        OW[Owner F03]
        CT[Cart Checkout F06]
    end

    subgraph shared [Shared]
        DF[DynamicForm F07]
        PR[ProtectedRoute F08]
        LAYOUT[Layouts]
    end

    subgraph state [State]
        AUTH_CTX[AuthContext JWT user]
        CART_CTX[CartContext]
    end

    subgraph services [Services]
        API_CLIENT[api client interceptors]
    end

    pages --> shared
    pages --> state
    shared --> API_CLIENT
    state --> API_CLIENT
```

### 3.2 Route guards (authorization)

```mermaid
flowchart TD
    A[User navigates] --> B{Public route?}
    B -->|yes| C[Render page]
    B -->|no| D{JWT in memory/storage?}
    D -->|no| E[Redirect /login]
    D -->|yes| F{role allowed?}
    F -->|no| G[Redirect /403]
    F -->|yes| H{Owner route?}
    H -->|yes| I[API enforces restaurantId scope]
    H -->|no| C
    I --> C
```

### 3.3 Dynamic form page lifecycle

1. Page mounts (e.g. category create).
2. `GET /api/forms/category_upsert` → store `formVersion` in state.
3. `DynamicForm` maps each `field.type` to a component.
4. On submit → `POST /api/restaurants/:id/categories` with `{ formKey, formVersion, values }`.
5. On success → navigate to list; on `errors` → show field errors.

---

## 4. Backend architecture

### 4.1 Request pipeline

```mermaid
flowchart LR
    REQ[HTTP Request] --> CORS
    CORS --> PARSE[body parser JSON]
    PARSE --> ROUTE[Router]
    ROUTE --> AUTH_MW[authenticate optional/required]
    AUTH_MW --> ROLE_MW[authorize roles]
    ROLE_MW --> CTRL[Controller]
    CTRL --> SVC[Service]
    SVC --> MODEL[Mongoose Model]
    MODEL --> DB[(MongoDB)]
    CTRL --> RES[JSON Response]
    ROUTE --> ERR[errorHandler]
```

### 4.2 Module grouping (routes)

| Prefix | Feature | Auth |
|--------|---------|------|
| `/api/auth` | F08 | Mixed |
| `/api/forms` | F07 | Mixed |
| `/api/admin` | F01, F02 | Admin |
| `/api/cuisines` | F03 | Mixed |
| `/api/restaurants` | F02, F04, F05 | Mixed |
| `/api/categories` | F03 | Owner/Admin |
| `/api/menus` | F03 | Owner/Admin |
| `/api/cart` | F06 | Customer |
| `/api/orders` | F06 | Customer/Owner/Admin |

### 4.3 Form validation service (shared)

```mermaid
flowchart TB
    IN[formKey formVersion values] --> LOAD[Load FormDefinition]
    LOAD --> LOOP[For each field]
    LOOP --> REQ{required?}
    LOOP --> TYPE{type check}
    LOOP --> RULES[min max pattern]
    REQ --> MAP[Apply mapsTo to entity DTO]
    TYPE --> MAP
    RULES --> MAP
    MAP --> OUT{valid?}
    OUT -->|yes| SAVE[Model save]
    OUT -->|no| ERR[Field errors 400]
```

---

## 5. Communication patterns

### 5.1 REST + JSON contract

**Success**

```json
{
  "success": true,
  "data": { },
  "message": "Optional"
}
```

**Validation error (dynamic form)**

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": {
    "price": "Must be greater than 0"
  }
}
```

### 5.2 Client ↔ server auth header

1. Login/register returns `data.token` + `data.user`.
2. Client stores token (memory + `localStorage` or httpOnly cookie later).
3. Axios interceptor adds `Authorization: Bearer <token>`.
4. On **401**, clear auth and redirect to `/login`.

---

## 6. End-to-end flows (by feature)

### 6.1 F04 Homepage load

```mermaid
sequenceDiagram
    participant SPA as React
    participant API as Express
    participant DB as MongoDB

    SPA->>API: GET /restaurants?search&cuisineId
    API->>DB: restaurants find isActive isApproved
    API->>DB: optional cuisine filter
    API-->>SPA: restaurant cards

    SPA->>API: GET /cuisines
    API-->>SPA: filter chips

    opt customer logged in
        SPA->>API: GET /me/likes
        API-->>SPA: liked ids
    end
```

### 6.2 F05 Restaurant detail + add to cart

```mermaid
sequenceDiagram
    participant SPA as React
    participant API as Express

    SPA->>API: GET /restaurants/:id
    SPA->>API: GET /restaurants/:id/menu-tree
    SPA->>SPA: Render accordions

    SPA->>API: POST /cart/items menuItemId qty
    Note over API: Customer JWT + single restaurant rule
    API-->>SPA: updated cart
```

### 6.3 F02 Admin onboard (dynamic form)

```mermaid
sequenceDiagram
    participant SPA as Admin UI
    participant API as Express
    participant DB as MongoDB

    SPA->>API: GET /forms/restaurant_onboard
    API-->>SPA: definition

    SPA->>API: POST /admin/restaurants + form payload + owner
    API->>DB: validate form
    API->>DB: create User owner
    API->>DB: create Restaurant
    API-->>SPA: restaurant + owner summary
```

### 6.4 F06 Checkout

```mermaid
sequenceDiagram
    participant SPA as React
    participant API as Express

    SPA->>API: GET /forms/checkout
    SPA->>API: GET /cart
    SPA->>SPA: DynamicForm checkout

    SPA->>API: POST /orders/checkout
    API->>API: validate checkout form
    API->>API: dummy payment always success
    API-->>SPA: order created
    SPA->>SPA: navigate /orders/:id
```

---

## 7. Security architecture (v1)

| Concern | Approach |
|---------|----------|
| Authentication | JWT signed with `JWT_SECRET` |
| Password storage | bcrypt hash in `users.passwordHash` |
| Authorization | RBAC middleware + owner `restaurantId` checks |
| CORS | Allow `CLIENT_URL` only |
| Input | Dynamic form server validation + Mongoose types |
| Secrets | `.env` on server only; never in React bundle |

```mermaid
flowchart LR
    subgraph public_endpoints [Public]
        P1[GET restaurants]
        P2[GET menu-tree]
        P3[POST login register]
    end
    subgraph protected [Bearer JWT]
        A1[admin routes]
        O1[owner routes]
        C1[cart orders likes]
    end
```

---

## 8. Deployment view (conceptual)

```mermaid
flowchart TB
    USER[Users]
    USER --> CDN[Static host or same origin]
    CDN --> SPA_BUILD[React build]
    USER --> API_HOST[Node server e.g. Render Railway]
    API_HOST --> ATLAS[MongoDB Atlas]
    SPA_BUILD -->|API_URL env| API_HOST
```

**Env split**

- **Client:** `VITE_API_URL`
- **Server:** `MONGO_URI`, `JWT_SECRET`, `PORT`, `CLIENT_URL`

---

## 9. Feature ↔ architecture mapping

| Feature ID | Client area | API area | Collections |
|------------|-------------|----------|-------------|
| F08 | AuthContext, ProtectedRoute | `/auth`, middleware | `users` |
| F07 | DynamicForm | `/forms`, validator | `formdefinitions` |
| F01-F02 | `/admin/*` | `/admin` | `restaurants`, `users` |
| F03 | `/owner/*`, `/admin/cuisines` | cuisines, categories, menus | `cuisines`, `categories`, `menuitems` |
| F04 | `/` | `/restaurants`, likes | `restaurants`, `restaurantlikes` |
| F05 | `/restaurants/:id` | menu-tree | multiple |
| F06 | cart, checkout | `/cart`, `/orders` | `carts`, `orders` |

---

## 10. Technology choices summary

| Layer | Choice |
|-------|--------|
| UI | Next.js (App Router), React |
| HTTP | Axios |
| API | Express |
| ODM | Mongoose |
| DB | MongoDB |
| Auth | JWT + bcrypt |
| Forms | DB-driven definitions + shared validator |

---

## 11. Related documents

| Document | Description |
|----------|-------------|
| `PROJECT_REQUIREMENTS.md` | Numbered features F01–F08, APIs |
| `DATABASE.md` | Collections, ER, auth sequences |
| `FRONTEND_SCREENS.md` | Routes and form field seeds |