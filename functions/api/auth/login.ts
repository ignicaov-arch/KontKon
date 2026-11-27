import { loginSchema } from '../../../src/shared/validationSchemas.ts';
import {
  buildSessionCookieHeader,
  DUMMY_PASSWORD_HASH,
  generateSessionToken,
  getCookieFlags,
  hashWithPepper,
  SESSION_ABSOLUTE_TTL_MS,
  SESSION_IDLE_TTL_MS,
  verifyPassword
} from '../../_lib/cryptoAndAuth.ts';
import {
  checkRateLimit,
  computeIpHash,
  normalizeClientIp,
  recordAuditLog
} from '../../_lib/rateLimitAndAudit.ts';
import { jsonResponse, readSafeJson, requirePepper, validationErrorResponse } from '../../_lib/types.ts';
import type { AppData, Env } from '../../_lib/types.ts';

interface UserRow {
  id: string;
  email: string;
  name: string;
  crc_register: string | null;
  office_name: string | null;
  password_hash: string;
}

export const onRequestPost: PagesFunction<Env, string, AppData> = async ({ request, env }) => {
  const pepper = requirePepper(env);
  if (!pepper) {
    return jsonResponse({ error: 'Configuracao de seguranca ausente no servidor' }, 500);
  }

  const clientIp = normalizeClientIp(request);
  const ipLimit = await checkRateLimit(env.DB, `login:ip:${clientIp}`, 5, 900);
  if (!ipLimit.allowed) {
    return jsonResponse(
      { error: 'Muitas tentativas de login. Aguarde alguns minutos.' },
      429,
      { 'Retry-After': String(ipLimit.retryAfterSec) }
    );
  }

  const bodyResult = await readSafeJson(request);
  if (!bodyResult.ok) {
    return jsonResponse({ error: bodyResult.error }, bodyResult.status);
  }

  const parsed = loginSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return validationErrorResponse(parsed);
  }

  const { email, password } = parsed.data;
  const ipEmailLimit = await checkRateLimit(env.DB, `login:ipemail:${clientIp}:${email}`, 5, 900);
  if (!ipEmailLimit.allowed) {
    return jsonResponse(
      { error: 'Muitas tentativas para esta conta. Aguarde alguns minutos.' },
      429,
      { 'Retry-After': String(ipEmailLimit.retryAfterSec) }
    );
  }

  const user = await env.DB.prepare(
    `SELECT id, email, name, crc_register, office_name, password_hash
     FROM users WHERE email = ? LIMIT 1`
  )
    .bind(email)
    .first<UserRow>();

  if (!user) {
    await verifyPassword(password, DUMMY_PASSWORD_HASH);
    return jsonResponse({ error: 'Credenciais invalidas' }, 401);
  }

  const valid = await verifyPassword(password, user.password_hash);
  if (!valid) {
    await recordAuditLog(env.DB, env, {
      request,
      userId: user.id,
      action: 'auth.login_failed',
      targetType: 'user',
      targetId: user.id
    });
    return jsonResponse({ error: 'Credenciais invalidas' }, 401);
  }

  const token = generateSessionToken();
  const tokenHash = await hashWithPepper(token, pepper);
  const ipHash = await computeIpHash(request, env);
  const userAgent = (request.headers.get('User-Agent') ?? 'unknown').slice(0, 200);
  const sessionId = crypto.randomUUID();
  const now = new Date();
  const nowIso = now.toISOString();
  const expiresAt = new Date(now.getTime() + SESSION_ABSOLUTE_TTL_MS).toISOString();
  const idleExpiresAt = new Date(now.getTime() + SESSION_IDLE_TTL_MS).toISOString();

  await env.DB.prepare(
    `INSERT INTO sessions (id, user_id, token_hash, ip_hash, user_agent, idle_expires_at, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(sessionId, user.id, tokenHash, ipHash, userAgent, idleExpiresAt, expiresAt, nowIso)
    .run();

  await recordAuditLog(env.DB, env, {
    request,
    userId: user.id,
    action: 'auth.login',
    targetType: 'session',
    targetId: sessionId
  });

  const cookie = buildSessionCookieHeader(token, getCookieFlags(request));
  return jsonResponse(
    {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        crcRegister: user.crc_register,
        officeName: user.office_name
      }
    },
    200,
    { 'Set-Cookie': cookie }
  );
};
