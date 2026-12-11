'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function DeleteAllOrders({ count }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function onDelete() {
    const ok = window.confirm(
      `Wirklich alle ${count} Bestellungen löschen?\n\n` +
      'Das kann nicht rückgängig gemacht werden. Lade vorher die CSV herunter, wenn Du die Daten noch brauchst.'
    );
    if (!ok) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/orders', { method: 'DELETE' });
      if (!res.ok) throw new Error();
      router.refresh();
    } catch (e) {
      setError('Löschen hat nicht geklappt. Bitte nochmal versuchen.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ padding: '28px 20px 0' }}>
      <p className="note" style={{ marginBottom: 10 }}>
        Für eine neue Sammelbestellung kannst Du hier alle Bestellungen zurücksetzen. Vorher am besten die{' '}
        <a href="/admin/export" style={{ textDecoration: 'underline' }}>CSV exportieren</a>.
      </p>
      <button
        type="button"
        className="btn outline"
        style={{ color: '#b3261e', borderColor: '#b3261e' }}
        onClick={onDelete}
        disabled={busy}
      >
        {busy ? 'Wird gelöscht …' : 'Alle Bestellungen löschen'}
      </button>
      {error && <p className="error" style={{ marginTop: 8 }} role="alert">{error}</p>}
    </div>
  );
}
