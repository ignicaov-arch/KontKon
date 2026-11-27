import type { SimplesAnexo } from '../../shared/contracts';
import { applyBpsHalfEven, roundHalfEvenBps } from '../math/arredondamentoRtc';
import { resolveLc123Bracket } from './lc123Tables';

export interface PgdasProfileInput {
  anexoDesejado: SimplesAnexo;
  rbt12Cents: number;
  folha12Cents: number;
  aliquotaIssBps: number;
}

export interface PgdasProfileResult {
  fatorRBps: number;
  fatorRAplicado: boolean;
  anexoEfetivo: SimplesAnexo;
  aliquotaEfetivaBps: number;
  aliquotaSubstituivelBps: number;
  cppPreservadoBps: number;
  irpjCsllBps: number;
}

/**
 * Calcula perfil PGDAS-D LC 123/2006 com Fator R (Anexo V -> III quando >= 28%).
 */
export function calculatePgdasProfile(input: PgdasProfileInput): PgdasProfileResult {
  const safeRbt12 = Math.max(0, Math.round(input.rbt12Cents));
  const safeFolha12 = Math.max(0, Math.round(input.folha12Cents));

  const fatorRBps =
    safeRbt12 > 0
      ? roundHalfEvenBps(BigInt(safeFolha12) * 10_000n, BigInt(safeRbt12))
      : 0;
  const fatorRAplicado = input.anexoDesejado === 'V' && fatorRBps >= 2800;
  const anexoEfetivo: SimplesAnexo = fatorRAplicado ? 'III' : input.anexoDesejado;

  const bracket = resolveLc123Bracket(anexoEfetivo, safeRbt12);
  const rawEffBps =
    safeRbt12 > 0
      ? roundHalfEvenBps(
          BigInt(safeRbt12) * BigInt(bracket.aliqNomBps) - BigInt(bracket.deducaoCents) * 10_000n,
          BigInt(safeRbt12)
        )
      : bracket.aliqNomBps;

  const aliquotaEfetivaBps = Math.max(0, rawEffBps);

  const rawIssBps = applyBpsHalfEven(aliquotaEfetivaBps, bracket.iss);
  const cappedIssBps =
    bracket.iss > 0 && input.aliquotaIssBps > 0
      ? Math.min(rawIssBps, input.aliquotaIssBps)
      : rawIssBps;

  const pisCofinsIcmsBps = applyBpsHalfEven(
    aliquotaEfetivaBps,
    bracket.cofins + bracket.pis + bracket.icms
  );
  const aliquotaSubstituivelBps = pisCofinsIcmsBps + cappedIssBps;
  const cppPreservadoBps = applyBpsHalfEven(aliquotaEfetivaBps, bracket.cpp);
  const irpjCsllBps = applyBpsHalfEven(aliquotaEfetivaBps, bracket.irpj + bracket.csll);

  return {
    fatorRBps,
    fatorRAplicado,
    anexoEfetivo,
    aliquotaEfetivaBps,
    aliquotaSubstituivelBps,
    cppPreservadoBps,
    irpjCsllBps
  };
}
