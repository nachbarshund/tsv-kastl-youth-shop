import { NextResponse } from 'next/server';
import { isAdmin } from '../../../../lib/auth';
import { mailConfigured, sendOrderNotification } from '../../../../lib/mail';

export const dynamic = 'force-dynamic';

// Diagnose für den Mail-Versand (nur Admin): /api/admin/mail-test im Browser öffnen.
// Schickt eine Test-Benachrichtigung und zeigt die Antwort von Resend.
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Bitte zuerst mit dem Admin-Passwort anmelden.' }, { status: 401 });
  const info = {
    apiKeyGesetzt: mailConfigured(),
    absender: process.env.MAIL_FROM || 'TSV Kastl Jugendshop <info@tsv-kastl-jugend.de>',
    empfaenger: process.env.ORDER_NOTIFY_TO || 'info@tsv-kastl-jugend.de',
  };
  if (!info.apiKeyGesetzt) {
    return NextResponse.json({ ...info, ok: false, fehler: 'RESEND_API_KEY ist in diesem Deployment nicht gesetzt (Variable prüfen, dann neu deployen).' });
  }
  const order = {
    id: `test-${Date.now()}`,
    name: 'Testbestellung',
    email: info.empfaenger,
    phone: '0',
    items: [{ name: 'Test-Artikel', size: '-', qty: 1, price: 0 }],
    createdAt: new Date().toISOString(),
  };
  try {
    const result = await sendOrderNotification(order);
    return NextResponse.json({ ...info, ok: true, resend: result });
  } catch (e) {
    return NextResponse.json({ ...info, ok: false, fehler: e?.message });
  }
}
