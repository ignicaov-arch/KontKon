import React from 'react';
import type { UserProfile } from '../shared/contracts';
import type { TabId } from '../types/ui';
import {
  BrandMark,
  DashboardIcon,
  FileCheckIcon,
  MenuIcon,
  ScaleIcon,
  ShieldIcon,
  TagIcon
} from './Icons';

interface TopNavProps {
  activeTab: TabId;
  user: UserProfile | null;
  onOpenMenu: () => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onNavigate: (tab: TabId) => void;
}

const TAB_BAR_META: Record<
  TabId,
  { shortLabel: string; desktopTitle: string; icon: React.FC<{ size?: number; className?: string }> }
> = {
  dashboard: { shortLabel: 'Painel', desktopTitle: 'Painel da Carteira', icon: DashboardIcon },
  reclassificador: { shortLabel: 'De-Para', desktopTitle: 'Reclassificador NCM e NBS', icon: TagIcon },
  simulador: { shortLabel: 'Simulador', desktopTitle: 'Simulador Simples vs. Regular', icon: ScaleIcon },
  auditor: { shortLabel: 'Auditor XML', desktopTitle: 'Auditor XML e DANFSe', icon: FileCheckIcon },
  conta: { shortLabel: 'Conta e LGPD', desktopTitle: 'Escritório, CNPJs e LGPD', icon: ShieldIcon }
};

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  user,
  onOpenMenu,
  onOpenAuth,
  onNavigate
}) => {
  const meta = TAB_BAR_META[activeTab];
  const ActiveIcon = meta.icon;

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200/90 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Abrir menu lateral"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-[#111827] hover:bg-slate-100 lg:hidden"
          >
            <MenuIcon size={20} />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="flex min-h-[44px] min-w-0 items-center gap-2 rounded-xl px-1.5 text-left lg:hidden"
          >
            <BrandMark size={24} className="shrink-0" />
            <div className="min-w-0">
              <div className="truncate text-sm font-bold leading-tight text-[#111827]">
                {meta.shortLabel}
              </div>
              <div className="truncate text-[11px] font-medium text-[#475569]">KontKon Fiscal</div>
            </div>
          </button>

          <div className="hidden min-w-0 items-center gap-2.5 lg:flex">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#005BB5]">
              <ActiveIcon size={18} />
            </span>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold text-[#111827]">{meta.desktopTitle}</div>
              <div className="truncate text-xs text-[#475569]">
                {user?.officeName ? `${user.officeName} | ` : ''}Reforma Tributária LC 214/2025
              </div>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {user ? (
            <button
              type="button"
              onClick={() => onNavigate('conta')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-[#111827] hover:bg-slate-100"
            >
              <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-emerald-600" aria-hidden="true" />
              <span className="max-w-[110px] truncate sm:max-w-[200px]">{user.name}</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-[#111827] hover:bg-slate-100 sm:px-4 sm:text-sm"
              >
                Entrar
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#005BB5] px-3 text-xs font-semibold text-white hover:bg-[#004994] sm:px-4 sm:text-sm"
              >
                Criar Conta
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
