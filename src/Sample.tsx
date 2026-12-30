import { money } from './statement';
import type { Label } from './types';

/** Made-up payments, shown before a visitor has made a statement of their own. */
const ROWS: { date: string; amount: string; note: string; label: Label; value: number }[] = [
  { date: '2026-11-28', amount: '+1,200 USDC', note: 'Website build', label: 'income', value: 1199.76 },
  { date: '2026-11-21', amount: '−300 USDC', note: 'To your own address', label: 'transfer', value: 299.94 },
  { date: '2026-11-14', amount: '+450 USDC', note: 'Docs bounty', label: 'income', value: 449.91 },
  { date: '2026-10-30', amount: '+820 USDC', note: 'Logo design', label: 'income', value: 819.84 },
  { date: '2026-10-21', amount: '−150 USDC', note: 'Exchanged for XLM', label: 'swap', value: 149.97 },
  { date: '2026-10-12', amount: '−95 USDC', note: 'Money sent', label: 'other', value: 94.98 },
  { date: '2026-09-29', amount: '+600 USDC', note: 'App testing', label: 'income', value: 599.88 },
];

const total = ROWS.filter((r) => r.label === 'income').reduce((sum, r) => sum + r.value, 0);

export function Sample() {
  return (
    <figure className="sample">
      <figcaption>Sample statement</figcaption>
      <p className="sample-total">
        <span>Total income</span>
        <strong>{money(total, 'usd')}</strong>
      </p>
      <ul>
        {ROWS.map((r) => (
          <li key={r.date}>
            <span>
              {r.amount}
              <small>
                {r.date}, {r.note}
              </small>
            </span>
            <span className="value">
              {r.label === 'income' ? <mark>{money(r.value, 'usd')}</mark> : money(r.value, 'usd')}
              <small>{r.label}</small>
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
