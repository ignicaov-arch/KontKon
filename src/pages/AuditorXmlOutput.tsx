import React, { useEffect, useState } from 'react';
import type { XmlAuditResult } from '../shared/contracts';
import { formatBrlFromCents } from '../shared/validationSchemas';
import { generateDanfsePdfClient } from '../domain/danfse/danfseWasmClient';
import { CopyIcon, DownloadIcon } from '../components/Icons';

interface AuditorXmlOutputProps {
  result: XmlAuditResult;
  xmlInput: string;
  stc: number;
  canhoto: boolean;
}

function isSafeUrl(candidate: string): boolean {
  return candidate.startsWith('blob:') || candidate.startsWith('https://');
}

function base64ToBlobUrl(base64: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
}

export const AuditorXmlOutput: React.FC<AuditorXmlOutputProps> = ({
  result,
  xmlInput,
  stc,
  canhoto
}) => {
  const [copied, setCopied] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfSource, setPdfSource] = useState<'wasm' | 'fallback-ts' | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);

  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, [pdfUrl]);

  const handleCopyXml = async () => {
    await navigator.clipboard.writeText(result.generatedIbsCbsXml);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleGenerateDanfse = async () => {
    setPdfLoading(true);
    try {
      const out = await generateDanfsePdfClient(
        { xml: xmlInput, stc, canhoto },
        {
          docModel: result.docModel,
          chaveAcesso: result.chaveAcesso,
          emitenteNome: result.emitenteNome,
          emitenteCnpj: result.emitenteCnpj,
          tomadorNome: result.tomadorNome,
          valorDocumentoCents: result.valorDocumentoCents,
          ibsCbsTotalCents: result.ibsCbsTotalCents,
          statusConformidade: result.statusConformidade,
          canhoto,
          resumoChecks: result.issues.map((i) => i.message)
        }
      );
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
      const url = base64ToBlobUrl(out.pdfBase64);
      if (isSafeUrl(url)) {
        setPdfUrl(url);
      }
      setPdfSource(out.engine);
    } finally {
      setPdfLoading(false);
    }
  };

  const statusBadge =
    result.statusConformidade === 'CONFORME'
      ? 'bg-emerald-100 text-emerald-900'
      : result.statusConformidade === 'ALERTA'
        ? 'bg-amber-100 text-amber-900'
        : 'bg-red-100 text-red-900';

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className={`inline-block rounded-lg px-2.5 py-1 text-xs font-bold ${statusBadge}`}>
              {result.statusConformidade} | Modelo {result.docModel}
            </span>
            <h3 className="mt-2 text-lg font-bold text-[#111827]">{result.emitenteNome}</h3>
            <p className="text-xs text-[#334155]">
              Chave: {result.chaveAcesso} | Valor: {formatBrlFromCents(result.valorDocumentoCents)} | IBS+CBS: {formatBrlFromCents(result.ibsCbsTotalCents)}
            </p>
          </div>
          {result.docModel === 'NFSE' && (
            <button
              type="button"
              disabled={pdfLoading}
              onClick={handleGenerateDanfse}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#005BB5] px-5 text-sm font-semibold text-white hover:bg-[#004994]"
            >
              <DownloadIcon size={18} />
              <span>{pdfLoading ? 'Gerando PDF...' : 'Gerar DANFSe Oficial PDF'}</span>
            </button>
          )}
        </div>

        <div className="mt-4 space-y-2">
          {result.issues.map((issue, idx) => (
            <div
              key={`${issue.code}-${idx}`}
              className={`rounded-2xl border p-3.5 text-sm ${
                issue.severity === 'ERROR'
                  ? 'border-red-200 bg-red-50 text-red-900'
                  : issue.severity === 'WARN'
                    ? 'border-amber-200 bg-amber-50 text-amber-900'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-900'
              }`}
            >
              <span className="font-mono text-xs font-bold">[{issue.code}]</span> {issue.message}
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#111827]">Bloco XML &lt;IBSCBS&gt; Gerado (Pronto para ERP)</h3>
          <button
            type="button"
            onClick={handleCopyXml}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-[#111827] hover:bg-slate-100"
          >
            <CopyIcon size={18} />
            <span>{copied ? 'Copiado' : 'Copiar XML'}</span>
          </button>
        </div>
        <pre className="ui-scroll-area max-h-72 overflow-x-auto rounded-2xl border border-slate-200 bg-slate-900 p-4 text-xs text-slate-100">
          <code>{result.generatedIbsCbsXml}</code>
        </pre>
      </section>

      {pdfUrl && (
        <section className="rounded-3xl border border-slate-200 bg-white p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[#111827]">
              Pré-visualização DANFSe ({pdfSource === 'wasm' ? 'Motor Go WASM Oficial' : 'Fallback Estruturado'})
            </h3>
            <a
              href={isSafeUrl(pdfUrl) ? pdfUrl : '#'}
              download={`danfse-${result.chaveAcesso.slice(0, 12) || 'documento'}.pdf`}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#005BB5] px-4 text-sm font-semibold text-white hover:bg-[#004994]"
            >
              <DownloadIcon size={18} />
              <span>Baixar PDF</span>
            </a>
          </div>
          <iframe title="Visualização do DANFSe em PDF" src={isSafeUrl(pdfUrl) ? pdfUrl : undefined} className="h-[520px] w-full rounded-2xl border border-slate-200" />
        </section>
      )}
    </div>
  );
};
