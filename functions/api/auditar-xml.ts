import { auditTaxXmlDocument } from '../../src/domain/xml/xmlPreventiveAuditor.ts';
import { parseSafeTaxXml } from '../../src/domain/xml/xmlSafeParser.ts';
import { xmlAuditSchema } from '../../src/shared/validationSchemas.ts';
import { recordAuditLog } from '../_lib/rateLimitAndAudit.ts';
import { resolveOwnedCompanyId, saveXmlAudit } from '../_lib/recordsRepository.ts';
import { jsonResponse, readSafeJson, validationErrorResponse } from '../_lib/types.ts';
import type { AppData, Env } from '../_lib/types.ts';

export const onRequestPost: PagesFunction<Env, string, AppData> = async ({
  request,
  env,
  data
}) => {
  const bodyResult = await readSafeJson(request);
  if (!bodyResult.ok) {
    return jsonResponse({ error: bodyResult.error }, bodyResult.status);
  }

  const parsed = xmlAuditSchema.safeParse(bodyResult.data);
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

  let auditResult;
  try {
    parseSafeTaxXml(parsed.data.xmlContent);
    auditResult = auditTaxXmlDocument({
      xmlContent: parsed.data.xmlContent,
      yearRef: parsed.data.yearRef,
      canhoto: parsed.data.canhoto
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'XML fiscal invalido';
    return jsonResponse({ error: msg }, 400);
  }

  let auditId: string | null = null;
  if (data.auth) {
    auditId = await saveXmlAudit(env.DB, data.auth.userId, ownedCompanyId, auditResult);
    await recordAuditLog(env.DB, env, {
      request,
      userId: data.auth.userId,
      action: 'xml.audit',
      targetType: 'xml_audit',
      targetId: auditId,
      metadata: {
        docModel: auditResult.docModel,
        statusConformidade: auditResult.statusConformidade
      }
    });
  }

  return jsonResponse({ auditId, saved: Boolean(auditId), result: auditResult });
};
