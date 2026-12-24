# EasyShoes · Retail operations

[Explore EasyShoes](https://luispazdev.github.io/easyshoes-fe/)

Browse 36 styles and compare up to three, save favorites, explore the Motion 01 gallery and select a US size. Add two Motion 01 pairs in size 8 with standard shipping to check a $196 total. Move a shipment to Delivered in Admin and open Orders to request a return.

Only carts limited to the original six styles use the [remote quote service](https://github.com/LuisPazDev/easyshoes-be). Only product IDs, quantities and sizes are sent. Expanded carts and Offline quote use the browser pricing engine. Standard prices include illustrative tax. Express shows a separate example tax.

[![EasyShoes retail demo with the Motion 01 collection](easyshoes.jpg)](https://luispazdev.github.io/easyshoes-fe/)

Filter by department, size, color or price. Try the size guide, compare up to three styles and inspect recently viewed pairs. Use Account to switch sample delivery addresses or shipping preferences. Under Admin, check low stock, pause a style, toggle the promotion and compare sales by product.

## Explore the demo

Open Admin to review inventory, manage availability, toggle SAVE10, advance tickets and export the order ledger. Choose Lost acknowledgement at checkout to create a pending handoff. Retry from the queue and replay the same event. The event ID stays stable. Payment declined leaves the cart intact. Orders contains receipts, downloadable JSON and a text invoice.

## Scope

This educational project uses fictional prices, generated product images and a synthetic customer. Taxes, tips, fulfillment, staff controls and CRM receipts are illustrative. No real payments, accounts, messages or merchant connections. The public demo stores state in the current browser. Use a fresh browser context for a clean run. Cross-tab updates need shared storage and a modern HTTPS browser with Web Locks. A temporary session cannot sync.

## Planning a similar project?

[See the full portfolio](https://luispazdev.github.io/portfolio/#projects) or [message Luis on LinkedIn](https://www.linkedin.com/in/luispazdev/) with a sample workflow and the result you need. Please omit credentials and personal data.

## Reproduce

Node 24. Run npm ci, npm run build and node --test studio.test.mjs. Serve index.html, style.css, store.js and studio*.webp with the bundled license notices. Source is on main and static assets on gh-pages. Earlier Python flows cover the previous edition only.

## Local API lab

Run node server.mjs in a private working directory. The SQLite lab is separate from the public browser session. It accepts local CLI requests at http://127.0.0.1:4190 only. Use synthetic fixtures from studio.test.mjs. Never expose this unauthenticated lab as a merchant backend.

GET /api/catalog, /api/inventory, /api/cart, /api/orders, /api/crm and /api/incidents return a revision and data. POST JSON actions with the current rev to /api/cart (add, minus, remove), /api/inventory (stock, hidden), /api/orders (checkout, next, cancel) and /api/webhook (retry by order ID). Re-read on conflict. Amounts are integer USD cents. The test exercises an actual local HTTP restart and duplicate delivery. There is no external webhook destination.
