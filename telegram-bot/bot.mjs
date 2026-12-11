// SmilodonPay example — a Telegram bot that sells access for USDT / USDC.
// Node.js 18+, no dependencies. Needs no public URL: it uses Telegram long
// polling and checks invoices by polling the SmilodonPay API.
//
//   BOT_TOKEN=123:abc SMILODON_SK=sk_live_... node bot.mjs
//
// For production with a public server, replace the polling of invoices with
// the webhook handler in webhook.mjs.

const BOT_TOKEN = process.env.BOT_TOKEN;
const SK = process.env.SMILODON_SK;
const API = process.env.SMILODON_API || 'https://pay.smilodonpay.workers.dev/v1';
const PRICE = '4.99';

if (!BOT_TOKEN || !SK) {
  console.error('Set BOT_TOKEN and SMILODON_SK environment variables.');
  process.exit(1);
}

const tg = (method, body) =>
  fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).then((r) => r.json());

async function smilodon(method, path, body) {
  const r = await fetch(API + path, {
    method,
    headers: { Authorization: `Bearer ${SK}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await r.json();
  if (!r.ok) throw new Error(json.error ? `${json.error.code}: ${json.error.message}` : `HTTP ${r.status}`);
  return json;
}

// invoice id -> chat id. Keep this in a database in a real bot.
const pending = new Map();
// invoices already delivered, so that nothing is granted twice
const delivered = new Set();

async function onMessage(msg) {
  const chat = msg.chat.id;
  if (msg.text === '/buy') {
    const inv = await smilodon('POST', '/invoices', {
      amount: PRICE,
      description: 'Access for one month',
      payload: `tg-${chat}`,        // returned as is; the buyer never sees it
      expires_in_minutes: 60,
    });
    pending.set(inv.id, chat);
    await tg('sendMessage', {
      chat_id: chat,
      text: `Pay ${PRICE} USDT or USDC here:\n${inv.pay_url}\n\nI will write to you as soon as the transfer arrives.`,
    });
  } else {
    await tg('sendMessage', { chat_id: chat, text: 'Send /buy to get a payment link.' });
  }
}

// Ask SmilodonPay about every open invoice. The request itself triggers a
// blockchain check, and the docs allow one call per invoice every 10–15 s.
async function checkInvoices() {
  for (const [id, chat] of pending) {
    try {
      const inv = await smilodon('GET', `/invoices/${id}`);
      if (inv.status === 'paid' && !delivered.has(id)) {
        delivered.add(id);
        pending.delete(id);
        // Deliver the goods here: an invite link, a licence key, a role…
        await tg('sendMessage', { chat_id: chat, text: `Payment received (${inv.network}). Access is open.` });
      } else if (inv.status === 'expired') {
        // A late transfer is still credited for two hours after expiry,
        // so keep checking for that long before forgetting the invoice.
        if (Date.now() - Date.parse(inv.expires_at) > 2 * 60 * 60 * 1000) pending.delete(id);
      }
    } catch (e) {
      console.error('check failed', id, e.message);
    }
  }
}
setInterval(checkInvoices, 15_000);

// Telegram long polling
let offset = 0;
for (;;) {
  try {
    const res = await tg('getUpdates', { offset, timeout: 30 });
    for (const u of res.result || []) {
      offset = u.update_id + 1;
      if (u.message) await onMessage(u.message).catch((e) => console.error(e.message));
    }
  } catch (e) {
    console.error('polling failed', e.message);
    await new Promise((r) => setTimeout(r, 3000));
  }
}
