import React, { useEffect, useState } from 'react';
import type { RegimeSimInput, RegimeSimResult, SimplesAnexo } from '../shared/contracts';
import { apiClient } from '../services/apiClient';
import { centsToInputString, formatBpsAsPct, parseMoneyToCents } from '../utils/formatters';
import { SimuladorComparisonCards } from './SimuladorComparisonCards';

interface SimuladorRegimePageProps {
  companyId?: string;
  preset: RegimeSimInput;
  result: RegimeSimResult | null;
  onResultChange: (res: RegimeSimResult) => void;
}

export const SimuladorRegimePage: React.FC<SimuladorRegimePageProps> = ({
  companyId,
  preset,
  result,
  onResultChange
}) => {
  const [yearRef, setYearRef] = useState(preset.yearRef);
  const [anexo, setAnexo] = useState<SimplesAnexo>(preset.anexoDesejado);
  const [rbt12, setRbt12] = useState(centsToInputString(preset.rbt12Cents));
  const [folha12, setFolha12] = useState(centsToInputString(preset.folha12Cents));
  const [receitaMensal, setReceitaMensal] = useState(centsToInputString(preset.receitaMensalCents));
  const [creditosInsumos, setCreditosInsumos] = useState(centsToInputString(preset.creditosInsumosMensalCents));
  const [pctB2b, setPctB2b] = useState(Math.round(preset.pctClientesB2bBps / 100));
  const [issPct, setIssPct] = useState((preset.aliquotaIssBps / 100).toFixed(1));
  const [lucroPct, setLucroPct] = useState(Math.round(preset.lucroContabilBps / 100));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setYearRef(preset.yearRef);
    setAnexo(preset.anexoDesejado);
    setRbt12(centsToInputString(preset.rbt12Cents));
    setFolha12(centsToInputString(preset.folha12Cents));
    setReceitaMensal(centsToInputString(preset.receitaMensalCents));
    setCreditosInsumos(centsToInputString(preset.creditosInsumosMensalCents));
    setPctB2b(Math.round(preset.pctClientesB2bBps / 100));
    setIssPct((preset.aliquotaIssBps / 100).toFixed(1));
    setLucroPct(Math.round(preset.lucroContabilBps / 100));
  }, [preset]);

  const rbt12Cents = parseMoneyToCents(rbt12);
  const folha12Cents = parseMoneyToCents(folha12);
  const liveFatorRBps = rbt12Cents > 0 ? Math.round((folha12Cents / rbt12Cents) * 10000) : 0;

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiClient.simularRegime({
        companyId: companyId || undefined,
        yearRef,
        anexoDesejado: anexo,
        rbt12Cents: Math.max(100, rbt12Cents),
        folha12Cents,
        receitaMensalCents: Math.max(100, parseMoneyToCents(receitaMensal)),
        creditosInsumosMensalCents: parseMoneyToCents(creditosInsumos),
        pctClientesB2bBps: Math.min(10000, Math.max(0, Math.round(pctB2b * 100))),
        aliquotaIssBps: Math.min(500, Math.max(200, Math.round(Number.parseFloat(issPct) * 100) || 500)),
        lucroContabilBps: Math.min(10000, Math.max(0, Math.round(lucroPct * 100)))
      });
      onResultChange(res.result ?? res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao calcular simulação.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#111827]">Simulador Simples Nacional vs. Híbrido vs. Regime Regular</h2>
            <p className="text-sm text-[#334155]">Avaliação completa de Fator R (28%), alíquota efetiva e crédito B2B.</p>
          </div>
          <div className={`rounded-2xl border px-4 py-2 text-sm font-semibold ${liveFatorRBps >= 2800 ? 'border-emerald-300 bg-emerald-50 text-emerald-900' : 'border-amber-300 bg-amber-50 text-amber-900'}`}>
            Fator R Atual: {formatBpsAsPct(liveFatorRBps)} {liveFatorRBps >= 2800 ? '(Elegível Anexo III)' : '(Abaixo de 28%)'}
          </div>
        </div>

        <form onSubmit={handleSimulate} className="mt-5 space-y-4">
          {error && <p role="alert" className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800">{error}</p>}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="sim-year" className="mb-1 block text-sm font-semibold text-[#111827]">Ano de Vigência</label>
              <select id="sim-year" className="ui-select" value={yearRef} onChange={(e) => setYearRef(Number(e.target.value))}>
                {[2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033].map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="sim-anexo" className="mb-1 block text-sm font-semibold text-[#111827]">Anexo Simples</label>
              <select id="sim-anexo" className="ui-select" value={anexo} onChange={(e) => setAnexo(e.target.value as SimplesAnexo)}>
                <option value="I">Anexo I (Comércio)</option>
                <option value="II">Anexo II (Indústria)</option>
                <option value="III">Anexo III (Serviços)</option>
                <option value="IV">Anexo IV (Obras/Advocacia)</option>
                <option value="V">Anexo V (Intelectual/TI)</option>
              </select>
            </div>
            <div>
              <label htmlFor="sim-rbt12" className="mb-1 block text-sm font-semibold text-[#111827]">RBT12 (R$)</label>
              <input id="sim-rbt12" type="text" inputMode="decimal" value={rbt12} onChange={(e) => setRbt12(e.target.value)} className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-[#111827]" />
            </div>
            <div>
              <label htmlFor="sim-folha12" className="mb-1 block text-sm font-semibold text-[#111827]">Folha 12 meses (R$)</label>
              <input id="sim-folha12" type="text" inputMode="decimal" value={folha12} onChange={(e) => setFolha12(e.target.value)} className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-[#111827]" />
            </div>
            <div>
              <label htmlFor="sim-receita" className="mb-1 block text-sm font-semibold text-[#111827]">Receita Mensal (R$)</label>
              <input id="sim-receita" type="text" inputMode="decimal" value={receitaMensal} onChange={(e) => setReceitaMensal(e.target.value)} className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-[#111827]" />
            </div>
            <div>
              <label htmlFor="sim-creditos" className="mb-1 block text-sm font-semibold text-[#111827]">Insumos c/ Crédito/Mês (R$)</label>
              <input id="sim-creditos" type="text" inputMode="decimal" value={creditosInsumos} onChange={(e) => setCreditosInsumos(e.target.value)} className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-[#111827]" />
            </div>
            <div>
              <label htmlFor="sim-b2b" className="mb-1 block text-sm font-semibold text-[#111827]">Clientes B2B ({pctB2b}%)</label>
              <input id="sim-b2b" type="range" min={0} max={100} value={pctB2b} onChange={(e) => setPctB2b(Number(e.target.value))} className="min-h-[48px] w-full accent-[#005BB5]" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="sim-iss" className="mb-1 block text-sm font-semibold text-[#111827]">ISS (%)</label>
                <input id="sim-iss" type="number" step="0.5" min="2" max="5" value={issPct} onChange={(e) => setIssPct(e.target.value)} className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-[#111827]" />
              </div>
              <div>
                <label htmlFor="sim-lucro" className="mb-1 block text-sm font-semibold text-[#111827]">Margem (%)</label>
                <input id="sim-lucro" type="number" min="1" max="90" value={lucroPct} onChange={(e) => setLucroPct(Number(e.target.value))} className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-[#111827]" />
              </div>
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={loading} className="min-h-[48px] rounded-xl bg-[#005BB5] px-6 text-sm font-semibold text-white hover:bg-[#004994] disabled:opacity-60">
              {loading ? 'Calculando Cenários...' : 'Calcular Melhor Regime'}
            </button>
          </div>
        </form>
      </section>

      {result && <SimuladorComparisonCards result={result} pctB2bBps={pctB2b * 100} />}
    </div>
  );
};
