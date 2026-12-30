import type { Entry, Label, Statement } from './types';

export const DISCLAIMER = 'This is a record of payments on the Stellar network. It is not tax advice.';
export const PRICE_CREDIT = 'Price data by CoinGecko (https://www.coingecko.com/en/api)';
export const NO_PRICE = 'no price found';

const NETWORK = import.meta.env?.VITE_NETWORK === 'testnet' ? 'testnet' : 'public';
export const IS_TESTNET = NETWORK === 'testnet';
export const TESTNET_NOTICE = 'Testnet — this statement is from the Stellar test network, not real payments.';

export function explorerLink(entry: Entry): string {
  const base = `https://stellar.expert/explorer/${NETWORK}`;
  return entry.txHash ? `${base}/tx/${entry.txHash}` : `${base}/op/${entry.operationId}`;
}

/** Applies the labels the user chose over the suggested ones. */
export function withLabels(statement: Statement, changes: ReadonlyMap<string, Label>): Statement {
  return {
    ...statement,
    entries: statement.entries.map((entry) => {
      const label = changes.get(entry.id);
      if (!label || label === entry.label) return entry;
      return { ...entry, label, labelReason: 'Changed by you' };
    }),
  };
}

export function incomeTotals(entries: Entry[]): { total: number; withoutPrice: number } {
  const income = entries.filter((e) => e.label === 'income');
  return {
    total: income.reduce((sum, e) => sum + (e.value ?? 0), 0),
    withoutPrice: income.filter((e) => e.value === null).length,
  };
}

export function money(value: number | null, currency: string): string {
  if (value === null) return NO_PRICE;
  const digits = value !== 0 && Math.abs(value) < 0.01 ? 6 : 2;
  return new Intl.NumberFormat('en', {
    style: 'currency',
    currency: currency.toUpperCase(),
    currencyDisplay: 'code',
    minimumFractionDigits: 2,
    maximumFractionDigits: digits,
  }).format(value);
}

/** Trims the trailing zeros of a 7-decimal Stellar amount. */
export function shortAmount(amount: string): string {
  return amount.replace(/\.?0+$/, '') || '0';
}

export function shortAddress(address: string | null): string {
  return address ? `${address.slice(0, 4)}…${address.slice(-4)}` : '';
}
