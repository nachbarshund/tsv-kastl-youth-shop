'use client';
import { useState } from 'react';

// Kompakter Header-Button im Admin: alle Bestellungen löschen (mit Rückfrage).
export default function DeleteAllOrders({ count, deleteKey }) {
  const [busy, setBusy] = useState(false);
  const empty = !count;

  async function onDelete() {
    const ok = window.confirm(
      `Wirklich alle ${count} Bestellungen löschen?\n\n` +
      'Das kann nicht rückgängig gemacht werden. Lade vorher die CSV herunter, wenn Du die Daten noch brauchst.'
    );
    if (!ok) return;
    setBusy(true);
    try {
      const res = await fetch('/api/admin/orders', { method: 'DELETE', headers: { 'x-delete-key': deleteKey } });
      if (!res.ok) throw new Error();
      window.location.reload();
    } catch (e) {
      window.alert('Löschen hat nicht geklappt. Bitte nochmal versuchen.');
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      className="bar-action danger"
      onClick={onDelete}
      disabled={busy || empty}
      aria-label="Alle Bestellungen löschen"
      title={empty ? 'Keine Bestellungen zum Löschen' : 'Alle Bestellungen löschen'}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
      </svg>
      <span>{busy ? 'Löscht …' : 'Löschen'}</span>
    </button>
  );
}
