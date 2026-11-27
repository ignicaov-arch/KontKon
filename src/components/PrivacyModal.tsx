import React, { useState } from 'react';
import type { ConsentPreferences } from '../types/ui';
import { CloseIcon } from './Icons';

interface PrivacyModalProps {
  open: boolean;
  current: ConsentPreferences | null;
  onClose: () => void;
  onSave: (analytics: boolean, preferences: boolean) => Promise<void>;
}

export const PrivacyModal: React.FC<PrivacyModalProps> = ({ open, current, onClose, onSave }) => {
  const [analytics, setAnalytics] = useState<boolean>(current?.analytics ?? false);
  const [preferences, setPreferences] = useState<boolean>(current?.preferences ?? false);
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(analytics, preferences);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-md" role="dialog" aria-modal="true" aria-labelledby="privacy-modal-title">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="privacy-modal-title" className="text-lg font-bold text-[#111827]">
            Preferências de Privacidade e LGPD
          </h2>
          <button type="button" onClick={onClose} aria-label="Fechar preferências" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white text-[#111827]">
            <CloseIcon size={20} />
          </button>
        </div>

        <div className="space-y-3">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#111827]">Cookies Estritamente Essenciais</p>
                <p className="text-xs text-[#475569]">Sessão autenticada (HttpOnly), proteção CSRF e registro de consentimento.</p>
              </div>
              <span className="rounded-lg bg-slate-200 px-2.5 py-1 text-xs font-semibold text-[#111827]">Sempre ativo</span>
            </div>
          </div>

          <label className="flex cursor-pointer items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 hover:bg-slate-50">
            <div>
              <span className="block text-sm font-semibold text-[#111827]">Métricas de Desempenho e Uso</span>
              <span className="block text-xs text-[#475569]">Auditoria de tempo de resposta e estabilidade do motor WASM.</span>
            </div>
            <input
              type="checkbox"
              checked={analytics}
              onChange={(e) => setAnalytics(e.target.checked)}
              className="mt-1 h-5 w-5 shrink-0 accent-[#005BB5]"
            />
          </label>

          <label className="flex cursor-pointer items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 hover:bg-slate-50">
            <div>
              <span className="block text-sm font-semibold text-[#111827]">Preferências de Interface</span>
              <span className="block text-xs text-[#475569]">Lembra o último cliente CNPJ e ano-calendário selecionado no navegador.</span>
            </div>
            <input
              type="checkbox"
              checked={preferences}
              onChange={(e) => setPreferences(e.target.checked)}
              className="mt-1 h-5 w-5 shrink-0 accent-[#005BB5]"
            />
          </label>
        </div>

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onClose} className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-[#111827]">
            Cancelar
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={async () => { setAnalytics(false); setPreferences(false); await onSave(false, false); onClose(); }}
            className="min-h-[44px] rounded-xl border border-slate-900 bg-white px-4 text-sm font-semibold text-[#111827]"
          >
            Apenas essenciais
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="min-h-[44px] rounded-xl bg-[#005BB5] px-5 text-sm font-semibold text-white hover:bg-[#004994]"
          >
            {saving ? 'Salvando...' : 'Salvar Preferências'}
          </button>
        </div>
      </div>
    </div>
  );
};
