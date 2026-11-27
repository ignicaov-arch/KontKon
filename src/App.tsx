import React, { useCallback, useEffect, useState } from 'react';
import type { CompanyRecord, ReclassSummary, RegimeSimResult, UserProfile, XmlAuditResult } from './shared/contracts';
import { DEMO_SCENARIOS } from './domain/fixtures/demoScenarios';
import { apiClient } from './services/apiClient';
import type { ConsentPreferences, DashboardData, TabId } from './types/ui';
import { TopNav } from './components/TopNav';
import { SidebarNav } from './components/SidebarNav';
import { MobileBottomNav } from './components/MobileBottomNav';
import { PageContextHeader } from './components/PageContextHeader';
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
  const [xmlDraft, setXmlDraft] = useState(DEMO_SCENARIOS[0].sampleXml);
  const [xmlResult, setXmlResult] = useState<XmlAuditResult | null>(null);

  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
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

  useEffect(() => {
    setXmlDraft(activeScenario.sampleXml);
  }, [activeScenario]);

  const openAuthModal = (mode: 'login' | 'register') => {
    setAuthMode(mode);
    setAuthOpen(true);
  };

  const handleSelectTab = (tab: TabId) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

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
        setDashboard(null);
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
      essential: true, analytics, preferences, policyVersion: '2026.1', updatedAt: new Date().toISOString()
    };
    localStorage.setItem(CONSENT_KEY, JSON.stringify(next));
    setConsent(next);
    await apiClient.saveConsent({
      anonId: getOrCreateAnonId(), policyVersion: next.policyVersion, essential: true, analytics, preferences
    }).catch(() => undefined);
  };

  const showContextBar = activeTab === 'reclassificador' || activeTab === 'simulador' || activeTab === 'auditor';

  return (
    <>
      <div className="no-print flex min-h-screen bg-[#F5F5F7] text-[#111827]">
        <SidebarNav activeTab={activeTab} mobileOpen={mobileMenuOpen} user={user} onSelectTab={handleSelectTab} onCloseMobile={() => setMobileMenuOpen(false)} />

        <div className="flex min-w-0 flex-1 flex-col pb-16 lg:pb-0">
          <TopNav activeTab={activeTab} user={user} onOpenMenu={() => setMobileMenuOpen(true)} onOpenAuth={openAuthModal} onNavigate={handleSelectTab} />

          <main className="mx-auto w-full max-w-7xl flex-1 space-y-5 px-4 py-5 sm:px-6 lg:space-y-6 lg:py-6">
            <PageContextHeader
              activeTab={activeTab}
              user={user}
              selectedCompany={selectedCompany}
              canPrintReport={Boolean(simResult)}
              onOpenAuth={openAuthModal}
              onOpenAddCompany={() => (user ? setCompanyModalOpen(true) : openAuthModal('register'))}
              onLoadXmlPreset={(kind) => setXmlDraft(kind === 'nfe' ? DEMO_SCENARIOS[0].sampleXml : DEMO_SCENARIOS[1].sampleXml)}
            />

            {showContextBar && (
              <CompanySelectorBar
                companies={companies}
                selectedCompanyId={selectedCompanyId}
                activeScenarioId={activeScenarioId}
                showScenarios={activeTab === 'reclassificador' || activeTab === 'simulador'}
                onSelectCompany={setSelectedCompanyId}
                onSelectScenario={setActiveScenarioId}
                onOpenAddCompany={() => (user ? setCompanyModalOpen(true) : openAuthModal('register'))}
              />
            )}

            {activeTab === 'dashboard' && <DashboardOverview data={dashboard} loading={dashLoading} onNavigate={handleSelectTab} />}
            {activeTab === 'reclassificador' && <ReclassificadorPage companyId={selectedCompanyId} initialCsv={activeScenario.csvCatalogText} summary={reclassSummary} onSummaryChange={setReclassSummary} />}
            {activeTab === 'simulador' && <SimuladorRegimePage companyId={selectedCompanyId} preset={activeScenario.regimeInput} result={simResult} onResultChange={setSimResult} />}
            {activeTab === 'auditor' && <AuditorXmlPage companyId={selectedCompanyId} xmlDraft={xmlDraft} onXmlDraftChange={setXmlDraft} result={xmlResult} onResultChange={setXmlResult} />}
            {activeTab === 'conta' && (
              <AccountLgpdPage
                user={user}
                companies={companies}
                onOpenAuth={() => openAuthModal('login')}
                onOpenAddCompany={() => (user ? setCompanyModalOpen(true) : openAuthModal('register'))}
                onDeleteCompany={async (id) => { await apiClient.deleteCompany(id); await refreshWorkspace(); }}
                onLogout={async () => { await apiClient.logout(); await refreshWorkspace(); }}
                onAccountDeleted={() => { setUser(null); setCompanies([]); setSelectedCompanyId(''); handleSelectTab('dashboard'); }}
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

        <MobileBottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />
      </div>

      <PrintExecutiveReport user={user} company={selectedCompany} simResult={simResult} reclassSummary={reclassSummary} />
      <AuthModal open={authOpen} initialMode={authMode} onClose={() => setAuthOpen(false)} onSuccess={() => { void refreshWorkspace(); }} />
      <CompanyModal open={companyModalOpen} onClose={() => setCompanyModalOpen(false)} onCreate={async (p) => { const res = await apiClient.createCompany(p); setSelectedCompanyId(res.company.id); await refreshWorkspace(); }} />
      <CookieBanner visible={!consent} onAcceptAll={() => { void handleSaveConsent(true, true); }} onEssentialOnly={() => { void handleSaveConsent(false, false); }} onOpenPreferences={() => setPrivacyOpen(true)} />
      <PrivacyModal open={privacyOpen} current={consent} onClose={() => setPrivacyOpen(false)} onSave={handleSaveConsent} />
    </>
  );
};
