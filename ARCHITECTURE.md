# CollabDocs architecture

CollabDocs is a Next.js App Router app. The browser talks to API route handlers. Those handlers call reusable services. Services read and write MongoDB through Mongoose models. Permissions are enforced on the server.

The original assignment named Supabase PostgreSQL and RLS. This project uses MongoDB because that database was requested after Phase 1.

## Request flow

```text
Browser UI
  -> Next.js pages and /api/* route handlers
    -> Zod validation
      -> auth/session helpers
        -> document, user, and auth services
          -> Mongoose models
            -> MongoDB collections
```

`proxy.ts` checks the session cookie before pages and API routes run. Unauthenticated page requests redirect to `/login`. Unauthenticated API requests return 401.

Secrets stay on the server:

- `MONGODB_URI`
- `AUTH_SECRET`

## Layers

| Layer | Location | Responsibility |
| --- | --- | --- |
| Pages | `app/` | Login, dashboard, document editor, loading and not-found states |
| API routes | `app/api/` | HTTP entry points for auth, documents, shares, and import |
| Validation | `lib/validations/` | Zod schemas for auth and document payloads |
| Auth | `lib/auth/`, `lib/services/auth.ts` | Password checks, JWT cookies, current-user lookup |
| Services | `lib/services/` | Users, documents, sharing, and access checks |
| Permissions | `lib/permissions.ts` | Owner vs editor capabilities |
| Import | `lib/import/` | File type/size checks and Tiptap conversion |
| UI | `components/` | Dashboard, sidebar, editor, toolbar, share dialog |
| Models | `models/` | Mongoose schemas for users, documents, and shares |
| Data | MongoDB | `users`, `documents`, `document_shares` |

Route handlers stay thin. Document rules live in `lib/services/documents.ts`.

## Authentication

Users sign in with email and password. Passwords are stored as bcrypt hashes.

On successful login or signup, the server sets an HTTP-only cookie named `collabdocs_session`. The cookie contains a JWT signed with `AUTH_SECRET` and lasts 7 days.

Demo accounts are created by `npm run seed:demo`:

- `alice@collabdocs.dev`
- `bob@collabdocs.dev`

Signup remains available so a document can be shared with another registered email.

## Data model

Mongoose schemas live in `models/`. Collection names stay `users`, `documents`, and `document_shares` so existing data remains readable.

### `users` (`User`)

- `_id`
- `email` — required, unique, lowercase, trimmed
- `passwordHash` — required, excluded from default queries
- `displayName` — required, 2 to 80 characters
- `createdAt`

### `documents` (`Document`)

- `_id`
- `ownerId` — required ObjectId ref to `User`
- `title` — required, 1 to 200 characters
- `content` — required Tiptap JSON object whose `type` is `doc`
- `createdAt`
- `updatedAt`

Index: `{ ownerId: 1, updatedAt: -1 }`

### `document_shares` (`DocumentShare`)

- `_id`
- `documentId` — required ObjectId ref to `Document`
- `userId` — required ObjectId ref to `User`
- `createdAt`

A unique index on `{ documentId, userId }` prevents duplicate shares.

## Access control

A user is an `owner` of documents they created. A user is an `editor` when a share exists for that document. Anyone else has no role.

| Action | Owner | Editor | No access |
| --- | --- | --- | --- |
| Read document | Yes | Yes | No |
| Edit content | Yes | Yes | No |
| Rename | Yes | No | No |
| Share or unshare | Yes | No | No |
| Delete | Yes | No | No |

Unauthorized reads return 404 so a document ID is not confirmed to a stranger. Forbidden owner-only actions return 403.

The dashboard uses the same roles:

- My Documents lists owned documents
- Shared with me lists documents shared with the current user

## Autosave

The editor waits 800ms after the last change, then `PATCH`es `/api/documents/[id]`.

Each save sends `baseUpdatedAt`. If the stored `updatedAt` no longer matches, the server returns 409. The client also ignores stale responses with a save version counter, so an older save cannot overwrite a newer local edit.

The UI shows Saving, Saved, or Save failed.

## Sharing

Only the owner can open the share dialog. Sharing looks up a registered user by email and inserts a `document_shares` record. Shared users can open the document and edit content. They cannot rename, share, or delete it.

## Import

`POST /api/documents/import` accepts `.txt` and `.md` files up to 1 MB.

- `.txt` becomes paragraphs
- `.md` maps headings, lists, bold, and italic into Tiptap JSON

The new document is owned by the current user. Unsupported types, empty files, and oversized files are rejected.

## Out of scope

This app does not include WebSockets, real-time collaboration, comments, version history, or PDF export. Two users can edit the same document, but each save is last-write with stale-save protection rather than live sync.
