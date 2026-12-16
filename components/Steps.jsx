// Schritt-Navigation im Bestellprozess: Warenkorb → Deine Daten → Abschließen.
// Erledigte Schritte sind anklickbar (onGo(step) oder Link auf den Warenkorb).
const STEPS = ['Warenkorb', 'Deine Daten', 'Abschließen'];

export default function Steps({ current, onGo }) {
  return (
    <nav className="steps" aria-label="Bestellschritte">
      <ol>
        {STEPS.map((label, i) => {
          const n = i + 1;
          const state = n < current ? 'done' : n === current ? 'now' : 'next';
          const inner = (
            <>
              <span className="step-no">{state === 'done' ? '✓' : n}</span>
              <span className="step-label">{label}</span>
            </>
          );
          let el = <span className="step-inner">{inner}</span>;
          if (state === 'done') {
            el = n === 1
              ? <a className="step-inner" href="/warenkorb">{inner}</a>
              : <button type="button" className="step-inner" onClick={() => onGo?.(n)}>{inner}</button>;
          }
          return (
            <li key={label} className={`step ${state}`} aria-current={state === 'now' ? 'step' : undefined}>
              {el}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
