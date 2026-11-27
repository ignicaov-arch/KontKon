import { companyCreateSchema } from '../../../src/shared/validationSchemas.ts';
import { recordAuditLog } from '../../_lib/rateLimitAndAudit.ts';
import { createCompany, listCompanies } from '../../_lib/tenantRepository.ts';
import { jsonResponse, readSafeJson, validationErrorResponse } from '../../_lib/types.ts';
import type { AppData, Env } from '../../_lib/types.ts';

export const onRequestGet: PagesFunction<Env, string, AppData> = async ({ env, data }) => {
  if (!data.auth) {
    return jsonResponse({ error: 'Nao autenticado' }, 401);
  }
  const companies = await listCompanies(env.DB, data.auth.userId);
  return jsonResponse({ companies });
};

export const onRequestPost: PagesFunction<Env, string, AppData> = async ({
  request,
  env,
  data
}) => {
  if (!data.auth) {
    return jsonResponse({ error: 'Nao autenticado' }, 401);
  }

  const bodyResult = await readSafeJson(request);
  if (!bodyResult.ok) {
    return jsonResponse({ error: bodyResult.error }, bodyResult.status);
  }

  const parsed = companyCreateSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return validationErrorResponse(parsed);
  }

  try {
    const company = await createCompany(env.DB, data.auth.userId, parsed.data);
    await recordAuditLog(env.DB, env, {
      request,
      userId: data.auth.userId,
      action: 'company.create',
      targetType: 'company',
      targetId: company.id
    });
    return jsonResponse({ company }, 201);
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.toLowerCase().includes('unique')) {
      return jsonResponse({ error: 'CNPJ ja cadastrado neste escritorio' }, 409);
    }
    throw err;
  }
};
