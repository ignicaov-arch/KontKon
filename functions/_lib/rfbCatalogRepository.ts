import type { NomenclatureMatch, TaxClassRule } from '../../src/shared/contracts.ts';
import { mapClassRow, mapPrefixRow, type ClassRow, type PrefixRow } from './rfbRepository.ts';

export async function searchRfbCatalog(
  db: D1Database,
  query: string,
  tipo: 'ALL' | 'NCM' | 'NBS'
): Promise<{
  classificacoes: TaxClassRule[];
  ncmRegras: NomenclatureMatch[];
  nbsRegras: NomenclatureMatch[];
}> {
  const clean = query.trim().slice(0, 80);
  const likeTerm = `%${clean}%`;

  const classRes = await db
    .prepare(
      `SELECT cltr_id, cltr_cd, sitr_cd, cltr_descricao, tipo_aliquota, nomenclatura,
              perc_red_cbs_bps, perc_red_ibs_uf_bps, perc_red_ibs_mun_bps,
              credito_adquirente_cbs, credito_adquirente_ibs, anexo_numero,
              fundamentacao_curta, referencia_normativa
       FROM rfb_classificacoes
       WHERE (? = '' OR cltr_cd LIKE ? OR cltr_descricao LIKE ? OR COALESCE(fundamentacao_curta, '') LIKE ?)
       ORDER BY cltr_id ASC
       LIMIT 40`
    )
    .bind(clean, likeTerm, likeTerm, likeTerm)
    .all<ClassRow>();

  const ncmRegras =
    tipo === 'NBS'
      ? []
      : (
          (
            await db
              .prepare(
                `SELECT ncm_prefix AS code, cltr_cd, anexo_numero, is_excecao, descricao
                 FROM rfb_ncm_regras
                 WHERE (? = '' OR ncm_prefix LIKE ? OR COALESCE(descricao, '') LIKE ? OR cltr_cd LIKE ?)
                 ORDER BY ncm_prefix ASC
                 LIMIT 40`
              )
              .bind(clean, likeTerm, likeTerm, likeTerm)
              .all<PrefixRow>()
          ).results ?? []
        ).map(mapPrefixRow);

  const nbsRegras =
    tipo === 'NCM'
      ? []
      : (
          (
            await db
              .prepare(
                `SELECT nbs_prefix AS code, cltr_cd, anexo_numero, is_excecao, descricao
                 FROM rfb_nbs_regras
                 WHERE (? = '' OR nbs_prefix LIKE ? OR COALESCE(descricao, '') LIKE ? OR cltr_cd LIKE ?)
                 ORDER BY nbs_prefix ASC
                 LIMIT 40`
              )
              .bind(clean, likeTerm, likeTerm, likeTerm)
              .all<PrefixRow>()
          ).results ?? []
        ).map(mapPrefixRow);

  return {
    classificacoes: (classRes.results ?? []).map(mapClassRow),
    ncmRegras,
    nbsRegras
  };
}
