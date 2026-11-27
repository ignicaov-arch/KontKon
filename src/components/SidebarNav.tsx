import React from 'react';
import type { UserProfile } from '../shared/contracts';
import type { TabId } from '../types/ui';
import {
  BrandMark,
  CloseIcon,
  DashboardIcon,
  FileCheckIcon,
  ScaleIcon,
  ShieldIcon,
  TagIcon
} from './Icons';

interface SidebarNavProps {
  activeTab: TabId;
  mobileOpen: boolean;
  user: UserProfile | null;
  onSelectTab: (tab: TabId) => void;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{ id: TabId; label: string; subtitle: string; icon: React.FC<{ size?: number }> }> = [
  { id: 'dashboard', label: 'Painel Geral', subtitle: 'Carteira e transição 2026-2033', icon: DashboardIcon },
  { id: 'reclassificador', label: 'Reclassificador', subtitle: 'De-Para NCM/NBS e CST', icon: TagIcon },
  { id: 'simulador', label: 'Simulador Regime', subtitle: 'Simples vs. Híbrido vs. Regular', icon: ScaleIcon },
  { id: 'auditor', label: 'Auditor XML', subtitle: 'NF-e, NFS-e e DANFSe', icon: FileCheckIcon },
  { id: 'conta', label: 'Escritório e LGPD', subtitle: 'CNPJs, Art. 18 e perfil', icon: ShieldIcon }
];

export const SidebarNav: React.FC<SidebarNavProps> = ({
  activeTab,
  mobileOpen,
  user,
  onSelectTab,
  onCloseMobile
}) => {
  const renderNavList = () => (
    <nav aria-label="Navegação principal" className="flex flex-1 flex-col gap-1.5 px-3 py-4">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              onSelectTab(item.id);
              onCloseMobile();
            }}
            aria-current={active ? 'page' : undefined}
            className={`flex min-h-[48px] w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-colors ${
              active
                ? 'bg-[#005BB5] text-white'
                : 'border border-transparent bg-white text-[#111827] hover:bg-slate-100'
            }`}
          >
            <Icon size={20} />
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold">{item.label}</div>
              <div className={`truncate text-xs ${active ? 'text-blue-100' : 'text-[#475569]'}`}>
                {item.subtitle}
              </div>
            </div>
          </button>
        );
      })}
    </nav>
  );

  return (
    <>
      <aside className="no-print hidden w-72 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex items-center gap-3 border-b border-slate-200 px-6 py-4">
          <BrandMark size={28} />
          <div className="min-w-0">
            <div className="text-base font-bold tracking-tight text-[#111827]">KontKon</div>
            <div className="truncate text-xs text-[#475569]">
              {user?.officeName || 'Plataforma Fiscal LC 214'}
            </div>
          </div>
        </div>
        {renderNavList()}
        <div className="border-t border-slate-200 p-4 text-xs text-[#475569]">
          <p className="font-semibold text-[#111827]">Base Oficial RFB</p>
          <p className="mt-1">Tabelas de CST, cClassTrib e motor IBS/CBS sincronizados.</p>
        </div>
      </aside>

      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Menu de navegação">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md" onClick={onCloseMobile} />
          <div className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <BrandMark size={24} />
                <span className="text-base font-bold text-[#111827]">KontKon</span>
              </div>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Fechar menu"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white text-[#111827]"
              >
                <CloseIcon size={20} />
              </button>
            </div>
            {renderNavList()}
          </div>
        </div>
      )}
    </>
  );
};
