# EasyShoes · Luis Paz Dev

[Open storefront](https://luispazdev.github.io/easyshoes-fe/) · [API source and tests](https://github.com/LuisPazDev/easyshoes-be)

This educational storefront revisits a 2023 project. Browse six styles, search by color, sort by price and try two sizes of the same shoe. The bag uses browser storage when available.

## Demo checkout

The public React app sends only product IDs, sizes and quantities to the stateless quote API. A failed request or mismatched total preserves the bag. The browser creates a downloadable synthetic JSON event after verification. Use Last receipt during the session to inspect the most recent event. No customer details, inventory reservations, real orders or payments are involved. This public version has no live CRM connection.

## Reproduce

Use Node 24. Run `npm ci` and `npm run build`. Serve index.html, store.js, style.css and the WebP files together. Keep the bundled license notices. Source lives on main and the compiled site on gh-pages.

The API allows the GitHub Pages origin. After building, run `python test.py` with Python Playwright and Chromium to serve the local files at the expected origin inside a test browser, using the deployed quote service. Set ENGINE=webkit to run in WebKit or LIVE=1 to check the published version. Tests only use synthetic items.
At Demo checkout, select an outage or price mismatch. Verify the cart remains intact and retry normally. A successful synthetic quote creates a local receipt only. The preview withholds prices until the catalog responds.
