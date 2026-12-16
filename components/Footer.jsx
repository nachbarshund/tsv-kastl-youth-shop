import pkg from '../package.json';

export default function Footer() {
  return (
    <footer className="site-footer">
      <a href="/impressum">Impressum</a>
      <span>Version {pkg.version}</span>
    </footer>
  );
}
