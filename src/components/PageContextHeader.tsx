import React from 'react';
import type { CompanyRecord, UserProfile } from '../shared/contracts';
import type { TabId } from '../types/ui';
import { formatCnpj } from '../utils/formatters';
import { PlusIcon, PrinterIcon } from './Icons';

interface PageContextHeaderProps {
  activeTab: TabId;
  user: UserProfile | null;
  selectedCompany: CompanyRecord | null;
  canPrintReport: boolean;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onOpenAddCompany: () => void;
  onLoadXmlPreset: (kind: 'nfe' | 'nfse') => void;
}

const CONTEXT_COPY: Record<TabId, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Visão Geral do Escritório',
    subtitle: 'Indicadores da carteira de empresas e evolução das alíquotas IBS/CBS de 2026 a 2033.'
  },
  reclassificador: {
    title: 'Reclassificação De-Para NCM e NBS',
    subtitle: 'Cruze seus itens com as tabelas da Receita Federal para CST, cClassTrib e exceções de Anexo.'
  },
  simulador: {
    title: 'Simulador Comparativo de Regimes',
    subtitle: 'Compare Simples no DAS, Simples Híbrido (Art. 41) e Regime Regular com Fator R e crédito B2B.'
  },
  auditor: {
    title: 'Auditor Preventivo XML e DANFSe',
    subtitle: 'Valide arredondamento ABNT HALF_EVEN (Rejeição 1091), gere o bloco IBSCBS e emita PDF.'
  },
  conta: {
    title: 'Conta Contábil, CNPJs e LGPD',
    subtitle: 'Gerencie os clientes vinculados ao escritório e os direitos de exportação ou exclusão.'
  }
};

export const PageContextHeader: React.FC<PageContextHeaderProps> = ({
  activeTab,
  user,
  selectedCompany,
  canPrintReport,
  onOpenAuth,
  onOpenAddCompany,
  onLoadXmlPreset
}) => {
  const copy = CONTEXT_COPY[activeTab];

  return (
    <section
      aria-label="Cabeçalho da seção atual"
      className="no-print flex flex-col gap-3 border-b border-slate-200/80 pb-4 sm:flex-row sm:items-end sm:justify-between"
    >
      <div className="min-w-0 space-y-1">
        <h1 className="text-balance text-xl font-bold tracking-tight text-[#111827] sm:text-2xl">
          {activeTab === 'dashboard' && user?.officeName ? user.officeName : copy.title}
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[#334155]">{copy.subtitle}</p>
        {selectedCompany && (activeTab === 'reclassificador' || activeTab === 'simulador' || activeTab === 'auditor') && (
          <p className="text-xs font-semibold text-[#005BB5]">
            Cliente selecionado: {selectedCompany.razaoSocial} ({formatCnpj(selectedCompany.cnpj)})
          </p>
        )}
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {activeTab === 'dashboard' && (
          <button
            type="button"
            onClick={user ? onOpenAddCompany : () => onOpenAuth('register')}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#005BB5] px-4 text-sm font-semibold text-white hover:bg-[#004994] sm:w-auto"
          >
            <PlusIcon size={18} />
            <span>{user ? 'Cadastrar CNPJ' : 'Criar Conta Grátis'}</span>
          </button>
        )}

        {activeTab === 'reclassificador' && (
          <span className="inline-flex min-h-[36px] items-center rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-[#334155]">
            Base RFB LC 214/2025 sincronizada
          </span>
        )}

        {activeTab === 'simulador' && canPrintReport && (
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-[#111827] hover:bg-slate-100 sm:w-auto"
          >
            <PrinterIcon size={18} />
            <span>Imprimir Laudo PDF</span>
          </button>
        )}

        {activeTab === 'auditor' && (
          <>
            <button
              type="button"
              onClick={() => onLoadXmlPreset('nfe')}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold text-[#111827] hover:bg-slate-100 sm:flex-none"
            >
              NF-e Exemplo
            </button>
            <button
              type="button"
              onClick={() => onLoadXmlPreset('nfse')}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold text-[#111827] hover:bg-slate-100 sm:flex-none"
            >
              NFS-e Exemplo
            </button>
          </>
        )}

        {activeTab === 'conta' && (
          <button
            type="button"
            onClick={user ? onOpenAddCompany : () => onOpenAuth('register')}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-[#111827] hover:bg-slate-100 sm:w-auto"
          >
            <PlusIcon size={18} />
            <span>{user ? 'Adicionar CNPJ' : 'Criar Conta Contábil'}</span>
          </button>
        )}
      </div>
    </section>
  );
};
