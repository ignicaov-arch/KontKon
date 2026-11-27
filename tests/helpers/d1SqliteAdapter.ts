import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { AppData, Env } from '../../functions/_lib/types.ts';
import { onRequest as middlewareOnRequest } from '../../functions/_middleware.ts';
import * as auditarXml from '../../functions/api/auditar-xml.ts';
import * as loginRoute from '../../functions/api/auth/login.ts';
import * as logoutRoute from '../../functions/api/auth/logout.ts';
import * as meRoute from '../../functions/api/auth/me.ts';
import * as registerRoute from '../../functions/api/auth/register.ts';
import * as catalogoRfb from '../../functions/api/catalogo-rfb.ts';
import * as companyByIdRoute from '../../functions/api/companies/[id].ts';
import * as companiesRoute from '../../functions/api/companies/index.ts';
import * as dashboardRoute from '../../functions/api/dashboard.ts';
import * as healthRoute from '../../functions/api/health.ts';
import * as accountRoute from '../../functions/api/lgpd/account.ts';
import * as consentRoute from '../../functions/api/lgpd/consent.ts';
import * as exportRoute from '../../functions/api/lgpd/export.ts';
import * as reclassificarRoute from '../../functions/api/reclassificar.ts';
import * as simularRegimeRoute from '../../functions/api/simular-regime.ts';

type SqlVal = string | number | bigint | Uint8Array | null;

function createPreparedStatement(sqlite: DatabaseSync, sql: string, params: unknown[] = []) {
  return {
    bind(...bound: unknown[]) {
      return createPreparedStatement(sqlite, sql, bound);
    },
    async first<T = Record<string, unknown>>(col?: string): Promise<T | null> {
      const normalized = params.map((v) => (v === undefined ? null : v)) as SqlVal[];
      const row = sqlite.prepare(sql).get(...normalized) as Record<string, unknown> | undefined;
      if (!row) return null;
      if (col) return (row[col] as T) ?? null;
      return row as T;
    },
    async all<T = Record<string, unknown>>() {
      const normalized = params.map((v) => (v === undefined ? null : v)) as SqlVal[];
      const rows = sqlite.prepare(sql).all(...normalized) as T[];
      return {
        results: rows,
        success: true,
        meta: { duration: 1, changes: 0, last_row_id: 0, changed_db: false, size_after: 0, rows_read: rows.length, rows_written: 0 }
      };
    },
    async run() {
      const normalized = params.map((v) => (v === undefined ? null : v)) as SqlVal[];
      const info = sqlite.prepare(sql).run(...normalized);
      return {
        results: [],
        success: true,
        meta: {
          duration: 1,
          changes: Number(info.changes ?? 0),
          last_row_id: Number(info.lastInsertRowid ?? 0),
          changed_db: Number(info.changes ?? 0) > 0,
          size_after: 0,
          rows_read: 0,
          rows_written: Number(info.changes ?? 0)
        }
      };
    },
    async raw() {
      return [];
    }
  };
}

export function createTestD1Env(): { sqlite: DatabaseSync; env: Env } {
  const sqlite = new DatabaseSync(':memory:');
  const m1 = fs.readFileSync(path.resolve('migrations/0001_schema.sql'), 'utf8');
  const m2 = fs.readFileSync(path.resolve('migrations/0002_rfb_official_seed.sql'), 'utf8');
  sqlite.exec(m1);
  sqlite.exec(m2);

  const db = {
    prepare(sql: string) {
      return createPreparedStatement(sqlite, sql);
    },
    async batch(stmts: Array<ReturnType<typeof createPreparedStatement>>) {
      const out = [];
      for (const s of stmts) {
        out.push(await s.all());
      }
      return out;
    },
    async exec(sql: string) {
      sqlite.exec(sql);
      return { count: 1, duration: 1 };
    },
    async dump() {
      return new ArrayBuffer(0);
    },
    withSession() {
      return db;
    }
  } as unknown as D1Database;

  return {
    sqlite,
    env: {
      DB: db,
      SESSION_PEPPER: 'test-pepper-secret-minimum-thirty-two-characters-long',
      ALLOWED_ORIGINS: 'https://kontkon.pages.dev,http://localhost:5173'
    }
  };
}

function resolveHandler(
  pathname: string,
  method: string
): { handler: PagesFunction<Env, string, AppData> | null; params: Record<string, string> } {
  const m = method.toUpperCase();
  if (pathname === '/api/health') {
    return { handler: m === 'HEAD' ? healthRoute.onRequestHead : m === 'GET' ? healthRoute.onRequestGet : null, params: {} };
  }
  if (pathname === '/api/auth/register' && m === 'POST') return { handler: registerRoute.onRequestPost, params: {} };
  if (pathname === '/api/auth/login' && m === 'POST') return { handler: loginRoute.onRequestPost, params: {} };
  if (pathname === '/api/auth/logout' && m === 'POST') return { handler: logoutRoute.onRequestPost, params: {} };
  if (pathname === '/api/auth/me' && m === 'GET') return { handler: meRoute.onRequestGet, params: {} };
  if (pathname === '/api/companies') {
    return { handler: m === 'GET' ? companiesRoute.onRequestGet : m === 'POST' ? companiesRoute.onRequestPost : null, params: {} };
  }
  const compMatch = pathname.match(/^\/api\/companies\/([^/]+)$/);
  if (compMatch) {
    return {
      handler: m === 'PATCH' ? (companyByIdRoute.onRequestPatch as PagesFunction<Env, string, AppData>) : m === 'DELETE' ? (companyByIdRoute.onRequestDelete as PagesFunction<Env, string, AppData>) : null,
      params: { id: compMatch[1] }
    };
  }
  if (pathname === '/api/catalogo-rfb' && m === 'GET') return { handler: catalogoRfb.onRequestGet, params: {} };
  if (pathname === '/api/reclassificar' && m === 'POST') return { handler: reclassificarRoute.onRequestPost, params: {} };
  if (pathname === '/api/simular-regime' && m === 'POST') return { handler: simularRegimeRoute.onRequestPost, params: {} };
  if (pathname === '/api/auditar-xml' && m === 'POST') return { handler: auditarXml.onRequestPost, params: {} };
  if (pathname === '/api/dashboard' && m === 'GET') return { handler: dashboardRoute.onRequestGet, params: {} };
  if (pathname === '/api/lgpd/consent' && m === 'POST') return { handler: consentRoute.onRequestPost, params: {} };
  if (pathname === '/api/lgpd/export' && m === 'GET') return { handler: exportRoute.onRequestGet, params: {} };
  if (pathname === '/api/lgpd/account' && m === 'DELETE') return { handler: accountRoute.onRequestDelete, params: {} };
  return { handler: null, params: {} };
}

export async function dispatchEdgeRequest(env: Env, request: Request): Promise<Response> {
  const url = new URL(request.url);
  const data: AppData = { requestId: '', auth: null };
  const resolved = resolveHandler(url.pathname, request.method);

  const context = {
    request,
    env,
    params: resolved.params,
    data,
    functionPath: url.pathname,
    waitUntil: () => {},
    passThroughOnException: () => {},
    next: async () => {
      if (!resolved.handler) {
        return new Response(JSON.stringify({ error: 'Not Found' }), { status: 404 });
      }
      return resolved.handler({
        ...context,
        params: resolved.params
      } as unknown as EventContext<Env, string, AppData>);
    }
  } as unknown as EventContext<Env, string, AppData>;

  return middlewareOnRequest(context);
}
