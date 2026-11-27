import React, { useEffect, useState } from 'react';
import type { UserProfile } from '../shared/contracts';
import { apiClient } from '../services/apiClient';
import { CloseIcon, EyeIcon, EyeOffIcon } from './Icons';

interface AuthModalProps {
  open: boolean;
  initialMode?: 'login' | 'register';
  onClose: () => void;
  onSuccess: (user: UserProfile) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  initialMode = 'login',
  onClose,
  onSuccess
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [crcRegister, setCrcRegister] = useState('');
  const [officeName, setOfficeName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setError(null);
    }
  }, [open, initialMode]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (mode === 'register' && password.length < 8) {
      setError('A senha deve conter no mínimo 8 caracteres.');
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
    <div
      className="no-print fixed inset-0 z-50 flex items-end justify-center bg-slate-900/55 p-0 backdrop-blur-md sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="ui-scroll-area max-h-[90dvh] w-full max-w-md rounded-t-[32px] border border-slate-200 bg-white p-5 shadow-xl sm:rounded-[32px] sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 id="auth-modal-title" className="text-lg font-bold text-[#111827]">
            {mode === 'login' ? 'Entrar no Escritório' : 'Criar Conta Contábil'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white text-[#111827]"
          >
            <CloseIcon size={20} />
          </button>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1.5">
          <button
            type="button"
            onClick={() => { setMode('login'); setError(null); }}
            className={`min-h-[44px] rounded-[10px] text-sm font-semibold transition-colors ${mode === 'login' ? 'bg-white text-[#111827] shadow-xs' : 'text-[#475569]'}`}
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setError(null); }}
            className={`min-h-[44px] rounded-[10px] text-sm font-semibold transition-colors ${mode === 'register' ? 'bg-white text-[#111827] shadow-xs' : 'text-[#475569]'}`}
          >
            Cadastrar
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {error && (
            <p role="alert" className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800">
              {error}
            </p>
          )}
          {mode === 'register' && (
            <>
              <div>
                <label htmlFor="auth-name" className="mb-1 block text-sm font-semibold text-[#111827]">Nome do Contador</label>
                <input id="auth-name" type="text" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-[#111827]" />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="auth-crc" className="mb-1 block text-sm font-semibold text-[#111827]">Registro CRC (opcional)</label>
                  <input id="auth-crc" type="text" value={crcRegister} onChange={(e) => setCrcRegister(e.target.value)} placeholder="CRC-SP 1SP000000" className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-[#111827]" />
                </div>
                <div>
                  <label htmlFor="auth-office" className="mb-1 block text-sm font-semibold text-[#111827]">Escritório (opcional)</label>
                  <input id="auth-office" type="text" autoComplete="organization" value={officeName} onChange={(e) => setOfficeName(e.target.value)} placeholder="Contabilidade Exemplo" className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-[#111827]" />
                </div>
              </div>
            </>
          )}
          <div>
            <label htmlFor="auth-email" className="mb-1 block text-sm font-semibold text-[#111827]">E-mail Profissional</label>
            <input id="auth-email" type="email" inputMode="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-[#111827]" />
          </div>
          <div>
            <label htmlFor="auth-password" className="mb-1 block text-sm font-semibold text-[#111827]">
              Senha {mode === 'register' ? '(mínimo 8 caracteres)' : ''}
            </label>
            <div className="relative">
              <input
                id="auth-password"
                type={showPass ? 'text' : 'password'}
                required
                minLength={mode === 'register' ? 8 : 1}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white py-2 pl-3.5 pr-12 text-base text-[#111827]"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'Ocultar senha' : 'Mostrar senha'}
                className="absolute right-1.5 top-1/2 inline-flex min-h-[40px] min-w-[40px] -translate-y-1/2 items-center justify-center rounded-lg text-[#475569] hover:text-[#111827]"
              >
                {showPass ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
              </button>
            </div>
          </div>
          <button type="submit" disabled={loading} className="mt-2 min-h-[48px] w-full rounded-xl bg-[#005BB5] px-5 text-sm font-semibold text-white hover:bg-[#004994] disabled:opacity-60">
            {loading ? 'Processando...' : mode === 'login' ? 'Acessar Plataforma' : 'Criar Conta e Entrar'}
          </button>
        </form>
      </div>
    </div>
  );
};
