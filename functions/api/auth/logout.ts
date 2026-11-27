import {
  clearSessionCookieHeader,
  getCookieFlags,
  hashWithPepper,
  readSessionCookie
} from '../../_lib/cryptoAndAuth.ts';
import { recordAuditLog } from '../../_lib/rateLimitAndAudit.ts';
import { jsonResponse, requirePepper } from '../../_lib/types.ts';
import type { AppData, Env } from '../../_lib/types.ts';

export const onRequestPost: PagesFunction<Env, string, AppData> = async ({
  request,
  env,
  data
}) => {
  const nowIso = new Date().toISOString();
  const pepper = requirePepper(env);
  const token = readSessionCookie(request);

  if (data.auth) {
    await env.DB.prepare('UPDATE sessions SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL')
      .bind(nowIso, data.auth.sessionId)
      .run();
    await recordAuditLog(env.DB, env, {
      request,
      userId: data.auth.userId,
      action: 'auth.logout',
      targetType: 'session',
      targetId: data.auth.sessionId
    });
  } else if (token && pepper) {
    const tokenHash = await hashWithPepper(token, pepper);
    await env.DB.prepare('UPDATE sessions SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL')
      .bind(nowIso, tokenHash)
      .run();
  }

  return jsonResponse(
    { ok: true },
    200,
    { 'Set-Cookie': clearSessionCookieHeader(getCookieFlags(request)) }
  );
};
