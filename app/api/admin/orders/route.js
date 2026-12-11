import { NextResponse } from 'next/server';
import { isAdmin } from '../../../../lib/auth';
import { deleteAllOrders, storageConfigured } from '../../../../lib/orders';

// Alle Bestellungen löschen (nur Admin)
export async function DELETE() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (!storageConfigured()) return NextResponse.json({ error: 'storage' }, { status: 503 });
  try {
    await deleteAllOrders();
  } catch (e) {
    return NextResponse.json({ error: 'storage' }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
