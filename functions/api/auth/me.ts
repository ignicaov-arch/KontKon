import { jsonResponse } from '../../_lib/types.ts';
import type { AppData, Env } from '../../_lib/types.ts';

export const onRequestGet: PagesFunction<Env, string, AppData> = async ({ data }) => {
  if (!data.auth) {
    return jsonResponse({ error: 'Nao autenticado' }, 401);
  }
  return jsonResponse({
    user: {
      id: data.auth.userId,
      email: data.auth.email,
      name: data.auth.name,
      crcRegister: data.auth.crcRegister,
      officeName: data.auth.officeName
    }
  });
};
