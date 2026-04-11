# FLEXED

FLEXED is a university meal plan sharing and budgeting web app. This repository contains the MVP authentication demo flow built with Next.js App Router, Prisma, Supabase Postgres, a local Hipo university dataset, mocked Duo approval, and custom HTTP-only cookie sessions.

## Stack

- Next.js App Router
- TypeScript
- Tailwind CSS for minimal utility styling
- Prisma ORM
- Supabase Postgres
- Custom cookie-based session auth

## MVP Auth Flow

1. A student selects a supported school and submits a school email on `/login`.
2. The server validates:
   - the school is supported by FLEXED
   - the school exists in the local Hipo dataset
   - the email domain matches the school's allowed Hipo domains, including valid subdomains
   - the exact normalized email exists in the seeded `students` table
3. If validation succeeds, the server creates a short-lived pending Duo state in an HTTP-only signed cookie and redirects to `/duo`.
4. `/duo` displays a server-generated 6-digit code and lets the user approve or deny the mocked Duo prompt.
5. Approving marks the pending Duo state as `approved`, shows a short "Duo Approved" animation, then finalizes authentication on the server.
6. Finalization creates a database-backed session, sets the `flexed_session` HTTP-only cookie, clears the pending Duo cookie, and redirects to `/dashboard`.
7. `/dashboard` is protected on the server and displays the authenticated student's demo profile data.

## Hipo Dataset Usage

- The project stores the Hipo university dataset locally at `data/world_universities_and_domains.json`.
- The MVP currently supports only `University of South Dakota`.
- The Hipo record lists `usd.edu`, and FLEXED accepts subdomains such as `coyotes.usd.edu` during validation.

## Seeded Student Validation

- Students do not create accounts manually.
- Login is allowed only if the submitted email matches an existing seeded student record.
- Seed data currently includes 10 demo USD students.
- Demo login emails:
  - `ebubechi.odigbo@coyotes.usd.edu`
  - `ecstacy.williams@coyotes.usd.edu`
  - `donald.tumwesigye@coyotes.usd.edu`

## Cookie Session System

- Session tokens are generated with secure random bytes.
- Only the hashed token is stored in the `sessions` table.
- The raw token is sent to the browser in an HTTP-only cookie named `flexed_session`.
- Session expiry is 7 days.
- Logout deletes the stored session row and clears the cookie.

## Environment Variables

Copy `.env.example` to `.env` and configure:

```bash
DATABASE_URL=
SESSION_SECRET=
```

`SESSION_SECRET` is used to sign the pending Duo cookie.

## Setup

1. Install dependencies:

```bash
npm install
```

2. Generate the Prisma client:

```bash
npm run prisma:generate
```

3. Apply migrations to your Supabase Postgres database:

```bash
npm run prisma:deploy
```

4. Seed demo students:

```bash
npm run prisma:seed
```

5. Start the development server:

```bash
npm run dev
```

Open `http://localhost:3000`.

## How to Test

1. Go to `/login`.
2. Keep `University of South Dakota` selected.
3. Use one of the demo emails.
4. Continue to `/duo`.
5. Click `Approve` to simulate Duo success or `Deny` to simulate failure.
6. After approval, wait for the short "Duo Approved" state to complete and confirm you land on `/dashboard`.
7. Use the logout button and verify `/dashboard` redirects back to `/login`.
