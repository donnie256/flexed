# FLEXED

FLEXED is a university currency sharing and budgeting platform. This repository contains a production-ready full-stack scaffold built for a team to start shipping features on top of a clean Next.js foundation.

## Tech Stack

- Next.js 16 with the App Router
- TypeScript
- Tailwind CSS
- Prisma ORM
- PostgreSQL (Supabase-hosted)
- Clerk for authentication scaffolding
- ESLint + Prettier

## Getting Started

1. Install dependencies:

```bash
npm install
```

2. Copy the example environment file and fill in your project values:

```bash
cp .env.example .env
```

3. Generate the Prisma client:

```bash
npm run prisma:generate
```

4. Start the development server:

```bash
npm run dev
```

Open `http://localhost:3000` to view the app.

## Environment Variables

The scaffold expects the following variables:

- `DATABASE_URL`
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
- `CLERK_SECRET_KEY`
- `OPENAI_API_KEY`

## Project Structure

```text
app/
  (auth)/
  (dashboard)/
  api/
components/
  shared/
  ui/
db/
lib/
prisma/
styles/
utils/
```

## Notes

- Authentication flows are intentionally not implemented yet.
- Prisma models are placeholders and should be refined before the first migration.
- Supabase should be configured as the PostgreSQL host when the team is ready to connect a real database.
