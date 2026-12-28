# XX_module_frontend — Job Seekers Platform (React + Vite)

## Stack
- React 19 + Vite 6, React Router 7, Axios
- Lint: **oxlint + ESLint** in one setup (`eslint-plugin-oxlint` turns off the ESLint rules oxlint already checks)

## Setup
```bash
npm install
cp .env.example .env        # VITE_API_URL=http://localhost:8000/api/v1
npm run dev                 # http://localhost:5173
```

## Scripts
| Script | Function |
| --- | --- |
| `npm run lint` | runs `oxlint` then `eslint .` |
| `npm run lint:fix` | auto-fix with both linters |
| `npm run build` | production build to `dist/` |
| `npm run preview` | serve `dist/` |

## Pages
- `/login` – login (B1)
- `/dashboard` – data validation + job applications (B2, B3)
- `/validation` – request data validation (B3)
- `/vacancies` – job vacancies by accepted category (B4)
- `/vacancies/:id` – vacancy detail & apply (B5)

The token is sent as the `?token=` query parameter, matching the backend `society.token` middleware.
