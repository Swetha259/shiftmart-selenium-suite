# ShiftMart

A small demo store used as TestShift's sample app. It is plain HTML, CSS and JavaScript with no framework and no build step, served by a zero-dependency Node server. All data is synthetic.

ShiftMart carries eight **planted bugs** (M1 to M8). Each one is off by default and switched on per run, so the same Selenium and Playwright tests can be run against the clean app and against each bug. A migrated test is only promoted if it catches the same planted bugs as its Selenium original (plan UC3, T9).

## Run it

```bash
node fixtures/shiftmart/server.mjs                   # clean app on http://127.0.0.1:4173
SHIFTMART_BUG=M3 node fixtures/shiftmart/server.mjs  # with planted bug M3
SHIFTMART_PORT=4180 node fixtures/shiftmart/server.mjs
```

`GET /__health` returns the active bugs, for example `{"ok":true,"bugs":["M3"]}`. The server binds to 127.0.0.1 only and refuses paths outside `public/`.

## Pages

| Page | What it has |
|---|---|
| `index.html` | Product grid, search (Enter or button), category `<select>`, promo banner in an iframe, hover menu |
| `login.html` | Sign-in form with error message (synthetic account `demo` / `shiftmart123`) |
| `account.html` | Greeting, order history table, sign out |
| `product.html?id=p1` | Quantity, add to cart with a toast, image zoom on double-click, care guide in a new window |
| `cart.html` | Lines, subtotal, SAVE10 coupon, remove with a confirm dialog, totals kept in localStorage |
| `checkout.html` | Shipping form, card payment in an iframe (`payment.html`), place order |
| `confirmation.html` | Order number and total |
| `help.html` | FAQ accordion, opened in a new window from the footer |
| `guide.html` | Size and care table, opened in a new window |

## Planted bugs

The full definitions, with the tests expected to catch each one, are in [`planted-bugs.json`](planted-bugs.json). Each bug is a one-line guard on `bug('Mx')` in [`public/app.js`](public/app.js).

| Bug | What is wrong | The migration trap it exposes |
|---|---|---|
| M1 | Search misses product names with capital letters | "At least 3" must stay "at least 3", and the list must be read after the search finishes |
| M2 | Cart subtotal ignores the quantity of later lines | Exact money assertions must stay exact |
| M3 | Wrong-password message is set but never shown | Selenium `.text` is visible text; `textContent()` would read the hidden message and pass |
| M4 | Sign-in lands on the home page, not the account page | The `url_contains` wait is the only check that sees it |
| M5 | Confirming removal keeps the item | The dialog must be accepted, and the invisibility wait kept as an assertion |
| M6 | Kitchen filter shows the Office range | Select by visible text, and check every card |
| M7 | Payment form accepts an expired card | Steps inside the payment iframe must stay in the frame |
| M8 | Help Center answers do not open | The hidden answer is in the page; only a visible-text check in the new window catches it |

Which golden tests actually catch each bug is measured, not assumed: `node scripts/run-golden.mjs --all` runs the suite on the clean app and with each bug, and fails if the measured catches differ from `planted-bugs.json`. In the TestShift repository, the latest recorded run is in `evals/results/`.

For a static host, `node fixtures/shiftmart/build-static.mjs dist` writes nine copies: the clean app at `/` and one per planted bug at `/m1/` to `/m8/`, each with a `health.json` naming its bug. `node scripts/run-golden.mjs --all --base-url <url>` runs the suite against such a deployment.
