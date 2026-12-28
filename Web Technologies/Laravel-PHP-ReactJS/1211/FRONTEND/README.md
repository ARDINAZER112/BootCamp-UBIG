# WelBuilder — Frontend (React + Vite)

Frontend for the WelBuilder Laravel API (Phase 2).

## Run

```bash
# 1. backend (in ../backend)
php artisan serve            # http://127.0.0.1:8000

# 2. frontend
npm install
npm run dev                  # http://localhost:5173
```

API calls go to `/api` and are proxied by Vite to `http://127.0.0.1:8000`.
To use another backend URL, set `BACKEND_URL` (dev proxy target) or `VITE_API_URL`
(absolute API base, e.g. `http://127.0.0.1:8000/api`) in `.env`.

## Routes

| Path | Access |
| --- | --- |
| `/login`, `/register` | guests only (logged-in users go to `/pages`) |
| `/pages` | logged in |
| `/pages/:slug/builder` | logged in |
| `/pages/:slug/preview` | logged in |

## Shortcuts

- `Alt + N` — open "New Page" form (Pages)
- `Alt + S` — open "Add Section" panel (Builder)
- `Esc` — close form / panel / dialog
