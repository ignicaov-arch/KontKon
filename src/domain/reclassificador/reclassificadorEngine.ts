import type {
  NomenclatureMatch,
  ReclassInputItem,
  ReclassResultItem,
  ReclassSummary,
  TaxClassRule
} from '../../shared/contracts';
import {
  applyBpsHalfEven,
  getTransitionRatesBps,
  roundHalfEvenBps
} from '../math/arredondamentoRtc';

export type RulesByCodeMap = Map<string, { cltr: TaxClassRule; matches: NomenclatureMatch[] }>;

function findBestClassificationRule(
  codigoFiscal: string,
  rulesByCode: RulesByCodeMap,
  defaultRule: TaxClassRule
): { rule: TaxClassRule; alertaExcecao: boolean } {
  const cleanCode = codigoFiscal.replace(/\D/g, '');
  const candidates: Array<{ len: number; cltr: TaxClassRule; isExcecao: boolean }> = [];

  for (let len = cleanCode.length; len >= 2; len -= 1) {
    const direct = rulesByCode.get(cleanCode.slice(0, len));
    if (direct) {
      const exc = direct.matches.some((m) => cleanCode.startsWith(m.code) && m.isExcecao);
      candidates.push({ len, cltr: direct.cltr, isExcecao: exc });
    }
  }
  for (const entry of rulesByCode.values()) {
    for (const match of entry.matches) {
      const mDigits = match.code.replace(/\D/g, '');
      if (mDigits.length > 0 && cleanCode.startsWith(mDigits)) {
        candidates.push({ len: mDigits.length, cltr: entry.cltr, isExcecao: match.isExcecao });
      }
    }
  }
  if (candidates.length === 0) return { rule: defaultRule, alertaExcecao: false };

  const maxLen = Math.max(...candidates.map((c) => c.len));
  const best = candidates.filter((c) => c.len === maxLen);
  const nonException = best.find((c) => !c.isExcecao);
  const chosen = nonException ?? best[0];
  const alertaExcecao =
    new Set(best.map((c) => c.cltr.cltrCd)).size > 1 || best.some((c) => c.isExcecao);
  return { rule: chosen.cltr, alertaExcecao };
}

function calcAnnualCents(faturamentoMensalCents: number, b1: number, b2: number, b3: number): number {
  const sumMes =
    applyBpsHalfEven(faturamentoMensalCents, b1) +
    applyBpsHalfEven(faturamentoMensalCents, b2) +
    applyBpsHalfEven(faturamentoMensalCents, b3);
  return sumMes * 12;
}

/**
 * Classifica itens fiscais (NCM/NBS) usando longest-prefix e calcula economia anual LC 214.
 */
export function classifyItemsWithRules(input: {
  yearRef: number;
  items: ReclassInputItem[];
  rulesByCode: RulesByCodeMap;
  defaultRule: TaxClassRule;
}): ReclassSummary {
  const rates = getTransitionRatesBps(input.yearRef);
  let reducedItems = 0;
  let exceptionAlertCount = 0;
  let totalCheio = 0;
  let totalReclassificado = 0;

  const items: ReclassResultItem[] = input.items.map((item) => {
    const { rule, alertaExcecao } = findBestClassificationRule(
      item.codigoFiscal,
      input.rulesByCode,
      input.defaultRule
    );
    const cheio = calcAnnualCents(
      item.faturamentoMensalCents,
      rates.cbsBps,
      rates.ibsUfBps,
      rates.ibsMunBps
    );
    const effCbs = roundHalfEvenBps(BigInt(rates.cbsBps) * BigInt(10_000 - rule.percRedCbsBps), 10_000n);
    const effUf = roundHalfEvenBps(BigInt(rates.ibsUfBps) * BigInt(10_000 - rule.percRedIbsUfBps), 10_000n);
    const effMun = roundHalfEvenBps(BigInt(rates.ibsMunBps) * BigInt(10_000 - rule.percRedIbsMunBps), 10_000n);
    const reclass = calcAnnualCents(item.faturamentoMensalCents, effCbs, effUf, effMun);
    const economia = Math.max(0, cheio - reclass);

    if (rule.percRedCbsBps > 0 || rule.percRedIbsUfBps > 0 || rule.percRedIbsMunBps > 0) {
      reducedItems += 1;
    }
    if (alertaExcecao) exceptionAlertCount += 1;
    totalCheio += cheio;
    totalReclassificado += reclass;

    return {
      sku: item.sku,
      descricao: item.descricao,
      tipoItem: item.tipoItem,
      codigoFiscal: item.codigoFiscal.replace(/\D/g, ''),
      faturamentoMensalCents: item.faturamentoMensalCents,
      cstRecomendado: rule.sitrCd,
      cClassTrib: rule.cltrCd,
      regraDescricao: rule.cltrDescricao,
      anexoNumero: rule.anexoNumero,
      alertaExcecao,
      percRedCbsBps: rule.percRedCbsBps,
      percRedIbsBps: rule.percRedIbsUfBps,
      impostoCheioAnualCents: cheio,
      impostoReclassificadoAnualCents: reclass,
      economiaAnualCents: economia,
      fundamentacaoLegal:
        [rule.fundamentacaoCurta, rule.referenciaNormativa].filter(Boolean).join(' - ') ||
        'LC 214/2025 (Tributacao Padrao)'
    };
  });

  return {
    yearRef: rates.yearRef,
    totalItems: items.length,
    reducedItems,
    exceptionAlertCount,
    totalImpostoCheioAnualCents: totalCheio,
    totalImpostoReclassificadoAnualCents: totalReclassificado,
    economiaAnualCents: Math.max(0, totalCheio - totalReclassificado),
    items
  };
}

function parseMonetaryCents(raw: string): number {
  const cleaned = raw.replace(/["'\sR$]/g, '');
  if (!cleaned) return 0;
  const normalized = cleaned.includes(',') ? cleaned.replace(/\./g, '').replace(',', '.') : cleaned;
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed * 100) : 0;
}

/**
 * Converte texto CSV/TSV/ponto-e-virgula (`sku;descricao;tipo;codigo;faturamento`) em itens.
 */
export function parseReclassCsvText(rawText: string): ReclassInputItem[] {
  const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return [];

  const delim = lines[0].includes(';') ? ';' : lines[0].includes('\t') ? '\t' : ',';
  const cols0 = lines[0].split(delim).map((c) => c.trim());
  const startIdx = cols0.length >= 4 && !/^\d{4,9}$/.test(cols0[3].replace(/\D/g, '')) ? 1 : 0;

  const items: ReclassInputItem[] = [];
  for (let i = startIdx; i < lines.length; i += 1) {
    const cols = lines[i].split(delim).map((c) => c.replace(/^"|"$/g, '').trim());
    if (cols.length < 5) continue;
    const [sku, descricao, tipoRaw, codigoRaw, fatRaw] = cols;
    const codigoFiscal = codigoRaw.replace(/\D/g, '');
    if (codigoFiscal.length < 4 || codigoFiscal.length > 9) continue;
    items.push({
      sku: sku || `ITEM-${i + 1}`,
      descricao: descricao || 'Item sem descricao',
      tipoItem: tipoRaw.toUpperCase() === 'NBS' ? 'NBS' : 'NCM',
      codigoFiscal,
      faturamentoMensalCents: parseMonetaryCents(fatRaw)
    });
  }
  return items;
}
