import { NextResponse } from 'next/server';
import { isAdmin } from '../../../../lib/auth';
import { mailConfigured, sendOrderNotification, sendOrderConfirmation } from '../../../../lib/mail';

export const dynamic = 'force-dynamic';

// Test: Shop-Mail geht wie echt an ORDER_NOTIFY_TO, die Bestätigung an diese Test-Adresse
const TEST_CUSTOMER = 'nachbarshund@gmail.com';

// Diagnose für den Mail-Versand (nur Admin): /api/admin/mail-test im Browser öffnen.
// Schickt eine Test-Benachrichtigung und zeigt die Antwort von Resend.
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Bitte zuerst mit dem Admin-Passwort anmelden.' }, { status: 401 });
  const info = {
    apiKeyGesetzt: mailConfigured(),
    absender: process.env.MAIL_FROM || 'TSV Kastl Jugendshop <info@tsv-kastl-jugend.de>',
    shopMailAn: process.env.ORDER_NOTIFY_TO || 'info@tsv-kastl-jugend.de',
    bestaetigungAn: TEST_CUSTOMER,
  };
  if (!info.apiKeyGesetzt) {
    return NextResponse.json({ ...info, ok: false, fehler: 'RESEND_API_KEY ist in diesem Deployment nicht gesetzt (Variable prüfen, dann neu deployen).' });
  }
  const order = {
    id: `test-${Date.now()}`,
    name: 'Max Mustermann',
    email: TEST_CUSTOMER,
    phone: '0170 1234567',
    items: [
      { name: 'Trainingsjacke mit Kapuze (Kinder)', size: '140', qty: 1, price: 70 },
      { name: 'T-Shirt (Kinder)', size: '140', qty: 2, price: 35 },
      { name: 'TSV Cap', size: 'Einheitsgröße', qty: 1, price: 20 },
    ],
    createdAt: new Date().toISOString(),
  };
  const [shop, kunde] = await Promise.allSettled([sendOrderNotification(order), sendOrderConfirmation(order)]);
  const show = (r) => (r.status === 'fulfilled' ? { ok: true, resend: r.value } : { ok: false, fehler: r.reason?.message });
  return NextResponse.json({ ...info, shopMail: show(shop), bestaetigung: show(kunde) });
}
