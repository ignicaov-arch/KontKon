import { clearSessionCookieHeader, getCookieFlags } from '../../_lib/cryptoAndAuth.ts';
import { recordAuditLog } from '../../_lib/rateLimitAndAudit.ts';
import { jsonResponse } from '../../_lib/types.ts';
import type { AppData, Env } from '../../_lib/types.ts';

export const onRequestDelete: PagesFunction<Env, string, AppData> = async ({
  request,
  env,
  data
}) => {
  if (!data.auth) {
    return jsonResponse({ error: 'Nao autenticado' }, 401);
  }

  const userId = data.auth.userId;
  await recordAuditLog(env.DB, env, {
    request,
    userId: null,
    action: 'lgpd.account_deleted',
    targetType: 'user',
    targetId: userId
  });

  await env.DB.prepare('DELETE FROM consent_logs WHERE user_id = ?').bind(userId).run();
  await env.DB.prepare('DELETE FROM users WHERE id = ?').bind(userId).run();

  return jsonResponse(
    { ok: true, deleted: true },
    200,
    { 'Set-Cookie': clearSessionCookieHeader(getCookieFlags(request)) }
  );
};
