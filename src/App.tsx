import React, { useCallback, useEffect, useState } from 'react';
import type { CompanyRecord, ReclassSummary, RegimeSimResult, UserProfile, XmlAuditResult } from './shared/contracts';
import { DEMO_SCENARIOS } from './domain/fixtures/demoScenarios';
import { apiClient } from './services/apiClient';
import type { ConsentPreferences, DashboardData, TabId } from './types/ui';
import { TopNav } from './components/TopNav';
import { SidebarNav } from './components/SidebarNav';
import { CompanySelectorBar } from './components/CompanySelectorBar';
import { CompanyModal } from './components/CompanyModal';
import { AuthModal } from './components/AuthModal';
import { CookieBanner } from './components/CookieBanner';
import { PrivacyModal } from './components/PrivacyModal';
import { PrintExecutiveReport } from './components/PrintExecutiveReport';
import { DashboardOverview } from './pages/DashboardOverview';
import { ReclassificadorPage } from './pages/ReclassificadorPage';
import { SimuladorRegimePage } from './pages/SimuladorRegimePage';
import { AuditorXmlPage } from './pages/AuditorXmlPage';
import { AccountLgpdPage } from './pages/AccountLgpdPage';

const CONSENT_KEY = 'kontkon_lgpd_consent_v1';
const ANON_KEY = 'kontkon_lgpd_anon_v1';

function getOrCreateAnonId(): string {
  const existing = localStorage.getItem(ANON_KEY);
  if (existing) return existing;
  const created = crypto.randomUUID ? crypto.randomUUID() : `anon-${Date.now()}`;
  localStorage.setItem(ANON_KEY, created);
  return created;
}

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [companies, setCompanies] = useState<CompanyRecord[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState('');
  const [activeScenarioId, setActiveScenarioId] = useState(DEMO_SCENARIOS[0].id);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [dashLoading, setDashLoading] = useState(false);

  const [reclassSummary, setReclassSummary] = useState<ReclassSummary | null>(null);
  const [simResult, setSimResult] = useState<RegimeSimResult | null>(null);
  const [xmlResult, setXmlResult] = useState<XmlAuditResult | null>(null);

  const [authOpen, setAuthOpen] = useState(false);
  const [companyModalOpen, setCompanyModalOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [consent, setConsent] = useState<ConsentPreferences | null>(() => {
    try {
      const raw = localStorage.getItem(CONSENT_KEY);
      return raw ? (JSON.parse(raw) as ConsentPreferences) : null;
    } catch {
      return null;
    }
  });

  const activeScenario = DEMO_SCENARIOS.find((s) => s.id === activeScenarioId) ?? DEMO_SCENARIOS[0];
  const selectedCompany = companies.find((c) => c.id === selectedCompanyId) ?? null;

  const refreshWorkspace = useCallback(async () => {
    setDashLoading(true);
    try {
      const meRes = await apiClient.getMe().catch(() => ({ user: null }));
      setUser(meRes.user);
      if (meRes.user) {
        const [compRes, dashRes] = await Promise.all([
          apiClient.listCompanies().catch(() => ({ companies: [] })),
          apiClient.getDashboard().catch(() => null)
        ]);
        setCompanies(compRes.companies);
        setDashboard(dashRes);
      } else {
        setCompanies([]);
        const dashRes = await apiClient.getDashboard().catch(() => null);
        setDashboard(dashRes);
      }
    } finally {
      setDashLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshWorkspace();
  }, [refreshWorkspace]);

  const handleSaveConsent = async (analytics: boolean, preferences: boolean) => {
    const next: ConsentPreferences = {
      essential: true,
      analytics,
      preferences,
      policyVersion: '2026.1',
      updatedAt: new Date().toISOString()
    };
    localStorage.setItem(CONSENT_KEY, JSON.stringify(next));
    setConsent(next);
    await apiClient.saveConsent({
      anonId: getOrCreateAnonId(),
      policyVersion: next.policyVersion,
      essential: true,
      analytics,
      preferences
    }).catch(() => undefined);
  };

  return (
    <>
      <div className="no-print flex min-h-screen bg-[#F5F5F7] text-[#111827]">
        <SidebarNav activeTab={activeTab} mobileOpen={mobileMenuOpen} user={user} onSelectTab={setActiveTab} onCloseMobile={() => setMobileMenuOpen(false)} />

        <div className="flex min-w-0 flex-1 flex-col">
          <TopNav activeTab={activeTab} user={user} onOpenMenu={() => setMobileMenuOpen(true)} onOpenAuth={() => setAuthOpen(true)} onNavigate={setActiveTab} />

          <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6">
            <CompanySelectorBar
              companies={companies}
              selectedCompanyId={selectedCompanyId}
              activeScenarioId={activeScenarioId}
              onSelectCompany={setSelectedCompanyId}
              onSelectScenario={setActiveScenarioId}
              onOpenAddCompany={() => (user ? setCompanyModalOpen(true) : setAuthOpen(true))}
            />

            {activeTab === 'dashboard' && <DashboardOverview data={dashboard} loading={dashLoading} onNavigate={setActiveTab} />}
            {activeTab === 'reclassificador' && <ReclassificadorPage companyId={selectedCompanyId} initialCsv={activeScenario.csvCatalogText} summary={reclassSummary} onSummaryChange={setReclassSummary} />}
            {activeTab === 'simulador' && <SimuladorRegimePage companyId={selectedCompanyId} preset={activeScenario.regimeInput} result={simResult} onResultChange={setSimResult} />}
            {activeTab === 'auditor' && <AuditorXmlPage companyId={selectedCompanyId} activeXml={activeScenario.sampleXml} sampleNfeXml={DEMO_SCENARIOS[0].sampleXml} sampleNfseXml={DEMO_SCENARIOS[1].sampleXml} result={xmlResult} onResultChange={setXmlResult} />}
            {activeTab === 'conta' && (
              <AccountLgpdPage
                user={user}
                companies={companies}
                onOpenAuth={() => setAuthOpen(true)}
                onOpenAddCompany={() => (user ? setCompanyModalOpen(true) : setAuthOpen(true))}
                onDeleteCompany={async (id) => { await apiClient.deleteCompany(id); await refreshWorkspace(); }}
                onLogout={async () => { await apiClient.logout(); await refreshWorkspace(); }}
                onAccountDeleted={() => { setUser(null); setCompanies([]); setSelectedCompanyId(''); setActiveTab('dashboard'); }}
                onOpenPrivacy={() => setPrivacyOpen(true)}
              />
            )}
          </main>

          <footer className="border-t border-slate-200 bg-white px-4 py-4 sm:px-6">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 text-xs text-[#334155]">
              <span>KontKon Inteligência Fiscal | Referência Técnica LC 214/2025 e EC 132/2023</span>
              <button type="button" onClick={() => setPrivacyOpen(true)} className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 font-semibold text-[#111827] hover:bg-slate-100">
                Privacidade e Cookies
              </button>
            </div>
          </footer>
        </div>
      </div>

      <PrintExecutiveReport user={user} company={selectedCompany} simResult={simResult} reclassSummary={reclassSummary} />
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} onSuccess={() => { void refreshWorkspace(); }} />
      <CompanyModal open={companyModalOpen} onClose={() => setCompanyModalOpen(false)} onCreate={async (p) => { const res = await apiClient.createCompany(p); setSelectedCompanyId(res.company.id); await refreshWorkspace(); }} />
      <CookieBanner visible={!consent} onAcceptAll={() => { void handleSaveConsent(true, true); }} onEssentialOnly={() => { void handleSaveConsent(false, false); }} onOpenPreferences={() => setPrivacyOpen(true)} />
      <PrivacyModal open={privacyOpen} current={consent} onClose={() => setPrivacyOpen(false)} onSave={handleSaveConsent} />
    </>
  );
};
