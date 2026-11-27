import type { XmlAuditIssue, XmlAuditItemResult, XmlAuditResult } from '../../shared/contracts';
import { buildNt008DanfsePdfBase64 } from '../danfse/nt008PdfBuilder';
import { applyBpsHalfEven, getTransitionRatesBps } from '../math/arredondamentoRtc';
import { parseSafeTaxXml, type ParsedXmlItem } from './xmlSafeParser';

function escapeXmlText(raw: string): string {
  return raw.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function formatCentsFixed(cents: number): string {
  return (cents / 100).toFixed(2);
}

function buildIbsCbsItemXml(item: XmlAuditItemResult): string {
  return [
    `  <det nItem="${item.itemNumber}">`,
    `    <IBSCBS>`,
    `      <CST>${escapeXmlText(item.cst)}</CST>`,
    `      <cClassTrib>${escapeXmlText(item.cClassTrib)}</cClassTrib>`,
    `      <gIBSCBS>`,
    `        <vBC>${formatCentsFixed(item.vBaseCalculoCents)}</vBC>`,
    `        <vIBS>${formatCentsFixed(item.vIbsTotalCents)}</vIBS>`,
    `        <vIBSUF>${formatCentsFixed(item.vIbsUfCents)}</vIBSUF>`,
    `        <vIBSMun>${formatCentsFixed(item.vIbsMunCents)}</vIBSMun>`,
    `        <vCBS>${formatCentsFixed(item.vCbsCents)}</vCBS>`,
    `      </gIBSCBS>`,
    `    </IBSCBS>`,
    `  </det>`
  ].join('\n');
}

function evaluateXmlItem(item: ParsedXmlItem, yearRef: number, issues: XmlAuditIssue[]): XmlAuditItemResult {
  const rates = getTransitionRatesBps(yearRef);
  const legacySum = item.vIcmsCents + item.vIssCents + item.vPisCents + item.vCofinsCents;
  const grossBase = Math.max(0, item.vProdCents + item.vFreteCents - item.vDescCents);
  const netBase = Math.max(0, grossBase - legacySum);
  const decl = item.declaredIbsCbs;

  if (!decl) {
    issues.push({
      code: 'CST-CLASS-CHECK',
      severity: 'WARN',
      itemNumber: item.itemNumber,
      message: `Item ${item.itemNumber} sem grupo <IBSCBS>; gerado espelho preventivo para ${rates.yearRef} (${(rates.totalBps / 100).toFixed(2)}%).`
    });
    const vCbsCents = applyBpsHalfEven(netBase, rates.cbsBps);
    const vIbsUfCents = applyBpsHalfEven(netBase, rates.ibsUfBps);
    const vIbsMunCents = applyBpsHalfEven(netBase, rates.ibsMunBps);
    return {
      itemNumber: item.itemNumber,
      descricao: item.descricao,
      codigoNcmOuNbs: item.codigoNcmOuNbs,
      cst: '000',
      cClassTrib: '000001',
      vBaseCalculoCents: netBase,
      vCbsCents,
      vIbsUfCents,
      vIbsMunCents,
      vIbsTotalCents: vIbsUfCents + vIbsMunCents
    };
  }

  if (legacySum > 0 && decl.vBcCents > netBase && decl.vBcCents === grossBase) {
    issues.push({
      code: 'REG-BASE-UNICA-2026',
      severity: 'WARN',
      itemNumber: item.itemNumber,
      message: `Item ${item.itemNumber}: vBC (${formatCentsFixed(decl.vBcCents)}) incluiu tributos por dentro; esperado ${formatCentsFixed(netBase)}.`
    });
  }

  const expCbs = applyBpsHalfEven(decl.vBcCents, decl.pCbsBps);
  const expIbsUf = applyBpsHalfEven(decl.vBcCents, decl.pIbsUfBps);
  const expIbsMun = applyBpsHalfEven(decl.vBcCents, decl.pIbsMunBps);
  const expIbsTotal = expIbsUf + expIbsMun;

  if (
    decl.vCbsCents !== expCbs ||
    decl.vIbsUfCents !== expIbsUf ||
    decl.vIbsMunCents !== expIbsMun ||
    decl.vIbsTotalCents !== decl.vIbsUfCents + decl.vIbsMunCents
  ) {
    issues.push({
      code: 'VSN-REJ-1091',
      severity: 'ERROR',
      itemNumber: item.itemNumber,
      message: `Item ${item.itemNumber}: erro arredondamento Half-Even (1091). Esperado CBS ${formatCentsFixed(expCbs)} / IBS ${formatCentsFixed(expIbsTotal)}.`
    });
  }

  if (!/^\d{3}$/.test(decl.cst) || !/^\d{6}$/.test(decl.cClassTrib)) {
    issues.push({
      code: 'CST-CLASS-CHECK',
      severity: 'ERROR',
      itemNumber: item.itemNumber,
      message: `Item ${item.itemNumber}: CST ('${decl.cst}') deve ter 3 digitos e cClassTrib ('${decl.cClassTrib}') 6 digitos.`
    });
  }

  return {
    itemNumber: item.itemNumber,
    descricao: item.descricao,
    codigoNcmOuNbs: item.codigoNcmOuNbs,
    cst: decl.cst || '000',
    cClassTrib: decl.cClassTrib || '000001',
    vBaseCalculoCents: decl.vBcCents,
    vCbsCents: expCbs,
    vIbsUfCents: expIbsUf,
    vIbsMunCents: expIbsMun,
    vIbsTotalCents: expIbsTotal
  };
}

/**
 * Audita XML fiscal contra regras preventivas RTC (XXE, Base Unica, Rejeicao 1091, CST).
 */
export function auditTaxXmlDocument(input: {
  xmlContent: string;
  yearRef?: number;
  canhoto?: boolean;
}): XmlAuditResult {
  const parsed = parseSafeTaxXml(input.xmlContent);
  const yearRef = input.yearRef ?? 2026;
  const issues: XmlAuditIssue[] = [
    { code: 'XXE-OK', severity: 'OK', message: 'Validacao estrutural segura concluida sem diretivas XXE.' }
  ];

  const items = parsed.items.map((item) => evaluateXmlItem(item, yearRef, issues));
  if (!issues.some((i) => i.code !== 'XXE-OK')) {
    issues.push({
      code: 'REG-BASE-UNICA-2026',
      severity: 'OK',
      message: 'Base de calculo unica, arredondamento Half-Even (1091) e CST/cClassTrib conformes.'
    });
  }

  const statusConformidade = issues.some((i) => i.severity === 'ERROR')
    ? 'REJEICAO_RISCO'
    : issues.some((i) => i.severity === 'WARN')
      ? 'ALERTA'
      : 'CONFORME';
  const ibsCbsTotalCents = items.reduce((acc, it) => acc + it.vCbsCents + it.vIbsTotalCents, 0);
  const generatedIbsCbsXml = [
    `<AuditIBSCBS modelo="${parsed.docModel}" ano="${yearRef}">`,
    ...items.map(buildIbsCbsItemXml),
    `</AuditIBSCBS>`
  ].join('\n');

  return {
    docModel: parsed.docModel,
    chaveAcesso: parsed.chaveAcesso,
    emitenteNome: parsed.emitenteNome,
    emitenteCnpj: parsed.emitenteCnpj,
    tomadorNome: parsed.tomadorNome,
    valorDocumentoCents: parsed.valorDocumentoCents,
    ibsCbsTotalCents,
    statusConformidade,
    issues,
    items,
    generatedIbsCbsXml,
    danfsePdfBase64: buildNt008DanfsePdfBase64({
      docModel: parsed.docModel,
      chaveAcesso: parsed.chaveAcesso,
      emitenteNome: parsed.emitenteNome,
      emitenteCnpj: parsed.emitenteCnpj,
      tomadorNome: parsed.tomadorNome,
      valorDocumentoCents: parsed.valorDocumentoCents,
      ibsCbsTotalCents,
      statusConformidade,
      canhoto: input.canhoto ?? true,
      resumoChecks: issues.map((i) => `[${i.severity}] ${i.code}: ${i.message}`)
    })
  };
}
