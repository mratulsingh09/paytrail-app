/** The API's response. Mirrors src/core/types.ts in paytrail-backend. */
export const LABELS = ['income', 'transfer', 'swap', 'fee', 'other'] as const;
export type Label = (typeof LABELS)[number];

export const CURRENCIES = ['usd', 'gbp', 'cad'] as const;
export type Currency = (typeof CURRENCIES)[number];

export interface Entry {
  id: string;
  date: string;
  operationId: string;
  /** Empty when an offer was filled by someone else's transaction. */
  txHash: string;
  direction: 'in' | 'out';
  asset: { code: string; issuer: string | null };
  amount: string;
  counterparty: string | null;
  memo: string | null;
  receipt: { reason: string; from: string; to: string } | null;
  label: Label;
  labelReason: string;
  price: number | null;
  value: number | null;
}

export interface Statement {
  address: string;
  currency: Currency;
  from: string;
  to: string;
  generatedAt: string;
  entries: Entry[];
  warnings: string[];
}
