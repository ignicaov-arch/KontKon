import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const SQL_ROOT = path.resolve('tools/receita-federal-rtc/calculadora-rtc-regime-regular/flyway/sql');
const OUT_FILE = path.resolve('migrations/0002_rfb_official_seed.sql');

function escSql(val) {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'number') return Number.isFinite(val) ? String(Math.trunc(val)) : 'NULL';
  return `'${String(val).replace(/'/g, "''")}'`;
}

function buildMemoryDb() {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = OFF;');
  db.exec(fs.readFileSync(path.join(SQL_ROOT, 'criacao/B0001__sistema_tributario_completo.sql'), 'utf8'));
  const maintDir = path.join(SQL_ROOT, 'manutencao');
  for (const f of fs.readdirSync(maintDir).filter((n) => n.endsWith('.sql')).sort()) {
    const raw = fs.readFileSync(path.join(maintDir, f), 'utf8')
      .replace(/\bPRAGMA\s+foreign_keys\s*=\s*(?:ON|1)\s*;/gi, 'PRAGMA foreign_keys = OFF;');
    try { db.exec(`PRAGMA foreign_keys = OFF;\n${raw}`); } catch { /* noop */ }
  }
  return db;
}

function writeChunkedInserts(out, table, cols, rows, chunkSize = 80) {
  for (let i = 0; i < rows.length; i += chunkSize) {
    const slice = rows.slice(i, i + chunkSize);
    const values = slice.map((r) => `(${cols.map((c) => escSql(r[c])).join(', ')})`).join(',\n');
    out.push(`INSERT OR REPLACE INTO ${table} (${cols.join(', ')}) VALUES\n${values};\n`);
  }
}

function main() {
  const db = buildMemoryDb();
  const ufs = db.prepare('SELECT UF_CD as uf_cd, UF_SIGLA as uf_sigla, UF_NOME as uf_nome FROM UF ORDER BY UF_CD').all();
  const sits = db.prepare('SELECT SITR_ID as sitr_id, SITR_CD as sitr_cd, SITR_DESCRICAO as sitr_descricao FROM SITUACAO_TRIBUTARIA ORDER BY SITR_ID').all();

  const cltrs = db.prepare(`
    SELECT c.CLTR_ID as cltr_id, c.CLTR_CD as cltr_cd, s.SITR_CD as sitr_cd,
           c.CLTR_DESCRICAO as cltr_descricao, c.CLTR_TIPO_ALIQUOTA as tipo_aliquota,
           c.CLTR_NOMENCLATURA as nomenclatura,
           COALESCE(CAST(ROUND(MAX(CASE WHEN pr.PERE_TBTO_ID = 2 THEN pr.PERE_VALOR END) * 100) AS INTEGER), 0) as perc_red_cbs_bps,
           COALESCE(CAST(ROUND(MAX(CASE WHEN pr.PERE_TBTO_ID = 3 THEN pr.PERE_VALOR END) * 100) AS INTEGER), 0) as perc_red_ibs_uf_bps,
           COALESCE(CAST(ROUND(MAX(CASE WHEN pr.PERE_TBTO_ID = 4 THEN pr.PERE_VALOR END) * 100) AS INTEGER), 0) as perc_red_ibs_mun_bps,
           COALESCE(c.CLTR_IN_APROPRIACAO_CREDITOS_ADQUIRENTES_CBS, 1) as credito_adquirente_cbs,
           COALESCE(c.CLTR_IN_APROPRIACAO_CREDITOS_ADQUIRENTES_IBS, 1) as credito_adquirente_ibs,
           MIN(a.ANXO_NUMERO) as anexo_numero,
           MIN(fl.FDLG_TEXTO_CURTO) as fundamentacao_curta,
           MIN(fl.FDLG_REFERENCIA_NORMATIVA) as referencia_normativa
    FROM CLASSIFICACAO_TRIBUTARIA c
    JOIN SITUACAO_TRIBUTARIA s ON s.SITR_ID = c.CLTR_SITR_ID
    LEFT JOIN PERCENTUAL_REDUCAO pr ON pr.PERE_CLTR_ID = c.CLTR_ID AND (pr.PERE_FIM_VIGENCIA IS NULL OR pr.PERE_FIM_VIGENCIA >= '2026-01-01')
    LEFT JOIN FUNDAMENTACAO_CLASSIFICACAO fc ON fc.FDCL_CLTR_ID = c.CLTR_ID
    LEFT JOIN FUNDAMENTACAO_LEGAL fl ON fl.FDLG_ID = fc.FDCL_FDLG_ID
    LEFT JOIN NCM_APLICAVEL na ON na.NCMA_CLTR_ID = c.CLTR_ID
    LEFT JOIN ANEXO a ON a.ANXO_ID = na.NCMA_ANXO_ID
    WHERE c.CLTR_INICIO_VIGENCIA <= '2026-12-31'
      AND (c.CLTR_FIM_VIGENCIA IS NULL OR c.CLTR_FIM_VIGENCIA >= '2026-01-01')
    GROUP BY c.CLTR_CD
    ORDER BY c.CLTR_ID
  `).all();

  const ncms = db.prepare(`
    SELECT na.NCMA_NCM_CD as ncm_prefix, c.CLTR_CD as cltr_cd, a.ANXO_NUMERO as anexo_numero,
           0 as is_excecao, COALESCE(n.NCM_DESCRICAO, a.ANXO_TEXTO_ITEM, c.CLTR_DESCRICAO) as descricao
    FROM NCM_APLICAVEL na
    JOIN CLASSIFICACAO_TRIBUTARIA c ON c.CLTR_ID = na.NCMA_CLTR_ID
    LEFT JOIN ANEXO a ON a.ANXO_ID = na.NCMA_ANXO_ID
    LEFT JOIN NCM n ON n.NCM_CD = na.NCMA_NCM_CD
    UNION ALL
    SELECT ex.ENCM_NCM_CD as ncm_prefix, c.CLTR_CD as cltr_cd, a.ANXO_NUMERO as anexo_numero,
           1 as is_excecao, COALESCE(n.NCM_DESCRICAO, 'Excecao legal NCM aplicada pela RFB') as descricao
    FROM EXCECAO_NCM_APLICAVEL ex
    JOIN NCM_APLICAVEL na ON na.NCMA_ID = ex.ENCM_NCMA_ID
    JOIN CLASSIFICACAO_TRIBUTARIA c ON c.CLTR_ID = na.NCMA_CLTR_ID
    LEFT JOIN ANEXO a ON a.ANXO_ID = na.NCMA_ANXO_ID
    LEFT JOIN NCM n ON n.NCM_CD = ex.ENCM_NCM_CD
  `).all();

  const nbs = db.prepare(`
    SELECT nb.NBSA_NBS_CD as nbs_prefix, c.CLTR_CD as cltr_cd, a.ANXO_NUMERO as anexo_numero,
           0 as is_excecao, COALESCE(s.NBS_DESCRICAO, a.ANXO_TEXTO_ITEM, c.CLTR_DESCRICAO) as descricao
    FROM NBS_APLICAVEL nb
    JOIN CLASSIFICACAO_TRIBUTARIA c ON c.CLTR_ID = nb.NBSA_CLTR_ID
    LEFT JOIN ANEXO a ON a.ANXO_ID = nb.NBSA_ANXO_ID
    LEFT JOIN NBS s ON s.NBS_CD = nb.NBSA_NBS_CD
  `).all();

  const transicao = [
    { ano: 2026, cbs_bps: 90, ibs_uf_bps: 10, ibs_mun_bps: 0, nota_transicao: 'Aliquota-teste 2026 (0,9% CBS + 0,1% IBS UF) compensavel com PIS/COFINS.' },
    { ano: 2027, cbs_bps: 880, ibs_uf_bps: 5, ibs_mun_bps: 5, nota_transicao: 'Entrada integral CBS e extincao PIS/COFINS; IBS simbolico 0,1%.' },
    { ano: 2028, cbs_bps: 880, ibs_uf_bps: 5, ibs_mun_bps: 5, nota_transicao: 'Manutencao CBS integral e IBS em 0,1% antes da escada estadual/municipal.' },
    { ano: 2029, cbs_bps: 880, ibs_uf_bps: 160, ibs_mun_bps: 20, nota_transicao: 'Inicio da reducao de 10% ao ano em ICMS/ISS e subida gradual do IBS.' },
    { ano: 2030, cbs_bps: 880, ibs_uf_bps: 320, ibs_mun_bps: 40, nota_transicao: '20% de migracao ICMS/ISS para IBS estadual e municipal.' },
    { ano: 2031, cbs_bps: 880, ibs_uf_bps: 480, ibs_mun_bps: 60, nota_transicao: '30% de migracao ICMS/ISS para IBS.' },
    { ano: 2032, cbs_bps: 880, ibs_uf_bps: 640, ibs_mun_bps: 80, nota_transicao: '40% de migracao ICMS/ISS antes da extincao final.' },
    { ano: 2033, cbs_bps: 880, ibs_uf_bps: 1470, ibs_mun_bps: 300, nota_transicao: 'Vigencia plena IVA Dual (referencia ~26,5% CBS + IBS) sem ICMS/ISS.' }
  ];

  const out = ['-- Official Receita Federal RTC SQLite Seed for KontKon D1\n'];
  writeChunkedInserts(out, 'rfb_ufs', ['uf_cd', 'uf_sigla', 'uf_nome'], ufs);
  writeChunkedInserts(out, 'rfb_situacoes', ['sitr_id', 'sitr_cd', 'sitr_descricao'], sits);
  writeChunkedInserts(out, 'rfb_classificacoes', [
    'cltr_id', 'cltr_cd', 'sitr_cd', 'cltr_descricao', 'tipo_aliquota', 'nomenclatura',
    'perc_red_cbs_bps', 'perc_red_ibs_uf_bps', 'perc_red_ibs_mun_bps',
    'credito_adquirente_cbs', 'credito_adquirente_ibs', 'anexo_numero', 'fundamentacao_curta', 'referencia_normativa'
  ], cltrs);
  out.push('DELETE FROM rfb_ncm_regras WHERE id > 0;\n');
  writeChunkedInserts(out, 'rfb_ncm_regras', ['ncm_prefix', 'cltr_cd', 'anexo_numero', 'is_excecao', 'descricao'], ncms);
  out.push('DELETE FROM rfb_nbs_regras WHERE id > 0;\n');
  writeChunkedInserts(out, 'rfb_nbs_regras', ['nbs_prefix', 'cltr_cd', 'anexo_numero', 'is_excecao', 'descricao'], nbs);
  writeChunkedInserts(out, 'rfb_aliquotas_transicao', ['ano', 'cbs_bps', 'ibs_uf_bps', 'ibs_mun_bps', 'nota_transicao'], transicao);

  fs.writeFileSync(OUT_FILE, out.join('\n'), 'utf8');
  console.log({ ufs: ufs.length, sits: sits.length, cltrs: cltrs.length, ncms: ncms.length, nbs: nbs.length, bytes: fs.statSync(OUT_FILE).size });
}

main();
