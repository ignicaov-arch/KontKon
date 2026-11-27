import React from 'react';
import { formatBrlFromCents } from '../shared/validationSchemas';
import type { DashboardData, TabId } from '../types/ui';
import { TRANSITION_SCHEDULE_DEFAULT } from '../utils/formatters';
import { FileCheckIcon, ScaleIcon, TagIcon } from '../components/Icons';

interface DashboardOverviewProps {
  data: DashboardData | null;
  loading: boolean;
  onNavigate: (tab: TabId) => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({ data, loading, onNavigate }) => {
  const schedule = data?.transitionRates?.length ? data.transitionRates : TRANSITION_SCHEDULE_DEFAULT;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-3xl border border-slate-200 bg-white p-6">
          <p className="text-sm font-semibold text-[#475569]">CNPJs na Carteira</p>
          <p className="mt-2 text-3xl font-bold text-[#111827]">
            {loading ? '...' : data?.kpis.companiesCount ?? 0}
          </p>
          <p className="mt-1 text-xs text-[#334155]">Empresas monitoradas na transição</p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6">
          <p className="text-sm font-semibold text-[#475569]">Economia Mapeada/Ano</p>
          <p className="mt-2 text-3xl font-bold text-[#005BB5]">
            {loading ? '...' : formatBrlFromCents(data?.kpis.totalAnnualSavingsCents ?? 0)}
          </p>
          <p className="mt-1 text-xs text-[#334155]">Via cClassTrib e anexos LC 214/2025</p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6">
          <p className="text-sm font-semibold text-[#475569]">Simulações de Regime</p>
          <p className="mt-2 text-3xl font-bold text-[#111827]">
            {loading ? '...' : data?.kpis.simulationsCount ?? 0}
          </p>
          <p className="mt-1 text-xs text-[#334155]">Comparativos DAS vs. Híbrido vs. Regular</p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6">
          <p className="text-sm font-semibold text-[#475569]">XMLs Auditados</p>
          <p className="mt-2 text-3xl font-bold text-[#111827]">
            {loading ? '...' : data?.kpis.xmlAuditsCount ?? 0}
          </p>
          <p className="mt-1 text-xs text-[#334155]">Conformidade NT SEFAZ e grupo IBSCBS</p>
        </div>
      </div>

      <section className="rounded-3xl border border-slate-200 bg-white p-6">
        <div className="mb-4">
          <h2 className="text-lg font-bold text-[#111827]">Os 3 Pilares Operacionais do Escritório</h2>
          <p className="text-sm text-[#334155]">Selecione um módulo ou carregue um cenário demonstrativo acima para iniciar.</p>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <button
            type="button"
            onClick={() => onNavigate('reclassificador')}
            className="flex min-h-[120px] flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50 p-5 text-left transition-colors hover:border-[#005BB5] hover:bg-white"
          >
            <div className="flex items-center gap-2.5 text-[#005BB5]">
              <TagIcon size={20} />
              <span className="text-base font-bold text-[#111827]">Reclassificador NCM/NBS</span>
            </div>
            <p className="mt-2 text-sm text-[#334155]">
              De-Para automático de produtos e serviços para CST e cClassTrib com detecção de exceções da RFB.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('simulador')}
            className="flex min-h-[120px] flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50 p-5 text-left transition-colors hover:border-[#005BB5] hover:bg-white"
          >
            <div className="flex items-center gap-2.5 text-[#005BB5]">
              <ScaleIcon size={20} />
              <span className="text-base font-bold text-[#111827]">Simulador Simples vs. Regular</span>
            </div>
            <p className="mt-2 text-sm text-[#334155]">
              Cálculo de Fator R, Simples Híbrido (Art. 41) e competitividade B2B por transferência de crédito.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('auditor')}
            className="flex min-h-[120px] flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50 p-5 text-left transition-colors hover:border-[#005BB5] hover:bg-white"
          >
            <div className="flex items-center gap-2.5 text-[#005BB5]">
              <FileCheckIcon size={20} />
              <span className="text-base font-bold text-[#111827]">Auditor XML e DANFSe</span>
            </div>
            <p className="mt-2 text-sm text-[#334155]">
              Validação de tags IBSCBS (NT 2025.002), geração de bloco XML pronto e DANFSe oficial em PDF.
            </p>
          </button>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-6">
        <div className="mb-4">
          <h2 className="text-lg font-bold text-[#111827]">Cronograma Oficial de Transição (2026 a 2033)</h2>
          <p className="text-sm text-[#334155]">Evolução das alíquotas de referência CBS (Federal) e IBS (Estadual e Municipal).</p>
        </div>
        <div className="space-y-3">
          {schedule.map((row) => {
            const widthPct = Math.max(4, Math.min(100, Math.round((row.totalIvaPct / 26.5) * 100)));
            return (
              <div key={row.ano} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-bold text-[#111827]">Ano {row.ano}</span>
                  <span className="font-semibold text-[#005BB5]">
                    CBS {row.cbsPct.toFixed(2)}% | IBS UF {row.ibsUfPct.toFixed(2)}% | IBS Mun {row.ibsMunPct.toFixed(2)}% (Total {row.totalIvaPct.toFixed(2)}%)
                  </span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div className="h-full rounded-full bg-[#005BB5]" style={{ width: `${widthPct}%` }} />
                </div>
                <p className="mt-1.5 text-xs text-[#334155]">{row.nota}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
