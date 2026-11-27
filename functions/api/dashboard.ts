import { getDashboardSummary } from '../_lib/dashboardRepository.ts';
import { jsonResponse } from '../_lib/types.ts';
import type { AppData, Env } from '../_lib/types.ts';

export const onRequestGet: PagesFunction<Env, string, AppData> = async ({ env, data }) => {
  if (!data.auth) {
    return jsonResponse({ error: 'Nao autenticado' }, 401);
  }
  const summary = await getDashboardSummary(env.DB, data.auth.userId);
  return jsonResponse(summary);
};
