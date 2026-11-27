import { simulateRegimes } from '../../src/domain/simples/regimeSimulator.ts';
import { regimeSimSchema } from '../../src/shared/validationSchemas.ts';
import { recordAuditLog } from '../_lib/rateLimitAndAudit.ts';
import { resolveOwnedCompanyId, saveTaxSimulation } from '../_lib/recordsRepository.ts';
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

  const parsed = regimeSimSchema.safeParse(bodyResult.data);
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

  const result = simulateRegimes(parsed.data);

  let simulationId: string | null = null;
  if (data.auth) {
    simulationId = await saveTaxSimulation(
      env.DB,
      data.auth.userId,
      ownedCompanyId,
      parsed.data,
      result
    );
    await recordAuditLog(env.DB, env, {
      request,
      userId: data.auth.userId,
      action: 'regime.simulate',
      targetType: 'tax_simulation',
      targetId: simulationId,
      metadata: { yearRef: result.yearRef, recommended: result.recommended }
    });
  }

  return jsonResponse({ simulationId, saved: Boolean(simulationId), result });
};
