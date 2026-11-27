import React, { useState } from 'react';
import { isValidCnpjDigits } from '../shared/validationSchemas';
import { formatCnpj, parseMoneyToCents } from '../utils/formatters';
import { CloseIcon } from './Icons';

interface CompanyModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (payload: {
    cnpj: string;
    razaoSocial: string;
    nomeFantasia?: string;
    regimeAtual: 'simples' | 'presumido' | 'real';
    cnaePrincipal?: string;
    ufSigla: string;
    rbt12Cents: number;
    folha12Cents: number;
  }) => Promise<void>;
}

const UFS = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];

export const CompanyModal: React.FC<CompanyModalProps> = ({ open, onClose, onCreate }) => {
  const [cnpj, setCnpj] = useState('');
  const [razaoSocial, setRazaoSocial] = useState('');
  const [regimeAtual, setRegimeAtual] = useState<'simples' | 'presumido' | 'real'>('simples');
  const [ufSigla, setUfSigla] = useState('SP');
  const [rbt12, setRbt12] = useState('1800000,00');
  const [folha12, setFolha12] = useState('540000,00');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isValidCnpjDigits(cnpj)) {
      setError('CNPJ com dígitos verificadores inválidos.');
      return;
    }
    if (razaoSocial.trim().length < 2) {
      setError('Informe a Razão Social completa.');
      return;
    }
    setLoading(true);
    try {
      await onCreate({
        cnpj: cnpj.replace(/\D/g, ''),
        razaoSocial: razaoSocial.trim(),
        regimeAtual,
        ufSigla,
        rbt12Cents: parseMoneyToCents(rbt12),
        folha12Cents: parseMoneyToCents(folha12)
      });
      setCnpj('');
      setRazaoSocial('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao salvar empresa.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-end justify-center bg-slate-900/55 p-0 backdrop-blur-md sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="company-modal-title">
      <div className="ui-scroll-area max-h-[90dvh] w-full max-w-lg rounded-t-[32px] border border-slate-200 bg-white p-5 shadow-xl sm:rounded-[32px] sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="company-modal-title" className="text-lg font-bold text-[#111827]">Cadastrar Cliente CNPJ</h2>
          <button type="button" onClick={onClose} aria-label="Fechar modal" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white text-[#111827]">
            <CloseIcon size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <p role="alert" className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-sm font-medium text-red-800">{error}</p>}
          <div>
            <label htmlFor="modal-cnpj" className="mb-1 block text-sm font-semibold text-[#111827]">CNPJ</label>
            <input id="modal-cnpj" type="text" inputMode="numeric" required value={cnpj} onChange={(e) => setCnpj(formatCnpj(e.target.value))} placeholder="00.000.000/0001-00" className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-[#111827]" />
          </div>
          <div>
            <label htmlFor="modal-razao" className="mb-1 block text-sm font-semibold text-[#111827]">Razão Social</label>
            <input id="modal-razao" type="text" required value={razaoSocial} onChange={(e) => setRazaoSocial(e.target.value)} placeholder="Ex.: Clínica Vida Plena Ltda" className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-[#111827]" />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="modal-regime" className="mb-1 block text-sm font-semibold text-[#111827]">Regime Atual</label>
              <select id="modal-regime" className="ui-select" value={regimeAtual} onChange={(e) => setRegimeAtual(e.target.value as 'simples' | 'presumido' | 'real')}>
                <option value="simples">Simples Nacional</option>
                <option value="presumido">Lucro Presumido</option>
                <option value="real">Lucro Real</option>
              </select>
            </div>
            <div>
              <label htmlFor="modal-uf" className="mb-1 block text-sm font-semibold text-[#111827]">UF</label>
              <select id="modal-uf" className="ui-select" value={ufSigla} onChange={(e) => setUfSigla(e.target.value)}>
                {UFS.map((uf) => <option key={uf} value={uf}>{uf}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="modal-rbt12" className="mb-1 block text-sm font-semibold text-[#111827]">RBT12 (R$)</label>
              <input id="modal-rbt12" type="text" inputMode="decimal" value={rbt12} onChange={(e) => setRbt12(e.target.value)} className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-[#111827]" />
            </div>
            <div>
              <label htmlFor="modal-folha12" className="mb-1 block text-sm font-semibold text-[#111827]">Folha 12 meses (R$)</label>
              <input id="modal-folha12" type="text" inputMode="decimal" value={folha12} onChange={(e) => setFolha12(e.target.value)} className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-[#111827]" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="min-h-[48px] rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-[#111827]">Cancelar</button>
            <button type="submit" disabled={loading} className="min-h-[48px] rounded-xl bg-[#005BB5] px-5 text-sm font-semibold text-white hover:bg-[#004994] disabled:opacity-60">
              {loading ? 'Salvando...' : 'Salvar Cliente'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
