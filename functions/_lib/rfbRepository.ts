import type { NomenclatureMatch, TaxClassRule } from '../../src/shared/contracts.ts';

export interface ClassRow {
  cltr_id: number;
  cltr_cd: string;
  sitr_cd: string;
  cltr_descricao: string;
  tipo_aliquota: string;
  nomenclatura: string | null;
  perc_red_cbs_bps: number;
  perc_red_ibs_uf_bps: number;
  perc_red_ibs_mun_bps: number;
  credito_adquirente_cbs: number;
  credito_adquirente_ibs: number;
  anexo_numero: string | null;
  fundamentacao_curta: string | null;
  referencia_normativa: string | null;
}

export interface PrefixRow {
  code: string;
  cltr_cd: string;
  anexo_numero: string | null;
  is_excecao: number;
  descricao: string | null;
}

export interface TransitionRate {
  ano: number;
  cbsBps: number;
  ibsUfBps: number;
  ibsMunBps: number;
  notaTransicao: string;
}

export function mapClassRow(r: ClassRow): TaxClassRule {
  return {
    cltrId: r.cltr_id,
    cltrCd: r.cltr_cd,
    sitrCd: r.sitr_cd,
    cltrDescricao: r.cltr_descricao,
    tipoAliquota: r.tipo_aliquota,
    nomenclatura: r.nomenclatura,
    percRedCbsBps: r.perc_red_cbs_bps,
    percRedIbsUfBps: r.perc_red_ibs_uf_bps,
    percRedIbsMunBps: r.perc_red_ibs_mun_bps,
    creditoAdquirenteCbs: r.credito_adquirente_cbs,
    creditoAdquirenteIbs: r.credito_adquirente_ibs,
    anexoNumero: r.anexo_numero,
    fundamentacaoCurta: r.fundamentacao_curta,
    referenciaNormativa: r.referencia_normativa
  };
}

export function mapPrefixRow(r: PrefixRow): NomenclatureMatch {
  return {
    code: r.code,
    cltrCd: r.cltr_cd,
    anexoNumero: r.anexo_numero,
    isExcecao: Number(r.is_excecao) === 1,
    descricao: r.descricao ?? ''
  };
}

export async function lookupNomenclatureRules(
  db: D1Database,
  items: readonly { tipoItem: 'NCM' | 'NBS'; codigoFiscal: string }[]
): Promise<{
  rules: TaxClassRule[];
  ncmMatches: NomenclatureMatch[];
  nbsMatches: NomenclatureMatch[];
  defaultRule: TaxClassRule | null;
}> {
  const ncmCodes = [...new Set(items.filter((i) => i.tipoItem === 'NCM').map((i) => i.codigoFiscal))];
  const nbsCodes = [...new Set(items.filter((i) => i.tipoItem === 'NBS').map((i) => i.codigoFiscal))];

  const ncmStmts = ncmCodes.map((code) =>
    db
      .prepare(
        `SELECT ncm_prefix AS code, cltr_cd, anexo_numero, is_excecao, descricao
         FROM rfb_ncm_regras
         WHERE ncm_prefix IN (?, ?, ?, ?)
         ORDER BY LENGTH(ncm_prefix) DESC, is_excecao ASC`
      )
      .bind(code, code.slice(0, 6), code.slice(0, 4), code.slice(0, 8))
  );

  const nbsStmts = nbsCodes.map((code) =>
    db
      .prepare(
        `SELECT nbs_prefix AS code, cltr_cd, anexo_numero, is_excecao, descricao
         FROM rfb_nbs_regras
         WHERE nbs_prefix IN (?, ?, ?, ?)
         ORDER BY LENGTH(nbs_prefix) DESC, is_excecao ASC`
      )
      .bind(code, code.slice(0, 6), code.slice(0, 5), code.slice(0, 4))
  );

  const ncmResults = ncmStmts.length > 0 ? await db.batch<PrefixRow>(ncmStmts) : [];
  const nbsResults = nbsStmts.length > 0 ? await db.batch<PrefixRow>(nbsStmts) : [];

  const classRes = await db
    .prepare(
      `SELECT cltr_id, cltr_cd, sitr_cd, cltr_descricao, tipo_aliquota, nomenclatura,
              perc_red_cbs_bps, perc_red_ibs_uf_bps, perc_red_ibs_mun_bps,
              credito_adquirente_cbs, credito_adquirente_ibs, anexo_numero,
              fundamentacao_curta, referencia_normativa
       FROM rfb_classificacoes
       ORDER BY cltr_id ASC`
    )
    .all<ClassRow>();

  const rules = (classRes.results ?? []).map(mapClassRow);
  return {
    rules,
    ncmMatches: ncmResults.flatMap((res) => (res.results ?? []).map(mapPrefixRow)),
    nbsMatches: nbsResults.flatMap((res) => (res.results ?? []).map(mapPrefixRow)),
    defaultRule: rules.find((r) => r.cltrCd === '000001') ?? null
  };
}

export async function getTransitionRate(db: D1Database, ano: number): Promise<TransitionRate | null> {
  const row = await db
    .prepare(
      `SELECT ano, cbs_bps, ibs_uf_bps, ibs_mun_bps, nota_transicao
       FROM rfb_aliquotas_transicao WHERE ano = ? LIMIT 1`
    )
    .bind(ano)
    .first<{ ano: number; cbs_bps: number; ibs_uf_bps: number; ibs_mun_bps: number; nota_transicao: string }>();

  if (!row) return null;
  return {
    ano: row.ano,
    cbsBps: row.cbs_bps,
    ibsUfBps: row.ibs_uf_bps,
    ibsMunBps: row.ibs_mun_bps,
    notaTransicao: row.nota_transicao
  };
}
