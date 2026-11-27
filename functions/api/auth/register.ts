import { registerSchema } from '../../../src/shared/validationSchemas.ts';
import {
  buildSessionCookieHeader,
  generateSessionToken,
  getCookieFlags,
  hashPassword,
  hashWithPepper,
  SESSION_ABSOLUTE_TTL_MS,
  SESSION_IDLE_TTL_MS
} from '../../_lib/cryptoAndAuth.ts';
import { checkRateLimit, computeIpHash, normalizeClientIp, recordAuditLog } from '../../_lib/rateLimitAndAudit.ts';
import { jsonResponse, readSafeJson, requirePepper, validationErrorResponse } from '../../_lib/types.ts';
import type { AppData, Env } from '../../_lib/types.ts';

export const onRequestPost: PagesFunction<Env, string, AppData> = async ({ request, env }) => {
  const pepper = requirePepper(env);
  if (!pepper) {
    return jsonResponse({ error: 'Configuracao de seguranca ausente no servidor' }, 500);
  }

  const clientIp = normalizeClientIp(request);
  const ipLimit = await checkRateLimit(env.DB, `register:ip:${clientIp}`, 10, 900);
  if (!ipLimit.allowed) {
    return jsonResponse(
      { error: 'Muitas tentativas de cadastro. Aguarde antes de tentar novamente.' },
      429,
      { 'Retry-After': String(ipLimit.retryAfterSec) }
    );
  }

  const bodyResult = await readSafeJson(request);
  if (!bodyResult.ok) {
    return jsonResponse({ error: bodyResult.error }, bodyResult.status);
  }

  const parsed = registerSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return validationErrorResponse(parsed);
  }

  const { name, email, password, crcRegister, officeName } = parsed.data;
  const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ? LIMIT 1')
    .bind(email)
    .first<{ id: string }>();

  if (existing) {
    return jsonResponse({ error: 'Nao foi possivel concluir o cadastro com este e-mail' }, 409);
  }

  const userId = crypto.randomUUID();
  const passwordHash = await hashPassword(password);
  const now = new Date();
  const nowIso = now.toISOString();

  await env.DB.prepare(
    `INSERT INTO users (id, email, name, crc_register, office_name, password_hash, token_version, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)`
  )
    .bind(userId, email, name, crcRegister ?? null, officeName ?? null, passwordHash, nowIso, nowIso)
    .run();

  const token = generateSessionToken();
  const tokenHash = await hashWithPepper(token, pepper);
  const ipHash = await computeIpHash(request, env);
  const userAgent = (request.headers.get('User-Agent') ?? 'unknown').slice(0, 200);
  const sessionId = crypto.randomUUID();
  const expiresAt = new Date(now.getTime() + SESSION_ABSOLUTE_TTL_MS).toISOString();
  const idleExpiresAt = new Date(now.getTime() + SESSION_IDLE_TTL_MS).toISOString();

  await env.DB.prepare(
    `INSERT INTO sessions (id, user_id, token_hash, ip_hash, user_agent, idle_expires_at, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(sessionId, userId, tokenHash, ipHash, userAgent, idleExpiresAt, expiresAt, nowIso)
    .run();

  await recordAuditLog(env.DB, env, {
    request,
    userId,
    action: 'user.register',
    targetType: 'user',
    targetId: userId
  });

  const cookie = buildSessionCookieHeader(token, getCookieFlags(request));
  return jsonResponse(
    {
      user: {
        id: userId,
        email,
        name,
        crcRegister: crcRegister ?? null,
        officeName: officeName ?? null
      }
    },
    201,
    { 'Set-Cookie': cookie }
  );
};
