import { searchRfbCatalog } from '../_lib/rfbCatalogRepository.ts';
import { jsonResponse } from '../_lib/types.ts';
import type { AppData, Env } from '../_lib/types.ts';

function parseTipoParam(raw: string | null): 'ALL' | 'NCM' | 'NBS' {
  const upper = (raw ?? 'ALL').trim().toUpperCase();
  if (upper === 'NCM' || upper === 'NBS') return upper;
  return 'ALL';
}

export const onRequestGet: PagesFunction<Env, string, AppData> = async ({ request, env }) => {
  const url = new URL(request.url);
  const query = (url.searchParams.get('q') ?? '').trim().slice(0, 80);
  const tipo = parseTipoParam(url.searchParams.get('tipo'));

  const results = await searchRfbCatalog(env.DB, query, tipo);
  return jsonResponse({
    query,
    tipo,
    ...results
  });
};
