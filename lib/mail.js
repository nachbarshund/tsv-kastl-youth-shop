// E-Mail-Versand über Resend (REST, kein zusätzliches npm-Paket nötig).
// Env-Variablen:
//   RESEND_API_KEY     Pflicht, sonst wird keine Mail verschickt (setzt die Vercel-Integration "Resend")
//   ORDER_NOTIFY_TO    Empfänger der Bestell-Benachrichtigung, Standard info@tsv-kastl-jugend.de
//   MAIL_FROM          Absender, Standard "TSV Kastl Jugendshop <info@tsv-kastl-jugend.de>"
// Die Absender-Domain muss bei Resend verifiziert sein.
import { euro } from './products';

const DEFAULT_ADDRESS = 'info@tsv-kastl-jugend.de';

export const mailConfigured = () => !!process.env.RESEND_API_KEY;

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

async function sendMail({ to, subject, html, text, replyTo, idempotencyKey }) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
    },
    body: JSON.stringify({
      from: process.env.MAIL_FROM || `TSV Kastl Jugendshop <${DEFAULT_ADDRESS}>`,
      to: [to],
      subject,
      html,
      text,
      ...(replyTo ? { reply_to: replyTo } : {}),
    }),
    cache: 'no-store',
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`resend-${res.status}: ${body.slice(0, 300)}`);
  }
  return res.json().catch(() => ({}));
}

function orderSummary(order) {
  const hasPrices = order.items.every((i) => i.price != null);
  const total = order.items.reduce((s, i) => s + (i.price ?? 0) * i.qty, 0);
  const totalText = hasPrices ? euro(total) : 'XX,XX €';
  const date = new Date(order.createdAt).toLocaleString('de-DE', { timeZone: 'Europe/Berlin', dateStyle: 'medium', timeStyle: 'short' });
  return { totalText, date };
}

// Benachrichtigung an die Shop-Adresse bei jeder neuen Bestellung. Antworten gehen direkt an den Besteller.
export async function sendOrderNotification(order) {
  if (!mailConfigured()) return { skipped: true };
  const { totalText, date } = orderSummary(order);
  const count = order.items.reduce((s, i) => s + i.qty, 0);

  const rows = order.items
    .map(
      (i) =>
        `<tr><td style="padding:6px 8px;border-bottom:1px solid #eee">${i.qty}×</td>` +
        `<td style="padding:6px 8px;border-bottom:1px solid #eee">${esc(i.name)}</td>` +
        `<td style="padding:6px 8px;border-bottom:1px solid #eee">${esc(i.size)}</td>` +
        `<td style="padding:6px 8px;border-bottom:1px solid #eee;text-align:right">${esc(euro(i.price))}</td></tr>`,
    )
    .join('');

  const html = `<div style="font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-size:15px;color:#111;max-width:560px">
<h2 style="margin:0 0 12px">Neue Bestellung im Jugendshop</h2>
<p style="margin:0 0 16px;color:#555">${esc(date)}</p>
<table style="border-collapse:collapse;margin:0 0 16px">
<tr><td style="padding:2px 12px 2px 0;color:#555">Name</td><td>${esc(order.name)}</td></tr>
<tr><td style="padding:2px 12px 2px 0;color:#555">E-Mail</td><td><a href="mailto:${esc(order.email)}">${esc(order.email)}</a></td></tr>
<tr><td style="padding:2px 12px 2px 0;color:#555">Telefon</td><td><a href="tel:${esc(order.phone.replace(/\s/g, ''))}">${esc(order.phone)}</a></td></tr>
</table>
<table style="border-collapse:collapse;width:100%">${rows}
<tr><td colspan="3" style="padding:8px;font-weight:700">Summe</td><td style="padding:8px;font-weight:700;text-align:right">${esc(totalText)}</td></tr>
</table>
<p style="margin:16px 0 0;color:#555;font-size:13px">Alle Bestellungen: <a href="https://shop.tsv-kastl-jugend.de/admin">shop.tsv-kastl-jugend.de/admin</a> · Bestell-ID ${esc(order.id)}</p>
</div>`;

  const text = [
    'Neue Bestellung im Jugendshop',
    date,
    '',
    `Name: ${order.name}`,
    `E-Mail: ${order.email}`,
    `Telefon: ${order.phone}`,
    '',
    ...order.items.map((i) => `${i.qty}× ${i.name} · ${i.size} · ${euro(i.price)}`),
    '',
    `Summe: ${totalText}`,
    '',
    'Alle Bestellungen: https://shop.tsv-kastl-jugend.de/admin',
    `Bestell-ID ${order.id}`,
  ].join('\n');

  return sendMail({
    to: process.env.ORDER_NOTIFY_TO || DEFAULT_ADDRESS,
    subject: `Neue Bestellung: ${order.name} (${count} Artikel, ${totalText})`,
    html,
    text,
    replyTo: order.email,
    idempotencyKey: `order-notify-${order.id}`,
  });
}
