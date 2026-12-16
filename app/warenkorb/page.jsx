'use client';
import { BackBar } from '../../components/TopBar';
import ProductImage from '../../components/ProductImage';
import { useCart } from '../../components/CartProvider';
import { getProduct, euro, cartName } from '../../lib/products';
import Icon from '../../components/Icon';
import Steps from '../../components/Steps';

export default function Warenkorb() {
  const { items, ready, setQty, remove } = useCart();
  const lines = items.map((i) => ({ ...i, product: getProduct(i.id) })).filter((l) => l.product);
  const total = lines.reduce((s, l) => s + (l.product.price ?? 0) * l.qty, 0);
  const hasPrices = lines.length > 0 && lines.every((l) => l.product.price != null);

  return (
    <>
      <BackBar title="Warenkorb" href="/" />
      {ready && lines.length === 0 ? (
        <div className="empty">
          <p>Dein Warenkorb ist leer.</p>
          <a href="/" className="btn"><Icon name="arrow-left" />Zum Katalog</a>
        </div>
      ) : (
        <>
          <Steps current={1} />
          <div className="cart-box">
            <div className="cart-head" aria-hidden="true">
              <span>Artikel</span>
              <span className="h-qty">Anzahl</span>
              <span className="h-price">Preis</span>
            </div>
            {lines.map((l) => (
              <div className="cart-line" key={l.id + l.size}>
                <div className="thumb"><ProductImage product={l.product} size={52} /></div>
                <div className="line-info">
                  <span className="t">{cartName(l.product)}</span>
                  <span className="sub">Größe {l.size}{l.qty > 1 && l.product.price != null ? ` · je ${euro(l.product.price)}` : ''}</span>
                </div>
                <div className="line-qty">
                  <div className="stepper small">
                    <button aria-label="Menge verringern" onClick={() => setQty(l.id, l.size, l.qty - 1)}>−</button>
                    <span>{l.qty}</span>
                    <button aria-label="Menge erhöhen" onClick={() => setQty(l.id, l.size, l.qty + 1)}>+</button>
                  </div>
                  <button className="link-btn" onClick={() => remove(l.id, l.size)}>Entfernen</button>
                </div>
                <span className="line-price">{l.product.price != null ? euro(l.product.price * l.qty) : 'XX,XX €'}</span>
              </div>
            ))}
            <div className="cart-sum">
              <span>Gesamtsumme</span>
              <span className="total">{hasPrices ? euro(total) : 'XX,XX €'}</span>
            </div>
          </div>
          <div className="cart-actions">
            <a href="/" className="btn outline"><Icon name="arrow-left" />Zum Shop</a>
            <a href="/bestellung" className="btn">Weiter<Icon name="arrow-right" /></a>
          </div>
        </>
      )}
    </>
  );
}
