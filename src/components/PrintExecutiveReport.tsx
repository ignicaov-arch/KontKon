import React from 'react';
import type { CompanyRecord, ReclassSummary, RegimeSimResult, UserProfile } from '../shared/contracts';
import { formatBrlFromCents } from '../shared/validationSchemas';
import { formatBpsAsPct, formatCnpj } from '../utils/formatters';

interface PrintExecutiveReportProps {
  user: UserProfile | null;
  company: CompanyRecord | null;
  simResult: RegimeSimResult | null;
  reclassSummary: ReclassSummary | null;
}

export const PrintExecutiveReport: React.FC<PrintExecutiveReportProps> = ({
  user,
  company,
  simResult,
  reclassSummary
}) => {
  const issuedDate = new Date().toLocaleDateString('pt-BR');
  return (
    <section className="print-report-sheet bg-white text-[#111827]">
      <header className="border-b-2 border-[#111827] pb-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#334155]">
              Laudo Executivo de Planejamento Tributário (LC 214/2025)
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[#111827]">
              Diagnóstico Comparativo IBS e CBS
            </h1>
          </div>
          <div className="text-right text-xs text-[#334155]">
            <p className="font-semibold text-[#111827]">{user?.officeName || 'Escritório Contábil'}</p>
            <p>Responsável: {user?.name || 'Contador Responsável'}</p>
            <p>CRC: {user?.crcRegister || 'Não informado'} | Emissão: {issuedDate}</p>
          </div>
        </div>
      </header>

      <div className="mt-4 rounded-xl border border-slate-300 p-4 text-sm">
        <p className="font-semibold text-[#111827]">
          Cliente Analisado: {company ? company.razaoSocial : 'Simulação Avulsa de Carteira'}
        </p>
        <p className="mt-1 text-[#334155]">
          CNPJ: {company ? formatCnpj(company.cnpj) : 'Não vinculado'} | UF: {company?.ufSigla || 'N/A'} | Regime Atual: {company?.regimeAtual.toUpperCase() || 'SIMPLES'}
        </p>
      </div>

      {simResult && (
        <div className="mt-5">
          <h2 className="text-base font-bold text-[#111827]">
            1. Comparativo de Regimes Tributários (Ano-base {simResult.yearRef})
          </h2>
          <p className="mt-1 text-xs text-[#334155]">{simResult.parecerTecnico}</p>
          <table className="mt-3 w-full border-collapse border border-slate-300 text-xs">
            <thead>
              <tr className="bg-slate-100 text-left">
                <th className="border border-slate-300 p-2">Cenário Avaliado</th>
                <th className="border border-slate-300 p-2">Carga Mensal</th>
                <th className="border border-slate-300 p-2">Alíquota Efetiva</th>
                <th className="border border-slate-300 p-2">Crédito B2B Transferido</th>
                <th className="border border-slate-300 p-2">Custo Líquido Tomador B2B</th>
              </tr>
            </thead>
            <tbody>
              {simResult.options.map((opt) => (
                <tr key={opt.id} className={opt.id === simResult.recommended ? 'bg-blue-50 font-semibold' : ''}>
                  <td className="border border-slate-300 p-2">{opt.titulo}</td>
                  <td className="border border-slate-300 p-2">{formatBrlFromCents(opt.cargaMensalCents)}</td>
                  <td className="border border-slate-300 p-2">{formatBpsAsPct(opt.aliquotaEfetivaBps)}</td>
                  <td className="border border-slate-300 p-2">{formatBrlFromCents(opt.creditoGeradoB2bCents)}</td>
                  <td className="border border-slate-300 p-2">{formatBrlFromCents(opt.custoLiquidoClienteB2bCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-sm font-bold text-[#111827]">
            Economia Anual Projetada vs. DAS Tradicional: {formatBrlFromCents(simResult.economiaAnualVsDasCents)}
          </p>
        </div>
      )}

      {reclassSummary && (
        <div className="mt-5">
          <h2 className="text-base font-bold text-[#111827]">
            2. Reclassificação de NCM/NBS (CST e cClassTrib)
          </h2>
          <p className="mt-1 text-xs text-[#334155]">
            Itens analisados: {reclassSummary.totalItems} | Itens com redução/alíquota diferenciada: {reclassSummary.reducedItems} | Economia anual estimada: {formatBrlFromCents(reclassSummary.economiaAnualCents)}
          </p>
        </div>
      )}

      <footer className="mt-6 border-t border-slate-300 pt-3 text-xs text-[#334155]">
        <p className="font-semibold text-[#111827]">Fundamentação Legal Aplicada (LC 214/2025 e EC 132/2023)</p>
        <p className="mt-1">
          Art. 41 (Simples Nacional Híbrido e transferência integral de crédito IBS/CBS), Arts. 125 a 148 (Anexos de redução de alíquotas para saúde, educação, cesta básica e profissões regulamentadas) e Arts. 346 a 352 (Transição gradual 2026-2033). Portaria COTEC RFB n. 342/2026 (referência técnica).
        </p>
      </footer>
    </section>
  );
};
