# Library Management System

Data layer for a library's book catalog, built with Prisma, PostgreSQL and NestJS.

## Setup

```bash
cd api
npm install
cp .env.example .env          # then put your hosted PostgreSQL URL in DATABASE_URL
npx prisma migrate dev --name init
npx prisma db seed
```

Add this to `api/package.json` so `prisma db seed` knows how to run the script:

```json
"prisma": {
  "seed": "ts-node prisma/seed.ts"
}
```

For a hosted database in production, apply migrations with `npx prisma migrate deploy`.

## Schema Decisions

**Why Book references Genre instead of embedding it**

Each `Book` stores a `genreId` foreign key with a `@relation` to a single `Genre` row, rather than copying the genre's name and details inside every book.

- **One source of truth.** A genre such as "Science Fiction" exists once. Renaming it or editing its description is a single update, and every book reflects it. Embedding would mean rewriting every book in that genre and risking inconsistent spellings ("Sci-Fi", "Science fiction").
- **Integrity enforced by the database.** The foreign key stops a book from pointing at a genre that does not exist, and `Genre.name` is `@unique`, so duplicates cannot creep in.
- **Genres are queried on their own.** The catalog needs to list all genres, filter books by genre and count books per genre. With a separate table and an index on `Book.genreId`, these are simple, fast queries. With embedded data, listing genres would require scanning every book.
- **One-to-many fits the data.** A genre has many books, while each book here has one primary genre. If books later need several genres, the foreign key can be replaced with an implicit many-to-many relation without redesigning the rest of the schema.

**Other decisions**

- `Role` is an enum (`PATRON`, `LIBRARIAN`) on `User`, defaulting to `PATRON`. Allowed values are enforced in the database and typed in the client, which is safer than free-text strings.
- `Book` has a `@@unique([title, author])` constraint so the seed script can be re-run without creating duplicates.
- `copiesAvailable` defaults to 1 so every book is borrowable on creation.
- Reviews (stretch) use `@@unique([bookId, userId])` so a user can review a book only once, and cascade on delete so removing a book or user cleans up their reviews.

## Stretch: Prisma vs a document database

The biggest difference I noticed is that relations have to be designed up front. In a document database such as MongoDB, I could have dropped a genre object inside each book and moved on, and the shape of the data could drift over time. In Prisma, I had to decide on tables, keys and relation rules in the schema first, and the database then refused anything that broke them. That felt slower at the start, but it removes a whole class of inconsistent-data bugs later, and reading related data with `include` is explicit and typed instead of something the application has to reassemble by hand.

## API

Run the API with `npm run start:dev` from `api/`. Base URL: `http://localhost:3000`.

Install the packages used by this week's code:

```bash
npm i @nestjs/config @nestjs/jwt @nestjs/passport @nestjs/mapped-types @nestjs/throttler \
      passport passport-jwt bcrypt class-validator class-transformer
npm i -D @types/bcrypt @types/passport-jwt @types/express
```

After changing the schema, run `npx prisma migrate dev --name add_auth_and_isbn` and `npx prisma db seed`. If your earlier migration already holds books without ISBNs, use `npx prisma migrate reset` in development first.

| Method | Route | Access |
| --- | --- | --- |
| POST | `/auth/register` | Public (always creates a PATRON) |
| POST | `/auth/login` | Public, rate-limited to 5 per minute |
| GET | `/users/profile` | Any logged-in user |
| GET | `/genres`, `/genres/:id` | Public |
| POST, PATCH, DELETE | `/genres`, `/genres/:id` | LIBRARIAN |
| GET | `/books?genreId=&search=&page=&limit=` | Public |
| GET | `/books/:id` | Public |
| POST, PATCH, DELETE | `/books`, `/books/:id` | LIBRARIAN |

Seeded demo accounts (development only, password `Password123!`): `librarian@example.com` and `patron1@example.com`. Import `docs/postman_collection.json` into Postman and run a login request first; it saves the token for the guarded requests.

## Client (React + Vite)

```bash
cd client
npm install
npm run dev        # http://localhost:5173
```

`client/.env` sets `VITE_API_URL` to the NestJS backend (default `http://localhost:3000`). Start the API first so the catalog can load.

| Route | Page |
| --- | --- |
| `/` | `HomePage`: search bar, genre filter, sort control and book grid |
| `/books/:id` | `BookDetail`: full details for one book |

`HomePage` holds the shared filter state. `SearchBar` waits 400 ms after typing stops before updating the search, and `BookGrid` cancels stale requests when filters change. `GET /books` also accepts `sortBy=title|author` for the sort control.

### State layer (reading list, auth, bookings)

- `ReadingListContext` uses a reducer (`ADD_BOOK`, `REMOVE_BOOK`, `CLEAR_LIST`) and saves the list to `localStorage`. Guests use one list; each logged-in user has their own. When a guest logs in, their list is merged into their account and the guest list is cleared.
- `AuthContext` keeps the JWT and user in `localStorage` (an expired token counts as logged out). `LoginPage` and `RegisterPage` post to `/auth/login` and `/auth/register`.
- `ProtectedRoute` sends visitors without a token to `/login`, then back to the page they wanted. `/book-space` is protected.
- `SpaceBookingPage` is the booking form UI. The API has no bookings endpoint yet, so a valid form shows a summary instead of saving anywhere.

## Borrowing, fines and bookings

Run `npx prisma migrate dev --name add_borrowing_and_bookings` and `npx prisma db seed` after pulling these changes. Optional settings in `api/.env`: `FINE_RATE_PER_DAY` (default 0.50) and `LOAN_DAYS` (default 14).

**Borrow requests**

| Method | Route | Access |
| --- | --- | --- |
| POST | `/borrow-requests` with `{ "bookIds": [1, 2] }` | Logged in. Creates one request per book. |
| GET | `/borrow-requests/mine` | Logged in |
| GET | `/borrow-requests?status=PENDING` | LIBRARIAN |
| PATCH | `/borrow-requests/:id` with `{ "status": "APPROVED" }` | LIBRARIAN |

A request moves `PENDING -> APPROVED -> BORROWED -> RETURNED`, or ends as `REJECTED` from `PENDING` or `APPROVED`. Other changes are refused. Marking a request `BORROWED` takes one copy off the shelf and sets the due date (the loan period, or an optional `dueDate`). Marking it `RETURNED` puts the copy back and stores `fineAmount`, worked out by `calculateFine(dueDate, returnDate, ratePerDay)` in `fine-calculator.ts`. Every started 24 hours after the due date counts as one day late. Pass an optional `returnedAt` to record a different return time.

**Bookings**

| Method | Route | Access |
| --- | --- | --- |
| GET | `/spaces` | Public |
| POST | `/bookings` with `{ spaceId, startTime, endTime }` (ISO date-times) | Logged in |
| GET | `/bookings/mine` | Logged in |
| GET | `/bookings` | LIBRARIAN |

`POST /bookings` looks for a confirmed booking of the same space that overlaps the requested time (`findFirst` with `startTime < end` and `endTime > start`) and returns `409 Conflict` if one exists. The check and the insert run in one serializable transaction, so two people booking the same slot at the same moment cannot both succeed.

**Tests**: from `api/`, run `npm test -- fine-calculator`.

**Admin pages (React)**: librarians see *Manage requests* (`/admin/borrow-requests`) and *All bookings* (`/admin/bookings`) in the navbar. Patrons submit their reading list from `/reading-list` and follow progress on `/my-activity`.
