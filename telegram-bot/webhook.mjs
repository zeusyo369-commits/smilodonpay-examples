// SmilodonPay example — receiving the invoice.paid webhook in Node.js 18+.
// No dependencies. Put the public URL of this server into the dashboard.
//
//   SMILODON_WEBHOOK_SECRET=... node webhook.mjs

import http from 'node:http';
import crypto from 'node:crypto';

const SECRET = process.env.SMILODON_WEBHOOK_SECRET;
const PORT = process.env.PORT || 8787;

if (!SECRET) {
  console.error('Set SMILODON_WEBHOOK_SECRET (the webhook secret from the dashboard).');
  process.exit(1);
}

// X-Smilodon-Signature is the HMAC-SHA256 of the raw request body.
function isFromSmilodon(rawBody, signature) {
  const expected = crypto.createHmac('sha256', SECRET).update(rawBody).digest('hex');
  return typeof signature === 'string' &&
    expected.length === signature.length &&
    crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}

// The same invoice may arrive twice: handle it once, by invoice.id.
const handled = new Set();

http.createServer((req, res) => {
  if (req.method !== 'POST') { res.writeHead(405).end(); return; }
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    const raw = Buffer.concat(chunks);
    if (!isFromSmilodon(raw, req.headers['x-smilodon-signature'])) {
      res.writeHead(401).end('bad signature');
      return;
    }
    const data = JSON.parse(raw.toString('utf8'));
    if (data.event === 'invoice.paid' && !handled.has(data.invoice.id)) {
      handled.add(data.invoice.id);
      // Deliver the order named in data.invoice.payload.
      // Match the order against data.invoice.amount (always in USDT).
      console.log('paid', data.invoice.id, data.invoice.amount, data.invoice.payload);
    }
    res.writeHead(200).end('ok'); // any other answer makes SmilodonPay retry
  });
}).listen(PORT, () => console.log('webhook server on port', PORT));
