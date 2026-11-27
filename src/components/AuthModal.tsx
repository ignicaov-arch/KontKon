import React, { useState } from 'react';
import type { UserProfile } from '../shared/contracts';
import { apiClient } from '../services/apiClient';
import { CloseIcon } from './Icons';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (user: UserProfile) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ open, onClose, onSuccess }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [crcRegister, setCrcRegister] = useState('');
  const [officeName, setOfficeName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (mode === 'register' && password.length < 12) {
      setError('A senha deve conter no mínimo 12 caracteres.');
      return;
    }
    setLoading(true);
    try {
      const res = mode === 'login'
        ? await apiClient.login({ email: email.trim(), password })
        : await apiClient.register({
            name: name.trim(),
            email: email.trim(),
            password,
            crcRegister: crcRegister.trim() || undefined,
            officeName: officeName.trim() || undefined
          });
      onSuccess(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha na autenticação.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-md" role="dialog" aria-modal="true" aria-labelledby="auth-modal-title">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="auth-modal-title" className="text-lg font-bold text-[#111827]">
            {mode === 'login' ? 'Entrar no Escritório' : 'Criar Conta Contábil'}
          </h2>
          <button type="button" onClick={onClose} aria-label="Fechar modal" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white text-[#111827]">
            <CloseIcon size={20} />
          </button>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1.5">
          <button type="button" onClick={() => { setMode('login'); setError(null); }} className={`min-h-[44px] rounded-xl text-sm font-semibold ${mode === 'login' ? 'bg-white text-[#111827] shadow-xs' : 'text-[#475569]'}`}>Entrar</button>
          <button type="button" onClick={() => { setMode('register'); setError(null); }} className={`min-h-[44px] rounded-xl text-sm font-semibold ${mode === 'register' ? 'bg-white text-[#111827] shadow-xs' : 'text-[#475569]'}`}>Cadastrar</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {error && <p role="alert" className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-sm font-medium text-red-800">{error}</p>}
          {mode === 'register' && (
            <>
              <div>
                <label htmlFor="auth-name" className="mb-1 block text-sm font-semibold text-[#111827]">Nome do Contador</label>
                <input id="auth-name" type="text" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-[#111827]" />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="auth-crc" className="mb-1 block text-sm font-semibold text-[#111827]">Registro CRC</label>
                  <input id="auth-crc" type="text" value={crcRegister} onChange={(e) => setCrcRegister(e.target.value)} placeholder="CRC-SP 1SP000000" className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-[#111827]" />
                </div>
                <div>
                  <label htmlFor="auth-office" className="mb-1 block text-sm font-semibold text-[#111827]">Escritório</label>
                  <input id="auth-office" type="text" autoComplete="organization" value={officeName} onChange={(e) => setOfficeName(e.target.value)} placeholder="Contabilidade Exemplo" className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-[#111827]" />
                </div>
              </div>
            </>
          )}
          <div>
            <label htmlFor="auth-email" className="mb-1 block text-sm font-semibold text-[#111827]">E-mail Profissional</label>
            <input id="auth-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-[#111827]" />
          </div>
          <div>
            <label htmlFor="auth-password" className="mb-1 block text-sm font-semibold text-[#111827]">Senha {mode === 'register' ? '(mínimo 12 caracteres)' : ''}</label>
            <input id="auth-password" type="password" required autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-[#111827]" />
          </div>
          <button type="submit" disabled={loading} className="mt-2 min-h-[48px] w-full rounded-xl bg-[#005BB5] px-5 text-sm font-semibold text-white hover:bg-[#004994] disabled:opacity-60">
            {loading ? 'Processando...' : mode === 'login' ? 'Acessar Plataforma' : 'Criar Conta e Entrar'}
          </button>
        </form>
      </div>
    </div>
  );
};
