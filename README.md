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
