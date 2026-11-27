import { escapeCsvCell } from '../shared/validationSchemas';
import type { ReclassResultItem } from '../shared/contracts';
import type { TransitionRateRow } from '../types/ui';

export function formatCnpj(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 14);
  if (d.length <= 2) return d;
  if (d.length <= 5) return `${d.slice(0, 2)}.${d.slice(2)}`;
  if (d.length <= 8) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5)}`;
  if (d.length <= 12) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8)}`;
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
}

export function formatBpsAsPct(bps: number): string {
  return `${(bps / 100).toFixed(2).replace('.', ',')}%`;
}

export function parseMoneyToCents(input: string): number {
  const cleaned = input.replace(/[^\d.,]/g, '');
  if (!cleaned) return 0;
  const normalized = cleaned.includes(',')
    ? cleaned.replace(/\./g, '').replace(',', '.')
    : cleaned;
  const parsed = Number.parseFloat(normalized);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.round(parsed * 100);
}

export function centsToInputString(cents: number): string {
  return (cents / 100).toFixed(2).replace('.', ',');
}

export function downloadTextFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function exportReclassCsv(items: ReclassResultItem[], filename: string): void {
  const header = [
    'SKU', 'Descricao', 'Tipo', 'CodigoFiscal', 'FaturamentoMensalBRL',
    'CST', 'cClassTrib', 'Anexo', 'RedCBS_%', 'RedIBS_%',
    'ImpostoCheioAnualBRL', 'ImpostoReclassAnualBRL', 'EconomiaAnualBRL', 'FundamentacaoLegal'
  ].map(escapeCsvCell).join(';');

  const rows = items.map((it) => [
    it.sku, it.descricao, it.tipoItem, it.codigoFiscal,
    (it.faturamentoMensalCents / 100).toFixed(2),
    it.cstRecomendado, it.cClassTrib, it.anexoNumero ?? 'Padrao',
    (it.percRedCbsBps / 100).toFixed(2), (it.percRedIbsBps / 100).toFixed(2),
    (it.impostoCheioAnualCents / 100).toFixed(2),
    (it.impostoReclassificadoAnualCents / 100).toFixed(2),
    (it.economiaAnualCents / 100).toFixed(2),
    it.fundamentacaoLegal
  ].map(escapeCsvCell).join(';'));

  downloadTextFile(filename, `${header}\n${rows.join('\n')}`, 'text/csv;charset=utf-8;');
}

export const TRANSITION_SCHEDULE_DEFAULT: TransitionRateRow[] = [
  { ano: 2026, cbsPct: 0.90, ibsUfPct: 0.10, ibsMunPct: 0.00, totalIvaPct: 1.00, nota: 'Aliquota teste compensavel (LC 214/2025)' },
  { ano: 2027, cbsPct: 8.80, ibsUfPct: 0.05, ibsMunPct: 0.05, totalIvaPct: 8.90, nota: 'Extincao de PIS/Cofins, entrada da CBS cheia' },
  { ano: 2029, cbsPct: 8.80, ibsUfPct: 1.60, ibsMunPct: 0.27, totalIvaPct: 10.67, nota: 'Reducao de 10% do ICMS e ISS' },
  { ano: 2030, cbsPct: 8.80, ibsUfPct: 3.20, ibsMunPct: 0.54, totalIvaPct: 12.54, nota: 'Reducao de 20% do ICMS e ISS' },
  { ano: 2031, cbsPct: 8.80, ibsUfPct: 4.80, ibsMunPct: 0.81, totalIvaPct: 14.41, nota: 'Reducao de 30% do ICMS e ISS' },
  { ano: 2032, cbsPct: 8.80, ibsUfPct: 6.40, ibsMunPct: 1.08, totalIvaPct: 16.28, nota: 'Reducao de 40% do ICMS e ISS' },
  { ano: 2033, cbsPct: 8.80, ibsUfPct: 14.70, ibsMunPct: 3.00, totalIvaPct: 26.50, nota: 'Vigencia plena IBS + CBS e extincao ICMS/ISS' }
];
