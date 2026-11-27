import React from 'react';
import type { CompanyRecord } from '../shared/contracts';
import { DEMO_SCENARIOS } from '../domain/fixtures/demoScenarios';
import { formatCnpj } from '../utils/formatters';
import { BuildingIcon, PlusIcon } from './Icons';

interface CompanySelectorBarProps {
  companies: CompanyRecord[];
  selectedCompanyId: string;
  activeScenarioId: string;
  onSelectCompany: (companyId: string) => void;
  onSelectScenario: (scenarioId: string) => void;
  onOpenAddCompany: () => void;
}

export const CompanySelectorBar: React.FC<CompanySelectorBarProps> = ({
  companies,
  selectedCompanyId,
  activeScenarioId,
  onSelectCompany,
  onSelectScenario,
  onOpenAddCompany
}) => (
  <section aria-label="Contexto do cliente e cenários" className="no-print rounded-3xl border border-slate-200 bg-white p-6">
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end">
      <div className="lg:col-span-5">
        <label htmlFor="active-company-select" className="mb-1.5 flex items-center gap-2 text-sm font-semibold text-[#111827]">
          <BuildingIcon size={18} />
          <span>Cliente Ativo (Carteira CNPJ)</span>
        </label>
        <div className="flex gap-2">
          <select
            id="active-company-select"
            className="ui-select"
            value={selectedCompanyId}
            onChange={(e) => onSelectCompany(e.target.value)}
          >
            <option value="">Sem CNPJ vinculado (Simulação avulsa)</option>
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
            className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-[#111827] hover:bg-slate-100"
          >
            <PlusIcon size={18} />
            <span className="hidden sm:inline">Novo CNPJ</span>
          </button>
        </div>
      </div>

      <div className="lg:col-span-7">
        <span className="mb-1.5 block text-sm font-semibold text-[#111827]">
          Carregar Cenário Demonstrativo (1 clique)
        </span>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {DEMO_SCENARIOS.map((sc) => {
            const isActive = activeScenarioId === sc.id;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => onSelectScenario(sc.id)}
                className={`min-h-[48px] rounded-2xl border px-3 py-2 text-left transition-colors ${
                  isActive
                    ? 'border-[#005BB5] bg-[#005BB5] text-white'
                    : 'border-slate-300 bg-white text-[#111827] hover:bg-slate-100'
                }`}
              >
                <div className="text-sm font-semibold leading-snug">{sc.label}</div>
                <div className={`mt-0.5 text-xs leading-snug ${isActive ? 'text-blue-100' : 'text-[#475569]'}`}>
                  {sc.subtitle}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  </section>
);
