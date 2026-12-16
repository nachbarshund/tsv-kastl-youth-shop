import { cookies } from 'next/headers';
import { createHash, timingSafeEqual } from 'node:crypto';

const sha = (s) => createHash('sha256').update(s).digest('hex');

export const shopToken = (pw) => sha('jugendshop:' + pw);
export const adminToken = (pw) => sha('jugendshop-admin:' + pw);

export async function isShopAuthed() {
  const pw = process.env.SHOP_PASSWORD;
  const c = (await cookies()).get('shop_auth')?.value;
  return !!pw && c === shopToken(pw);
}

export async function isAdmin() {
  const pw = process.env.ADMIN_PASSWORD;
  const c = (await cookies()).get('shop_admin')?.value;
  return !!pw && c === adminToken(pw);
}

// Alle Bestellungen löschen darf nur, wer zusätzlich den geheimen Schlüssel kennt
// (Env ADMIN_DELETE_KEY, Aufruf über /admin?loeschen=<Schlüssel>). Ohne gesetzten Schlüssel ist Löschen aus.
export function deleteKeyOk(key) {
  const expected = process.env.ADMIN_DELETE_KEY;
  if (!expected || typeof key !== 'string' || key.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(key), Buffer.from(expected));
}
