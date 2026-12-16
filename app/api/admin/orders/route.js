import { NextResponse } from 'next/server';
import { isAdmin, deleteKeyOk } from '../../../../lib/auth';
import { deleteAllOrders, storageConfigured } from '../../../../lib/orders';

// Alle Bestellungen löschen (nur Admin mit geheimem Lösch-Schlüssel)
export async function DELETE(req) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (!deleteKeyOk(req.headers.get('x-delete-key'))) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  if (!storageConfigured()) return NextResponse.json({ error: 'storage' }, { status: 503 });
  try {
    await deleteAllOrders();
  } catch (e) {
    return NextResponse.json({ error: 'storage' }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
