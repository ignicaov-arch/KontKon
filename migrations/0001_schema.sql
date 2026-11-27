PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  crc_register TEXT,
  office_name TEXT,
  password_hash TEXT NOT NULL,
  token_version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  ip_hash TEXT NOT NULL,
  user_agent TEXT NOT NULL,
  idle_expires_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  revoked_at TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);

CREATE TABLE IF NOT EXISTS rate_limits (
  bucket_key TEXT PRIMARY KEY,
  hits INTEGER NOT NULL,
  reset_at_epoch INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS companies (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  cnpj TEXT NOT NULL,
  razao_social TEXT NOT NULL,
  nome_fantasia TEXT,
  regime_atual TEXT NOT NULL,
  cnae_principal TEXT,
  uf_sigla TEXT NOT NULL,
  municipio_codigo INTEGER,
  rbt12_cents INTEGER NOT NULL DEFAULT 0,
  folha12_cents INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(user_id, cnpj),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_companies_user_id ON companies(user_id);

CREATE TABLE IF NOT EXISTS reclassification_batches (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  company_id TEXT,
  title TEXT NOT NULL,
  total_items INTEGER NOT NULL,
  reduced_items INTEGER NOT NULL,
  annual_savings_cents INTEGER NOT NULL,
  results_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_reclass_user_id ON reclassification_batches(user_id);
CREATE INDEX IF NOT EXISTS idx_reclass_company_id ON reclassification_batches(company_id);

CREATE TABLE IF NOT EXISTS tax_simulations (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  company_id TEXT,
  year_ref INTEGER NOT NULL,
  anexo_simples TEXT NOT NULL,
  rbt12_cents INTEGER NOT NULL,
  folha12_cents INTEGER NOT NULL,
  receita_mensal_cents INTEGER NOT NULL,
  creditos_insumos_cents INTEGER NOT NULL,
  pct_clientes_b2b_bps INTEGER NOT NULL,
  recommended_regime TEXT NOT NULL,
  das_net_cents INTEGER NOT NULL,
  hibrido_net_cents INTEGER NOT NULL,
  regular_net_cents INTEGER NOT NULL,
  details_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_sim_user_id ON tax_simulations(user_id);
CREATE INDEX IF NOT EXISTS idx_sim_company_id ON tax_simulations(company_id);

CREATE TABLE IF NOT EXISTS xml_audits (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  company_id TEXT,
  doc_model TEXT NOT NULL,
  chave_acesso TEXT,
  emitente_cnpj TEXT,
  valor_documento_cents INTEGER NOT NULL,
  ibs_cbs_total_cents INTEGER NOT NULL,
  status_conformidade TEXT NOT NULL,
  issues_count INTEGER NOT NULL,
  report_json TEXT NOT NULL,
  generated_ibscbs_xml TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_xml_user_id ON xml_audits(user_id);
CREATE INDEX IF NOT EXISTS idx_xml_company_id ON xml_audits(company_id);

CREATE TABLE IF NOT EXISTS consent_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  anon_id TEXT NOT NULL,
  policy_version TEXT NOT NULL,
  categories_json TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  consented_at_utc TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_consent_user_id ON consent_logs(user_id);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  ip_hash TEXT NOT NULL,
  user_agent TEXT NOT NULL,
  metadata_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_audit_user_id ON audit_logs(user_id);

CREATE TABLE IF NOT EXISTS rfb_ufs (
  uf_cd INTEGER PRIMARY KEY,
  uf_sigla TEXT NOT NULL UNIQUE,
  uf_nome TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS rfb_situacoes (
  sitr_id INTEGER PRIMARY KEY,
  sitr_cd TEXT NOT NULL,
  sitr_descricao TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS rfb_classificacoes (
  cltr_id INTEGER PRIMARY KEY,
  cltr_cd TEXT NOT NULL,
  sitr_cd TEXT NOT NULL,
  cltr_descricao TEXT NOT NULL,
  tipo_aliquota TEXT NOT NULL,
  nomenclatura TEXT,
  perc_red_cbs_bps INTEGER NOT NULL DEFAULT 0,
  perc_red_ibs_uf_bps INTEGER NOT NULL DEFAULT 0,
  perc_red_ibs_mun_bps INTEGER NOT NULL DEFAULT 0,
  credito_adquirente_cbs INTEGER NOT NULL DEFAULT 1,
  credito_adquirente_ibs INTEGER NOT NULL DEFAULT 1,
  anexo_numero TEXT,
  fundamentacao_curta TEXT,
  referencia_normativa TEXT
);
CREATE INDEX IF NOT EXISTS idx_rfb_cltr_cd ON rfb_classificacoes(cltr_cd);

CREATE TABLE IF NOT EXISTS rfb_ncm_regras (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ncm_prefix TEXT NOT NULL,
  cltr_cd TEXT NOT NULL,
  anexo_numero TEXT,
  is_excecao INTEGER NOT NULL DEFAULT 0,
  descricao TEXT
);
CREATE INDEX IF NOT EXISTS idx_rfb_ncm_prefix ON rfb_ncm_regras(ncm_prefix);

CREATE TABLE IF NOT EXISTS rfb_nbs_regras (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nbs_prefix TEXT NOT NULL,
  cltr_cd TEXT NOT NULL,
  anexo_numero TEXT,
  is_excecao INTEGER NOT NULL DEFAULT 0,
  descricao TEXT
);
CREATE INDEX IF NOT EXISTS idx_rfb_nbs_prefix ON rfb_nbs_regras(nbs_prefix);

CREATE TABLE IF NOT EXISTS rfb_aliquotas_transicao (
  ano INTEGER PRIMARY KEY,
  cbs_bps INTEGER NOT NULL,
  ibs_uf_bps INTEGER NOT NULL,
  ibs_mun_bps INTEGER NOT NULL,
  nota_transicao TEXT NOT NULL
);
