import React, { useState } from 'react';
import type { CompanyRecord, UserProfile } from '../shared/contracts';
import { formatBrlFromCents } from '../shared/validationSchemas';
import { apiClient } from '../services/apiClient';
import { downloadTextFile, formatCnpj } from '../utils/formatters';
import { DownloadIcon, PlusIcon, ShieldIcon } from '../components/Icons';

interface AccountLgpdPageProps {
  user: UserProfile | null;
  companies: CompanyRecord[];
  onOpenAuth: () => void;
  onOpenAddCompany: () => void;
  onDeleteCompany: (id: string) => Promise<void>;
  onLogout: () => Promise<void>;
  onAccountDeleted: () => void;
  onOpenPrivacy: () => void;
}

export const AccountLgpdPage: React.FC<AccountLgpdPageProps> = ({
  user,
  companies,
  onOpenAuth,
  onOpenAddCompany,
  onDeleteCompany,
  onLogout,
  onAccountDeleted,
  onOpenPrivacy
}) => {
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleExportJson = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const payload = await apiClient.exportLgpdData();
      downloadTextFile(`kontkon-lgpd-art18-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(payload, null, 2), 'application/json');
      setStatusMsg('Arquivo JSON exportado em conformidade com o Art. 18 da LGPD.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Faça login para exportar seus dados armazenados.');
    } finally {
      setBusy(false);
    }
  };

  const handleExportCompaniesCsv = () => {
    const header = 'CNPJ;RazaoSocial;RegimeAtual;UF;RBT12_BRL;Folha12_BRL';
    const rows = companies.map((c) =>
      [formatCnpj(c.cnpj), c.razaoSocial, c.regimeAtual, c.ufSigla, (c.rbt12Cents / 100).toFixed(2), (c.folha12Cents / 100).toFixed(2)].join(';')
    );
    downloadTextFile('kontkon-carteira-clientes.csv', `${header}\n${rows.join('\n')}`, 'text/csv;charset=utf-8;');
    setStatusMsg('Carteira de CNPJs exportada em CSV.');
  };

  const handleDeleteAccount = async () => {
    setBusy(true);
    try {
      await apiClient.deleteAccount();
      setConfirmDelete(false);
      onAccountDeleted();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Falha ao excluir conta.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5 lg:space-y-6">
      <section className="rounded-[28px] border border-slate-200 bg-white p-4 sm:rounded-[32px] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-[#111827] sm:text-lg">Perfil do Escritório Contábil</h2>
            <p className="text-xs text-[#334155] sm:text-sm">
              {user ? `${user.name} (${user.email}) | CRC: ${user.crcRegister || 'Não informado'}` : 'Modo avulso sem sessão autenticada.'}
            </p>
          </div>
          {user ? (
            <button type="button" onClick={onLogout} className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-[#111827] hover:bg-slate-100 sm:w-auto">Encerrar Sessão</button>
          ) : (
            <button type="button" onClick={onOpenAuth} className="min-h-[44px] w-full rounded-xl bg-[#005BB5] px-5 text-sm font-semibold text-white hover:bg-[#004994] sm:w-auto">Entrar na Conta</button>
          )}
        </div>
      </section>

      <section className="rounded-[28px] border border-slate-200 bg-white p-4 sm:rounded-[32px] sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#111827] sm:text-lg">Carteira de Clientes (CNPJs)</h2>
            <p className="text-xs text-[#334155] sm:text-sm">Empresas vinculadas ao seu escritório para histórico e laudos.</p>
          </div>
          <button type="button" onClick={onOpenAddCompany} className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-[#111827] hover:bg-slate-100 sm:w-auto">
            <PlusIcon size={18} />
            <span>Adicionar CNPJ</span>
          </button>
        </div>

        {companies.length === 0 ? (
          <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-[#334155]">
            Nenhum CNPJ cadastrado na conta. Clique em Adicionar CNPJ para vincular uma empresa cliente.
          </p>
        ) : (
          <div className="space-y-2.5">
            {companies.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div>
                  <p className="text-sm font-bold text-[#111827]">{c.razaoSocial}</p>
                  <p className="text-xs text-[#334155]">{formatCnpj(c.cnpj)} | UF {c.ufSigla} | {c.regimeAtual.toUpperCase()} | RBT12 {formatBrlFromCents(c.rbt12Cents)}</p>
                </div>
                <button type="button" onClick={() => onDeleteCompany(c.id)} className="min-h-[44px] w-full rounded-xl border border-red-300 bg-white px-3.5 text-sm font-semibold text-red-700 hover:bg-red-50 sm:w-auto">Remover</button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-[28px] border border-slate-200 bg-white p-4 sm:rounded-[32px] sm:p-6">
        <div className="flex items-center gap-2 text-[#111827]">
          <ShieldIcon size={20} />
          <h2 className="text-base font-bold sm:text-lg">Direitos do Titular (LGPD Art. 18) e Consentimento</h2>
        </div>
        <p className="mt-1 text-xs text-[#334155] sm:text-sm">Exporte seus registros ou solicite a eliminação definitiva dos dados pessoais e simulações.</p>

        {statusMsg && <p role="status" className="mt-3 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-sm font-medium text-[#111827]">{statusMsg}</p>}

        <div className="mt-4 flex flex-wrap gap-2.5 sm:gap-3">
          <button type="button" disabled={busy} onClick={handleExportJson} className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-[#111827] hover:bg-slate-100 sm:w-auto">
            <DownloadIcon size={18} />
            <span>Exportar Tudo (JSON)</span>
          </button>
          <button type="button" onClick={handleExportCompaniesCsv} className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-[#111827] hover:bg-slate-100 sm:w-auto">
            <DownloadIcon size={18} />
            <span>Exportar CNPJs (CSV)</span>
          </button>
          <button type="button" onClick={onOpenPrivacy} className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-[#111827] hover:bg-slate-100 sm:w-auto">Preferências de Cookies</button>
        </div>

        {user && (
          <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-bold text-red-900">Exclusão Definitiva da Conta</p>
            <p className="mt-1 text-xs text-red-800">Remove permanentemente seu perfil, sessões, CNPJs, lotes, simulações e auditorias XML.</p>
            {!confirmDelete ? (
              <button type="button" onClick={() => setConfirmDelete(true)} className="mt-3 min-h-[44px] rounded-xl bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800">Solicitar Exclusão da Conta</button>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" disabled={busy} onClick={handleDeleteAccount} className="min-h-[44px] rounded-xl bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800">Confirmar Exclusão Irreversível</button>
                <button type="button" onClick={() => setConfirmDelete(false)} className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-[#111827]">Cancelar</button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
