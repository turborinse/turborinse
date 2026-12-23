# Turbo Rinse Detail & Restoration

Public website for Turbo Rinse Detail & Restoration, a mobile detailing and restoration business based in Tallahassee, Florida.

## Edit business details

Contact information, hours, social links, and service-area copy live in `src/config/business.ts`.

Package prices and add-ons live in `src/lib/catalog.ts`.

The official logo is `public/logo.png`.

## Local development

```bash
npm install
npm run dev
```

Quote requests are stored in a local PGlite database under `.pglite/` when `DATABASE_URL` is unset. The shop inbox is at `/quotes`.

On a published deployment, quote requests use the app Postgres database. The inbox stays locked until `QUOTES_INBOX_KEY` is set.
