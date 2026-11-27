import { jsonResponse } from '../_lib/types.ts';
import type { AppData, Env } from '../_lib/types.ts';

export const onRequestGet: PagesFunction<Env, string, AppData> = async ({ env }) => {
  try {
    await env.DB.prepare('SELECT 1 AS ok').first();
    return jsonResponse({
      ok: true,
      status: 'healthy',
      ts: new Date().toISOString()
    });
  } catch {
    return jsonResponse({ ok: false, status: 'degraded', ts: new Date().toISOString() }, 503);
  }
};

export const onRequestHead: PagesFunction<Env, string, AppData> = async ({ env }) => {
  try {
    await env.DB.prepare('SELECT 1 AS ok').first();
    return new Response(null, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'private, no-store'
      }
    });
  } catch {
    return new Response(null, { status: 503 });
  }
};
