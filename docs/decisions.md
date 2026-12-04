# Decisions & history

What was decided, by whom, and why. Newest first.

## 2026-12-04

- Devan: use **Poppins** as the font (replaced Plus Jakarta Sans + Instrument Serif).

## 2026-12-03 — Project start

- Devan: same architecture, flow and admin as MOSHERBLOX, different name (RUINSBLOX) and a new
  layout; theme pink & white, aesthetic / elegant / modern with animation, designed with taste-skill.
- Copied from MOSHERBLOX (tracked files only). Removed MOSHERBLOX's client data: QRIS image and
  merchant, contacts, banners, logo, server address. Migrations squashed into one `0000_init.sql`.
- Discord webhooks, contacts, QRIS, payment accounts, domain and VPS: set up later with the client.

## Open questions for the client

1. Client name, domain, logo files.
2. Real prices / products / Robux tiers (current values are MOSHERBLOX's placeholders in `src/data/*`).
3. Same Send Username limits (5.000/day, 10.000/month)? Same QRIS limit (Rp 500.000)?
4. Contacts (WhatsApp, Discord, WA group) and QRIS / bank accounts.
