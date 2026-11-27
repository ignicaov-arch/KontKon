import { z } from 'zod';

const SAFE_TEXT_RE = /^[^\0\r\n]*$/;

export function cleanTextField(maxLen: number) {
  return z.string()
    .transform((s) => s.normalize('NFC').trim())
    .pipe(z.string().min(1).max(maxLen).regex(SAFE_TEXT_RE, 'Caracteres de controle invalidos'));
}

export function isValidCnpjDigits(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  if (digits.length !== 14 || /^(\d)\1{13}$/.test(digits)) return false;
  const calc = (base: string, weights: number[]) => {
    const sum = weights.reduce((acc, w, idx) => acc + Number(base[idx]) * w, 0);
    const mod = sum % 11;
    return mod < 2 ? 0 : 11 - mod;
  };
  const d1 = calc(digits, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = calc(digits, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return Number(digits[12]) === d1 && Number(digits[13]) === d2;
}

export function optionalTrimmedText(maxLen: number) {
  return z
    .string()
    .trim()
    .max(maxLen)
    .transform((s) => (s.length > 0 ? s.normalize('NFC') : undefined))
    .optional();
}

export const registerSchema = z.object({
  name: cleanTextField(120),
  email: z.string().trim().toLowerCase().email('Informe um e-mail valido').max(180),
  password: z.string().min(8, 'A senha deve conter no minimo 8 caracteres').max(128),
  crcRegister: optionalTrimmedText(32),
  officeName: optionalTrimmedText(120)
}).strict();

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Informe um e-mail valido').max(180),
  password: z.string().min(1).max(128)
}).strict();

export const companyCreateSchema = z.object({
  cnpj: z.string().trim().refine(isValidCnpjDigits, 'CNPJ com digitos verificadores invalidos'),
  razaoSocial: cleanTextField(160),
  nomeFantasia: optionalTrimmedText(120),
  regimeAtual: z.enum(['simples', 'presumido', 'real']),
  cnaePrincipal: optionalTrimmedText(20),
  ufSigla: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/),
  rbt12Cents: z.number().int().min(0).max(500_000_000_00),
  folha12Cents: z.number().int().min(0).max(500_000_000_00)
}).strict();

export const companyPatchSchema = companyCreateSchema.partial().strict();

export const reclassItemSchema = z.object({
  sku: cleanTextField(40),
  descricao: cleanTextField(200),
  tipoItem: z.enum(['NCM', 'NBS']),
  codigoFiscal: z.string().trim().regex(/^[0-9]{4,9}$/, 'Informe 4 a 9 digitos numericos'),
  faturamentoMensalCents: z.number().int().min(0).max(100_000_000_00)
}).strict();

export const reclassBatchSchema = z.object({
  companyId: z.string().uuid().optional(),
  title: cleanTextField(120),
  yearRef: z.number().int().min(2026).max(2033).default(2026),
  items: z.array(reclassItemSchema).min(1).max(250)
}).strict();

export const regimeSimSchema = z.object({
  companyId: z.string().uuid().optional(),
  yearRef: z.number().int().min(2026).max(2033),
  anexoDesejado: z.enum(['I', 'II', 'III', 'IV', 'V']),
  rbt12Cents: z.number().int().min(100).max(500_000_000_00),
  folha12Cents: z.number().int().min(0).max(500_000_000_00),
  receitaMensalCents: z.number().int().min(100).max(100_000_000_00),
  creditosInsumosMensalCents: z.number().int().min(0).max(100_000_000_00),
  pctClientesB2bBps: z.number().int().min(0).max(10_000),
  aliquotaIssBps: z.number().int().min(200).max(500).default(500),
  lucroContabilBps: z.number().int().min(0).max(10_000).default(1500)
}).strict();

export const xmlAuditSchema = z.object({
  companyId: z.string().uuid().optional(),
  yearRef: z.number().int().min(2026).max(2033).default(2026),
  stc: z.number().int().min(0).max(2).default(0),
  canhoto: z.boolean().default(true),
  xmlContent: z.string().min(40).max(2_000_000)
}).strict();

export const consentSchema = z.object({
  anonId: cleanTextField(80),
  policyVersion: cleanTextField(32),
  essential: z.literal(true),
  analytics: z.boolean(),
  preferences: z.boolean()
}).strict();

export function escapeCsvCell(value: string | number | null | undefined): string {
  const s = String(value ?? '').replace(/\r?\n/g, ' ');
  const neutralized = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function formatBrlFromCents(cents: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(cents / 100);
}
