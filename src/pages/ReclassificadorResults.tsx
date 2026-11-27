import React from 'react';
import type { ReclassSummary, TaxClassRule } from '../shared/contracts';
import { formatBrlFromCents } from '../shared/validationSchemas';
import { exportReclassCsv, formatBpsAsPct } from '../utils/formatters';
import { DownloadIcon } from '../components/Icons';

interface ReclassificadorResultsProps {
  summary: ReclassSummary | null;
  catalogQuery: string;
  catalogTipo: 'ALL' | 'NCM' | 'NBS';
  catalogRules: TaxClassRule[];
  catalogLoading: boolean;
  onCatalogQueryChange: (val: string) => void;
  onCatalogTipoChange: (val: 'ALL' | 'NCM' | 'NBS') => void;
  onSearchCatalog: (e: React.FormEvent) => void;
}

export const ReclassificadorResults: React.FC<ReclassificadorResultsProps> = ({
  summary,
  catalogQuery,
  catalogTipo,
  catalogRules,
  catalogLoading,
  onCatalogQueryChange,
  onCatalogTipoChange,
  onSearchCatalog
}) => (
  <div className="space-y-5 lg:space-y-6">
    {summary && (
      <section className="rounded-[28px] border border-slate-200 bg-white p-4 sm:rounded-[32px] sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#111827] sm:text-lg">Matriz De-Para (Ano-base {summary.yearRef})</h2>
            <p className="text-xs text-[#334155] sm:text-sm">
              {summary.totalItems} itens | {summary.reducedItems} com redução | {summary.exceptionAlertCount} alertas de exceção
            </p>
          </div>
          <button
            type="button"
            onClick={() => exportReclassCsv(summary.items, `kontkon-reclassificacao-${summary.yearRef}.csv`)}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-[#111827] hover:bg-slate-100 sm:w-auto"
          >
            <DownloadIcon size={18} />
            <span>Exportar CSV</span>
          </button>
        </div>

        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <span className="text-xs font-semibold text-[#475569]">Imposto Cheio/Ano</span>
            <p className="mt-1 text-lg font-bold text-[#111827]">{formatBrlFromCents(summary.totalImpostoCheioAnualCents)}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <span className="text-xs font-semibold text-[#475569]">Reclassificado/Ano</span>
            <p className="mt-1 text-lg font-bold text-[#111827]">{formatBrlFromCents(summary.totalImpostoReclassificadoAnualCents)}</p>
          </div>
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-3.5">
            <span className="text-xs font-semibold text-[#005BB5]">Economia Anual</span>
            <p className="mt-1 text-lg font-bold text-[#005BB5]">{formatBrlFromCents(summary.economiaAnualCents)}</p>
          </div>
        </div>

        <div className="space-y-3 md:hidden">
          {summary.items.map((item) => (
            <article key={`m-${item.sku}-${item.codigoFiscal}`} className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-[#111827]">{item.sku}</div>
                  <div className="text-xs text-[#334155]">{item.descricao}</div>
                </div>
                <span className="shrink-0 rounded-lg bg-emerald-100 px-2 py-1 text-xs font-bold text-emerald-800">
                  {formatBrlFromCents(item.economiaAnualCents)}/ano
                </span>
              </div>
              <div className="mt-2.5 grid grid-cols-3 gap-2 rounded-xl bg-white p-2.5 text-xs">
                <div><span className="block text-[#475569]">{item.tipoItem}</span><strong className="font-mono text-[#111827]">{item.codigoFiscal}</strong></div>
                <div><span className="block text-[#475569]">CST / cClass</span><strong className="font-mono text-[#005BB5]">{item.cstRecomendado} / {item.cClassTrib}</strong></div>
                <div><span className="block text-[#475569]">Redução</span><strong className="text-[#111827]">{formatBpsAsPct(item.percRedCbsBps)}</strong></div>
              </div>
              {item.alertaExcecao && (
                <span className="mt-2 inline-block rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
                  Verificar Exceção NCM
                </span>
              )}
              <p className="mt-1.5 text-xs text-[#334155]">{item.anexoNumero ? `Anexo ${item.anexoNumero}: ` : ''}{item.fundamentacaoLegal}</p>
            </article>
          ))}
        </div>

        <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 md:block">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead className="bg-slate-100 text-xs font-semibold text-[#334155]">
              <tr>
                <th className="p-3">SKU / Descrição</th>
                <th className="p-3">Código</th>
                <th className="p-3">CST</th>
                <th className="p-3">cClassTrib</th>
                <th className="p-3">Red. CBS/IBS</th>
                <th className="p-3">Economia/Ano</th>
                <th className="p-3">Anexo / Base Legal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {summary.items.map((item) => (
                <tr key={`${item.sku}-${item.codigoFiscal}`} className="hover:bg-slate-50">
                  <td className="p-3">
                    <div className="font-semibold text-[#111827]">{item.sku}</div>
                    <div className="text-xs text-[#334155]">{item.descricao}</div>
                  </td>
                  <td className="p-3 font-mono text-xs text-[#111827]">{item.tipoItem} {item.codigoFiscal}</td>
                  <td className="p-3 font-semibold text-[#111827]">{item.cstRecomendado}</td>
                  <td className="p-3 font-mono text-xs font-semibold text-[#005BB5]">{item.cClassTrib}</td>
                  <td className="p-3 text-xs text-[#111827]">{formatBpsAsPct(item.percRedCbsBps)} / {formatBpsAsPct(item.percRedIbsBps)}</td>
                  <td className="p-3 font-semibold text-emerald-700">{formatBrlFromCents(item.economiaAnualCents)}</td>
                  <td className="p-3 text-xs text-[#334155]">
                    <div>{item.anexoNumero ? `Anexo ${item.anexoNumero}` : 'Regra Geral'}</div>
                    {item.alertaExcecao && (
                      <span className="mt-1 inline-block rounded-md bg-amber-100 px-2 py-0.5 font-semibold text-amber-900">
                        Verificar Exceção NCM
                      </span>
                    )}
                    <div className="mt-0.5">{item.fundamentacaoLegal}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    )}

    <section className="rounded-[28px] border border-slate-200 bg-white p-4 sm:rounded-[32px] sm:p-6">
      <h2 className="text-base font-bold text-[#111827] sm:text-lg">Consulta Direta ao Catálogo RFB (NCM/NBS e cClassTrib)</h2>
      <form onSubmit={onSearchCatalog} className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-12">
        <div className="sm:col-span-6">
          <label htmlFor="catalog-q" className="sr-only">Termo ou código NCM/NBS</label>
          <input
            id="catalog-q"
            type="text"
            value={catalogQuery}
            onChange={(e) => onCatalogQueryChange(e.target.value)}
            placeholder="Código (ex.: 3004, 1.09) ou palavra (saúde, arroz)"
            className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-[#111827]"
          />
        </div>
        <div className="sm:col-span-3">
          <label htmlFor="catalog-tipo" className="sr-only">Tipo de código</label>
          <select id="catalog-tipo" className="ui-select" value={catalogTipo} onChange={(e) => onCatalogTipoChange(e.target.value as 'ALL' | 'NCM' | 'NBS')}>
            <option value="ALL">NCM e NBS</option>
            <option value="NCM">Somente NCM</option>
            <option value="NBS">Somente NBS</option>
          </select>
        </div>
        <div className="sm:col-span-3">
          <button type="submit" disabled={catalogLoading} className="min-h-[48px] w-full rounded-xl bg-[#005BB5] px-4 text-sm font-semibold text-white hover:bg-[#004994]">
            {catalogLoading ? 'Buscando...' : 'Consultar RFB'}
          </button>
        </div>
      </form>

      {catalogRules.length > 0 && (
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {catalogRules.map((rule) => (
            <div key={rule.cltrId} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-[#005BB5]">CST {rule.sitrCd} | {rule.cltrCd}</span>
                <span className="rounded-lg bg-white px-2 py-0.5 text-xs font-semibold text-[#111827]">{rule.tipoAliquota}</span>
              </div>
              <p className="mt-1.5 text-sm font-semibold text-[#111827]">{rule.cltrDescricao}</p>
              <p className="mt-1 text-xs text-[#334155]">
                Red. CBS {formatBpsAsPct(rule.percRedCbsBps)} | Red. IBS {formatBpsAsPct(rule.percRedIbsUfBps)} | {rule.referenciaNormativa || 'LC 214/2025'}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  </div>
);
