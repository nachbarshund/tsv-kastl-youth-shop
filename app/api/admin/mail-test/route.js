import { NextResponse } from 'next/server';
import { isAdmin } from '../../../../lib/auth';
import { mailConfigured, sendOrderNotification } from '../../../../lib/mail';

export const dynamic = 'force-dynamic';

// Test-Mails gehen an diese Adresse, echte Bestellungen weiter an ORDER_NOTIFY_TO
const TEST_TO = 'nachbarshund@gmail.com';

// Diagnose für den Mail-Versand (nur Admin): /api/admin/mail-test im Browser öffnen.
// Schickt eine Test-Benachrichtigung und zeigt die Antwort von Resend.
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Bitte zuerst mit dem Admin-Passwort anmelden.' }, { status: 401 });
  const info = {
    apiKeyGesetzt: mailConfigured(),
    absender: process.env.MAIL_FROM || 'TSV Kastl Jugendshop <info@tsv-kastl-jugend.de>',
    empfaenger: TEST_TO,
  };
  if (!info.apiKeyGesetzt) {
    return NextResponse.json({ ...info, ok: false, fehler: 'RESEND_API_KEY ist in diesem Deployment nicht gesetzt (Variable prüfen, dann neu deployen).' });
  }
  const order = {
    id: `test-${Date.now()}`,
    name: 'Testbestellung',
    email: 'max.mustermann@beispiel.de',
    phone: '0170 1234567',
    items: [
      { name: 'Trainingsjacke mit Kapuze (Kinder)', size: '140', qty: 1, price: 70 },
      { name: 'T-Shirt (Kinder)', size: '140', qty: 2, price: 35 },
      { name: 'TSV Cap', size: 'Einheitsgröße', qty: 1, price: 20 },
    ],
    createdAt: new Date().toISOString(),
  };
  try {
    const result = await sendOrderNotification(order, { to: TEST_TO });
    return NextResponse.json({ ...info, ok: true, resend: result });
  } catch (e) {
    return NextResponse.json({ ...info, ok: false, fehler: e?.message });
  }
}
