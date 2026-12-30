# AI workflow

This file records AI contributions and decisions for review. Verification notes list only checks that were actually run.

## Assignment

CollabDocs: a lightweight collaborative document editor. Work was split into five phases. After Phase 1, the database was changed from Supabase PostgreSQL to MongoDB.

## Tools

- Cursor agent (Grok 4.7) implemented the app in this repository.
- Official Next.js, shadcn/ui, and Tiptap docs were consulted during setup.

## Phase 1 decisions

### Scope

Phase 1 includes:

- Next.js App Router project setup with TypeScript, Tailwind CSS, and shadcn/ui
- Email/password authentication through API route handlers
- Two seeded demo accounts
- Initial data model for users, documents, and shares

### Project setup

- Scaffolded with `create-next-app` using the App Router, TypeScript, Tailwind CSS, and ESLint.
- Left the default `src/` directory off to keep the assignment layout small.
- Disabled the generated Cache Components flags. Authenticated pages read cookies on every request.
- Initialized shadcn/ui with the current CLI defaults (`base-nova`).

### Database change

The original assignment asked for Supabase PostgreSQL, Supabase Auth, JSONB, and RLS. After Phase 1, the requested database was changed to MongoDB.

Current database decisions:

- Use MongoDB through Mongoose models and schemas.
- Store users, documents, and document shares in collections: `users`, `documents`, `document_shares`.
- Store Tiptap content as a nested document object rather than PostgreSQL JSONB.
- Enforce access in application services. MongoDB does not use Supabase RLS.
- Keep `MONGODB_URI` and `AUTH_SECRET` on the server.

### Authentication

- Replaced Supabase Auth with MongoDB users and bcrypt password hashes.
- Sessions are HTTP-only JWT cookies signed with `AUTH_SECRET`.
- `proxy.ts` checks the session cookie and protects pages and API routes.
- Put login, signup, logout, and current-user reads behind `/api/auth/*` route handlers.
- Seeded demo users with a server-only script:
  - `alice@collabdocs.dev`
  - `bob@collabdocs.dev`
- Kept signup so sharing can target extra registered users.

## Phase 2 decisions

- Document CRUD lives in `/api/documents` and `/api/documents/[id]`.
- Access checks run in `lib/services/documents.ts`.
- Unauthorized reads return 404 so document IDs are not confirmed to strangers.
- Shared editors can update content. Only owners can rename, share, or delete.
- Saves send `baseUpdatedAt`. A mismatched timestamp returns 409.

## Phase 3 decisions

- Dashboard has My Documents and Shared with me views, plus loading, empty, and error states.
- The editor uses Tiptap StarterKit for bold, italic, underline, headings, lists, undo, and redo.
- Autosave is debounced at 800ms and shows Saving, Saved, or Save failed.
- Stale client responses are ignored with a save version counter.
- Owners rename from the title field. Shared editors see a read-only title.

## Phase 4 decisions

- Owners share by registered email from a dialog and can remove a share.
- Import accepts `.txt` and `.md` files up to 1 MB.
- Markdown import maps headings, lists, bold, and italic into Tiptap JSON.
- Unsupported types, empty files, and oversized files are rejected.

## Phase 5 decisions

- Vitest covers auth validation, permission helpers, import conversion, and mocked document authorization.
- `vercel.json` selects the Next.js framework.
- README documents local setup, demo accounts, and Vercel environment variables.
- `ARCHITECTURE.md` records request flow, data model, auth, permissions, autosave, sharing, and import.
- After a later request, persistence moved from the native MongoDB driver to Mongoose schemas. Next.js route handlers stayed in place.

## AI contributions

- Proposed and implemented the five-phase file layout.
- Wrote the original Supabase client utilities, then replaced them with MongoDB collections, bcrypt auth, and cookie sessions.
- Implemented document APIs, dashboard, Tiptap editor, autosave, sharing, and import.
- Added authorization and import tests.
- Drafted this workflow file, the README, and the architecture note.

## Verification performed by the agent

Phase 1 Supabase checks, run on 30 Dec 2026 before the database change:

- `npm run lint` — passed
- `npm run typecheck` — passed
- `npm test` — 2 files, 6 tests, all passed
- `npm run build` — passed
- Login UI checks against placeholder Supabase env vars

MongoDB replacement checks, run on 30 Dec 2026:

- `npm run lint` — passed
- `npm run typecheck` — passed
- `npm test` — 2 files, 6 tests, all passed
- `npm run build` — passed
- `npm run seed:demo` — created or refreshed Alice and Bob in MongoDB
- `POST /api/auth/login` with Alice succeeded and set an HTTP-only session cookie
- `GET /api/auth/me` returned Alice while signed in
- Wrong password returned 401
- Logout cleared the session cookie; `/api/auth/me` then returned 401
- Browser: Use Alice, sign in, signed-in home page, then sign out back to `/login`

Phases 2–5 checks, run on 30 Dec 2026 after the MongoDB implementation:

- `npm run lint` — passed
- `npm run typecheck` — passed
- `npm test` — 4 files, 14 tests, all passed
- `npm run build` — passed
- Unauthenticated `GET /api/documents` returned 401
- Browser as Alice: created a document, renamed it to Sprint plan, typed content, used Bold, saw Saved after autosave
- Browser as Alice: shared Sprint plan with `bob@collabdocs.dev`
- Browser as Bob: My Documents was empty; Shared with me listed Sprint plan
- Browser as Bob: opened the shared document, saw a read-only title, no Share button, edited content, and autosave reached Saved
- Browser as Bob: left and reopened Sprint plan; the edited content was still present
- API as Bob: `PATCH` title returned 403; share returned 403
- API as Bob: `.txt` and `.md` import returned 201; `.pdf` import returned 400
- Browser as Bob: imported Markdown opened with a heading and list
- API: a newly signed-up user received 404 for Alice's document
- Browser: unknown document ID showed Document unavailable
- Browser at a 390px-wide viewport: dashboard used a navigation sheet; the editor toolbar remained usable
- After the not-found button warning, `nativeButton={false}` was set on the Back to documents link. Lint, typecheck, tests, and build were re-run and passed. The Next.js issue badge was gone on reload.

Mongoose schema checks, run on 30 Dec 2026:

- `npm run lint` — passed
- `npm run typecheck` — passed
- `npm test` — 5 files, 17 tests, all passed
- `npm run seed:demo` — refreshed Alice and Bob through the User model
- `npm run build` — passed
- Unauthenticated `GET /api/documents` returned 401
- Alice login, `/api/auth/me`, document list, document open, and document create succeeded against MongoDB through Mongoose

Not verified:

- A production Vercel deploy
- Import through the browser file picker. Import was checked through the API and by opening the resulting document.
- Unshare and delete in the browser
- A live 409 conflict in the browser. Stale-save rejection is covered by the authorization test.
- Signup through the login form UI. Signup was checked with `POST /api/auth/signup`.

## Open review items

- The original assignment brief still names Supabase PostgreSQL, JSONB, and RLS. This repo now uses MongoDB because of the later replacement request.
- Confirm whether signup should remain in the assignment build or be removed in favor of seeded accounts only.
- Confirm the demo emails and password are acceptable for submission.
- Rotate the MongoDB Atlas password if this connection string has been shared outside the local machine.
