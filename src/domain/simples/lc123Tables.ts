import type { SimplesAnexo } from '../../shared/contracts';

export interface SimplesBracket {
  faixa: number;
  limiteCents: number;
  aliqNomBps: number;
  deducaoCents: number;
  irpj: number;
  csll: number;
  cofins: number;
  pis: number;
  cpp: number;
  iss: number;
  icms: number;
  ipi: number;
}

const LIMITS = [
  180_000_00,
  360_000_00,
  720_000_00,
  1_800_000_00,
  3_600_000_00,
  4_800_000_00
] as const;

export const LC123_TABLES: Readonly<Record<SimplesAnexo, readonly SimplesBracket[]>> = {
  I: [
    { faixa: 1, limiteCents: LIMITS[0], aliqNomBps: 400, deducaoCents: 0, irpj: 550, csll: 350, cofins: 1274, pis: 276, cpp: 4150, icms: 3400, iss: 0, ipi: 0 },
    { faixa: 2, limiteCents: LIMITS[1], aliqNomBps: 730, deducaoCents: 594_000, irpj: 550, csll: 350, cofins: 1274, pis: 276, cpp: 4150, icms: 3400, iss: 0, ipi: 0 },
    { faixa: 3, limiteCents: LIMITS[2], aliqNomBps: 950, deducaoCents: 1_386_000, irpj: 550, csll: 350, cofins: 1274, pis: 276, cpp: 4200, icms: 3350, iss: 0, ipi: 0 },
    { faixa: 4, limiteCents: LIMITS[3], aliqNomBps: 1070, deducaoCents: 2_250_000, irpj: 550, csll: 350, cofins: 1274, pis: 276, cpp: 4200, icms: 3350, iss: 0, ipi: 0 },
    { faixa: 5, limiteCents: LIMITS[4], aliqNomBps: 1430, deducaoCents: 8_730_000, irpj: 550, csll: 350, cofins: 1274, pis: 276, cpp: 4200, icms: 3350, iss: 0, ipi: 0 },
    { faixa: 6, limiteCents: LIMITS[5], aliqNomBps: 1900, deducaoCents: 37_800_000, irpj: 1350, csll: 1000, cofins: 2827, pis: 613, cpp: 4210, icms: 0, iss: 0, ipi: 0 }
  ],
  II: [
    { faixa: 1, limiteCents: LIMITS[0], aliqNomBps: 450, deducaoCents: 0, irpj: 550, csll: 350, cofins: 1151, pis: 249, cpp: 3750, icms: 3200, iss: 0, ipi: 750 },
    { faixa: 2, limiteCents: LIMITS[1], aliqNomBps: 780, deducaoCents: 594_000, irpj: 550, csll: 350, cofins: 1151, pis: 249, cpp: 3750, icms: 3200, iss: 0, ipi: 750 },
    { faixa: 3, limiteCents: LIMITS[2], aliqNomBps: 1000, deducaoCents: 1_386_000, irpj: 550, csll: 350, cofins: 1151, pis: 249, cpp: 3750, icms: 3200, iss: 0, ipi: 750 },
    { faixa: 4, limiteCents: LIMITS[3], aliqNomBps: 1120, deducaoCents: 2_250_000, irpj: 550, csll: 350, cofins: 1151, pis: 249, cpp: 3750, icms: 3200, iss: 0, ipi: 750 },
    { faixa: 5, limiteCents: LIMITS[4], aliqNomBps: 1470, deducaoCents: 8_550_000, irpj: 550, csll: 350, cofins: 1151, pis: 249, cpp: 3750, icms: 3200, iss: 0, ipi: 750 },
    { faixa: 6, limiteCents: LIMITS[5], aliqNomBps: 3000, deducaoCents: 72_000_000, irpj: 850, csll: 750, cofins: 2096, pis: 454, cpp: 2350, icms: 0, iss: 0, ipi: 3500 }
  ],
  III: [
    { faixa: 1, limiteCents: LIMITS[0], aliqNomBps: 600, deducaoCents: 0, irpj: 400, csll: 350, cofins: 1282, pis: 278, cpp: 4340, icms: 0, iss: 3350, ipi: 0 },
    { faixa: 2, limiteCents: LIMITS[1], aliqNomBps: 1120, deducaoCents: 936_000, irpj: 400, csll: 350, cofins: 1405, pis: 305, cpp: 4340, icms: 0, iss: 3200, ipi: 0 },
    { faixa: 3, limiteCents: LIMITS[2], aliqNomBps: 1350, deducaoCents: 1_764_000, irpj: 400, csll: 350, cofins: 1364, pis: 296, cpp: 4340, icms: 0, iss: 3250, ipi: 0 },
    { faixa: 4, limiteCents: LIMITS[3], aliqNomBps: 1600, deducaoCents: 3_564_000, irpj: 400, csll: 350, cofins: 1364, pis: 296, cpp: 4340, icms: 0, iss: 3250, ipi: 0 },
    { faixa: 5, limiteCents: LIMITS[4], aliqNomBps: 2100, deducaoCents: 12_564_000, irpj: 400, csll: 350, cofins: 1282, pis: 278, cpp: 4340, icms: 0, iss: 3350, ipi: 0 },
    { faixa: 6, limiteCents: LIMITS[5], aliqNomBps: 3300, deducaoCents: 64_800_000, irpj: 3500, csll: 1500, cofins: 1603, pis: 347, cpp: 3050, icms: 0, iss: 0, ipi: 0 }
  ],
  IV: [
    { faixa: 1, limiteCents: LIMITS[0], aliqNomBps: 450, deducaoCents: 0, irpj: 1880, csll: 1520, cofins: 1767, pis: 383, cpp: 0, icms: 0, iss: 4450, ipi: 0 },
    { faixa: 2, limiteCents: LIMITS[1], aliqNomBps: 900, deducaoCents: 810_000, irpj: 1980, csll: 1520, cofins: 2055, pis: 445, cpp: 0, icms: 0, iss: 4000, ipi: 0 },
    { faixa: 3, limiteCents: LIMITS[2], aliqNomBps: 1020, deducaoCents: 1_242_000, irpj: 2080, csll: 1520, cofins: 1973, pis: 427, cpp: 0, icms: 0, iss: 4000, ipi: 0 },
    { faixa: 4, limiteCents: LIMITS[3], aliqNomBps: 1400, deducaoCents: 3_978_000, irpj: 1780, csll: 1920, cofins: 1890, pis: 410, cpp: 0, icms: 0, iss: 4000, ipi: 0 },
    { faixa: 5, limiteCents: LIMITS[4], aliqNomBps: 2200, deducaoCents: 18_378_000, irpj: 1880, csll: 1920, cofins: 1808, pis: 392, cpp: 0, icms: 0, iss: 4000, ipi: 0 },
    { faixa: 6, limiteCents: LIMITS[5], aliqNomBps: 3300, deducaoCents: 82_800_000, irpj: 5350, csll: 2150, cofins: 2055, pis: 445, cpp: 0, icms: 0, iss: 0, ipi: 0 }
  ],
  V: [
    { faixa: 1, limiteCents: LIMITS[0], aliqNomBps: 1550, deducaoCents: 0, irpj: 2500, csll: 1500, cofins: 1410, pis: 305, cpp: 2885, icms: 0, iss: 1400, ipi: 0 },
    { faixa: 2, limiteCents: LIMITS[1], aliqNomBps: 1800, deducaoCents: 450_000, irpj: 2300, csll: 1500, cofins: 1410, pis: 305, cpp: 2785, icms: 0, iss: 1700, ipi: 0 },
    { faixa: 3, limiteCents: LIMITS[2], aliqNomBps: 1950, deducaoCents: 990_000, irpj: 2400, csll: 1500, cofins: 1492, pis: 323, cpp: 2385, icms: 0, iss: 1900, ipi: 0 },
    { faixa: 4, limiteCents: LIMITS[3], aliqNomBps: 2050, deducaoCents: 1_710_000, irpj: 2100, csll: 1500, cofins: 1574, pis: 341, cpp: 2385, icms: 0, iss: 2100, ipi: 0 },
    { faixa: 5, limiteCents: LIMITS[4], aliqNomBps: 2300, deducaoCents: 6_210_000, irpj: 2300, csll: 1250, cofins: 1410, pis: 305, cpp: 2385, icms: 0, iss: 2350, ipi: 0 },
    { faixa: 6, limiteCents: LIMITS[5], aliqNomBps: 3050, deducaoCents: 54_000_000, irpj: 3500, csll: 1550, cofins: 1644, pis: 356, cpp: 2950, icms: 0, iss: 0, ipi: 0 }
  ]
};

/**
 * Seleciona a faixa oficial LC 123/2006 para o anexo e RBT12 informados.
 */
export function resolveLc123Bracket(anexo: SimplesAnexo, rbt12Cents: number): SimplesBracket {
  const brackets = LC123_TABLES[anexo];
  return brackets.find((b) => rbt12Cents <= b.limiteCents) ?? brackets[brackets.length - 1];
}
