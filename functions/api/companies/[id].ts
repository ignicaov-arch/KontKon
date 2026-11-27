import { companyPatchSchema } from '../../../src/shared/validationSchemas.ts';
import { recordAuditLog } from '../../_lib/rateLimitAndAudit.ts';
import { deleteCompany, updateCompany } from '../../_lib/tenantRepository.ts';
import { jsonResponse, readSafeJson, validationErrorResponse } from '../../_lib/types.ts';
import type { AppData, Env } from '../../_lib/types.ts';

function getIdParam(params: Record<string, string | string[]>): string | null {
  const raw = params.id;
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return trimmed.length > 0 && trimmed.length <= 64 ? trimmed : null;
}

export const onRequestPatch: PagesFunction<Env, 'id', AppData> = async ({
  request,
  env,
  data,
  params
}) => {
  if (!data.auth) {
    return jsonResponse({ error: 'Nao autenticado' }, 401);
  }
  const companyId = getIdParam(params);
  if (!companyId) {
    return jsonResponse({ error: 'Identificador invalido' }, 400);
  }

  const bodyResult = await readSafeJson(request);
  if (!bodyResult.ok) {
    return jsonResponse({ error: bodyResult.error }, bodyResult.status);
  }

  const parsed = companyPatchSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return validationErrorResponse(parsed);
  }

  const updated = await updateCompany(env.DB, data.auth.userId, companyId, parsed.data);
  if (!updated) {
    return jsonResponse({ error: 'Empresa nao encontrada' }, 404);
  }

  await recordAuditLog(env.DB, env, {
    request,
    userId: data.auth.userId,
    action: 'company.update',
    targetType: 'company',
    targetId: companyId
  });
  return jsonResponse({ company: updated });
};

export const onRequestDelete: PagesFunction<Env, 'id', AppData> = async ({
  request,
  env,
  data,
  params
}) => {
  if (!data.auth) {
    return jsonResponse({ error: 'Nao autenticado' }, 401);
  }
  const companyId = getIdParam(params);
  if (!companyId) {
    return jsonResponse({ error: 'Identificador invalido' }, 400);
  }

  const deleted = await deleteCompany(env.DB, data.auth.userId, companyId);
  if (!deleted) {
    return jsonResponse({ error: 'Empresa nao encontrada' }, 404);
  }

  await recordAuditLog(env.DB, env, {
    request,
    userId: data.auth.userId,
    action: 'company.delete',
    targetType: 'company',
    targetId: companyId
  });
  return jsonResponse({ ok: true });
};
