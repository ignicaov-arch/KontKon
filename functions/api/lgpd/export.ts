import { escapeCsvCell } from '../../../src/shared/validationSchemas.ts';
import { recordAuditLog } from '../../_lib/rateLimitAndAudit.ts';
import { jsonResponse } from '../../_lib/types.ts';
import type { AppData, Env } from '../../_lib/types.ts';

interface UserExportRow {
  id: string;
  email: string;
  name: string;
  crc_register: string | null;
  office_name: string | null;
  created_at: string;
}

export const onRequestGet: PagesFunction<Env, string, AppData> = async ({
  request,
  env,
  data
}) => {
  if (!data.auth) {
    return jsonResponse({ error: 'Nao autenticado' }, 401);
  }

  const userId = data.auth.userId;
  const url = new URL(request.url);
  const format = url.searchParams.get('format')?.toLowerCase() === 'csv' ? 'csv' : 'json';

  const [user, companies, batches, simulations, audits, consents] = await Promise.all([
    env.DB.prepare(
      'SELECT id, email, name, crc_register, office_name, created_at FROM users WHERE id = ? LIMIT 1'
    )
      .bind(userId)
      .first<UserExportRow>(),
    env.DB.prepare(
      'SELECT id, cnpj, razao_social, nome_fantasia, regime_atual, uf_sigla, rbt12_cents, folha12_cents, created_at FROM companies WHERE user_id = ?'
    )
      .bind(userId)
      .all(),
    env.DB.prepare(
      'SELECT id, company_id, title, total_items, reduced_items, annual_savings_cents, created_at FROM reclassification_batches WHERE user_id = ?'
    )
      .bind(userId)
      .all(),
    env.DB.prepare(
      'SELECT id, company_id, year_ref, anexo_simples, recommended_regime, das_net_cents, hibrido_net_cents, regular_net_cents, created_at FROM tax_simulations WHERE user_id = ?'
    )
      .bind(userId)
      .all(),
    env.DB.prepare(
      'SELECT id, company_id, doc_model, chave_acesso, valor_documento_cents, ibs_cbs_total_cents, status_conformidade, created_at FROM xml_audits WHERE user_id = ?'
    )
      .bind(userId)
      .all(),
    env.DB.prepare(
      'SELECT id, policy_version, categories_json, consented_at_utc FROM consent_logs WHERE user_id = ?'
    )
      .bind(userId)
      .all()
  ]);

  await recordAuditLog(env.DB, env, {
    request,
    userId,
    action: 'lgpd.export',
    targetType: 'user',
    targetId: userId,
    metadata: { format }
  });

  if (format === 'csv') {
    const lines: string[] = [
      ['categoria', 'id', 'referencia', 'detalhe', 'data_utc'].map(escapeCsvCell).join(',')
    ];
    if (user) {
      lines.push(
        ['usuario', user.id, user.email, user.name, user.created_at].map(escapeCsvCell).join(',')
      );
    }
    for (const c of (companies.results ?? []) as Array<Record<string, unknown>>) {
      lines.push(
        ['empresa', String(c.id), String(c.cnpj), String(c.razao_social), String(c.created_at)]
          .map(escapeCsvCell)
          .join(',')
      );
    }
    for (const b of (batches.results ?? []) as Array<Record<string, unknown>>) {
      lines.push(
        ['reclassificacao', String(b.id), String(b.title), String(b.annual_savings_cents), String(b.created_at)]
          .map(escapeCsvCell)
          .join(',')
      );
    }
    for (const s of (simulations.results ?? []) as Array<Record<string, unknown>>) {
      lines.push(
        ['simulacao', String(s.id), String(s.year_ref), String(s.recommended_regime), String(s.created_at)]
          .map(escapeCsvCell)
          .join(',')
      );
    }
    for (const a of (audits.results ?? []) as Array<Record<string, unknown>>) {
      lines.push(
        ['auditoria_xml', String(a.id), String(a.doc_model), String(a.status_conformidade), String(a.created_at)]
          .map(escapeCsvCell)
          .join(',')
      );
    }
    return new Response(lines.join('\r\n'), {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="kontkon-lgpd-export.csv"',
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff'
      }
    });
  }

  return jsonResponse({
    exportedAt: new Date().toISOString(),
    user,
    companies: companies.results ?? [],
    reclassificationBatches: batches.results ?? [],
    taxSimulations: simulations.results ?? [],
    xmlAudits: audits.results ?? [],
    consentLogs: consents.results ?? []
  });
};
