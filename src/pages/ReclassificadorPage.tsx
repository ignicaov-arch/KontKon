import React, { useEffect, useState } from 'react';
import type { ReclassInputItem, ReclassSummary, TaxClassRule } from '../shared/contracts';
import { apiClient } from '../services/apiClient';
import { parseMoneyToCents } from '../utils/formatters';
import { ReclassificadorResults } from './ReclassificadorResults';

interface ReclassificadorPageProps {
  companyId?: string;
  initialCsv: string;
  summary: ReclassSummary | null;
  onSummaryChange: (summary: ReclassSummary) => void;
}

function parseCsvLines(raw: string): ReclassInputItem[] {
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const items: ReclassInputItem[] = [];
  for (const line of lines) {
    if (/^sku[;,]/i.test(line)) continue;
    const parts = line.includes(';') ? line.split(';') : line.split(',');
    if (parts.length < 5) continue;
    const [sku, descricao, tipoRaw, codigoRaw, fatRaw] = parts.map((p) => p.trim().replace(/^"|"$/g, ''));
    const tipoItem = tipoRaw.toUpperCase() === 'NBS' ? 'NBS' : 'NCM';
    const codigoFiscal = codigoRaw.replace(/\D/g, '').slice(0, 9);
    if (!sku || !descricao || codigoFiscal.length < 4) continue;
    items.push({
      sku: sku.slice(0, 40),
      descricao: descricao.slice(0, 200),
      tipoItem,
      codigoFiscal,
      faturamentoMensalCents: parseMoneyToCents(fatRaw)
    });
  }
  return items.slice(0, 250);
}

export const ReclassificadorPage: React.FC<ReclassificadorPageProps> = ({
  companyId,
  initialCsv,
  summary,
  onSummaryChange
}) => {
  const [title, setTitle] = useState('Lote Fiscal De-Para LC 214');
  const [yearRef, setYearRef] = useState(2027);
  const [csvText, setCsvText] = useState(initialCsv);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [catalogQuery, setCatalogQuery] = useState('');
  const [catalogTipo, setCatalogTipo] = useState<'ALL' | 'NCM' | 'NBS'>('ALL');
  const [catalogRules, setCatalogRules] = useState<TaxClassRule[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);

  useEffect(() => {
    setCsvText(initialCsv);
  }, [initialCsv]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvText(await file.text());
  };

  const handleRunBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const items = parseCsvLines(csvText);
    if (items.length === 0) {
      setError('Nenhuma linha válida encontrada. Use o padrão: SKU;Descricao;NCM ou NBS;Codigo(4-9 digitos);FaturamentoMensal');
      return;
    }
    setLoading(true);
    try {
      const res = await apiClient.reclassificar({ companyId: companyId || undefined, title, yearRef, items });
      onSummaryChange(res.summary ?? res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao processar reclassificação.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchCatalog = async (e: React.FormEvent) => {
    e.preventDefault();
    setCatalogLoading(true);
    try {
      const res = await apiClient.searchCatalog(catalogQuery.trim(), catalogTipo);
      setCatalogRules(res.rules ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao consultar catálogo RFB.');
    } finally {
      setCatalogLoading(false);
    }
  };

  return (
    <div className="space-y-5 lg:space-y-6">
      <section className="rounded-[28px] border border-slate-200 bg-white p-4 sm:rounded-[32px] sm:p-6">
        <p className="text-xs text-[#334155] sm:text-sm">
          Cole linhas CSV ou importe arquivo do ERP no formato <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">SKU;Descrição;NCM|NBS;Código;FaturamentoMensal</code>.
        </p>

        <form onSubmit={handleRunBatch} className="mt-4 space-y-4">
          {error && <p role="alert" className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800">{error}</p>}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="sm:col-span-6">
              <label htmlFor="reclass-title" className="mb-1 block text-sm font-semibold text-[#111827]">Título do Lote</label>
              <input id="reclass-title" type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-[#111827]" />
            </div>
            <div className="sm:col-span-3">
              <label htmlFor="reclass-year" className="mb-1 block text-sm font-semibold text-[#111827]">Ano de Referência</label>
              <select id="reclass-year" className="ui-select" value={yearRef} onChange={(e) => setYearRef(Number(e.target.value))}>
                {[2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033].map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div className="sm:col-span-3">
              <label htmlFor="reclass-file" className="mb-1 block text-sm font-semibold text-[#111827]">Importar CSV</label>
              <input id="reclass-file" type="file" accept=".csv,.txt" onChange={handleFileUpload} className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base text-[#111827] file:mr-2 file:rounded-lg file:border-0 file:bg-slate-100 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-[#111827]" />
            </div>
          </div>

          <div>
            <label htmlFor="reclass-csv" className="mb-1 block text-sm font-semibold text-[#111827]">Itens do Catálogo (até 250 SKUs por lote)</label>
            <textarea
              id="reclass-csv"
              rows={5}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white p-3.5 font-mono text-base text-[#111827]"
            />
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={loading} className="min-h-[48px] w-full rounded-xl bg-[#005BB5] px-6 text-sm font-semibold text-white hover:bg-[#004994] disabled:opacity-60 sm:w-auto">
              {loading ? 'Analisando NCM/NBS...' : 'Executar Reclassificação RFB'}
            </button>
          </div>
        </form>
      </section>

      <ReclassificadorResults
        summary={summary}
        catalogQuery={catalogQuery}
        catalogTipo={catalogTipo}
        catalogRules={catalogRules}
        catalogLoading={catalogLoading}
        onCatalogQueryChange={setCatalogQuery}
        onCatalogTipoChange={setCatalogTipo}
        onSearchCatalog={handleSearchCatalog}
      />
    </div>
  );
};
