# iMenu4u Clone (MERN)

| Folder | Stack |
|--------|--------|
| **`frontend/`** | Next.js, TypeScript, Redux Toolkit, Tailwind |
| **`backend/`** | Express.js, TypeScript, nodemon |
| `docs/` | Requirements, screens, database, architecture |

## Quick start

```bash
# Backend
cd backend
cp .env.example .env
npm install
npm run dev

# Frontend
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Root: `npm run dev:frontend` · `npm run dev:backend`

## Mock API

`frontend/.env.local` → `NEXT_PUBLIC_USE_MOCK_API=true` uses dummy data in `frontend/src/lib/api/`. Set to `false` when your Express routes in `backend/app.ts` are ready.

**Mock logins:** `admin@demo.com` · `owner@demo.com` · `customer@demo.com` — password `password123`