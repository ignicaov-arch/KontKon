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
      className="no-print fixed inset-x-0 bottom-4 z-40 mx-auto max-w-4xl px-4"
    >
      <div className="rounded-3xl border border-slate-300 bg-white p-6 shadow-xl">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold text-[#111827]">Privacidade e Cookies (LGPD)</h2>
            <p className="mt-1 text-sm leading-relaxed text-[#334155]">
              Utilizamos cookies essenciais para autenticação e segurança da sessão. Cookies opcionais de
              diagnóstico e preferências de tela só são ativados mediante seu consentimento expresso.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={onOpenPreferences}
              className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-[#111827] hover:bg-slate-100"
            >
              Personalizar
            </button>
            <button
              type="button"
              onClick={onEssentialOnly}
              className="min-h-[44px] rounded-xl border border-slate-900 bg-white px-4 text-sm font-semibold text-[#111827] hover:bg-slate-100"
            >
              Apenas essenciais
            </button>
            <button
              type="button"
              onClick={onAcceptAll}
              className="min-h-[44px] rounded-xl bg-[#005BB5] px-4 text-sm font-semibold text-white hover:bg-[#004994]"
            >
              Aceitar todos
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
