import { jsPDF } from 'jspdf';
import { autoTable } from 'jspdf-autotable';
import {
  DISCLAIMER,
  explorerLink,
  incomeTotals,
  IS_TESTNET,
  money,
  PRICE_CREDIT,
  shortAddress,
  shortAmount,
  TESTNET_NOTICE,
} from './statement';
import type { Statement } from './types';

export function toPdf(statement: Statement): jsPDF {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const left = 40;
  const width = doc.internal.pageSize.getWidth() - 2 * left;
  let y = 44;

  const write = (text: string, size = 10, gap = 5) => {
    doc.setFontSize(size);
    const lines = doc.splitTextToSize(text, width) as string[];
    doc.text(lines, left, y);
    y += lines.length * size * 1.15 + gap;
  };
  if (IS_TESTNET) {
    write(TESTNET_NOTICE, 11, 8);
  }

  const income = incomeTotals(statement.entries);
  write('Income statement', 18, 8);
  write(`Stellar address: ${statement.address}`);
  write(`Period: ${statement.from} to ${statement.to} (UTC)`);
  write(`Generated: ${statement.generatedAt.slice(0, 10)}`);
  write(`Total income: ${money(income.total, statement.currency)}`, 13);
  if (income.withoutPrice) {
    write(`${income.withoutPrice} income row(s) have no price and are not in the total.`);
  }
  for (const warning of statement.warnings) write(`WARNING: ${warning}`);
  write(DISCLAIMER, 9);
  write(`${PRICE_CREDIT}. Values use the daily price on the day of each payment.`, 9);

  const links = statement.entries.map(explorerLink);
  autoTable(doc, {
    startY: y + 4,
    margin: { left, right: left },
    head: [['Date (UTC)', 'In/out', 'Amount', 'Asset', 'Value', 'Label', 'From/to', 'Note', 'Transaction']],
    body: statement.entries.map((e) => [
      e.date.slice(0, 10),
      e.direction,
      shortAmount(e.amount),
      e.asset.code,
      money(e.value, statement.currency),
      e.label,
      shortAddress(e.counterparty),
      e.receipt ? `Payer confirmed: ${e.receipt.reason}` : (e.memo ?? ''),
      e.txHash ? e.txHash.slice(0, 10) : 'view',
    ]),
    styles: { fontSize: 8, cellPadding: 3 },
    headStyles: { fillColor: [30, 41, 59] },
    columnStyles: { 7: { cellWidth: 130 }, 8: { textColor: [29, 78, 216] } },
    didDrawCell: (data) => {
      if (data.section === 'body' && data.column.index === 8) {
        const { x, y: top, width: w, height } = data.cell;
        doc.link(x, top, w, height, { url: links[data.row.index]! });
      }
    },
  });
  return doc;
}
