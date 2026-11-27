import React, { useEffect, useState } from 'react';
import type { XmlAuditResult } from '../shared/contracts';
import { apiClient } from '../services/apiClient';
import { AuditorXmlOutput } from './AuditorXmlOutput';

interface AuditorXmlPageProps {
  companyId?: string;
  activeXml: string;
  sampleNfeXml: string;
  sampleNfseXml: string;
  result: XmlAuditResult | null;
  onResultChange: (res: XmlAuditResult) => void;
}

export const AuditorXmlPage: React.FC<AuditorXmlPageProps> = ({
  companyId,
  activeXml,
  sampleNfeXml,
  sampleNfseXml,
  result,
  onResultChange
}) => {
  const [xmlContent, setXmlContent] = useState(activeXml);
  const [yearRef, setYearRef] = useState(2026);
  const [stc, setStc] = useState(0);
  const [canhoto, setCanhoto] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setXmlContent(activeXml);
  }, [activeXml]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setXmlContent(await file.text());
  };

  const handleAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (xmlContent.trim().length < 40) {
      setError('Cole ou importe um XML válido de NF-e, NFC-e ou NFS-e.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiClient.auditarXml({
        companyId: companyId || undefined,
        yearRef,
        stc,
        canhoto,
        xmlContent
      });
      onResultChange(res.result ?? res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha na auditoria do XML.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#111827]">Auditor XML (NT 2025.002 / Rejeição 1091) e Gerador DANFSe</h2>
            <p className="text-sm text-[#334155]">Valide documentos fiscais, gere o grupo &lt;IBSCBS&gt; e emita o DANFSe oficial em PDF.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setXmlContent(sampleNfeXml)} className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-[#111827] hover:bg-slate-100">
              Carregar NF-e Exemplo
            </button>
            <button type="button" onClick={() => setXmlContent(sampleNfseXml)} className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-[#111827] hover:bg-slate-100">
              Carregar NFS-e Exemplo
            </button>
          </div>
        </div>

        <form onSubmit={handleAudit} className="mt-4 space-y-4">
          {error && <p role="alert" className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800">{error}</p>}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div>
              <label htmlFor="audit-year" className="mb-1 block text-sm font-semibold text-[#111827]">Ano Cálculo</label>
              <select id="audit-year" className="ui-select" value={yearRef} onChange={(e) => setYearRef(Number(e.target.value))}>
                {[2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033].map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="audit-stc" className="mb-1 block text-sm font-semibold text-[#111827]">Tarja DANFSe (STC)</label>
              <select id="audit-stc" className="ui-select" value={stc} onChange={(e) => setStc(Number(e.target.value))}>
                <option value={0}>0 (Normal)</option>
                <option value={1}>1 (Cancelada)</option>
                <option value={2}>2 (Substituída)</option>
              </select>
            </div>
            <div>
              <label htmlFor="audit-file" className="mb-1 block text-sm font-semibold text-[#111827]">Arquivo XML</label>
              <input id="audit-file" type="file" accept=".xml" onChange={handleFileUpload} className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base text-[#111827]" />
            </div>
            <label className="flex min-h-[48px] cursor-pointer items-center gap-2.5 self-end rounded-xl border border-slate-300 bg-slate-50 px-3.5 text-sm font-semibold text-[#111827]">
              <input type="checkbox" checked={canhoto} onChange={(e) => setCanhoto(e.target.checked)} className="h-5 w-5 accent-[#005BB5]" />
              <span>Incluir Canhoto</span>
            </label>
          </div>

          <div>
            <label htmlFor="audit-xml-text" className="mb-1 block text-sm font-semibold text-[#111827]">Conteúdo XML (NF-e / NFC-e / NFS-e)</label>
            <textarea
              id="audit-xml-text"
              rows={7}
              value={xmlContent}
              onChange={(e) => setXmlContent(e.target.value)}
              className="w-full rounded-2xl border border-slate-300 bg-white p-3.5 font-mono text-base text-[#111827]"
            />
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={loading} className="min-h-[48px] rounded-xl bg-[#005BB5] px-6 text-sm font-semibold text-white hover:bg-[#004994] disabled:opacity-60">
              {loading ? 'Auditando XML...' : 'Auditar Conformidade IBS/CBS'}
            </button>
          </div>
        </form>
      </section>

      {result && <AuditorXmlOutput result={result} xmlInput={xmlContent} stc={stc} canhoto={canhoto} />}
    </div>
  );
};
