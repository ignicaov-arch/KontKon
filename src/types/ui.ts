import type {
  CompanyRecord,
  ReclassSummary,
  RegimeSimResult,
  UserProfile,
  XmlAuditResult
} from '../shared/contracts';

export type TabId = 'dashboard' | 'reclassificador' | 'simulador' | 'auditor' | 'conta';

export interface TransitionRateRow {
  ano: number;
  cbsPct: number;
  ibsUfPct: number;
  ibsMunPct: number;
  totalIvaPct: number;
  nota: string;
}

export interface DashboardBatchSummary {
  id: string;
  title: string;
  totalItems: number;
  reducedItems: number;
  annualSavingsCents: number;
  createdAt: string;
}

export interface DashboardSimSummary {
  id: string;
  yearRef: number;
  recommendedRegime: string;
  dasNetCents: number;
  hibridoNetCents: number;
  regularNetCents: number;
  createdAt: string;
}

export interface DashboardAuditSummary {
  id: string;
  docModel: string;
  emitenteCnpj: string;
  statusConformidade: string;
  issuesCount: number;
  createdAt: string;
}

export interface DashboardData {
  kpis: {
    companiesCount: number;
    batchesCount: number;
    totalAnnualSavingsCents: number;
    simulationsCount: number;
    xmlAuditsCount: number;
  };
  transitionRates?: TransitionRateRow[];
  recentBatches: DashboardBatchSummary[];
  recentSimulations: DashboardSimSummary[];
  recentXmlAudits: DashboardAuditSummary[];
}

export interface ConsentPreferences {
  essential: true;
  analytics: boolean;
  preferences: boolean;
  policyVersion: string;
  updatedAt: string;
}

export interface LgpdExportPayload {
  exportedAt: string;
  user: UserProfile | null;
  companies: CompanyRecord[];
  reclassifications: ReclassSummary[];
  simulations: RegimeSimResult[];
  audits: XmlAuditResult[];
}
