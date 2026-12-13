# SnackSafe 2.0

**Built by Sarveyasha Sodhiya**

SnackSafe helps people explore packaged-food labels, understand nutrition information, inspect ingredient observations, scan retail barcodes, and compare products side by side.

## Architecture: no database required

SnackSafe does not use PostgreSQL, Neon, Prisma, Redis, or any database service. Product data is retrieved on demand from the public Open Food Facts catalogue. Temporary server cache and abuse guards are process-local and best-effort. Product comparison selections are saved only in the visitor's browser localStorage.

No database credentials, migrations, database provisioning, or database connection setup are required.

## Features

- Search packaged foods using Open Food Facts.
- Scan EAN-8, UPC-A, EAN-13 and GTIN-14 barcodes, with manual entry fallback.
- Review available nutrition values and missing-data indicators per 100 g.
- View a transparent, experimental nutrition concern indicator with confidence and factor details.
- Inspect ingredient text, declared allergens and additive-tag observations using keyword rules.
- Compare up to three products, with missing values preserved as missing.
- Keep comparison selections on the current browser/device using localStorage.
- Explore general snack alternatives and source product records.

## Run locally

Requirements: Node.js 20.9+ and npm.

```bash
npm install
npm run dev
```

Open http://localhost:3000. No .env file or database service is required.

## Quality checks

```bash
npm test
npm run lint
npm run typecheck
npm run build
```

## API

- `GET /api/search?q=potato%20chips`
- `GET /api/barcode?code=4006381333931`
- `GET /api/health`
- `POST /api/analyze` with nutrient values in JSON.

## Data source and limitations

Open Food Facts is a community-contributed catalogue. Records can be incomplete, inaccurate, or unavailable. Product search and barcode lookup require internet access and availability of Open Food Facts. SnackSafe does not guarantee that every product or local-market variant is listed.

The nutrition indicator is experimental and educational. It is not an official FSSAI rating, medical diagnosis, clinical risk score, or probability of illness. Ingredient observations are deterministic keyword matches, not AI toxicology, allergen certification, or regulatory compliance checks. Always verify ingredients, allergens, nutrition and cross-contact warnings on the physical package, especially where allergies or medical dietary needs are involved.

Missing nutrient values are not treated as zero. Comparisons use values reported per 100 g; they do not automatically determine which product is healthiest overall. Demo products contain illustrative values and are labelled as such.

## Deployment

Deploy the Next.js application to Vercel or another compatible Node.js host. No database environment variables or migration commands are required. Ensure the host permits outbound HTTPS requests to `world.openfoodfacts.org`.

The /api/health endpoint checks application readiness only; it does not guarantee that the external product catalogue is available.

## Privacy

Comparison selections are stored in browser localStorage on the current device. They are not account data and do not sync between browsers or devices. Consult the in-app privacy and terms pages for additional prototype disclosures.

## Credits

Product catalogue: Open Food Facts.  
Application: SnackSafe, built by Sarveyasha Sodhiya.
