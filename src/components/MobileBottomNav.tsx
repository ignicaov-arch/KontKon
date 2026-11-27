import React from 'react';
import type { TabId } from '../types/ui';
import {
  DashboardIcon,
  FileCheckIcon,
  ScaleIcon,
  ShieldIcon,
  TagIcon
} from './Icons';

interface MobileBottomNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
}

const ITEMS: Array<{ id: TabId; label: string; icon: React.FC<{ size?: number }> }> = [
  { id: 'dashboard', label: 'Painel', icon: DashboardIcon },
  { id: 'reclassificador', label: 'De-Para', icon: TagIcon },
  { id: 'simulador', label: 'Regime', icon: ScaleIcon },
  { id: 'auditor', label: 'XML', icon: FileCheckIcon },
  { id: 'conta', label: 'Conta', icon: ShieldIcon }
];

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ activeTab, onSelectTab }) => (
  <nav
    aria-label="Navegação rápida mobile"
    className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md lg:hidden"
  >
    <div className="mx-auto grid max-w-md grid-cols-5 px-1 pb-[env(safe-area-inset-bottom)]">
      {ITEMS.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectTab(item.id)}
            aria-current={active ? 'page' : undefined}
            className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-semibold transition-colors ${
              active ? 'text-[#005BB5]' : 'text-[#475569] hover:text-[#111827]'
            }`}
          >
            <Icon size={20} />
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </div>
  </nav>
);
