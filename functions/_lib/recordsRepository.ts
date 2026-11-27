import type {
  ReclassSummary,
  RegimeSimInput,
  RegimeSimResult,
  XmlAuditResult
} from '../../src/shared/contracts.ts';
import { findCompanyById } from './tenantRepository.ts';

export async function resolveOwnedCompanyId(
  db: D1Database,
  userId: string,
  companyId?: string
): Promise<string | null> {
  if (!companyId) return null;
  const company = await findCompanyById(db, userId, companyId);
  return company ? company.id : null;
}

export async function saveReclassBatch(
  db: D1Database,
  userId: string,
  companyId: string | null,
  title: string,
  summary: ReclassSummary
): Promise<string> {
  const id = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO reclassification_batches (
        id, user_id, company_id, title, total_items, reduced_items,
        annual_savings_cents, results_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      userId,
      companyId,
      title,
      summary.totalItems,
      summary.reducedItems,
      summary.economiaAnualCents,
      JSON.stringify(summary),
      new Date().toISOString()
    )
    .run();
  return id;
}

export async function saveTaxSimulation(
  db: D1Database,
  userId: string,
  companyId: string | null,
  input: RegimeSimInput,
  result: RegimeSimResult
): Promise<string> {
  const id = crypto.randomUUID();
  const das = result.options.find((o) => o.id === 'simples_das')?.cargaMensalCents ?? 0;
  const hibrido = result.options.find((o) => o.id === 'simples_hibrido')?.cargaMensalCents ?? 0;
  const regular = result.options.find((o) => o.id === 'regime_regular')?.cargaMensalCents ?? 0;

  await db
    .prepare(
      `INSERT INTO tax_simulations (
        id, user_id, company_id, year_ref, anexo_simples, rbt12_cents, folha12_cents,
        receita_mensal_cents, creditos_insumos_cents, pct_clientes_b2b_bps,
        recommended_regime, das_net_cents, hibrido_net_cents, regular_net_cents,
        details_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      userId,
      companyId,
      input.yearRef,
      result.anexoEfetivo,
      input.rbt12Cents,
      input.folha12Cents,
      input.receitaMensalCents,
      input.creditosInsumosMensalCents,
      input.pctClientesB2bBps,
      result.recommended,
      das,
      hibrido,
      regular,
      JSON.stringify(result),
      new Date().toISOString()
    )
    .run();
  return id;
}

export async function saveXmlAudit(
  db: D1Database,
  userId: string,
  companyId: string | null,
  result: XmlAuditResult
): Promise<string> {
  const id = crypto.randomUUID();
  const reportPayload = {
    docModel: result.docModel,
    chaveAcesso: result.chaveAcesso,
    emitenteNome: result.emitenteNome,
    emitenteCnpj: result.emitenteCnpj,
    tomadorNome: result.tomadorNome,
    valorDocumentoCents: result.valorDocumentoCents,
    ibsCbsTotalCents: result.ibsCbsTotalCents,
    statusConformidade: result.statusConformidade,
    issues: result.issues,
    items: result.items
  };

  await db
    .prepare(
      `INSERT INTO xml_audits (
        id, user_id, company_id, doc_model, chave_acesso, emitente_cnpj,
        valor_documento_cents, ibs_cbs_total_cents, status_conformidade,
        issues_count, report_json, generated_ibscbs_xml, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      userId,
      companyId,
      result.docModel,
      result.chaveAcesso,
      result.emitenteCnpj,
      result.valorDocumentoCents,
      result.ibsCbsTotalCents,
      result.statusConformidade,
      result.issues.filter((i) => i.severity !== 'OK').length,
      JSON.stringify(reportPayload),
      result.generatedIbsCbsXml,
      new Date().toISOString()
    )
    .run();
  return id;
}
