import {
  classifyItemsWithRules,
  type RulesByCodeMap
} from '../../src/domain/reclassificador/reclassificadorEngine.ts';
import type { TaxClassRule } from '../../src/shared/contracts.ts';
import { reclassBatchSchema } from '../../src/shared/validationSchemas.ts';
import { recordAuditLog } from '../_lib/rateLimitAndAudit.ts';
import { resolveOwnedCompanyId, saveReclassBatch } from '../_lib/recordsRepository.ts';
import { lookupNomenclatureRules } from '../_lib/rfbRepository.ts';
import { jsonResponse, readSafeJson, validationErrorResponse } from '../_lib/types.ts';
import type { AppData, Env } from '../_lib/types.ts';

const FALLBACK_DEFAULT_RULE: TaxClassRule = {
  cltrId: 1,
  cltrCd: '000001',
  sitrCd: '000',
  cltrDescricao: 'Situacoes tributadas integralmente pelo IBS e CBS.',
  tipoAliquota: 'Padrao',
  nomenclatura: 'NBS ou NCM',
  percRedCbsBps: 0,
  percRedIbsUfBps: 0,
  percRedIbsMunBps: 0,
  creditoAdquirenteCbs: 1,
  creditoAdquirenteIbs: 1,
  anexoNumero: null,
  fundamentacaoCurta: 'LC 214/2025',
  referenciaNormativa: 'Tributacao Padrao'
};

export const onRequestPost: PagesFunction<Env, string, AppData> = async ({
  request,
  env,
  data
}) => {
  const bodyResult = await readSafeJson(request);
  if (!bodyResult.ok) {
    return jsonResponse({ error: bodyResult.error }, bodyResult.status);
  }

  const parsed = reclassBatchSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return validationErrorResponse(parsed);
  }

  let ownedCompanyId: string | null = null;
  if (data.auth && parsed.data.companyId) {
    ownedCompanyId = await resolveOwnedCompanyId(env.DB, data.auth.userId, parsed.data.companyId);
    if (!ownedCompanyId) {
      return jsonResponse({ error: 'Empresa nao encontrada' }, 404);
    }
  }

  const { rules, ncmMatches, nbsMatches, defaultRule } = await lookupNomenclatureRules(
    env.DB,
    parsed.data.items
  );

  const rulesByCltr = new Map(rules.map((r) => [r.cltrCd, r]));
  const rulesByCode: RulesByCodeMap = new Map();
  for (const match of [...ncmMatches, ...nbsMatches]) {
    const cltr = rulesByCltr.get(match.cltrCd);
    if (!cltr) continue;
    const existing = rulesByCode.get(match.code);
    if (existing) {
      existing.matches.push(match);
    } else {
      rulesByCode.set(match.code, { cltr, matches: [match] });
    }
  }

  const summary = classifyItemsWithRules({
    yearRef: parsed.data.yearRef,
    items: parsed.data.items,
    rulesByCode,
    defaultRule: defaultRule ?? FALLBACK_DEFAULT_RULE
  });

  let batchId: string | null = null;
  if (data.auth) {
    batchId = await saveReclassBatch(
      env.DB,
      data.auth.userId,
      ownedCompanyId,
      parsed.data.title,
      summary
    );
    await recordAuditLog(env.DB, env, {
      request,
      userId: data.auth.userId,
      action: 'reclassificacao.batch',
      targetType: 'reclassification_batch',
      targetId: batchId,
      metadata: { totalItems: summary.totalItems, annualSavingsCents: summary.economiaAnualCents }
    });
  }

  return jsonResponse({ batchId, saved: Boolean(batchId), summary });
};
