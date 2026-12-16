import { redirect } from 'next/navigation';
import { isAdmin, deleteKeyOk } from '../../lib/auth';
import { listOrders, storageConfigured } from '../../lib/orders';
import { euro, getProduct } from '../../lib/products';
import { BackBar } from '../../components/TopBar';
import OrdersTable from '../../components/OrdersTable';
import DeleteAllOrders from '../../components/DeleteAllOrders';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin', robots: { index: false, follow: false } };

const fmt = (iso) => new Date(iso).toLocaleString('de-DE', { timeZone: 'Europe/Berlin', dateStyle: 'short', timeStyle: 'short' });

export default async function Admin({ searchParams }) {
  if (!(await isAdmin())) redirect('/login');
  // Löschen-Button nur mit geheimem Schlüssel in der URL: /admin?loeschen=<ADMIN_DELETE_KEY>
  const deleteKey = (await searchParams)?.loeschen;
  const canDelete = deleteKeyOk(deleteKey);

  let orders = [];
  let error = null;
  if (!storageConfigured()) error = 'Speicher nicht eingerichtet (Upstash Redis in Vercel verbinden).';
  else {
    try { orders = await listOrders(); } catch (e) { error = 'Bestellungen konnten nicht geladen werden.'; }
  }

  const sum = (o) => o.items.reduce((s, i) => s + (i.price ?? 0) * i.qty, 0);
  const total = orders.reduce((s, o) => s + sum(o), 0);
  const pieces = orders.reduce((s, o) => s + o.items.reduce((a, i) => a + i.qty, 0), 0);

  // Artikelnummer kommt aus dem Katalog (über die Produkt-ID), gilt damit auch für ältere Bestellungen
  const artNr = (i) => getProduct(i.id)?.artNr || null;

  const rows = orders.map((o) => ({
    id: o.id, name: o.name, email: o.email, phone: o.phone,
    items: o.items.map((i) => ({ ...i, artNr: artNr(i) })),
    date: fmt(o.createdAt), sum: sum(o), hasPrices: o.items.every((i) => i.price != null),
  }));

  // Sammelbestellung: je Artikel + Größe aufsummiert
  const agg = new Map();
  for (const o of orders) for (const i of o.items) {
    const k = i.name + '||' + i.size;
    agg.set(k, { name: i.name, size: i.size, artNr: artNr(i), qty: (agg.get(k)?.qty || 0) + i.qty });
  }
  const totals = [...agg.values()].sort((a, b) => a.name.localeCompare(b.name, 'de') || a.size.localeCompare(b.size, 'de', { numeric: true }));

  return (
    <>
      <BackBar
        title="Admin"
        href="/"
        actions={
          <>
            <a href="/admin/export" className="bar-action" aria-label="CSV exportieren" title="CSV exportieren">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
              </svg>
              <span>CSV</span>
            </a>
            {canDelete && <DeleteAllOrders count={error ? 0 : orders.length} deleteKey={deleteKey} />}
          </>
        }
      />
      {error && <p className="error" style={{ margin: '16px 20px 0' }} role="alert">{error}</p>}
      <div className="admin-stats">
        <div><strong>{orders.length}</strong><span>Bestellungen</span></div>
        <div><strong>{pieces}</strong><span>Teile</span></div>
        <div><strong>{euro(total)}</strong><span>Summe</span></div>
      </div>

      <h2 className="h2">Gesamt je Artikel und Größe</h2>
      <div className="summary">
        {totals.length === 0 && <span className="note">Noch keine Bestellungen.</span>}
        {totals.map((t) => (
          <div className="r" key={t.name + t.size}>
            <span>
              {t.name} · {t.size}
              {t.artNr && <span style={{ color: 'var(--muted)', fontSize: 13 }}> · Art.-Nr. {t.artNr}</span>}
            </span>
            <span style={{ fontWeight: 600 }}>{t.qty}×</span>
          </div>
        ))}
      </div>

      <h2 className="h2">Alle Bestellungen</h2>
      <OrdersTable orders={rows} />
      <div style={{ height: 24 }} />
    </>
  );
}
