import { consentSchema } from '../../../src/shared/validationSchemas.ts';
import { computeIpHash } from '../../_lib/rateLimitAndAudit.ts';
import { jsonResponse, readSafeJson, validationErrorResponse } from '../../_lib/types.ts';
import type { AppData, Env } from '../../_lib/types.ts';

export const onRequestPost: PagesFunction<Env, string, AppData> = async ({
  request,
  env,
  data
}) => {
  const bodyResult = await readSafeJson(request);
  if (!bodyResult.ok) {
    return jsonResponse({ error: bodyResult.error }, bodyResult.status);
  }

  const parsed = consentSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return validationErrorResponse(parsed);
  }

  const { anonId, policyVersion, essential, analytics, preferences } = parsed.data;
  const id = crypto.randomUUID();
  const ipHash = await computeIpHash(request, env);
  const consentedAtUtc = new Date().toISOString();

  await env.DB.prepare(
    `INSERT INTO consent_logs (id, user_id, anon_id, policy_version, categories_json, ip_hash, consented_at_utc)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      data.auth?.userId ?? null,
      anonId,
      policyVersion,
      JSON.stringify({ essential, analytics, preferences }),
      ipHash,
      consentedAtUtc
    )
    .run();

  return jsonResponse({ ok: true, id, consentedAtUtc }, 201);
};
