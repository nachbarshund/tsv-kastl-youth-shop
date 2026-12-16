'use client';
import { BackBar } from '../../components/TopBar';
import ProductImage from '../../components/ProductImage';
import { useCart } from '../../components/CartProvider';
import { getProduct, euro, cartName } from '../../lib/products';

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
          <a href="/" className="btn">Zum Katalog</a>
        </div>
      ) : (
        <>
          <div className="lines">
            {lines.map((l) => (
              <div className="line cart-line" key={l.id + l.size}>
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
          </div>
          <div className="cart-total">
            <div className="row">
              <span className="total-label">Summe</span>
              <span className="total">{hasPrices ? euro(total) : 'XX,XX €'}</span>
            </div>
            <a href="/bestellung" className="btn">Zur Bestellung</a>
          </div>
        </>
      )}
    </>
  );
}
