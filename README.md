# CollabDocs

Lightweight collaborative document editor.

## Stack

- Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, Tiptap
- MongoDB with Mongoose schemas
- Zod, Vitest, Vercel

The original assignment named Supabase PostgreSQL and RLS. This project uses MongoDB because that database was requested after Phase 1. Access rules are enforced in server-side document services.

See [ARCHITECTURE.md](./ARCHITECTURE.md) for request flow, data model, auth, and permissions.

## Setup

1. Create a MongoDB database.
2. Copy `.env.example` to `.env`.
3. Set `MONGODB_URI` and `AUTH_SECRET`.
4. Install dependencies, seed demo users, and start the app:

```bash
npm install
npm run seed:demo
npm run dev
```

Keep `MONGODB_URI` and `AUTH_SECRET` on the server. Do not expose them to the browser.

## Demo accounts

| Name | Email | Password |
| --- | --- | --- |
| Alice Chen | `alice@collabdocs.dev` | `CollabDocs!2026` |
| Bob Martinez | `bob@collabdocs.dev` | `CollabDocs!2026` |

## What it does

- Sign in, sign up, and sign out
- Create, rename, edit, autosave, reopen, and delete documents
- Tiptap formatting: bold, italic, underline, headings, lists, undo, and redo
- Import `.txt` and `.md` files up to 1 MB
- Share a document with a registered user by email
- Separate My Documents and Shared with me views
- Owners can rename, share, and delete. Shared users can read and edit content.

## Scripts

- `npm run dev` — start the app
- `npm run lint` — ESLint
- `npm run typecheck` — TypeScript
- `npm test` — Vitest
- `npm run build` — production build
- `npm run seed:demo` — create or refresh the two demo accounts

## Deploy

Deploy the Next.js app on Vercel and set these environment variables:

- `MONGODB_URI`
- `AUTH_SECRET`

`vercel.json` selects the Next.js framework. MongoDB Atlas must allow connections from Vercel.
