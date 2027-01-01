# HaiHimmat

Hai himmat? HaiHimmat is a public listing board. This repository is a static UI preview with sample data. Payments are not open.

Intended GitHub Pages URL: https://sahilsdevelopment.github.io/haihimmat/

## Preview locally

```bash
npm install
npm run dev
```

The clickable preview uses sample data from `data/entries.json`. Rank follows the listing total. Equal totals keep the earlier timestamp ahead.

The board uses an indigo spotlight, a raised podium, and a sliding sheet. Light and dark mode follow the system until a choice is saved.

Currency formatting comes from `src/config.ts`, so the currency can change later.

## GitHub Pages

Pushes to `main` build the static site with GitHub Actions and publish it to `/haihimmat/`. The production build uses `PAGES_BASE=/haihimmat/`. Hash routing keeps deep links working, and `404.html` sends path URLs back to the hash route.

## Rules in this preview

- No backend, database, or payment checkout.
- Add-to-total flows stop at **Payments opening soon**.
- 18+ and consent appear before that locked step.
- Sample listings are fictional and marked **Sample data — preview**.
- Report controls, outbound-link interstitial, and draft legal pages are included.

## Tests

```bash
npm test
```

## Owner must provide later

- Domain
- Legal entity name, address, and phone
- Grievance officer details
- Payment backend choice, plus a Razorpay account and KYC
