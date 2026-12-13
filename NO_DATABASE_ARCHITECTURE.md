# SnackSafe 2.0 — Database-free architecture

SnackSafe does not provision, connect to, or require a database.

## Removed
- PostgreSQL / Neon configuration and connection strings
- Prisma client, schema, migrations and migration workflow
- Upstash Redis and distributed rate-limiting dependencies
- Persistent server-side product cache and product-record writes

## How product lookup works
- Product-name search calls the public Open Food Facts search API.
- Barcode lookup calls the public Open Food Facts product API.
- Nutrition scoring, ingredient observations and comparison calculations run in application code.
- Search response caching is process-local and temporary. It is an optimization only; the app works when the cache is empty.
- Product comparison preferences are stored in the visitor's browser localStorage only.

## Important deployment characteristics
- No DATABASE_URL, DIRECT_URL, Neon project, Redis URL, Redis token or migration step is required.
- Process-local cache and rate limits are best-effort and may reset or be isolated between serverless instances.
- Product search and barcode lookup require outbound network access and availability of Open Food Facts. They are not a private product database and do not guarantee every product exists.
- Browser localStorage is device/browser-specific and can be cleared by the visitor.
- The /api/health endpoint checks application readiness, not third-party catalog availability.

## Product-data integrity
Open Food Facts entries are community-contributed and can be incomplete. SnackSafe preserves missing values as missing, labels demo examples as illustrative, and links to source records when available. Users should verify package labels and allergen declarations.
