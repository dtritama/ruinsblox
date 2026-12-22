# RUINSBLOX

> Keep this file up to date as the project grows: it is what every new chat reads first.
> Personal preferences (git, how to explain, design skill) are in `~/.claude/CLAUDE.md`.

Roblox top-up store (Robux via Send Username / Gamepass, Roblox Plus (was Premium), gift cards, in-game items) for an
Indonesian audience. Freelance project: Devan builds it for [client]. Target domain: [domain].

**Started 2026-12-03 as a copy of MOSHERBLOX** (same architecture, order flow, admin, worker,
deploy — read `../mosherblox/CLAUDE.md` for how each part works) with its own name, pink & white
design and layout. Order IDs start with `RB-`; storage keys `rb.*`; admin cookie `rb_admin`.

- Phase 1 — frontend: new design done (pink/white, own layout). Prices/products still MOSHERBLOX's placeholders.
- Phase 2 — backend + payment + admin: copied and working locally; one fresh migration `drizzle/0000_init.sql`.
- **Still to set up with the client:** bank / e-wallet accounts (/admin/payments), Discord webhooks (`.env`), banners, domain, VPS
  (`DEPLOY_HOST`, `deploy/Caddyfile` domain).
- **QRIS:** the store's own poster is the default (`public/payments/qris.jpg`, merchant "RUINSBLOX STORE",
  NMID ID1026503561510, in `data/payments.ts` `manualQris`); /admin/settings can still replace it.
- Decisions and client answers: `docs/decisions.md` (write every client answer down there).

## Commands

```bash
npm run dev          # http://localhost:3000 (Claude's preview uses port 3001 next to MOSHERBLOX)
npm run check        # typecheck + lint + build — run before saying a change is done
npm run db:up        # local Postgres in Docker on port 5434 (5433 = MOSHERBLOX)
npm run db:generate  # after editing the schema → new SQL file in drizzle/
npm run db:migrate   # apply migrations
npm run db:seed:showcase  # LOCAL ONLY: sample completed orders + approved reviews (RB-DEMO…) for leaderboard/reviews/hero; "-- --remove" deletes them
npm run worker       # background worker (expire unpaid orders, notifications)
npm run deploy       # update the live site — see docs/deploy.md
```

Must keep working on Windows and macOS (no bash-only npm scripts).

## Stack (same as MOSHERBLOX, proven in production)

Next.js 16 (App Router, `src/`), React 19, TypeScript strict, Tailwind CSS v4 (tokens in `@theme`
inside `src/app/globals.css`, no tailwind.config), Motion (`motion/react`), self-hosted font with
`next/font/local`, lucide-react icons. PostgreSQL + Drizzle ORM (`drizzle-kit` migrations in
`drizzle/`, commit them, never edit applied ones). pg-boss for background jobs. Prettier + ESLint.

Next.js 16 is not the Next.js from older docs: read `node_modules/next/dist/docs/` before using an
API. With `cacheComponents` on, anything reading params / searchParams / cookies sits under
`<Suspense>`, and `new Date()` in a Server Component breaks prerendering.

## Architecture

```
src/
  app/[lang]/        public pages
  app/admin/         admin panel (own layout, noindex, Indonesian only, copy in copy.ts)
  components/        layout/ sections/ checkout/ orders/ admin/ ui/
  config/site.ts     name, nav, contacts
  data/              starter content: products (owner edits them in /admin/products), prices, banners, payment methods
  i18n/              dictionaries (id = source of truth, en typed against it)
  lib/               pure logic: validation, pricing, order helpers (shared by browser and server)
  server/db/         Drizzle schema + getDb() (server-only)
  server/orders/     quote (server pricing), service (create / find / transition), actions
  server/admin/      admin read models + admin actions
  server/jobs/       queue names + enqueue (web app only sends jobs)
  worker/            background worker process
Dockerfile, deploy/  production: compose, Caddy (HTTPS), deploy + backup scripts
```

## Rules that worked well (keep them)

- **Content = data files.** Prices, products and banners live in `src/data/*`, never hard-coded in
  components. Owner-editable settings override them from the database (cached, with a tag that
  admin saves refresh).
- **Roblox Plus page** (`/roblox-plus`, nav "Roblox Plus"): the first shop product in category `premium` (edited in
  /admin/products) with its checkout on the page (`components/roblox-plus/roblox-plus-panel.tsx`), like the Robux
  panel; `?option=<id>` pre-selects a package. Shop cards / flash deals of that product go there instead of the
  dialog (`topup-provider.tsx`). The checkout form itself is `components/topup/product-checkout.tsx`, shared with
  `TopUpDialog` (`layout="dialog" | "page"`).
- **Via Login products** (`delivery: "login"`, "Cara kirim" in the product editor): the buyer gives their Roblox
  username + password at checkout. The password is the only Roblox login the store ever keeps: encrypted
  (AES-256-GCM, `server/orders/login-vault.ts`, key `LOGIN_ENCRYPTION_KEY` = 32 bytes base64; missing key → Via
  Login orders are refused) in its own table `order_logins`, never in Check Order, Discord, CSV or the page HTML.
  Admins open it with "Lihat password" on the order page (`components/admin/login-reveal.tsx` →
  `server/admin/login-actions.ts`). `transitionOrder()` deletes it when the order is completed, failed or expired.
  The buyer also gives 5 Roblox backup codes (`BACKUP_CODE_COUNT`, `components/checkout/backup-codes.tsx`), sealed
  together with the password (`sealLoginDetails`). "Upload screenshot kode backup" reads the photo **in the browser**
  (tesseract.js, never uploaded): `scripts/copy-ocr.mjs` copies the worker, LSTM cores and English data to
  `public/ocr` (git-ignored) before `dev` / `build`; the CSP allows `'wasm-unsafe-eval'` for it.
- **Shop products are edited in /admin/products** (owner; staff view). The whole list is one JSON
  value in `settings` (key `catalog.products`); nothing stored = the starter list in
  `src/data/products.ts`. Rules/validation `lib/shop-products.ts`, reads `server/catalog.ts`
  (`getShopCatalog()` cached, tag `catalog`; `getFreshShopCatalog()` / `getCheckoutProduct()` for
  orders), actions `server/admin/product-actions.ts` (advisory lock, refresh tags `catalog` +
  `settings`), UI `components/admin/product-editor.tsx`. Pages get the products through
  `useStoreSettings().products` (hidden ones left out by the `[lang]` layout); `lib/catalog.ts`
  helpers take that list. Slugs never change after creation (orders and stock refer to them);
  option ids are kept on edit, new rows get `<slug>-<random>`. A "harga coret" puts an option in
  Flash Deal. Own covers: `UPLOAD_DIR/products`, served by `app/products/[file]`, deleted when
  replaced or the product is deleted. Gamepass games are still in `src/data/gamepasses.ts`.
- **The server prices everything.** The browser sends only choices (product, option, amount,
  payment id), never a price. The server validates again with the same pure functions and
  returns error codes, not database rows.
- **Orders:** random hard-to-guess IDs; status changes only through one `transitionOrder()` that
  checks an allowed-moves table, locks the row and writes an `order_events` row. Order lookup
  needs the order ID **and** the buyer's phone number. Rate-limit lookups and order creation.
- **Manual payment (QRIS / bank transfer):** add a small random unique code to each total so a
  transfer can be matched; no two unpaid orders share an amount (unique index). Buyer presses
  "Saya sudah bayar" (+ optional screenshot); only an admin marks it paid. Unpaid orders expire
  via the worker.
- **Admin:** every page, action and route checks the session itself. Session token in an httpOnly
  cookie, only its hash stored. Live order list, CSV export, dashboard with revenue per period.
- **Notifications:** the web app only enqueues jobs (after the response), the worker sends them
  (e.g. Discord), with retries. A queue problem must never slow or break a buyer's request.
- **Uploads** (payment proofs, banners) stored outside `public/`, served by our own routes.
- **Secrets** only in `.env.local` / the server's env file, never in the repo.

## i18n

- [Default language] is the default, [second language] at `/[code]`. Every user-facing string goes
  in both dictionaries; a missing key is a type error.

## Design system (pink & white — keep it consistent)

- Tokens in `src/app/globals.css`: `brand-*` = rose pink (logo pink `#f774a0` = brand-400; 300–500
  carry dark `text-coal`, 600+ carry `text-snow`), `blush-*` = warm peach accent (small marks only),
  `ink-*` = rose-tinted near-black. No violet/lavender. Dark mode redefines the same tokens.
- Font: **Poppins** everywhere (Devan, 2026-12-04), self-hosted in `src/app/fonts` (400–800).
  Store h1/h2 = Poppins semibold with tight tracking (`[data-store]`, `font-display`);
  `.text-highlight` = pink words with a soft pink marker underline.
- **Home Robux section** (`sections/robux-section.tsx`, redesigned 2026-12-05 so it doesn't look like MOSHERBLOX): left = heading + plain numbered steps list (01/02/03) + limits + text link to /robux; right = a "receipt" calculator (big amount input, tick ruler slider, preset chips, perforated tear line, total + buy button). No bottom CTA banner. Heading highlight: "sesuka hati" / "as many as you like".
- **Leaderboard** (`sections/leaderboard-*.tsx`, redesigned 2026-12-05, not like MOSHERBLOX): heading row with the Robux-sold counter (`robux-sold.tsx`, left pink rule, count-up) on the right; underlined text tabs with counts; top 3 on a podium (2-1-3 step blocks grow up on view) and ranks 4–10 as a plain hairline list beside it.
- **Reviews** (`sections/reviews-section.tsx`, `review-pages.tsx`, redesigned 2026-12-05, not like MOSHERBLOX): left = heading + big average score with pink stars (sticky on desktop); right = quotes without boxes on hairlines in two columns (no large featured quote — Devan); pager = "01 / 02" + progress line + round ← → buttons (paging/swipe/preload logic unchanged).
- **Why us** (`sections/features.tsx`, redesigned 2026-12-05, not like MOSHERBLOX's bento): split heading (title left, line right); 4 reasons as open numbered columns split by hairlines (pink icon, no cards); one compact pink bar (pill on desktop) with the 3 safety checks as small pills + number of ways to pay — hidden for now (`siteConfig.ui.showWhyStrip = false`, Devan 2026-12-05).
- **/robux panel** (restyled 2026-12-05, same layout, not MOSHERBLOX's look): `Step` headers = "01 Title ———" (shared with the product dialog); method cards with a radio dot + plain icon; amount = big number on a dashed line with round −/+; presets selected = solid coal (dark: pink); summary = white receipt with dashed divider and a big total. Page background: grid + two pink `CloudBank`s (`ui/cloud-bank.tsx`, shared with the hero, `tone="pink"`).
- Layout: floating pill navbar, full-screen mobile menu with big links. **Hero** (Devan's video reference,
  2026-12-22, third version; `sections/hero.tsx` + `hero.css`): pink sky with white cloud banks (`CloudBank`). A stack of
  **order-success cards** rises from the bottom and fans out into an arc (CSS keyframes, 2 s, once per visit,
  still under reduced motion), while the headline (`hero.lines.0` thin, `hero.lines.1` + pink `hero.highlight` big
  uppercase), two speech bubbles, `hero.description` and the "Beli Robux" button come in. Cards = the last 5 real completed
  orders (3 on phones; `SAMPLE_DELIVERIES` until there are any) as white order cards (like MOSHERBLOX's: logo, "Pesanan" +
  date, "Berhasil", product + masked name, "Kamu menerima" Robux box, the 3 steps; fixed colours, also in dark mode).
  No products for sale in the fan and no card swap in the stack: the middle card is on top from the start (Devan). Two tiles (gold Robux left, Roblox right) float up and down beside the headline, beside the button below `lg`. Left bubble = real completed count, right = smallest order (`robuxConfig`).
  The tilted cards go against taste-skill rule 5 — Devan asked for them. Section headings = big heading, left-aligned; the small labels above them
  ("TOP UP ROBUX", footer "( … )") are hidden with `siteConfig.ui.showEyebrows = false` (Devan, 2026-12-04). Footer (`layout/footer.tsx`): centred CTA ("( label )", headline,
  dark pill) on a pink sky with drifting blurred clouds, then a dark rounded `bg-coal` panel: order
  lookup row (plain GET form → /check-order), dashed rule, link columns (Produk / Bantuan / Kontak /
  store), a pink glow rising from the bottom (`animate-glow`) and a giant "ruinsblox" wordmark. Inside
  the panel use `snow/…`, never `white/…` (white flips in dark mode). Pill buttons
  (`rounded-full`), hover lift 1px, press scale.
- Logo: the client's own (2026-12-04, second version): pink sticker-style "RUINS / BLOX" with a crown,
  stars and a ring, `components/ui/logo-assets/ruinsblox.png` (one file for light and dark). Background
  removed by flood-filling the white from the image edges (white inside letters / stars stays) with a
  soft unmultiplied edge; the source image is not in the repo. Browser tab icon `src/app/icon.png`
  (512, transparent) and `apple-icon.png` (180, light pink background) are made from the same logo.
  `LogoMark` (old pink tile) is only used for `markOnly`.
- taste-skill rules followed (except the hero's tilted cards, by request): hero enters once, hover/press on every control, reduced
  motion respected. Mobile first, test at 390px and 1440px, light and dark, no horizontal scroll.

## Business rules (from the client)

- [Payment methods and limits]
- [Products, delivery method, stock rules]
- Support contacts (`config/site.ts`, owner can override in /admin/content): WhatsApp +62 851-9621-2018 ·
  Discord https://discord.gg/GxdappXmF · WA group https://chat.whatsapp.com/BWkHO56qbr1BViQ5L7DUI5

## Working conventions

- Run `npm run check` before calling anything done; check UI changes in the browser at phone and
  desktop width.
- Read a file before rewriting it; prefer small focused edits.
