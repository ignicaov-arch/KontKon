import type { CompanyRecord } from '../../src/shared/contracts.ts';

interface CompanyRow {
  id: string;
  cnpj: string;
  razao_social: string;
  nome_fantasia: string | null;
  regime_atual: 'simples' | 'presumido' | 'real';
  cnae_principal: string | null;
  uf_sigla: string;
  rbt12_cents: number;
  folha12_cents: number;
  created_at: string;
}

export interface CompanyCreateInput {
  cnpj: string;
  razaoSocial: string;
  nomeFantasia?: string;
  regimeAtual: 'simples' | 'presumido' | 'real';
  cnaePrincipal?: string;
  ufSigla: string;
  rbt12Cents: number;
  folha12Cents: number;
}

function mapCompany(r: CompanyRow): CompanyRecord {
  return {
    id: r.id,
    cnpj: r.cnpj,
    razaoSocial: r.razao_social,
    nomeFantasia: r.nome_fantasia,
    regimeAtual: r.regime_atual,
    cnaePrincipal: r.cnae_principal,
    ufSigla: r.uf_sigla,
    rbt12Cents: r.rbt12_cents,
    folha12Cents: r.folha12_cents,
    createdAt: r.created_at
  };
}

export async function listCompanies(db: D1Database, userId: string): Promise<CompanyRecord[]> {
  const res = await db
    .prepare(
      `SELECT id, cnpj, razao_social, nome_fantasia, regime_atual, cnae_principal,
              uf_sigla, rbt12_cents, folha12_cents, created_at
       FROM companies WHERE user_id = ? ORDER BY created_at DESC LIMIT 100`
    )
    .bind(userId)
    .all<CompanyRow>();
  return (res.results ?? []).map(mapCompany);
}

export async function findCompanyById(
  db: D1Database,
  userId: string,
  companyId: string
): Promise<CompanyRecord | null> {
  const row = await db
    .prepare(
      `SELECT id, cnpj, razao_social, nome_fantasia, regime_atual, cnae_principal,
              uf_sigla, rbt12_cents, folha12_cents, created_at
       FROM companies WHERE id = ? AND user_id = ? LIMIT 1`
    )
    .bind(companyId, userId)
    .first<CompanyRow>();
  return row ? mapCompany(row) : null;
}

export async function createCompany(
  db: D1Database,
  userId: string,
  input: CompanyCreateInput
): Promise<CompanyRecord> {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const cleanCnpj = input.cnpj.replace(/\D/g, '');
  await db
    .prepare(
      `INSERT INTO companies (
        id, user_id, cnpj, razao_social, nome_fantasia, regime_atual,
        cnae_principal, uf_sigla, rbt12_cents, folha12_cents, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id, userId, cleanCnpj, input.razaoSocial, input.nomeFantasia ?? null,
      input.regimeAtual, input.cnaePrincipal ?? null, input.ufSigla,
      input.rbt12Cents, input.folha12Cents, now, now
    )
    .run();

  return {
    id, cnpj: cleanCnpj, razaoSocial: input.razaoSocial,
    nomeFantasia: input.nomeFantasia ?? null, regimeAtual: input.regimeAtual,
    cnaePrincipal: input.cnaePrincipal ?? null, ufSigla: input.ufSigla,
    rbt12Cents: input.rbt12Cents, folha12Cents: input.folha12Cents, createdAt: now
  };
}

export async function updateCompany(
  db: D1Database,
  userId: string,
  companyId: string,
  patch: Partial<CompanyCreateInput>
): Promise<CompanyRecord | null> {
  const existing = await findCompanyById(db, userId, companyId);
  if (!existing) return null;
  const next = {
    cnpj: patch.cnpj ? patch.cnpj.replace(/\D/g, '') : existing.cnpj,
    razaoSocial: patch.razaoSocial ?? existing.razaoSocial,
    nomeFantasia: patch.nomeFantasia !== undefined ? patch.nomeFantasia : existing.nomeFantasia,
    regimeAtual: patch.regimeAtual ?? existing.regimeAtual,
    cnaePrincipal: patch.cnaePrincipal !== undefined ? patch.cnaePrincipal : existing.cnaePrincipal,
    ufSigla: patch.ufSigla ?? existing.ufSigla,
    rbt12Cents: patch.rbt12Cents ?? existing.rbt12Cents,
    folha12Cents: patch.folha12Cents ?? existing.folha12Cents
  };
  await db
    .prepare(
      `UPDATE companies
       SET cnpj = ?, razao_social = ?, nome_fantasia = ?, regime_atual = ?,
           cnae_principal = ?, uf_sigla = ?, rbt12_cents = ?, folha12_cents = ?, updated_at = ?
       WHERE id = ? AND user_id = ?`
    )
    .bind(
      next.cnpj, next.razaoSocial, next.nomeFantasia, next.regimeAtual,
      next.cnaePrincipal, next.ufSigla, next.rbt12Cents, next.folha12Cents,
      new Date().toISOString(), companyId, userId
    )
    .run();
  return { ...existing, ...next };
}

export async function deleteCompany(
  db: D1Database,
  userId: string,
  companyId: string
): Promise<boolean> {
  const res = await db
    .prepare('DELETE FROM companies WHERE id = ? AND user_id = ?')
    .bind(companyId, userId)
    .run();
  return (res.meta?.changes ?? 0) > 0;
}
