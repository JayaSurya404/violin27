# Purple Aurora

A private, mobile-first cinematic letter for Yazhini Sri, created by Jaya Surya. It is a sequential, no-pressure story built around atmosphere, restrained motion, and a clear privacy choice.

## Run locally

```bash
npm install
npm run dev
```

Then visit `http://localhost:3000`.

## Checks

```bash
npm run lint
npm run typecheck
npm run build
npm test
```

## Personalization

All personal copy and visual options live in `src/config/site.ts`. Update that one file to revise names, story chapters, the letter, wishes, or feature flags. There is no photo gallery or response UI.

## Optional private analytics

Touching the opening moon is the explicit consent action: the sentence below it explains that it starts the story and enables anonymous chapter-progress and approximate-time analytics. No analytics requests or anonymous browser identifier are created before that touch. Consented data includes random browser/session IDs, broad device/browser/screen categories, browser timezone, chapter transitions, foreground/background duration estimates, and interaction counts. It never collects names, raw IP addresses, precise location, camera/microphone data, screen recordings, keystrokes, exact touch coordinates, or browser fingerprints.

The database schema is in [`db/schema.sql`](db/schema.sql). Create a Neon Postgres database, run that schema in Neon’s SQL editor, then add these Vercel environment variables:

```bash
DATABASE_URL=postgresql://...
ALCHEMIST_PASSWORD_HASH=salt:64-character-scrypt-hash
ALCHEMIST_SESSION_SECRET=a-long-random-secret
ANALYTICS_RETENTION_DAYS=30
CRON_SECRET=a-long-random-secret
```

Create the password hash locally (replace the password before running):

```bash
node -e "const c=require('crypto');const salt=c.randomBytes(16).toString('hex');console.log(salt+':'+c.scryptSync('replace-this-password',salt,64).toString('hex'))"
```

After configuring the variables, `/alchemist` is protected by the owner password. It has no link from the public story. Its cookie is HttpOnly, Secure in production, SameSite=Strict, signed, and expires after eight hours. The daily Vercel Cron route closes stale sessions and applies the default 30-day retention policy.

The owner dashboard has an **Open activity** button for checking recent consented activity when you visit `/alchemist`. It refreshes while that panel is open and sends no Telegram, phone, or external notifications.

For an existing database, run [`db/002_analytics_upgrade.sql`](db/002_analytics_upgrade.sql) after the initial schema. It only adds columns and indexes; it does not reset or remove analytics records.

Without `DATABASE_URL`, no public analytics events are persisted and the dashboard cannot load data. No secrets belong in client-side variables or source control.

## Deployment

Import the repository in Vercel and use the default Next.js framework preset. Leave **Output Directory** empty; Next.js output is managed by Vercel. Analytics environment variables are only required when enabling the optional dashboard.
