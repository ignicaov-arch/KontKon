import React from 'react';
import type { RegimeSimResult } from '../shared/contracts';
import { formatBrlFromCents } from '../shared/validationSchemas';
import { formatBpsAsPct } from '../utils/formatters';
import { PrinterIcon } from '../components/Icons';

interface SimuladorComparisonCardsProps {
  result: RegimeSimResult;
  pctB2bBps: number;
}

export const SimuladorComparisonCards: React.FC<SimuladorComparisonCardsProps> = ({
  result,
  pctB2bBps
}) => {
  const hibrido = result.options.find((o) => o.id === 'simples_hibrido');
  const das = result.options.find((o) => o.id === 'simples_das');

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-blue-100 px-2.5 py-1 text-xs font-bold text-[#005BB5]">
                Fator R: {formatBpsAsPct(result.fatorRBps)} ({result.fatorRAplicado ? 'Enquadrado Anexo III' : `Anexo ${result.anexoEfetivo}`})
              </span>
              <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-900">
                Economia Anual vs. DAS: {formatBrlFromCents(result.economiaAnualVsDasCents)}
              </span>
            </div>
            <h3 className="mt-2 text-lg font-bold text-[#111827]">Parecer Técnico Comparativo</h3>
            <p className="mt-1 text-sm leading-relaxed text-[#334155]">{result.parecerTecnico}</p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-[#111827] hover:bg-slate-100"
          >
            <PrinterIcon size={18} />
            <span>Imprimir Laudo / Salvar PDF</span>
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
          {result.options.map((opt) => {
            const isBest = opt.id === result.recommended;
            return (
              <article
                key={opt.id}
                className={`flex flex-col justify-between rounded-2xl border p-5 ${
                  isBest ? 'border-[#005BB5] bg-blue-50/40' : 'border-slate-200 bg-slate-50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-base font-bold text-[#111827]">{opt.titulo}</h4>
                    {isBest && (
                      <span className="rounded-lg bg-[#005BB5] px-2.5 py-1 text-xs font-semibold text-white">
                        Recomendado
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-2xl font-bold text-[#111827]">{formatBrlFromCents(opt.cargaMensalCents)}/mês</p>
                  <p className="text-xs font-semibold text-[#475569]">
                    Alíquota efetiva: {formatBpsAsPct(opt.aliquotaEfetivaBps)}
                  </p>
                  <ul className="mt-3 space-y-1.5 text-xs text-[#334155]">
                    {opt.detalhes.map((det, idx) => (
                      <li key={idx}>• {det}</li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 border-t border-slate-200 pt-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#475569]">Crédito gerado ao B2B:</span>
                    <span className="font-bold text-[#111827]">{formatBrlFromCents(opt.creditoGeradoB2bCents)}</span>
                  </div>
                  <div className="mt-1 flex justify-between">
                    <span className="text-[#475569]">Custo líquido p/ cliente B2B:</span>
                    <span className="font-bold text-[#005BB5]">{formatBrlFromCents(opt.custoLiquidoClienteB2bCents)}</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {hibrido && das && (
        <section className="rounded-3xl border border-slate-200 bg-white p-6">
          <h3 className="text-base font-bold text-[#111827]">
            Competitividade Comercial B2B (Carteira com {formatBpsAsPct(pctB2bBps)} de clientes PJ)
          </h3>
          <p className="mt-1 text-sm text-[#334155]">
            No Simples DAS tradicional, o tomador B2B aproveita crédito reduzido ({formatBrlFromCents(das.creditoGeradoB2bCents)}/mês).
            No Simples Híbrido (Art. 41 da LC 214/2025), a empresa transfere {formatBrlFromCents(hibrido.creditoGeradoB2bCents)}/mês em IBS+CBS, reduzindo o custo líquido da sua nota para o contratante.
          </p>
        </section>
      )}
    </div>
  );
};
