'use client';
import { useEffect, useRef, useState } from 'react';
import { BackBar } from '../../components/TopBar';
import { useCart } from '../../components/CartProvider';
import { getProduct, euro, cartName } from '../../lib/products';
import { saveLocalOrder } from '../../lib/localOrders';
import Icon from '../../components/Icon';
import Steps from '../../components/Steps';

// Eingegebene Daten bleiben im Tab erhalten, auch wenn man zum Warenkorb zurückspringt.
const DATA_KEY = 'jugendshop-checkout';
const EMPTY = { name: '', email: '', phone: '' };

export default function Bestellung() {
  const formRef = useRef(null);
  const [step, setStep] = useState(2);
  const [data, setData] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const { items, ready } = useCart();
  const lines = items.map((i) => ({ ...i, product: getProduct(i.id) })).filter((l) => l.product);
  const total = lines.reduce((s, l) => s + (l.product.price ?? 0) * l.qty, 0);
  const hasPrices = lines.length > 0 && lines.every((l) => l.product.price != null);

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(DATA_KEY) || 'null');
      if (saved) setData({ ...EMPTY, ...saved });
    } catch (e) {}
  }, []);

  function update(field, value) {
    setData((d) => {
      const next = { ...d, [field]: value };
      try { sessionStorage.setItem(DATA_KEY, JSON.stringify(next)); } catch (e) {}
      return next;
    });
  }

  function go(n) {
    setError('');
    setStep(n);
    window.scrollTo({ top: 0 });
  }

  function toReview(e) {
    e.preventDefault();
    if (!formRef.current?.reportValidity()) return;
    go(3);
  }

  async function submit() {
    if (busy) return;
    const payload = {
      name: data.name.trim(),
      email: data.email.trim(),
      phone: data.phone.trim(),
      items: lines.map((l) => ({ id: l.id, size: l.size, qty: l.qty })),
    };
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('failed');
      const { order } = await res.json();
      try {
        localStorage.setItem('jugendshop-last-order', JSON.stringify(order));
        sessionStorage.removeItem(DATA_KEY);
      } catch (err) {}
      saveLocalOrder(order);
      // Warenkorb wird erst auf der Danke-Seite geleert, damit hier kein „leer"-Zustand aufblitzt
      setDone(true);
      // Volles Neuladen statt Client-Router: der blieb live an dieser Stelle hängen.
      window.location.assign('/danke');
    } catch (err) {
      setBusy(false);
      setError('Die Bestellung konnte nicht gespeichert werden. Bitte versuch es gleich noch einmal. Dein Warenkorb bleibt erhalten.');
    }
  }

  if (done) {
    return (
      <>
        <BackBar title="Bestellung" href="/" />
        <div className="empty" role="status"><span className="spinner" aria-hidden="true" /><p>Bestellung wird abgeschlossen …</p></div>
      </>
    );
  }

  if (ready && lines.length === 0) {
    return (
      <>
        <BackBar title="Bestellung" href="/warenkorb" />
        <div className="empty">
          <p>Dein Warenkorb ist leer.</p>
          <a href="/" className="btn"><Icon name="arrow-left" />Zum Katalog</a>
        </div>
      </>
    );
  }

  if (step === 3) {
    return (
      <>
        <BackBar title="Abschließen" href="/warenkorb" />
        <Steps current={3} onGo={go} />

        <div className="review-grid">
          <section className="checkout-card">
            <div className="review-head">
              <h2>Artikel</h2>
              <a className="edit-link" href="/warenkorb">Bearbeiten</a>
            </div>
            <div className="review-rows">
              {lines.map((l) => (
                <div className="r" key={l.id + l.size}>
                  <span>{l.qty}× {cartName(l.product)} · {l.size}</span>
                  <span>{l.product.price != null ? euro(l.product.price * l.qty) : 'XX,XX €'}</span>
                </div>
              ))}
              <div className="r sum">
                <span style={{ fontWeight: 600 }}>Gesamtsumme</span>
                <span className="total">{hasPrices ? euro(total) : 'XX,XX €'}</span>
              </div>
            </div>
          </section>

          <section className="checkout-card">
            <div className="review-head">
              <h2>Deine Daten</h2>
              <button type="button" className="edit-link" onClick={() => go(2)}>Bearbeiten</button>
            </div>
            <dl className="review-data">
              <dt>Name</dt><dd>{data.name}</dd>
              <dt>E-Mail</dt><dd>{data.email}</dd>
              <dt>Telefon</dt><dd>{data.phone}</dd>
            </dl>
          </section>
        </div>

        <p className="pay-note"><Icon name="info" />Bezahlt wird nicht im Shop, sondern später bei der Jugendleitung.</p>
        {error && <p className="error" role="alert" style={{ margin: '10px 16px 0' }}>{error}</p>}
        <div className="cart-actions">
          <button type="button" className="btn outline" onClick={() => go(2)}><Icon name="arrow-left" />Zurück</button>
          <button type="button" className="btn" onClick={submit} disabled={busy}>
            {busy ? <><span className="spinner small" aria-hidden="true" />Wird gesendet …</> : <>Jetzt bestellen<Icon name="send" /></>}
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <BackBar title="Deine Daten" href="/warenkorb" />
      <Steps current={2} onGo={go} />
      <form ref={formRef} onSubmit={toReview} noValidate={false}>
        <section className="checkout-card">
          <div className="card-head">
            <h2>Wer bestellt?</h2>
            <p>Wir brauchen deine Daten nur für Rückfragen zur Bestellung. Alle Felder sind Pflicht.</p>
          </div>
          <div className="field">
            <label htmlFor="name">Vor- und Nachname</label>
            <input id="name" name="name" type="text" required placeholder="Max Mustermann" autoComplete="name" value={data.name} onChange={(e) => update('name', e.target.value)} />
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="email">E-Mail-Adresse</label>
              <input id="email" name="email" type="email" required placeholder="name@beispiel.de" autoComplete="email" value={data.email} onChange={(e) => update('email', e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="phone">Telefonnummer</label>
              <input id="phone" name="phone" type="tel" required placeholder="0170 1234567" autoComplete="tel" value={data.phone} onChange={(e) => update('phone', e.target.value)} />
            </div>
          </div>
        </section>
        <div className="cart-actions">
          <a href="/warenkorb" className="btn outline"><Icon name="arrow-left" />Zurück</a>
          <button type="submit" className="btn">Weiter<Icon name="arrow-right" /></button>
        </div>
      </form>
    </>
  );
}
