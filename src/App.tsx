import { useEffect, useRef, useState, type FormEvent } from 'react';
import { toCsv } from './csv';
import { Sample } from './Sample';
import {
  DISCLAIMER,
  explorerLink,
  incomeTotals,
  money,
  shortAddress,
  shortAmount,
  withLabels,
} from './statement';
import { CURRENCIES, LABELS, type Label, type Statement } from './types';

const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:8787').replace(/\/$/, '');

const day = (date: Date) => date.toISOString().slice(0, 10);
const today = new Date();
const earliest = day(new Date(today.getTime() - 364 * 24 * 60 * 60 * 1000));

const LABEL_MEANINGS: Record<Label, string> = {
  income: 'Money someone else paid you. Only this counts towards your total.',
  transfer: 'Moves between addresses you told us are yours.',
  swap: 'One asset exchanged for another.',
  fee: 'What the Stellar network charged you.',
  other: 'Money you sent, likely spam, and tokens we have no price for.',
};

function save(name: string, blob: Blob) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}

export function App() {
  const [address, setAddress] = useState('');
  const [own, setOwn] = useState('');
  const [currency, setCurrency] = useState<string>('usd');
  const [from, setFrom] = useState(earliest);
  const [to, setTo] = useState(day(today));
  const [result, setResult] = useState<Statement | null>(null);
  const [changes, setChanges] = useState<ReadonlyMap<string, Label>>(new Map());
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);
  const [filter, setFilter] = useState<Label | 'all'>('all');
  const statementRef = useRef<HTMLElement>(null);

  // A free host puts the API to sleep when idle, so start waking it as the page opens.
  useEffect(() => {
    fetch(`${API_URL}/health`).catch(() => {});
  }, []);

  useEffect(() => {
    if (result) statementRef.current?.scrollIntoView();
  }, [result]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    // A secret key must never leave the browser.
    if ([address, ...own.split(/[\s,]+/)].some((a) => a.trim().toUpperCase().startsWith('S'))) {
      setError(
        'That looks like a secret key. Never share it. Use the public address, which starts with G.',
      );
      return;
    }
    setBusy(true);
    setResult(null);
    setChanges(new Map());
    setFilter('all');
    const slowTimer = setTimeout(() => setSlow(true), 8000);
    try {
      const response = await fetch(`${API_URL}/statement`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          address: address.trim(),
          currency,
          from,
          to,
          ownAddresses: own.split(/[\s,]+/).filter(Boolean),
        }),
      });
      // A host that is still waking the API can answer with a page that is not JSON.
      const body = await response.json().catch(() => null);
      if (!response.ok || !body) {
        throw new Error(body?.error ?? 'The server is not ready. Try again in a minute.');
      }
      setResult(body as Statement);
    } catch (caught) {
      setError(
        caught instanceof TypeError
          ? 'Could not reach the Paytrail API.'
          : (caught as Error).message || 'Something went wrong.',
      );
    } finally {
      clearTimeout(slowTimer);
      setSlow(false);
      setBusy(false);
    }
  }

  const statement = result && withLabels(result, changes);
  const rows = statement?.entries.filter((e) => filter === 'all' || e.label === filter) ?? [];
  const income = statement && incomeTotals(statement.entries);
  const fileName = statement ? `paytrail-${statement.from}-to-${statement.to}` : '';

  const countOf = (label: Label) => statement?.entries.filter((e) => e.label === label).length ?? 0;

  return (
    <>
      <div className={statement ? 'hero compact' : 'hero'}>
        <header className="wrap">
          <span className="brand">
            <svg viewBox="0 0 14 22" width="16" height="25" aria-hidden="true">
              <path d="M0 0h14v22l-3.5-2.4L7 22l-3.5-2.4L0 22z" fill="#fff" />
              <path d="M3 5h8v2H3z" fill="#2434c4" />
              <path d="M2 10h10v5H2z" fill="#ffe14a" />
            </svg>
            Paytrail
          </span>
          <a href="https://github.com/paytrail-income" target="_blank" rel="noreferrer">
            Source code
          </a>
        </header>

        <div className="wrap split">
          <div>
            <h1>Show what you earned on Stellar</h1>
            <p className="lead">
              Get an income statement from your public address, with each payment valued on the day
              it arrived. No login, and never a secret key.
            </p>

            <form onSubmit={submit}>
              <label className="wide">
                Public address
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="G…"
                  required
                  spellCheck={false}
                  autoComplete="off"
                />
              </label>
              <label>
                From
                <input type="date" value={from} min={earliest} max={to} onChange={(e) => setFrom(e.target.value)} required />
              </label>
              <label>
                To
                <input type="date" value={to} min={from} max={day(today)} onChange={(e) => setTo(e.target.value)} required />
              </label>
              <label>
                Currency
                <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c.toUpperCase()}
                    </option>
                  ))}
                </select>
              </label>
              <label className="wide">
                Your other addresses (optional)
                <input
                  value={own}
                  onChange={(e) => setOwn(e.target.value)}
                  placeholder="G…, G…"
                  spellCheck={false}
                  autoComplete="off"
                  aria-describedby="own-hint"
                />
                <small id="own-hint">Money you move between them is not counted as income.</small>
              </label>
              <button className="primary" disabled={busy}>
                {busy ? 'Reading your payments…' : 'Make statement'}
              </button>
            </form>

            {slow && (
              <p role="status">
                Still working. A server that has been idle can take about a minute to wake up.
              </p>
            )}

            {error && (
              <p className="warning" role="alert">
                {error}
              </p>
            )}
          </div>

          {!statement && <Sample />}
        </div>
      </div>

      <main className="wrap">
        {statement && income ? (
          <section className="statement" ref={statementRef}>
            {statement.warnings.map((warning) => (
              <p className="warning" role="alert" key={warning}>
                {warning}
              </p>
            ))}

            <div className="summary">
              <div>
                <h2>Total income</h2>
                <strong>
                  <mark>{money(income.total, statement.currency)}</mark>
                </strong>
                <p>
                  {statement.from} to {statement.to} (UTC), for{' '}
                  <span className="nowrap" title={statement.address}>{shortAddress(statement.address)}</span>
                </p>
                {income.withoutPrice > 0 && (
                  <p>{income.withoutPrice} income row(s) have no price and are not counted.</p>
                )}
              </div>
              <div className="actions">
                <button
                  type="button"
                  className="primary"
                  onClick={async () => (await import('./pdf')).toPdf(statement).save(`${fileName}.pdf`)}
                >
                  Download PDF
                </button>
                <button
                  type="button"
                  onClick={() => save(`${fileName}.csv`, new Blob([toCsv(statement)], { type: 'text/csv' }))}
                >
                  Download CSV
                </button>
              </div>
            </div>

            <div className="filters" role="group" aria-label="Show payments labelled">
              <button type="button" aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>
                all <span>{statement.entries.length}</span>
              </button>
              {LABELS.filter((l) => countOf(l) > 0 || l === filter).map((l) => (
                <button key={l} type="button" aria-pressed={filter === l} onClick={() => setFilter(l)}>
                  {l} <span>{countOf(l)}</span>
                </button>
              ))}
            </div>

            {rows.length === 0 ? (
              <p>No payments to show for this choice.</p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Date (UTC)</th>
                    <th className="number">Amount</th>
                    <th className="number">Value on the day</th>
                    <th>Label</th>
                    <th>From / to</th>
                    <th>Proof</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((e) => (
                    <tr key={e.id}>
                      <td className="date">{e.date.slice(0, 10)}</td>
                      <td className="number amount">
                        {e.direction === 'in' ? '+' : '−'}
                        {shortAmount(e.amount)}{' '}
                        <abbr title={e.asset.issuer ? `Issued by ${e.asset.issuer}` : 'Stellar lumens'}>
                          {e.asset.code}
                        </abbr>
                      </td>
                      <td className="number value">
                        {e.label === 'income' && e.value !== null ? (
                          <mark>{money(e.value, statement.currency)}</mark>
                        ) : (
                          money(e.value, statement.currency)
                        )}
                      </td>
                      <td className="label">
                        <select
                          aria-label={`Label for ${e.date.slice(0, 10)} ${e.asset.code}`}
                          value={e.label}
                          onChange={(event) =>
                            setChanges(new Map(changes).set(e.id, event.target.value as Label))
                          }
                        >
                          {LABELS.map((l) => (
                            <option key={l}>{l}</option>
                          ))}
                        </select>
                        <small>{e.labelReason}</small>
                      </td>
                      <td className="party">
                        <span title={e.counterparty ?? undefined}>{shortAddress(e.counterparty)}</span>
                        {e.receipt ? (
                          <small className="receipt">Payer confirmed: {e.receipt.reason}</small>
                        ) : (
                          e.memo && <small>{e.memo}</small>
                        )}
                      </td>
                      <td className="proof">
                        <a href={explorerLink(e)} target="_blank" rel="noreferrer">
                          View
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        ) : (
          <section className="about">
            <div>
              <h2>Only income is counted</h2>
              <p>
                Every payment gets a label, and you can change any of them. The total and your
                downloads follow your changes.
              </p>
              <p>
                Each row links to its transaction on the Stellar network, so whoever reads your
                statement can check it.
              </p>
            </div>
            <dl>
              {LABELS.map((l) => (
                <div key={l}>
                  <dt>{l === 'income' ? <mark>{l}</mark> : l}</dt>
                  <dd>{LABEL_MEANINGS[l]}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </main>

      <footer className="wrap">
        <p>{DISCLAIMER}</p>
        <p>
          Your statement is built when you ask and is not stored. Price data by{' '}
          <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">
            CoinGecko
          </a>
          .
        </p>
      </footer>
    </>
  );
}
