// E-Mail-Versand über Resend (REST, kein zusätzliches npm-Paket nötig).
// Env-Variablen:
//   RESEND_API_KEY     Pflicht, sonst wird keine Mail verschickt (setzt die Vercel-Integration "Resend")
//   ORDER_NOTIFY_TO    Empfänger der Bestell-Benachrichtigung, Standard info@tsv-kastl-jugend.de
//   MAIL_FROM          Absender, Standard "TSV Kastl Jugendshop <info@tsv-kastl-jugend.de>"
// Die Absender-Domain muss bei Resend verifiziert sein.
import { euro, DEADLINE } from './products';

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
export async function sendOrderNotification(order, { to } = {}) {
  if (!mailConfigured()) return { skipped: true };
  const { totalText, date } = orderSummary(order);
  const count = order.items.reduce((s, i) => s + i.qty, 0);

  const nw = 'white-space:nowrap';
  const cell = 'padding:8px;border-bottom:1px solid #eee;vertical-align:top';
  const rows = order.items
    .map(
      (i) =>
        `<tr><td style="${cell};${nw}">${i.qty}×</td>` +
        `<td style="${cell};width:100%"><div style="${nw}">${esc(i.name)}</div>` +
        `<div style="${nw};color:#777;font-size:13px;margin-top:2px">Größe ${esc(i.size)}</div></td>` +
        `<td style="${cell};${nw};text-align:right">${esc(euro(i.price))}</td></tr>`,
    )
    .join('');

  const html = `<div style="font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-size:15px;color:#111;max-width:560px">
<table style="border-collapse:collapse;margin:0 0 16px">
<tr><td style="padding:2px 12px 2px 0;color:#555">Datum</td><td>${esc(date)}</td></tr>
<tr><td style="padding:2px 12px 2px 0;color:#555">E-Mail</td><td><a href="mailto:${esc(order.email)}">${esc(order.email)}</a></td></tr>
<tr><td style="padding:2px 12px 2px 0;color:#555">Telefon</td><td><a href="tel:${esc(order.phone.replace(/\s/g, ''))}">${esc(order.phone)}</a></td></tr>
</table>
<table style="border-collapse:collapse;width:100%">${rows}
<tr><td colspan="2" style="padding:8px;font-weight:700">Summe</td><td style="padding:8px;font-weight:700;text-align:right;${nw}">${esc(totalText)}</td></tr>
</table>
<p style="margin:16px 0 0;color:#555;font-size:13px">Alle Bestellungen: <a href="https://shop.tsv-kastl-jugend.de/admin">shop.tsv-kastl-jugend.de/admin</a> · Bestell-ID ${esc(order.id)}</p>
</div>`;

  const text = [
    `Datum: ${date}`,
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
    to: to || process.env.ORDER_NOTIFY_TO || DEFAULT_ADDRESS,
    subject: `🛒 ${count} Artikel · ${totalText} · ${date}`,
    html,
    text,
    replyTo: order.email,
    idempotencyKey: `order-notify-${order.id}-${to || 'default'}`,
  });
}

// Bestätigung an den Besteller. Antworten gehen an die Shop-Adresse.
export async function sendOrderConfirmation(order, { to } = {}) {
  if (!mailConfigured()) return { skipped: true };
  const { totalText, date } = orderSummary(order);
  const shop = process.env.ORDER_NOTIFY_TO || DEFAULT_ADDRESS;
  const firstName = String(order.name || '').trim().split(/\s+/)[0] || '';
  const nw = 'white-space:nowrap';
  const cell = 'padding:8px;border-bottom:1px solid #eee;vertical-align:top';
  const rows = order.items
    .map(
      (i) =>
        `<tr><td style="${cell};${nw}">${i.qty}×</td>` +
        `<td style="${cell};width:100%"><div style="${nw}">${esc(i.name)}</div>` +
        `<div style="${nw};color:#777;font-size:13px;margin-top:2px">Größe ${esc(i.size)}</div></td>` +
        `<td style="${cell};${nw};text-align:right">${esc(euro(i.price))}</td></tr>`,
    )
    .join('');
  const p = 'margin:0 0 14px;line-height:1.5';

  const html = `<div style="font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-size:15px;color:#111;max-width:560px">
<p style="${p}">Hallo${firstName ? ' ' + esc(firstName) : ''},</p>
<p style="${p}">herzlichen Dank für Deine Bestellung im Jugendshop des TSV Kastl! Hier noch einmal Deine Auswahl vom ${esc(date)}:</p>
<table style="border-collapse:collapse;width:100%;margin:0 0 16px">${rows}
<tr><td colspan="2" style="padding:8px;font-weight:700">Summe</td><td style="padding:8px;font-weight:700;text-align:right;${nw}">${esc(totalText)}</td></tr>
</table>
<p style="${p}"><b>Wie geht es weiter?</b></p>
<p style="${p}">Wir sammeln alle Bestellungen bis zum ${esc(DEADLINE)} und bestellen die Kleidung dann gemeinsam. Bezahlt wird nicht im Shop: Nach dem ${esc(DEADLINE)} meldet sich die Jugendleitung bei Dir wegen der Bezahlung.</p>
<p style="${p}">Du möchtest etwas ändern oder hast eine Frage? Antworte einfach auf diese E-Mail.</p>
<p style="${p}">Sportliche Grüße<br>Deine Jugendleitung des TSV Kastl</p>
</div>`;

  const text = [
    `Hallo${firstName ? ' ' + firstName : ''},`,
    '',
    `herzlichen Dank für Deine Bestellung im Jugendshop des TSV Kastl! Hier noch einmal Deine Auswahl vom ${date}:`,
    '',
    ...order.items.map((i) => `${i.qty}× ${i.name} · Größe ${i.size} · ${euro(i.price)}`),
    `Summe: ${totalText}`,
    '',
    'Wie geht es weiter?',
    `Wir sammeln alle Bestellungen bis zum ${DEADLINE} und bestellen die Kleidung dann gemeinsam. Bezahlt wird nicht im Shop: Nach dem ${DEADLINE} meldet sich die Jugendleitung bei Dir wegen der Bezahlung.`,
    '',
    'Du möchtest etwas ändern oder hast eine Frage? Antworte einfach auf diese E-Mail.',
    '',
    'Sportliche Grüße',
    'Deine Jugendleitung des TSV Kastl',
  ].join('\n');

  return sendMail({
    to: to || order.email,
    subject: 'Danke für Deine Bestellung im TSV Kastl Jugendshop',
    html,
    text,
    replyTo: shop,
    idempotencyKey: `order-confirm-${order.id}-${to || 'default'}`,
  });
}
