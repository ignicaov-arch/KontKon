import { authenticateSession } from './_lib/cryptoAndAuth.ts';
import { jsonResponse } from './_lib/types.ts';
import type { AppData, Env } from './_lib/types.ts';

const DEFAULT_ORIGINS = ['http://localhost:5173', 'https://kontkon.pages.dev'];
const BLOCKED_EXACT_PATHS = new Set([
  '/package.json',
  '/package-lock.json',
  '/tsconfig.json',
  '/wrangler.toml',
  '/vite.config.ts',
  '/vitest.config.ts',
  '/eslint.config.mjs'
]);
const BLOCKED_EXTENSIONS = ['.md', '.sql', '.map', '.toml', '.lock', '.log', '.yml', '.yaml'];
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function getAllowedOrigins(env: Env): Set<string> {
  const raw = env.ALLOWED_ORIGINS;
  if (!raw || !raw.trim()) return new Set(DEFAULT_ORIGINS);
  const parsed = raw
    .split(',')
    .map((o) => o.trim())
    .filter((o) => o.length > 0 && o !== '*');
  return parsed.length > 0 ? new Set(parsed) : new Set(DEFAULT_ORIGINS);
}

function isBlockedPath(pathname: string): boolean {
  const lower = pathname.toLowerCase();
  if (BLOCKED_EXACT_PATHS.has(lower)) return true;
  const segments = lower.split('/');
  if (segments.some((seg) => seg.startsWith('.') && seg !== '.well-known')) {
    return true;
  }
  return BLOCKED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

function applyCorsHeaders(
  headers: Headers,
  origin: string | null,
  allowedOrigins: Set<string>
): boolean {
  if (!origin) return true;
  if (!allowedOrigins.has(origin)) return false;
  headers.set('Access-Control-Allow-Origin', origin);
  headers.set('Access-Control-Allow-Credentials', 'true');
  headers.set('Vary', 'Origin');
  return true;
}

function passesCsrfCheck(
  request: Request,
  requestUrl: URL,
  allowedOrigins: Set<string>
): boolean {
  const secFetchSite = request.headers.get('Sec-Fetch-Site');
  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'same-site') {
    return false;
  }
  const origin = request.headers.get('Origin');
  if (origin && origin !== requestUrl.origin && !allowedOrigins.has(origin)) {
    return false;
  }
  return true;
}

export const onRequest: PagesFunction<Env, string, AppData> = async (context) => {
  const { request, env } = context;
  const url = new URL(request.url);

  if (isBlockedPath(url.pathname)) {
    return new Response('Not Found', { status: 404 });
  }

  const method = request.method.toUpperCase();
  if (method === 'TRACE' || method === 'TRACK') {
    return jsonResponse({ error: 'Metodo nao permitido' }, 405);
  }

  const allowedOrigins = getAllowedOrigins(env);
  const origin = request.headers.get('Origin');
  const originAllowed = !origin || origin === url.origin || allowedOrigins.has(origin);

  if (method === 'OPTIONS') {
    if (!originAllowed) {
      return jsonResponse({ error: 'Origem CORS nao autorizada' }, 403);
    }
    const headers = new Headers();
    applyCorsHeaders(headers, origin, allowedOrigins);
    headers.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'Content-Type');
    headers.set('Access-Control-Max-Age', '86400');
    return new Response(null, { status: 204, headers });
  }

  const requestId = crypto.randomUUID();
  context.data.requestId = requestId;
  context.data.auth = null;

  try {
    if (url.pathname.startsWith('/api/')) {
      context.data.auth = await authenticateSession(request, env);
      if (MUTATING_METHODS.has(method)) {
        if (!originAllowed || !passesCsrfCheck(request, url, allowedOrigins)) {
          return jsonResponse({ error: 'Requisicao bloqueada pela protecao CSRF/CORS' }, 403);
        }
      }
    }

    const res = await context.next();
    const out = new Response(res.body, res);
    out.headers.set('X-Request-Id', requestId);
    if (origin && allowedOrigins.has(origin)) {
      applyCorsHeaders(out.headers, origin, allowedOrigins);
    }
    return out;
  } catch {
    return jsonResponse({ error: 'Erro interno no servidor', requestId }, 500);
  }
};
