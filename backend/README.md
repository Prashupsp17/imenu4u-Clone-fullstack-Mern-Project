# iMenu4u API (Express + TypeScript)

## Setup

```bash
npm install
cp .env.example .env
npm run dev
```

- **Dev:** `nodemon` runs `app.ts` via `ts-node`.
- **Production build:** `npm run build` → compiles `app.ts` to **`app.js`** (entry).
- **Start:** `npm start` → `node app.js`.

## Folders (you implement)

| Folder | Purpose |
|--------|---------|
| `config/` | DB connection, env |
| `models/` | Mongoose schemas |
| `routes/` | Express routers |
| `middleware/` | auth, authorize, errors |
| `controllers/` | optional layer |
| `services/` | form validation, etc. |

## Frontend connection

Set `CLIENT_URL` to your Next.js origin. Frontend uses `NEXT_PUBLIC_API_URL=http://localhost:5000/api`.