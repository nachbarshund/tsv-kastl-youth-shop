import { redirect } from 'next/navigation';

export const metadata = { title: 'Login' };

export default async function LoginPage({ searchParams }) {
  const sp = await searchParams;
  const error = sp?.error;
  // Link aus dem Flyer/QR-Code: /login?code=... meldet direkt an
  if (sp?.code) redirect('/api/login?code=' + encodeURIComponent(String(sp.code)));
  return (
    <main className="center login-page">
      <div className="logo-disc">
        <img src="/logo.png" alt="TSV Kastl Wappen" />
      </div>
      <span className="login-kicker">TSV Kastl · Jugend</span>
      <div>
        <h1>Jugend<span>shop</span></h1>
        <p className="sub" style={{ marginTop: 10 }}>
          Sammelbestellung für Vereinskleidung der Jugend. Das Passwort bekommst Du von Deinem Trainer.
        </p>
      </div>
      <form className="login-form" method="POST" action="/api/login">
        <label htmlFor="pw">Passwort</label>
        <input id="pw" name="password" type="password" className="pw" placeholder="Passwort eingeben" autoComplete="current-password" required />
        {!process.env.SHOP_PASSWORD && (
          <p className="error" role="alert">Der Shop ist noch nicht eingerichtet (SHOP_PASSWORD fehlt).</p>
        )}
        {error && <p className="error" role="alert">Das Passwort stimmt nicht. Versuch es noch einmal.</p>}
        <button type="submit" className="btn">Zum Shop</button>
      </form>
      <p className="note">Servus - Nur für Eltern und Trainer der TSV Kastl Jugend</p>
    </main>
  );
}
