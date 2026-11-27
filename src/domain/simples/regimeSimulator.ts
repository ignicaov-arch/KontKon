import type { RegimeOptionBreakdown, RegimeSimInput, RegimeSimResult } from '../../shared/contracts';
import { applyBpsHalfEven, getTransitionRatesBps, roundHalfEvenBps } from '../math/arredondamentoRtc';
import { calculatePgdasProfile, type PgdasProfileResult } from './pgdasCalculator';

function getLegacyTransitionShareBps(yearRef: number): number {
  if (yearRef <= 2028) return 10_000;
  if (yearRef === 2029) return 9_000;
  if (yearRef === 2030) return 8_000;
  if (yearRef === 2031) return 7_000;
  if (yearRef === 2032) return 6_000;
  return 0;
}

function finalizeOption(
  id: RegimeOptionBreakdown['id'],
  titulo: string,
  receitaMensalCents: number,
  cargaMensalCents: number,
  creditRateBps: number,
  pctClientesB2bBps: number,
  detalhes: string[]
): RegimeOptionBreakdown {
  const b2bCreditRateBps = applyBpsHalfEven(creditRateBps, pctClientesB2bBps);
  const creditoGeradoB2bCents = applyBpsHalfEven(receitaMensalCents, b2bCreditRateBps);
  return {
    id,
    titulo,
    cargaMensalCents,
    aliquotaEfetivaBps: roundHalfEvenBps(BigInt(cargaMensalCents) * 10_000n, BigInt(receitaMensalCents)),
    creditoGeradoB2bCents,
    custoLiquidoClienteB2bCents: Math.max(0, receitaMensalCents - creditoGeradoB2bCents),
    detalhes
  };
}

function buildDasOption(input: RegimeSimInput, profile: PgdasProfileResult, rtcTotalBps: number): RegimeOptionBreakdown {
  const cppAnexoIv = profile.anexoEfetivo === 'IV' ? applyBpsHalfEven(Math.round(input.folha12Cents / 12), 2000) : 0;
  const carga = applyBpsHalfEven(input.receitaMensalCents, profile.aliquotaEfetivaBps) + cppAnexoIv;
  const creditRateBps = Math.min(profile.aliquotaSubstituivelBps, rtcTotalBps);
  return finalizeOption(
    'simples_das',
    `Simples Nacional (Anexo ${profile.anexoEfetivo} - DAS Unificado)`,
    input.receitaMensalCents,
    carga,
    creditRateBps,
    input.pctClientesB2bBps,
    [
      `Anexo efetivo: ${profile.anexoEfetivo}${profile.fatorRAplicado ? ' (Fator R >= 28%)' : ''}`,
      `Credito IBS/CBS limitado ao DAS: ${(creditRateBps / 100).toFixed(2)}%`,
      cppAnexoIv > 0 ? 'Inclui CPP patronal de 20% fora do DAS (Anexo IV)' : 'CPP recolhida dentro do DAS'
    ]
  );
}

function buildHibridoOption(input: RegimeSimInput, profile: PgdasProfileResult, rtcTotalBps: number): RegimeOptionBreakdown {
  const cppAnexoIv = profile.anexoEfetivo === 'IV' ? applyBpsHalfEven(Math.round(input.folha12Cents / 12), 2000) : 0;
  const legacyShareBps = input.yearRef <= 2026 ? 10_000 : getLegacyTransitionShareBps(input.yearRef);
  const dasPreservadoBps = profile.irpjCsllBps + profile.cppPreservadoBps;
  const dasPreservado = applyBpsHalfEven(input.receitaMensalCents, dasPreservadoBps) + cppAnexoIv;

  const residualBps =
    input.yearRef >= 2027 && input.yearRef <= 2032
      ? applyBpsHalfEven(Math.min(profile.aliquotaSubstituivelBps, input.aliquotaIssBps), legacyShareBps)
      : 0;
  const debitoIbsCbs = applyBpsHalfEven(input.receitaMensalCents, rtcTotalBps);
  const creditoInsumos = Math.min(debitoIbsCbs, Math.max(0, input.creditosInsumosMensalCents));
  const carga = dasPreservado + applyBpsHalfEven(input.receitaMensalCents, residualBps) + Math.max(0, debitoIbsCbs - creditoInsumos);

  return finalizeOption(
    'simples_hibrido',
    'Simples Hibrido (IBS/CBS por Fora - LC 214 Art. 41)',
    input.receitaMensalCents,
    carga,
    rtcTotalBps,
    input.pctClientesB2bBps,
    [
      `IRPJ/CSLL/CPP preservados no DAS: ${(dasPreservadoBps / 100).toFixed(2)}%`,
      `IBS/CBS bruto ${(rtcTotalBps / 100).toFixed(2)}% com credito de insumos aproveitado`,
      'Transfere 100% do credito IBS/CBS aos clientes B2B'
    ]
  );
}

function buildRegularOption(input: RegimeSimInput, rtcTotalBps: number): RegimeOptionBreakdown {
  const lucroBase = applyBpsHalfEven(input.receitaMensalCents, input.lucroContabilBps);
  const irpjCsll = applyBpsHalfEven(lucroBase, 3400);
  const cpp = applyBpsHalfEven(Math.round(input.folha12Cents / 12), 2000);
  const pisCofinsBps = input.yearRef <= 2026 ? 365 : 0;
  const issIcmsBps = applyBpsHalfEven(input.aliquotaIssBps, getLegacyTransitionShareBps(input.yearRef));
  const debitoIbsCbs = input.yearRef <= 2026 ? 0 : applyBpsHalfEven(input.receitaMensalCents, rtcTotalBps);
  const creditoInsumos = Math.min(debitoIbsCbs, Math.max(0, input.creditosInsumosMensalCents));
  const carga = irpjCsll + cpp + applyBpsHalfEven(input.receitaMensalCents, pisCofinsBps + issIcmsBps) + Math.max(0, debitoIbsCbs - creditoInsumos);

  return finalizeOption(
    'regime_regular',
    'Regime Regular (Lucro Presumido / Real)',
    input.receitaMensalCents,
    carga,
    rtcTotalBps,
    input.pctClientesB2bBps,
    [
      'IRPJ + CSLL (34% sobre base de lucro) + 20% CPP sobre folha',
      input.yearRef <= 2026
        ? 'PIS/COFINS 3,65% com compensacao de 1% IBS/CBS teste'
        : 'Nao-cumulatividade plena IBS/CBS com aproveitamento de creditos',
      'Transfere credito integral IBS/CBS na cadeia B2B'
    ]
  );
}

/**
 * Simula Simples DAS vs Simples Hibrido vs Regime Regular durante a transicao RTC.
 */
export function simulateRegimes(input: RegimeSimInput): RegimeSimResult {
  const profile = calculatePgdasProfile({
    anexoDesejado: input.anexoDesejado,
    rbt12Cents: input.rbt12Cents,
    folha12Cents: input.folha12Cents,
    aliquotaIssBps: input.aliquotaIssBps
  });
  const rates = getTransitionRatesBps(input.yearRef);
  const das = buildDasOption(input, profile, rates.totalBps);
  const hibrido = buildHibridoOption(input, profile, rates.totalBps);
  const regular = buildRegularOption(input, rates.totalBps);
  const options = [das, hibrido, regular];

  const winner = options.reduce((best, curr) => {
    const bestNet = best.cargaMensalCents - best.creditoGeradoB2bCents;
    const currNet = curr.cargaMensalCents - curr.creditoGeradoB2bCents;
    if (currNet < bestNet) return curr;
    return currNet === bestNet && curr.cargaMensalCents < best.cargaMensalCents ? curr : best;
  });

  const dasNet = das.cargaMensalCents - das.creditoGeradoB2bCents;
  const winNet = winner.cargaMensalCents - winner.creditoGeradoB2bCents;
  const economiaMensalVsDasCents = Math.max(0, dasNet - winNet);

  return {
    yearRef: rates.yearRef,
    fatorRBps: profile.fatorRBps,
    fatorRAplicado: profile.fatorRAplicado,
    anexoEfetivo: profile.anexoEfetivo,
    recommended: winner.id,
    economiaMensalVsDasCents,
    economiaAnualVsDasCents: economiaMensalVsDasCents * 12,
    parecerTecnico: `Para ${rates.yearRef}, ${winner.titulo} entrega melhor equilibrio entre carga efetiva (${(winner.aliquotaEfetivaBps / 100).toFixed(2)}%) e competitividade B2B.`,
    options
  };
}
