import React from 'react';
import type { CompanyRecord } from '../shared/contracts';
import { DEMO_SCENARIOS } from '../domain/fixtures/demoScenarios';
import { formatCnpj } from '../utils/formatters';
import { BuildingIcon, PlusIcon } from './Icons';

interface CompanySelectorBarProps {
  companies: CompanyRecord[];
  selectedCompanyId: string;
  activeScenarioId: string;
  showScenarios: boolean;
  onSelectCompany: (companyId: string) => void;
  onSelectScenario: (scenarioId: string) => void;
  onOpenAddCompany: () => void;
}

export const CompanySelectorBar: React.FC<CompanySelectorBarProps> = ({
  companies,
  selectedCompanyId,
  activeScenarioId,
  showScenarios,
  onSelectCompany,
  onSelectScenario,
  onOpenAddCompany
}) => (
  <section
    aria-label="Cliente ativo e cenários rápidos"
    className="no-print rounded-[28px] border border-slate-200 bg-white p-4"
  >
    <div className={`grid grid-cols-1 gap-3 ${showScenarios ? 'lg:grid-cols-12 lg:items-end' : ''}`}>
      <div className={showScenarios ? 'lg:col-span-5' : ''}>
        <label htmlFor="active-company-select" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-[#334155]">
          <BuildingIcon size={16} />
          <span>Vincular Cliente (Carteira CNPJ)</span>
        </label>
        <div className="flex gap-2">
          <select
            id="active-company-select"
            className="ui-select min-w-0 flex-1"
            value={selectedCompanyId}
            onChange={(e) => onSelectCompany(e.target.value)}
          >
            <option value="">Simulação avulsa (sem CNPJ)</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.razaoSocial} ({formatCnpj(c.cnpj)})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onOpenAddCompany}
            title="Cadastrar novo CNPJ"
            aria-label="Cadastrar novo CNPJ"
            className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold text-[#111827] hover:bg-slate-100"
          >
            <PlusIcon size={18} />
            <span className="hidden sm:inline">CNPJ</span>
          </button>
        </div>
      </div>

      {showScenarios && (
        <div className="lg:col-span-7">
          <span className="mb-1.5 block text-xs font-semibold text-[#334155]">
            Cenário pronto para testar este módulo:
          </span>
          <div className="flex flex-wrap gap-2">
            {DEMO_SCENARIOS.map((sc) => {
              const isActive = activeScenarioId === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => onSelectScenario(sc.id)}
                  className={`min-h-[44px] flex-1 basis-[110px] rounded-xl border px-3 py-2 text-center transition-colors ${
                    isActive
                      ? 'border-[#005BB5] bg-[#005BB5] text-white'
                      : 'border-slate-300 bg-slate-50 text-[#111827] hover:bg-slate-100'
                  }`}
                >
                  <div className="text-xs font-semibold sm:text-sm">{sc.label}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  </section>
);
