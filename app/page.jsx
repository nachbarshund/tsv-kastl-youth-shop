import Gate from '../components/Gate';
import { ShopBar } from '../components/TopBar';
import { isAdmin } from '../lib/auth';
import Catalog from '../components/Catalog';
import { PRODUCTS, GROUPS, DEADLINE } from '../lib/products';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Vereinskleidung · Jugendshop TSV Kastl' };

export default async function Katalog() {
  const admin = await isAdmin();
  return (
    <Gate>
      <ShopBar admin={admin} />
      <section className="hero-card">
        <span className="hero-label">Vereinskleidung · Sammelbestellung</span>
        <h1 className="hero-title">
          Bestellen bis
          <span className="hero-date">{DEADLINE || 'Frist folgt'}</span>
        </h1>
        <span className="hero-text">Wähle Größe und Artikel. Bestellt wird gesammelt, bezahlt wird später bei der Jugendleitung.</span>
        <div className="hero-logo">
          <img src="/logo.png" alt="" width="36" height="36" />
          <div>
            <strong>Alle Artikel sind bereits mit Vereinslogo</strong>
            <span>Du musst nichts extra bestellen, die Beflockung ist im Preis enthalten.</span>
          </div>
        </div>
        <span className="tilt hero-tilt" aria-hidden="true">Kinder · Eltern · Trainer</span>
      </section>
      <Catalog products={PRODUCTS} groups={GROUPS} />
    </Gate>
  );
}
