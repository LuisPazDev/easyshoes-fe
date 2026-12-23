# EasyShoes · Luis Paz Dev

[Open the store](https://luispazdev.github.io/easyshoes-fe/) · [Backend source and tests](https://github.com/LuisPazDev/easyshoes-be) · [Catalog API](https://luispazdev-easyshoes-api.spiritedblackbird32.chatgpt.site/api/catalog)

A refreshed version of my 2023 educational storefront. Search six sample styles, filter by collection, pick a US size and compare quantities. Different sizes stay on separate lines. The bag is stored locally when possible.

## How the demo works

The React storefront reads the live catalog from a stateless service. When you confirm, it sends only item IDs, US sizes and quantities. The service recalculates the total in cents. A mismatch or failed request leaves the bag intact. No payment, shipping, account creation or inventory reservation is performed.

The original project used account and payment integrations. They are intentionally disconnected for the public portfolio demo. The project uses the original cart context and optimized copies of the existing product images.

## Reproduce

Use Node 22+ and npm ci followed by npm run build. Serve index.html, store.js, style.css and the WebP files together. The API allows the GitHub Pages origin. To run locally with the Node API, proxy /api on the same origin and build with SHOP_API=/api-proxy if the proxy strips /api-proxy. Alternatively use the integration test below.

With Python Playwright and Chromium installed, run python test.py after building. It serves the local storefront at the intended origin inside a test browser and calls the deployed API. ENGINE=webkit selects WebKit. LIVE=1 runs the checks against GitHub Pages. The tests use fictional selections and do not place orders.

Source lives on main. The gh-pages branch holds the compiled storefront. Keep third-party license notices with redistributions.
