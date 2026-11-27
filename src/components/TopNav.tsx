import React from 'react';
import type { UserProfile } from '../shared/contracts';
import type { TabId } from '../types/ui';
import { BrandMark, MenuIcon } from './Icons';

interface TopNavProps {
  activeTab: TabId;
  user: UserProfile | null;
  onOpenMenu: () => void;
  onOpenAuth: () => void;
  onNavigate: (tab: TabId) => void;
}

const TAB_TITLES: Record<TabId, string> = {
  dashboard: 'Painel Executivo',
  reclassificador: 'Reclassificador CST e cClassTrib',
  simulador: 'Simulador Simples vs. Regular',
  auditor: 'Auditor XML e DANFSe',
  conta: 'Conta, Escritório e LGPD'
};

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  user,
  onOpenMenu,
  onOpenAuth,
  onNavigate
}) => (
  <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
    <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Abrir menu de navegação"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white text-[#111827] hover:bg-slate-100 lg:hidden"
        >
          <MenuIcon size={20} />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-2 text-left text-[#111827] hover:bg-slate-100 lg:hidden"
        >
          <BrandMark size={24} />
          <span className="text-base font-semibold tracking-tight">KontKon</span>
        </button>

        <div className="hidden min-w-0 lg:block">
          <p className="text-xs font-medium uppercase tracking-wider text-[#475569]">
            Motor Reforma Tributária (EC 132/2023 e LC 214/2025)
          </p>
          <h1 className="truncate text-lg font-semibold tracking-tight text-[#111827]">
            {TAB_TITLES[activeTab]}
          </h1>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {user ? (
          <button
            type="button"
            onClick={() => onNavigate('conta')}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-[#111827] hover:bg-slate-100"
          >
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-600" aria-hidden="true" />
            <span className="max-w-[140px] truncate sm:max-w-[200px]">{user.name}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#005BB5] px-4 text-sm font-semibold text-white hover:bg-[#004994]"
          >
            Entrar / Cadastrar
          </button>
        )}
      </div>
    </div>
  </header>
);
