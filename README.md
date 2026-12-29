# Flexed

A campus dining-dollar transfer and budgeting prototype, built to explore how students could share unused meal-plan balances and better manage campus spending.

Originally developed during a 24-hour hackathon, Flexed models peer-to-peer transfers, payment requests, transaction history, and spending insights.

## Engineering highlights

- **Transactional transfers:** PostgreSQL transactions at serializable isolation coordinate balance debits, credits, and transfer records. Conditional balance updates help prevent overspending.
- **Duplicate-request protection:** Unique request identifiers support idempotent transfer and payment-request handling.
- **Relational data model:** Decimal currency amounts, student accounts, sessions, transfers, payment requests, and spending transactions are represented in Prisma's PostgreSQL schema.
- **Account controls:** Session-based authentication, hashed PIN fields, and sending limits support payment workflows.
- **CI/CD:** GitHub Actions builds the client and backend, generates the Prisma client, and includes a Railway deployment workflow.

## Architecture

```mermaid
flowchart LR
    A[React / TypeScript client] -->|HTTP / JSON| B[Express API]
    B --> C[Auth and onboarding]
    B --> D[Transfer and request service]
    B --> E[Spending insights]
    C --> F[Prisma / PostgreSQL]
    D --> F
    E --> F
```

| Layer | Technology |
| --- | --- |
| Client | React 19, TypeScript, Vite, Tailwind CSS |
| API | Node.js, Express, TypeScript |
| Data | PostgreSQL, Prisma |
| Delivery | GitHub Actions, Railway |

## Run locally

Prerequisites: Node.js 20, npm, and a development PostgreSQL database.

```bash
git clone https://github.com/donnie256/flexed.git
cd flexed
npm ci --prefix client
npm ci --prefix server
cp server/.env.example server/.env
```

Set `DATABASE_URL` to a development PostgreSQL database and `SESSION_SECRET` to a strong local secret in `server/.env`. Keep secrets out of version control.

```bash
npm run prisma:generate --prefix server
npm run prisma:deploy --prefix server
npm run prisma:seed --prefix server
```

Start the applications in separate terminals:

```bash
npm run dev --prefix server
npm run dev --prefix client
```

Open http://localhost:5173. Check the API at http://localhost:3001/api/health. The Vite proxy forwards API requests to Express.

Run `npm run build` from the repository root to build both applications.

## Code map

- `client/src/` — React screens, UI components, and API clients
- `server/src/routes/` — Express API routes
- `server/src/transfers/service.ts` — Transfer and payment-request business logic
- `server/src/insights/` — Spending insights
- `server/prisma/` — Database schema, migrations, and seed data
- `.github/workflows/` — CI and deployment configuration

## Project status

Hackathon proof of concept. This repository is not a live university dining-payment integration or a production financial service. Use test accounts and development data only.
