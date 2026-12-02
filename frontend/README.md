# iMenu4u — Frontend (Next.js)

## Stack

- **Next.js** App Router + TypeScript + Tailwind
- **Redux Toolkit** (`src/store/`) — auth, restaurants/home, cart
- **API layer** (`src/lib/api/`) — axios client talking to the Express backend

## Env

| Variable | Purpose |
|----------|---------|
| `NEXT_PUBLIC_API_URL` | Express base (`http://localhost:5001/api`) |
| `NEXT_PUBLIC_DEV_BYPASS_AUTH` | `true` = skip role gate (UI only) |

## API services

All calls go through `src/lib/api/client.ts`, which adds the Bearer token and turns any failed
request into `{ success: false, message, errors? }` so callers just check `res.success`.

| Module | Endpoints |
|--------|-----------|
| `authApi` | `POST /auth/login`, `POST /auth/register` (merchant), `POST /auth/register/customer`, `GET /auth/me` |
| `formsApi` | `GET /forms/:formKey`, `POST /forms/:formKey/validate` |
| `restaurantsApi` | `GET /restaurants`, `GET /restaurants/:id`, `GET /restaurants/:id/menu-tree` |
| `cuisinesApi` | `GET /cuisines` |
| `cartApi` | `GET /cart`, `POST /cart/items` |
| `ordersApi` | `GET /orders`, `POST /orders/checkout` |
| `likesApi` | `GET /me/likes`, `POST/DELETE /restaurants/:id/like` |
| `adminApi` | `GET /admin/dashboard`, `GET/POST /admin/restaurants` |
| `entitiesApi` | generic dynamic form submit (POST/PATCH to the URL a page passes in) |
