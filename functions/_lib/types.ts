import type { ZodType } from 'zod';

export interface Env {
  DB: D1Database;
  SESSION_PEPPER: string;
  ALLOWED_ORIGINS?: string;
}

export interface AuthContext {
  userId: string;
  sessionId: string;
  email: string;
  name: string;
  crcRegister: string | null;
  officeName: string | null;
}

export interface AppData extends Record<string, unknown> {
  requestId: string;
  auth: AuthContext | null;
}

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function jsonResponse(
  data: unknown,
  status = 200,
  extraHeaders?: HeadersInit
): Response {
  const headers = new Headers(extraHeaders);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  headers.set('Cache-Control', 'private, no-store');
  headers.set('X-Content-Type-Options', 'nosniff');
  return new Response(JSON.stringify(data), { status, headers });
}

export function isHttpsRequest(request: Request): boolean {
  try {
    return new URL(request.url).protocol === 'https:';
  } catch {
    return false;
  }
}

export function requirePepper(env: Env): string | null {
  if (typeof env.SESSION_PEPPER !== 'string') return null;
  const trimmed = env.SESSION_PEPPER.trim();
  return trimmed.length >= 16 ? trimmed : null;
}

function hasForbiddenKeys(value: unknown, depth = 0): boolean {
  if (depth > 16 || value === null || typeof value !== 'object') {
    return false;
  }
  if (Array.isArray(value)) {
    return value.some((item) => hasForbiddenKeys(item, depth + 1));
  }
  const record = value as Record<string, unknown>;
  for (const key of Object.getOwnPropertyNames(record)) {
    if (FORBIDDEN_KEYS.has(key) || hasForbiddenKeys(record[key], depth + 1)) {
      return true;
    }
  }
  return false;
}

export async function readSafeJson(
  request: Request
): Promise<{ ok: true; data: unknown } | { ok: false; status: number; error: string }> {
  const lenHeader = request.headers.get('Content-Length');
  if (lenHeader && Number(lenHeader) > 2_500_000) {
    return { ok: false, status: 413, error: 'Payload excede o limite permitido' };
  }
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return { ok: false, status: 400, error: 'JSON malformado' };
  }
  if (hasForbiddenKeys(raw)) {
    return { ok: false, status: 400, error: 'Chaves de objeto nao permitidas' };
  }
  return { ok: true, data: raw };
}

export function validationErrorResponse<T>(
  parsed: ReturnType<ZodType<T>['safeParse']>
): Response {
  if (parsed.success) {
    return jsonResponse({ error: 'Erro interno de validacao' }, 500);
  }
  return jsonResponse(
    {
      error: 'Dados invalidos',
      issues: parsed.error.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message
      }))
    },
    400
  );
}
