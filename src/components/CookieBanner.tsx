import React from 'react';

interface CookieBannerProps {
  visible: boolean;
  onAcceptAll: () => void;
  onEssentialOnly: () => void;
  onOpenPreferences: () => void;
}

export const CookieBanner: React.FC<CookieBannerProps> = ({
  visible,
  onAcceptAll,
  onEssentialOnly,
  onOpenPreferences
}) => {
  if (!visible) return null;

  return (
    <aside
      aria-label="Aviso de privacidade e cookies"
      className="no-print fixed inset-x-0 bottom-[68px] z-40 mx-auto max-w-4xl px-3 sm:px-4 lg:bottom-4"
    >
      <div className="rounded-[28px] border border-slate-300 bg-white p-4 shadow-xl sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold text-[#111827] sm:text-base">Privacidade e Cookies (LGPD)</h2>
            <p className="mt-0.5 text-xs leading-relaxed text-[#334155] sm:text-sm">
              Usamos cookies essenciais para autenticação segura. Cookies opcionais só são ativados com seu consentimento.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:flex sm:items-center">
            <button
              type="button"
              onClick={onOpenPreferences}
              className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-semibold text-[#111827] hover:bg-slate-100 sm:px-4 sm:text-sm"
            >
              Opções
            </button>
            <button
              type="button"
              onClick={onEssentialOnly}
              className="min-h-[44px] rounded-xl border border-slate-900 bg-white px-2.5 text-xs font-semibold text-[#111827] hover:bg-slate-100 sm:px-4 sm:text-sm"
            >
              Essenciais
            </button>
            <button
              type="button"
              onClick={onAcceptAll}
              className="min-h-[44px] rounded-xl bg-[#005BB5] px-2.5 text-xs font-semibold text-white hover:bg-[#004994] sm:px-4 sm:text-sm"
            >
              Aceitar
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
