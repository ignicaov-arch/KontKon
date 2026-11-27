export async function getDashboardSummary(db: D1Database, userId: string) {
  const [companiesCount, batchStats, simCount, xmlCount, batches, sims, audits] =
    await Promise.all([
      db.prepare('SELECT COUNT(*) AS cnt FROM companies WHERE user_id = ?').bind(userId).first<{ cnt: number }>(),
      db
        .prepare(
          `SELECT COUNT(*) AS cnt, COALESCE(SUM(annual_savings_cents), 0) AS total_savings
           FROM reclassification_batches WHERE user_id = ?`
        )
        .bind(userId)
        .first<{ cnt: number; total_savings: number }>(),
      db.prepare('SELECT COUNT(*) AS cnt FROM tax_simulations WHERE user_id = ?').bind(userId).first<{ cnt: number }>(),
      db.prepare('SELECT COUNT(*) AS cnt FROM xml_audits WHERE user_id = ?').bind(userId).first<{ cnt: number }>(),
      db
        .prepare(
          `SELECT id, title, total_items, reduced_items, annual_savings_cents, created_at
           FROM reclassification_batches WHERE user_id = ? ORDER BY created_at DESC LIMIT 10`
        )
        .bind(userId)
        .all(),
      db
        .prepare(
          `SELECT id, year_ref, anexo_simples, recommended_regime, das_net_cents,
                  hibrido_net_cents, regular_net_cents, created_at
           FROM tax_simulations WHERE user_id = ? ORDER BY created_at DESC LIMIT 10`
        )
        .bind(userId)
        .all(),
      db
        .prepare(
          `SELECT id, doc_model, chave_acesso, emitente_cnpj, valor_documento_cents,
                  ibs_cbs_total_cents, status_conformidade, issues_count, created_at
           FROM xml_audits WHERE user_id = ? ORDER BY created_at DESC LIMIT 10`
        )
        .bind(userId)
        .all()
    ]);

  return {
    kpis: {
      companiesCount: companiesCount?.cnt ?? 0,
      batchesCount: batchStats?.cnt ?? 0,
      totalAnnualSavingsCents: batchStats?.total_savings ?? 0,
      simulationsCount: simCount?.cnt ?? 0,
      xmlAuditsCount: xmlCount?.cnt ?? 0
    },
    recentBatches: batches.results ?? [],
    recentSimulations: sims.results ?? [],
    recentXmlAudits: audits.results ?? []
  };
}
