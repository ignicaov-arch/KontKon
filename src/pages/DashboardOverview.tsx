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
    <div className="space-y-5 lg:space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <div className="rounded-[28px] border border-slate-200 bg-white p-4 sm:p-5">
          <p className="text-xs font-semibold text-[#475569] sm:text-sm">CNPJs na Carteira</p>
          <p className="mt-1.5 text-2xl font-bold text-[#111827] sm:text-3xl">
            {loading ? '...' : data?.kpis.companiesCount ?? 0}
          </p>
          <p className="mt-1 text-xs text-[#334155]">Empresas monitoradas</p>
        </div>

        <div className="rounded-[28px] border border-slate-200 bg-white p-4 sm:p-5">
          <p className="text-xs font-semibold text-[#475569] sm:text-sm">Economia Mapeada</p>
          <p className="mt-1.5 text-xl font-bold text-[#005BB5] sm:text-3xl">
            {loading ? '...' : formatBrlFromCents(data?.kpis.totalAnnualSavingsCents ?? 0)}
          </p>
          <p className="mt-1 text-xs text-[#334155]">Por ano (LC 214/2025)</p>
        </div>

        <div className="rounded-[28px] border border-slate-200 bg-white p-4 sm:p-5">
          <p className="text-xs font-semibold text-[#475569] sm:text-sm">Simulações Salvas</p>
          <p className="mt-1.5 text-2xl font-bold text-[#111827] sm:text-3xl">
            {loading ? '...' : data?.kpis.simulationsCount ?? 0}
          </p>
          <p className="mt-1 text-xs text-[#334155]">DAS, Híbrido e Regular</p>
        </div>

        <div className="rounded-[28px] border border-slate-200 bg-white p-4 sm:p-5">
          <p className="text-xs font-semibold text-[#475569] sm:text-sm">XMLs Auditados</p>
          <p className="mt-1.5 text-2xl font-bold text-[#111827] sm:text-3xl">
            {loading ? '...' : data?.kpis.xmlAuditsCount ?? 0}
          </p>
          <p className="mt-1 text-xs text-[#334155]">NF-e, NFC-e e NFS-e</p>
        </div>
      </div>

      <section className="rounded-[32px] border border-slate-200 bg-white p-4 sm:p-6">
        <div className="mb-3 sm:mb-4">
          <h2 className="text-base font-bold text-[#111827] sm:text-lg">Os 3 Pilares Operacionais do Escritório</h2>
          <p className="text-xs text-[#334155] sm:text-sm">Escolha uma ferramenta para auditar ou simular agora mesmo.</p>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-4">
          <button
            type="button"
            onClick={() => onNavigate('reclassificador')}
            className="flex min-h-[108px] flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left transition-colors hover:border-[#005BB5] hover:bg-white sm:p-5"
          >
            <div className="flex items-center gap-2.5 text-[#005BB5]">
              <TagIcon size={20} />
              <span className="text-sm font-bold text-[#111827] sm:text-base">Reclassificador NCM/NBS</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#334155] sm:text-sm">
              De-Para automático para CST e cClassTrib com detecção de exceções da Receita Federal.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('simulador')}
            className="flex min-h-[108px] flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left transition-colors hover:border-[#005BB5] hover:bg-white sm:p-5"
          >
            <div className="flex items-center gap-2.5 text-[#005BB5]">
              <ScaleIcon size={20} />
              <span className="text-sm font-bold text-[#111827] sm:text-base">Simulador Simples vs. Regular</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#334155] sm:text-sm">
              Fator R (28%), Simples Híbrido (Art. 41) e crédito transferido ao tomador B2B.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('auditor')}
            className="flex min-h-[108px] flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left transition-colors hover:border-[#005BB5] hover:bg-white sm:p-5"
          >
            <div className="flex items-center gap-2.5 text-[#005BB5]">
              <FileCheckIcon size={20} />
              <span className="text-sm font-bold text-[#111827] sm:text-base">Auditor XML e DANFSe</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#334155] sm:text-sm">
              Prevenção da Rejeição 1091, geração do grupo IBSCBS e PDF DANFSe NT-008.
            </p>
          </button>
        </div>
      </section>

      <section className="rounded-[32px] border border-slate-200 bg-white p-4 sm:p-6">
        <div className="mb-3 sm:mb-4">
          <h2 className="text-base font-bold text-[#111827] sm:text-lg">Cronograma de Transição (2026 a 2033)</h2>
          <p className="text-xs text-[#334155] sm:text-sm">Evolução progressiva de CBS Federal e IBS Estadual/Municipal.</p>
        </div>
        <div className="space-y-2.5 sm:space-y-3">
          {schedule.map((row) => {
            const widthPct = Math.max(4, Math.min(100, Math.round((row.totalIvaPct / 26.5) * 100)));
            return (
              <div key={row.ano} className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs sm:text-sm">
                  <span className="font-bold text-[#111827]">Ano {row.ano}</span>
                  <span className="font-semibold text-[#005BB5]">
                    CBS {row.cbsPct.toFixed(2)}% | IBS {(row.ibsUfPct + row.ibsMunPct).toFixed(2)}% (Total {row.totalIvaPct.toFixed(2)}%)
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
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
