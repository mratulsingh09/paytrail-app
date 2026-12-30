import { DISCLAIMER, explorerLink, incomeTotals, IS_TESTNET, NO_PRICE, PRICE_CREDIT, TESTNET_NOTICE } from './statement';
import type { Statement } from './types';

/**
 * Memos and receipt reasons are written by whoever sent the payment. A spreadsheet
 * runs a cell that starts with = + - @ as a formula, so those get a leading quote.
 */
export function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export function toCsv(statement: Statement): string {
  const currency = statement.currency.toUpperCase();
  const rows: string[][] = statement.warnings.map((warning) => ['WARNING', warning]);
  if (IS_TESTNET) {
    rows.unshift(['NOTICE', TESTNET_NOTICE]);
  }
  rows.push([
    'Date (UTC)',
    'Direction',
    'Amount',
    'Asset',
    'Asset issuer',
    `Price (${currency})`,
    `Value (${currency})`,
    'Label',
    'Counterparty',
    'Memo',
    'Reason confirmed by payer',
    'Transaction link',
  ]);
  for (const e of statement.entries) {
    rows.push([
      e.date.replace('T', ' ').replace('Z', ''),
      e.direction,
      e.amount,
      e.asset.code,
      e.asset.issuer ?? '',
      e.price === null ? NO_PRICE : String(e.price),
      e.value === null ? NO_PRICE : e.value.toFixed(7),
      e.label,
      e.counterparty ?? '',
      e.memo ?? '',
      e.receipt?.reason ?? '',
      explorerLink(e),
    ]);
  }
  const income = incomeTotals(statement.entries);
  rows.push(
    [],
    ['Address', statement.address],
    ['Period', `${statement.from} to ${statement.to} (UTC)`],
    [`Total income (${currency})`, income.total.toFixed(2)],
    ['Income rows without a price', String(income.withoutPrice)],
    ['Note', DISCLAIMER],
    ['Credit', PRICE_CREDIT],
  );
  return rows.map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
