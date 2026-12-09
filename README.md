# CND Shop

Static storefront for CND software. Plain HTML, CSS, and vanilla JavaScript — no build step, no runtime requests to external libraries. Ready for GitHub Pages.

## Design

The catalog comes first: each product shows a short purpose line, features, price, and a details window. Palette: wine `#130b10`, coral `#f2605c`, peach `#ffb387`. Space Grotesk is served locally. Navigation, category states, and button states follow CodeXr UI references; CodeXr paid sources are not used. Licenses are listed in `THIRD-PARTY-NOTICES.md`.

## Files

| File | Purpose |
|---|---|
| `index.html` | Home page, search and categories, services, FAQ, details dialog |
| `css/style.css` | Shared tokens, responsive layout, legal page styling |
| `js/data.js` | All products, short `summary` lines, prices, tiers, categories, and services |
| `js/app.js` | Catalog rendering, combined filtering and search, details dialog, buy links |
| `js/chrome.js` | Shared chrome: Lenis smooth scroll, liquid water-drop nav, tooltips, page transitions |
| `js/legal.js` | Seller data used on the legal pages |
| `lib/` | Local font and Lenis 1.3.11 with licenses |
| `privacy.html`, `terms.html`, `refunds.html` | Legal pages (EU/CZ consumer law templates) |

## Editing the catalog

Edit `SHOP` in `js/data.js`. The `summary` field holds the short storefront line; `desc` and `feat` hold the full details-window copy. `price` and `tiers` control pricing. Search covers names, categories, descriptions, and features together with the selected category. An empty result set offers a filter reset.

Every purchase opens Telegram `@cnddev` with the product name and price prefilled. The free BASIC tier of Phronesis links to the repository; PRO links to Telegram. The details dialog uses the native `dialog` element: Escape, focus trapping, and focus return to the opening button on close. On phones it opens as a bottom sheet. With `prefers-reduced-motion`, scrolling and transitions run without animation.

The legacy `js/artifact.js` and `js/hairline.js` files are kept in the repository but are no longer loaded by the site.

## Legal checklist (before going live)

The site is adapted for EU/CZ consumer law (NOZ 89/2012 Sb., GDPR,
zák. 480/2004 Sb., ODR/ČOI). Before launch:

1. **Fill in `js/legal.js`** — name/company, address, IČO/registration, VAT, email,
   domain. This is a mandatory seller disclosure; empty fields appear as
   `[fill in]` on the pages.
2. **VAT/OSS** — if you regularly sell digital goods to consumers in the EU,
   cross-border sales are taxed where the buyer lives (OSS). Until the seller is
   registered, prices are shown without VAT; a clause in the Terms covers this.
3. **Sales flow** (critical for the right of withdrawal on digital content): before
   sending files, ask in chat for the confirmation „I consent to immediate delivery
   and I understand that I lose the 14-day withdrawal right once delivery starts“
   and keep the chat history. The consent text prefilled in the Buy button is a
   request; the final confirmation must happen in chat before delivery.
4. **The site is public** (GitHub Pages) — do not publish anyone's personal data,
   dumps, or third-party databases; use synthetic data for demos.
5. **Custom builds = services** — treat them as service contracts (scope/price/
   deadline agreed in chat); withdrawal rights differ from those for goods.
6. The legal pages are risk-reducing templates, not legal advice; for real sales
   in the EU, have the documents reviewed by a lawyer in your jurisdiction.

## Deploying to GitHub Pages

```bash
cd C:/websites/CNDShop
git init
git add .
git commit -m "CND Shop"
git branch -M main
git remote add origin https://github.com/<user>/<repo>.git
git push -u origin main
```

Then in the repository: **Settings → Pages → Deploy from a branch → `main` / root**.
The site goes live at `https://<user>.github.io/<repo>/`.

## Local preview

```bash
cd C:/websites/CNDShop
python -m http.server 8000
# http://localhost:8000
```

> Prices in `data.js` are placeholders. Verify them against your real pricing before launch.
