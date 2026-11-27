import { beforeEach, describe, expect, it } from 'vitest';
import { PBKDF2_ITERATIONS } from '../../functions/_lib/passwordHash.ts';
import type { Env } from '../../functions/_lib/types.ts';
import type { DatabaseSync } from 'node:sqlite';
import { DEMO_SCENARIOS } from '../../src/domain/fixtures/demoScenarios.ts';
import { createTestD1Env, dispatchEdgeRequest } from '../helpers/d1SqliteAdapter.ts';

function extractSessionCookie(res: Response): string {
  const raw = res.headers.get('Set-Cookie') ?? '';
  const match = raw.match(/(?:__Host-session|kontkon_session)=[^;]+/);
  return match ? match[0] : '';
}

function makeReq(pathUrl: string, opts: RequestInit = {}): Request {
  const headers = new Headers(opts.headers);
  if (!headers.has('CF-Connecting-IP')) headers.set('CF-Connecting-IP', '203.0.113.10');
  if (opts.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  return new Request(`https://kontkon.pages.dev${pathUrl}`, { ...opts, headers });
}

describe('Request Specs Reais (D1 SQLite + API Edge + 5 Contratos Hostis AppSec)', () => {
  let sqlite: DatabaseSync;
  let env: Env;

  beforeEach(() => {
    const setup = createTestD1Env();
    sqlite = setup.sqlite;
    env = setup.env;
  });

  it('quando executa ciclo completo autenticado, persiste empresas, 3 motores e cumpre LGPD Art. 18', async () => {
    const health = await dispatchEdgeRequest(env, makeReq('/api/health'));
    expect(health.status).toBe(200);
    const healthHead = await dispatchEdgeRequest(env, makeReq('/api/health', { method: 'HEAD' }));
    expect(healthHead.status).toBe(200);

    const optOk = await dispatchEdgeRequest(env, makeReq('/api/health', {
      method: 'OPTIONS',
      headers: { Origin: 'https://kontkon.pages.dev' }
    }));
    expect(optOk.status).toBe(204);
    const optBad = await dispatchEdgeRequest(env, makeReq('/api/health', {
      method: 'OPTIONS',
      headers: { Origin: 'https://evil.example' }
    }));
    expect(optBad.status).toBe(403);

    const reg = await dispatchEdgeRequest(env, makeReq('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Carlos Contador',
        email: 'carlos@contabil.com.br',
        password: 'SenhaSuperForte@2026!',
        crcRegister: 'MG-102030/O',
        officeName: '=CMD|evil'
      })
    }));
    expect(reg.status).toBe(201);
    const cookieA = extractSessionCookie(reg);
    expect(cookieA).toContain('__Host-session=');
    expect(reg.headers.get('Set-Cookie')).toContain('HttpOnly');

    const compCreate = await dispatchEdgeRequest(env, makeReq('/api/companies', {
      method: 'POST',
      headers: { Cookie: cookieA },
      body: JSON.stringify({
        cnpj: '11.222.333/0001-81',
        razaoSocial: 'Supermercado BomPreco Ltda',
        regimeAtual: 'simples',
        ufSigla: 'MG',
        rbt12Cents: 2_400_000_00,
        folha12Cents: 360_000_00
      })
    }));
    expect(compCreate.status).toBe(201);
    const { company } = await compCreate.json() as { company: { id: string } };

    const reclass = await dispatchEdgeRequest(env, makeReq('/api/reclassificar', {
      method: 'POST',
      headers: { Cookie: cookieA },
      body: JSON.stringify({
        companyId: company.id,
        title: 'Lote Inicial',
        yearRef: 2027,
        items: [
          { sku: 'ARZ-1', descricao: 'Arroz Branco', tipoItem: 'NCM', codigoFiscal: '10063021', faturamentoMensalCents: 50000_00 },
          { sku: 'MED-1', descricao: 'Consulta Medica', tipoItem: 'NBS', codigoFiscal: '123011100', faturamentoMensalCents: 30000_00 }
        ]
      })
    }));
    expect(reclass.status).toBe(200);
    const reclassJson = await reclass.json() as { saved: boolean; summary: { economiaAnualCents: number; items: Array<{ cClassTrib: string }> } };
    expect(reclassJson.saved).toBe(true);
    expect(reclassJson.summary.items[0].cClassTrib).toBe('200003');
    expect(reclassJson.summary.economiaAnualCents).toBeGreaterThan(0);

    // Testa listagem, edicao e duplicidade de empresa + login/me/logout
    const listComp = await dispatchEdgeRequest(env, makeReq('/api/companies', { headers: { Cookie: cookieA } }));
    expect(listComp.status).toBe(200);
    const patchComp = await dispatchEdgeRequest(env, makeReq(`/api/companies/${company.id}`, {
      method: 'PATCH',
      headers: { Cookie: cookieA },
      body: JSON.stringify({ razaoSocial: 'Supermercado BomPreco Matriz' })
    }));
    expect(patchComp.status).toBe(200);

    const dupEmail = await dispatchEdgeRequest(env, makeReq('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name: 'Outro', email: 'carlos@contabil.com.br', password: 'SenhaSuperForte@2026!' })
    }));
    expect(dupEmail.status).toBe(409);

    const dupCnpj = await dispatchEdgeRequest(env, makeReq('/api/companies', {
      method: 'POST',
      headers: { Cookie: cookieA },
      body: JSON.stringify({
        cnpj: '11.222.333/0001-81', razaoSocial: 'Dup', regimeAtual: 'simples', ufSigla: 'MG', rbt12Cents: 1000, folha12Cents: 100
      })
    }));
    expect(dupCnpj.status).toBe(409);

    const badPassLogin = await dispatchEdgeRequest(env, makeReq('/api/auth/login', {
      method: 'POST',
      headers: { 'CF-Connecting-IP': '198.51.100.77' },
      body: JSON.stringify({ email: 'carlos@contabil.com.br', password: 'WrongPassword!123' })
    }));
    expect(badPassLogin.status).toBe(401);

    const okLogin = await dispatchEdgeRequest(env, makeReq('/api/auth/login', {
      method: 'POST',
      headers: { 'CF-Connecting-IP': '198.51.100.77' },
      body: JSON.stringify({ email: 'carlos@contabil.com.br', password: 'SenhaSuperForte@2026!' })
    }));
    expect(okLogin.status).toBe(200);
    const cookieLogin2 = extractSessionCookie(okLogin);
    const meOk = await dispatchEdgeRequest(env, makeReq('/api/auth/me', { headers: { Cookie: cookieLogin2 } }));
    expect(meOk.status).toBe(200);
    const logoutOk = await dispatchEdgeRequest(env, makeReq('/api/auth/logout', { method: 'POST', headers: { Cookie: cookieLogin2 } }));
    expect(logoutOk.status).toBe(200);
    const meRevoked = await dispatchEdgeRequest(env, makeReq('/api/auth/me', { headers: { Cookie: cookieLogin2 } }));
    expect(meRevoked.status).toBe(401);

    const catNbs = await dispatchEdgeRequest(env, makeReq('/api/catalogo-rfb?q=1230&tipo=NBS'));
    expect(catNbs.status).toBe(200);
    const badXml = await dispatchEdgeRequest(env, makeReq('/api/auditar-xml', {
      method: 'POST',
      headers: { Cookie: cookieA },
      body: JSON.stringify({ yearRef: 2026, stc: 0, canhoto: false, xmlContent: '<!DOCTYPE x><NFe>bad</NFe>' })
    }));
    expect(badXml.status).toBe(400);
    const badJson = await dispatchEdgeRequest(env, makeReq('/api/simular-regime', {
      method: 'POST',
      body: '{invalid-json'
    }));
    expect(badJson.status).toBe(400);
    const jsonExport = await dispatchEdgeRequest(env, makeReq('/api/lgpd/export?format=json', { headers: { Cookie: cookieA } }));
    expect(jsonExport.status).toBe(200);

    // Modo demonstracao anonimo + validacoes 400 + IPv6 /64 rate-limit + fail-closed sem pepper
    const anonReclass = await dispatchEdgeRequest(env, makeReq('/api/reclassificar', {
      method: 'POST',
      headers: { 'CF-Connecting-IP': '2001:db8:abcd:0012::1' },
      body: JSON.stringify({
        title: 'Demo', yearRef: 2026,
        items: [{ sku: 'X', descricao: 'Cafe', tipoItem: 'NCM', codigoFiscal: '09012100', faturamentoMensalCents: 10000_00 }]
      })
    }));
    expect(anonReclass.status).toBe(200);
    expect(((await anonReclass.json()) as { saved: boolean }).saved).toBe(false);

    const anonSim = await dispatchEdgeRequest(env, makeReq('/api/simular-regime', {
      method: 'POST',
      body: JSON.stringify(DEMO_SCENARIOS[0].regimeInput)
    }));
    expect(anonSim.status).toBe(200);

    const anonXml = await dispatchEdgeRequest(env, makeReq('/api/auditar-xml', {
      method: 'POST',
      body: JSON.stringify({ yearRef: 2026, stc: 1, canhoto: false, xmlContent: DEMO_SCENARIOS[1].sampleXml })
    }));
    expect(anonXml.status).toBe(200);

    expect((await dispatchEdgeRequest(env, makeReq('/api/companies'))).status).toBe(401);
    expect((await dispatchEdgeRequest(env, makeReq('/api/companies', { method: 'POST', body: '{}' }))).status).toBe(401);
    expect((await dispatchEdgeRequest(env, makeReq('/api/companies', { method: 'POST', headers: { Cookie: cookieA }, body: '{}' }))).status).toBe(400);
    expect((await dispatchEdgeRequest(env, makeReq('/api/companies/abc', { method: 'PATCH', headers: { Cookie: cookieA }, body: '{}' }))).status).toBe(404);
    expect((await dispatchEdgeRequest(env, makeReq('/api/lgpd/consent', { method: 'POST', body: '{}' }))).status).toBe(400);
    expect((await dispatchEdgeRequest(env, makeReq('/api/reclassificar', { method: 'POST', body: '{}' }))).status).toBe(400);
    expect((await dispatchEdgeRequest(env, makeReq('/api/auditar-xml', { method: 'POST', body: '{}' }))).status).toBe(400);

    const noPepperEnv = { ...env, SESSION_PEPPER: '' };
    expect((await dispatchEdgeRequest(noPepperEnv, makeReq('/api/auth/login', { method: 'POST', body: '{}' }))).status).toBe(500);
    expect((await dispatchEdgeRequest(noPepperEnv, makeReq('/api/auth/register', { method: 'POST', body: '{}' }))).status).toBe(500);

    const cat = await dispatchEdgeRequest(env, makeReq('/api/catalogo-rfb?q=1006&tipo=NCM'));
    expect(cat.status).toBe(200);
    const catJson = await cat.json() as { ncmRegras: unknown[] };
    expect(catJson.ncmRegras.length).toBeGreaterThan(0);

    const sim = await dispatchEdgeRequest(env, makeReq('/api/simular-regime', {
      method: 'POST',
      headers: { Cookie: cookieA },
      body: JSON.stringify({ companyId: company.id, ...DEMO_SCENARIOS[2].regimeInput })
    }));
    expect(sim.status).toBe(200);

    const xmlRes = await dispatchEdgeRequest(env, makeReq('/api/auditar-xml', {
      method: 'POST',
      headers: { Cookie: cookieA },
      body: JSON.stringify({ companyId: company.id, yearRef: 2026, stc: 0, canhoto: true, xmlContent: DEMO_SCENARIOS[0].sampleXml })
    }));
    expect(xmlRes.status).toBe(200);

    const dash = await dispatchEdgeRequest(env, makeReq('/api/dashboard', { headers: { Cookie: cookieA } }));
    expect(dash.status).toBe(200);

    const consent = await dispatchEdgeRequest(env, makeReq('/api/lgpd/consent', {
      method: 'POST',
      headers: { Cookie: cookieA },
      body: JSON.stringify({ anonId: 'anon-123', policyVersion: '2026-01', essential: true, analytics: false, preferences: true })
    }));
    expect(consent.status).toBe(201);

    const exportCsv = await dispatchEdgeRequest(env, makeReq('/api/lgpd/export?format=csv', { headers: { Cookie: cookieA } }));
    expect(exportCsv.status).toBe(200);
    const csvText = await exportCsv.text();
    expect(csvText).toContain('carlos@contabil.com.br');

    const delAcc = await dispatchEdgeRequest(env, makeReq('/api/lgpd/account', {
      method: 'DELETE',
      headers: { Cookie: cookieA }
    }));
    expect(delAcc.status).toBe(200);

    const afterDel = await dispatchEdgeRequest(env, makeReq('/api/auth/me', { headers: { Cookie: cookieA } }));
    expect(afterDel.status).toBe(401);
  });

  it('Hostil #1 e #2: bloqueia Brute Force (429 + Retry-After) e retorna 404 seco em dotfiles/.md/config', async () => {
    for (let i = 0; i < 5; i += 1) {
      const attempt = await dispatchEdgeRequest(env, makeReq('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'alvo@contabil.com.br', password: 'errada-password-123' })
      }));
      expect(attempt.status).toBe(401);
    }
    const blocked = await dispatchEdgeRequest(env, makeReq('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'alvo@contabil.com.br', password: 'errada-password-123' })
    }));
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get('Retry-After'))).toBeGreaterThan(0);

    for (const secretPath of ['/.env', '/.git/HEAD', '/CLAUDE.md', '/README.md', '/wrangler.toml']) {
      const res = await dispatchEdgeRequest(env, makeReq(secretPath));
      expect(res.status).toBe(404);
    }
    const traceReq = {
      url: 'https://kontkon.pages.dev/api/health',
      method: 'TRACE',
      headers: new Headers()
    } as unknown as Request;
    const traceRes = await dispatchEdgeRequest(env, traceReq);
    expect(traceRes.status).toBe(405);
  });

  it('Hostil #3, #4 e #5: bloqueia Mass Assignment (400), IDOR Multi-Tenant (404), CSRF (403) e Proto/XSS', async () => {
    const regA = await dispatchEdgeRequest(env, makeReq('/api/auth/register', {
      method: 'POST',
      headers: { 'CF-Connecting-IP': '198.51.100.1' },
      body: JSON.stringify({ name: 'User A', email: 'a@cont.com', password: 'SenhaForteUsuarioA!2026' })
    }));
    const cookieA = extractSessionCookie(regA);

    const regB = await dispatchEdgeRequest(env, makeReq('/api/auth/register', {
      method: 'POST',
      headers: { 'CF-Connecting-IP': '198.51.100.2' },
      body: JSON.stringify({ name: 'User B', email: 'b@cont.com', password: 'SenhaForteUsuarioB!2026' })
    }));
    const cookieB = extractSessionCookie(regB);

    const compA = await dispatchEdgeRequest(env, makeReq('/api/companies', {
      method: 'POST',
      headers: { Cookie: cookieA },
      body: JSON.stringify({
        cnpj: '11.222.333/0001-81', razaoSocial: 'Cliente Exclusivo A',
        regimeAtual: 'simples', ufSigla: 'SP', rbt12Cents: 100000_00, folha12Cents: 20000_00
      })
    }));
    const { company } = await compA.json() as { company: { id: string } };

    // #3 Mass Assignment (.strict())
    const massAssign = await dispatchEdgeRequest(env, makeReq('/api/companies', {
      method: 'POST',
      headers: { Cookie: cookieB },
      body: JSON.stringify({
        cnpj: '27.865.757/0001-02', razaoSocial: 'Cliente B',
        regimeAtual: 'real', ufSigla: 'RJ', rbt12Cents: 100000_00, folha12Cents: 20000_00,
        role: 'admin', isAdmin: true
      })
    }));
    expect(massAssign.status).toBe(400);

    // #4 IDOR: User B tentando alterar e excluir CNPJ do User A
    const idorPatch = await dispatchEdgeRequest(env, makeReq(`/api/companies/${company.id}`, {
      method: 'PATCH',
      headers: { Cookie: cookieB },
      body: JSON.stringify({ razaoSocial: 'Sequestrado' })
    }));
    expect(idorPatch.status).toBe(404);

    const idorDelete = await dispatchEdgeRequest(env, makeReq(`/api/companies/${company.id}`, {
      method: 'DELETE',
      headers: { Cookie: cookieB }
    }));
    expect(idorDelete.status).toBe(404);

    const idorSim = await dispatchEdgeRequest(env, makeReq('/api/simular-regime', {
      method: 'POST',
      headers: { Cookie: cookieB },
      body: JSON.stringify({ ...DEMO_SCENARIOS[0].regimeInput, companyId: company.id })
    }));
    expect(idorSim.status).toBe(404);

    const idorReclass = await dispatchEdgeRequest(env, makeReq('/api/reclassificar', {
      method: 'POST',
      headers: { Cookie: cookieB },
      body: JSON.stringify({
        companyId: company.id, title: 'IDOR', yearRef: 2026,
        items: [{ sku: 'A', descricao: 'B', tipoItem: 'NCM', codigoFiscal: '10063021', faturamentoMensalCents: 1000 }]
      })
    }));
    expect(idorReclass.status).toBe(404);

    const idorXml = await dispatchEdgeRequest(env, makeReq('/api/auditar-xml', {
      method: 'POST',
      headers: { Cookie: cookieB },
      body: JSON.stringify({ companyId: company.id, yearRef: 2026, stc: 0, canhoto: true, xmlContent: DEMO_SCENARIOS[0].sampleXml })
    }));
    expect(idorXml.status).toBe(404);

    const rowInDb = sqlite.prepare('SELECT razao_social FROM companies WHERE id = ?').get(company.id) as { razao_social: string };
    expect(rowInDb.razao_social).toBe('Cliente Exclusivo A');

    // Testa DELETE legitimo do dono A e endpoints protegidos sem sessao (401)
    const delA = await dispatchEdgeRequest(env, makeReq(`/api/companies/${company.id}`, {
      method: 'DELETE',
      headers: { Cookie: cookieA }
    }));
    expect(delA.status).toBe(200);
    expect((await dispatchEdgeRequest(env, makeReq('/api/dashboard'))).status).toBe(401);
    expect((await dispatchEdgeRequest(env, makeReq('/api/lgpd/export'))).status).toBe(401);
    expect((await dispatchEdgeRequest(env, makeReq('/api/lgpd/account', { method: 'DELETE' }))).status).toBe(401);

    // #5 Proto Pollution + Cross-Origin CSRF
    const protoAttempt = await dispatchEdgeRequest(env, makeReq('/api/reclassificar', {
      method: 'POST',
      body: '{"__proto__":{"isAdmin":true},"title":"Teste","yearRef":2026,"items":[]}'
    }));
    expect(protoAttempt.status).toBe(400);
    expect(({} as Record<string, unknown>).isAdmin).toBeUndefined();

    const csrfAttempt = await dispatchEdgeRequest(env, makeReq('/api/companies', {
      method: 'POST',
      headers: { Cookie: cookieA, Origin: 'https://evil.example', 'Sec-Fetch-Site': 'cross-site' },
      body: JSON.stringify({
        cnpj: '27.865.757/0001-02', razaoSocial: 'CSRF Test',
        regimeAtual: 'real', ufSigla: 'MG', rbt12Cents: 1000, folha12Cents: 100
      })
    }));
    expect(csrfAttempt.status).toBe(403);
  });

  it('Cadastro Edge workerd: respeita teto PBKDF2 <= 100k, aceita senha 8+ e opcionais vazios, e retorna issues 400 para senha curta', async () => {
    expect(PBKDF2_ITERATIONS).toBeLessThanOrEqual(100_000);

    const shortPass = await dispatchEdgeRequest(env, makeReq('/api/auth/register', {
      method: 'POST',
      headers: { 'CF-Connecting-IP': '198.51.100.88' },
      body: JSON.stringify({
        name: 'Marina Contadora',
        email: 'marina@contabil.com.br',
        password: '1234567'
      })
    }));
    expect(shortPass.status).toBe(400);
    const shortBody = await shortPass.json() as { issues: Array<{ path: string }> };
    expect(shortBody.issues.some((i) => i.path === 'password')).toBe(true);

    const validEdgeReg = await dispatchEdgeRequest(env, makeReq('/api/auth/register', {
      method: 'POST',
      headers: { 'CF-Connecting-IP': '198.51.100.89' },
      body: JSON.stringify({
        name: 'Marina Contadora',
        email: 'marina@contabil.com.br',
        password: 'Senha8Ok',
        crcRegister: '',
        officeName: ''
      })
    }));
    expect(validEdgeReg.status).toBe(201);
    const cookie = extractSessionCookie(validEdgeReg);
    expect(cookie).toContain('__Host-session=');

    const loginBack = await dispatchEdgeRequest(env, makeReq('/api/auth/login', {
      method: 'POST',
      headers: { 'CF-Connecting-IP': '198.51.100.89' },
      body: JSON.stringify({ email: 'marina@contabil.com.br', password: 'Senha8Ok' })
    }));
    expect(loginBack.status).toBe(200);
  });
});
