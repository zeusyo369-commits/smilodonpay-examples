# SmilodonPay examples

Ready-to-copy examples for [SmilodonPay](https://pay.smilodonpay.workers.dev) —
a payment service that takes USDT, USDC and other coins straight to **your own
wallet**. The service never holds the money: the buyer sends a regular transfer
to your address, SmilodonPay finds it on the blockchain and tells your site,
game or bot. Fee: 1%.

| Example | What it shows | Needs a server |
|---|---|---|
| [`landing-button/`](landing-button/index.html) | A pay button on a static page, two lines of HTML | No |
| [`html5-game/`](html5-game/index.html) | An in-game purchase with `SmilodonPay.checkout()` | No (yes for real item delivery) |
| [`telegram-bot/`](telegram-bot/bot.mjs) | A bot that sells access: creates an invoice, checks it, delivers | Node.js 18+, no public URL |
| [`telegram-bot/webhook.mjs`](telegram-bot/webhook.mjs) | Receiving the `invoice.paid` webhook with signature check | Node.js 18+, public URL |

## Before you start

1. Create an account in the [dashboard](https://pay.smilodonpay.workers.dev/dashboard/).
2. Add the wallets you want to be paid to.
3. Copy the keys: the **public** key `pk_…` goes into page code, the **secret**
   key `sk_live_…` stays on your server.

## Run

Static examples: put your public key in place of `pk_live_XXXXXXXX` and open the
file from any web server (for instance `npx serve landing-button`).

Telegram bot:

```sh
BOT_TOKEN=123:abc SMILODON_SK=sk_live_... node telegram-bot/bot.mjs
```

## One rule

The browser event (`smilodon:paid`, `onPaid`) can be faked by the buyer. Use it
to update the page. Deliver anything valuable only after a server-side check:
the webhook, or `GET /v1/invoices/{id}` with the secret key.

Full reference: [documentation](https://pay.smilodonpay.workers.dev/docs/?lang=en).

## License

MIT
