import { hashWithPepper } from './cryptoAndAuth.ts';
import type { Env } from './types.ts';
import { requirePepper } from './types.ts';

function maskIpv6Prefix64(rawIp: string): string {
  const zoneIdx = rawIp.indexOf('%');
  const clean = (zoneIdx >= 0 ? rawIp.slice(0, zoneIdx) : rawIp).toLowerCase();
  const parts = clean.split('::');
  if (parts.length > 2) return 'ipv6:invalid';
  const left = parts[0] ? parts[0].split(':').filter(Boolean) : [];
  const right = parts.length === 2 && parts[1] ? parts[1].split(':').filter(Boolean) : [];
  const missing = 8 - (left.length + right.length);
  if (missing < 0) return 'ipv6:invalid';
  const full = [...left, ...Array<string>(missing).fill('0'), ...right];
  if (full.length !== 8) return 'ipv6:invalid';
  const prefix = full.slice(0, 4).map((seg) => seg.padStart(4, '0')).join(':');
  return `${prefix}::/64`;
}

export function normalizeClientIp(request: Request): string {
  const raw = request.headers.get('CF-Connecting-IP')?.trim();
  if (!raw) return '127.0.0.1';
  if (raw.includes(':')) {
    return maskIpv6Prefix64(raw);
  }
  const ipv4Ok = /^\d{1,3}(\.\d{1,3}){3}$/.test(raw);
  return ipv4Ok ? raw : '127.0.0.1';
}

interface RateLimitRow {
  hits: number;
  reset_at_epoch: number;
}

export async function checkRateLimit(
  db: D1Database,
  bucketKey: string,
  maxHits: number,
  windowSec: number
): Promise<{ allowed: boolean; retryAfterSec: number }> {
  const nowSec = Math.floor(Date.now() / 1000);
  const nextReset = nowSec + windowSec;

  const row = await db
    .prepare(
      `INSERT INTO rate_limits (bucket_key, hits, reset_at_epoch)
       VALUES (?, 1, ?)
       ON CONFLICT(bucket_key) DO UPDATE SET
         hits = CASE WHEN rate_limits.reset_at_epoch <= ? THEN 1 ELSE rate_limits.hits + 1 END,
         reset_at_epoch = CASE WHEN rate_limits.reset_at_epoch <= ? THEN ? ELSE rate_limits.reset_at_epoch END
       RETURNING hits, reset_at_epoch`
    )
    .bind(bucketKey, nextReset, nowSec, nowSec, nextReset)
    .first<RateLimitRow>();

  const hits = row?.hits ?? 1;
  const resetAt = row?.reset_at_epoch ?? nextReset;
  const allowed = hits <= maxHits;
  const retryAfterSec = allowed ? 0 : Math.max(1, resetAt - nowSec);
  return { allowed, retryAfterSec };
}

export async function computeIpHash(request: Request, env: Env): Promise<string> {
  const ip = normalizeClientIp(request);
  const pepper = requirePepper(env);
  if (pepper) {
    return hashWithPepper(ip, pepper);
  }
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export interface AuditLogInput {
  request: Request;
  userId?: string | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  metadata?: Record<string, unknown>;
}

export async function recordAuditLog(
  db: D1Database,
  env: Env,
  entry: AuditLogInput
): Promise<void> {
  const ipHash = await computeIpHash(entry.request, env);
  const userAgent = (entry.request.headers.get('User-Agent') ?? 'unknown').slice(0, 200);
  const metadataJson = JSON.stringify(entry.metadata ?? {});

  await db
    .prepare(
      `INSERT INTO audit_logs (id, user_id, action, target_type, target_id, ip_hash, user_agent, metadata_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      crypto.randomUUID(),
      entry.userId ?? null,
      entry.action,
      entry.targetType,
      entry.targetId ?? null,
      ipHash,
      userAgent,
      metadataJson,
      new Date().toISOString()
    )
    .run();
}
