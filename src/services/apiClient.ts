import type {
  CompanyRecord,
  ReclassInputItem,
  ReclassSummary,
  RegimeSimInput,
  RegimeSimResult,
  TaxClassRule,
  UserProfile,
  XmlAuditResult
} from '../shared/contracts';
import type { DashboardData, LgpdExportPayload } from '../types/ui';

export class ApiClientError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

const FIELD_LABELS: Record<string, string> = {
  name: 'Nome',
  email: 'E-mail',
  password: 'Senha',
  crcRegister: 'Registro CRC',
  officeName: 'Escritorio',
  cnpj: 'CNPJ',
  razaoSocial: 'Razao Social'
};

async function parseApiError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as {
      error?: string;
      message?: string;
      details?: string;
      issues?: Array<{ path?: string; message?: string }>;
    };
    if (Array.isArray(data.issues) && data.issues.length > 0) {
      const first = data.issues[0];
      const field = first.path ? (FIELD_LABELS[first.path] ?? first.path) : '';
      const msg = first.message || data.error || 'Dados invalidos';
      return field ? `${field}: ${msg}` : msg;
    }
    return data.error || data.message || data.details || `Erro HTTP ${res.status}`;
  } catch {
    return `Erro de comunicacao HTTP ${res.status}`;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init
  });
  if (!res.ok) {
    throw new ApiClientError(await parseApiError(res), res.status);
  }
  return (await res.json()) as T;
}

export const apiClient = {
  getMe: () => requestJson<{ user: UserProfile | null }>('/api/auth/me'),
  login: (payload: { email: string; password: string }) =>
    requestJson<{ user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  register: (payload: {
    name: string;
    email: string;
    password: string;
    crcRegister?: string;
    officeName?: string;
  }) =>
    requestJson<{ user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  logout: () => requestJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  listCompanies: () => requestJson<{ companies: CompanyRecord[] }>('/api/companies'),
  createCompany: (payload: {
    cnpj: string;
    razaoSocial: string;
    nomeFantasia?: string;
    regimeAtual: 'simples' | 'presumido' | 'real';
    cnaePrincipal?: string;
    ufSigla: string;
    rbt12Cents: number;
    folha12Cents: number;
  }) =>
    requestJson<{ company: CompanyRecord }>('/api/companies', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  deleteCompany: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/companies/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  reclassificar: (payload: {
    companyId?: string;
    title: string;
    yearRef: number;
    items: ReclassInputItem[];
  }) =>
    requestJson<{ summary?: ReclassSummary } & ReclassSummary>('/api/reclassificar', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  simularRegime: (payload: RegimeSimInput) =>
    requestJson<{ result?: RegimeSimResult } & RegimeSimResult>('/api/simular-regime', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  auditarXml: (payload: {
    companyId?: string;
    yearRef: number;
    stc: number;
    canhoto: boolean;
    xmlContent: string;
  }) =>
    requestJson<{ result?: XmlAuditResult } & XmlAuditResult>('/api/auditar-xml', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  searchCatalog: async (query: string, tipo: 'ALL' | 'NCM' | 'NBS' = 'ALL') => {
    const params = new URLSearchParams({ q: query, tipo });
    const data = await requestJson<{ classificacoes?: TaxClassRule[]; rules?: TaxClassRule[] }>(
      `/api/catalogo-rfb?${params.toString()}`
    );
    return { rules: data.classificacoes ?? data.rules ?? [] };
  },

  getDashboard: () => requestJson<DashboardData>('/api/dashboard'),

  saveConsent: (payload: {
    anonId: string;
    policyVersion: string;
    essential: true;
    analytics: boolean;
    preferences: boolean;
  }) =>
    requestJson<{ ok: boolean }>('/api/lgpd/consent', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  exportLgpdData: () => requestJson<LgpdExportPayload>('/api/lgpd/export'),
  deleteAccount: () => requestJson<{ ok: boolean }>('/api/lgpd/account', { method: 'DELETE' })
};
