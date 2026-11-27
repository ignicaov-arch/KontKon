export interface TransitionRatesBps {
  yearRef: number;
  cbsBps: number;
  ibsUfBps: number;
  ibsMunBps: number;
  totalBps: number;
}

const TRANSITION_TABLE: Readonly<Record<number, Omit<TransitionRatesBps, 'yearRef' | 'totalBps'>>> = {
  2026: { cbsBps: 90, ibsUfBps: 10, ibsMunBps: 0 },
  2027: { cbsBps: 880, ibsUfBps: 5, ibsMunBps: 5 },
  2028: { cbsBps: 880, ibsUfBps: 5, ibsMunBps: 5 },
  2029: { cbsBps: 880, ibsUfBps: 160, ibsMunBps: 20 },
  2030: { cbsBps: 880, ibsUfBps: 320, ibsMunBps: 40 },
  2031: { cbsBps: 880, ibsUfBps: 480, ibsMunBps: 60 },
  2032: { cbsBps: 880, ibsUfBps: 640, ibsMunBps: 80 },
  2033: { cbsBps: 880, ibsUfBps: 1470, ibsMunBps: 300 }
};

function roundHalfEvenBigInt(numerator: bigint, denominator: bigint): number {
  if (denominator === 0n) {
    throw new RangeError('Divisor zero em arredondamento Half-Even');
  }
  const negative = (numerator < 0n) !== (denominator < 0n);
  const absNum = numerator < 0n ? -numerator : numerator;
  const absDen = denominator < 0n ? -denominator : denominator;

  let quotient = absNum / absDen;
  const remainder = absNum % absDen;
  const doubledRem = remainder * 2n;

  if (doubledRem > absDen) {
    quotient += 1n;
  } else if (doubledRem === absDen && quotient % 2n !== 0n) {
    quotient += 1n;
  }

  return Number(negative ? -quotient : quotient);
}

/**
 * Arredonda razao inteira para centavos usando Half-Even (ABNT NBR 5891 / RFB RTC).
 */
export function roundHalfEvenCents(numerator: bigint, denominator: bigint): number {
  return roundHalfEvenBigInt(numerator, denominator);
}

/**
 * Arredonda razao inteira para basis points (10.000 = 100%) usando Half-Even.
 */
export function roundHalfEvenBps(numerator: bigint, denominator: bigint): number {
  return roundHalfEvenBigInt(numerator, denominator);
}

/**
 * Aplica aliquota em basis points sobre valor em centavos com arredondamento Half-Even.
 */
export function applyBpsHalfEven(amountCents: number, bps: number): number {
  const num = BigInt(Math.round(amountCents)) * BigInt(Math.round(bps));
  return roundHalfEvenBigInt(num, 10_000n);
}

/**
 * Rateia totalCents proporcionalmente aos pesos com fechamento exato da soma.
 */
export function ratearCentavosHalfEven(parts: number[], totalCents: number): number[] {
  if (parts.length === 0) return [];
  const safeParts = parts.map((p) => Math.max(0, Math.round(p)));
  const sumParts = safeParts.reduce((acc, p) => acc + p, 0);
  if (sumParts <= 0) return parts.map(() => 0);

  const den = BigInt(sumParts);
  const totalBig = BigInt(Math.round(totalCents));
  const allocated = safeParts.map((part) => roundHalfEvenBigInt(totalBig * BigInt(part), den));

  let diff = Math.round(totalCents) - allocated.reduce((acc, val) => acc + val, 0);
  if (diff === 0) return allocated;

  const order = safeParts
    .map((weight, index) => ({
      index,
      weight,
      rem: Number((totalBig * BigInt(weight)) % den)
    }))
    .filter((entry) => entry.weight > 0)
    .sort((a, b) => (diff > 0 ? b.rem - a.rem : a.rem - b.rem) || a.index - b.index);

  let cursor = 0;
  while (diff !== 0 && order.length > 0) {
    const target = order[cursor % order.length];
    const step = diff > 0 ? 1 : -1;
    allocated[target.index] += step;
    diff -= step;
    cursor += 1;
  }

  return allocated;
}

/**
 * Retorna aliquotas oficiais da transicao EC 132/2023 e LC 214/2025 (2026 a 2033).
 */
export function getTransitionRatesBps(year: number): TransitionRatesBps {
  const normalizedYear = Math.min(2033, Math.max(2026, Math.trunc(year)));
  const row = TRANSITION_TABLE[normalizedYear] ?? TRANSITION_TABLE[2033];
  return {
    yearRef: normalizedYear,
    cbsBps: row.cbsBps,
    ibsUfBps: row.ibsUfBps,
    ibsMunBps: row.ibsMunBps,
    totalBps: row.cbsBps + row.ibsUfBps + row.ibsMunBps
  };
}
