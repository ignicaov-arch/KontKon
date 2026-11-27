import { toBase64Url } from './passwordHash.ts';
import type { AuthContext, Env } from './types.ts';
import { isHttpsRequest, requirePepper } from './types.ts';

export {
  DUMMY_PASSWORD_HASH,
  hashPassword,
  timingSafeEqualBytes,
  verifyPassword
} from './passwordHash.ts';

export const SESSION_ABSOLUTE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const SESSION_IDLE_TTL_MS = 24 * 60 * 60 * 1000;

const encoder = new TextEncoder();

export function generateSessionToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(new ArrayBuffer(32)));
  return toBase64Url(bytes);
}

export async function hashWithPepper(value: string, pepper: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(pepper),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(value));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function sessionCookieName(isHttps: boolean): string {
  return isHttps ? '__Host-session' : 'kontkon_session';
}

export function readSessionCookie(request: Request): string | null {
  const rawCookie = request.headers.get('Cookie');
  if (!rawCookie) return null;
  const map = new Map<string, string>();
  for (const pair of rawCookie.split(';')) {
    const idx = pair.indexOf('=');
    if (idx <= 0) continue;
    const name = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    if (val) map.set(name, val);
  }
  return map.get('__Host-session') ?? map.get('kontkon_session') ?? null;
}

export function buildSessionCookieHeader(token: string, isHttps: boolean): string {
  const name = sessionCookieName(isHttps);
  const securePart = isHttps ? '; Secure' : '';
  const maxAge = Math.floor(SESSION_ABSOLUTE_TTL_MS / 1000);
  return `${name}=${token}; HttpOnly${securePart}; SameSite=Lax; Path=/; Max-Age=${maxAge}`;
}

export function clearSessionCookieHeader(isHttps: boolean): string {
  const name = sessionCookieName(isHttps);
  const securePart = isHttps ? '; Secure' : '';
  return `${name}=; HttpOnly${securePart}; SameSite=Lax; Path=/; Max-Age=0`;
}

interface SessionRow {
  session_id: string;
  user_id: string;
  email: string;
  name: string;
  crc_register: string | null;
  office_name: string | null;
}

export async function authenticateSession(
  request: Request,
  env: Env
): Promise<AuthContext | null> {
  const pepper = requirePepper(env);
  if (!pepper) return null;
  const token = readSessionCookie(request);
  if (!token) return null;

  const tokenHash = await hashWithPepper(token, pepper);
  const nowIso = new Date().toISOString();
  const row = await env.DB.prepare(
    `SELECT s.id AS session_id, s.user_id, u.email, u.name, u.crc_register, u.office_name
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ?
       AND s.revoked_at IS NULL
       AND s.expires_at > ?
       AND s.idle_expires_at > ?
     LIMIT 1`
  )
    .bind(tokenHash, nowIso, nowIso)
    .first<SessionRow>();

  if (!row) return null;

  const nextIdle = new Date(Date.now() + SESSION_IDLE_TTL_MS).toISOString();
  await env.DB.prepare('UPDATE sessions SET idle_expires_at = ? WHERE id = ?')
    .bind(nextIdle, row.session_id)
    .run();

  return {
    userId: row.user_id,
    sessionId: row.session_id,
    email: row.email,
    name: row.name,
    crcRegister: row.crc_register,
    officeName: row.office_name
  };
}

export function getCookieFlags(request: Request): boolean {
  return isHttpsRequest(request);
}
