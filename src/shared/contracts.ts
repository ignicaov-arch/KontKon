export interface TaxClassRule {
  cltrId: number;
  cltrCd: string;
  sitrCd: string;
  cltrDescricao: string;
  tipoAliquota: string;
  nomenclatura: string | null;
  percRedCbsBps: number;
  percRedIbsUfBps: number;
  percRedIbsMunBps: number;
  creditoAdquirenteCbs: number;
  creditoAdquirenteIbs: number;
  anexoNumero: string | null;
  fundamentacaoCurta: string | null;
  referenciaNormativa: string | null;
}

export interface NomenclatureMatch {
  code: string;
  cltrCd: string;
  anexoNumero: string | null;
  isExcecao: boolean;
  descricao: string;
}

export interface ReclassInputItem {
  sku: string;
  descricao: string;
  tipoItem: 'NCM' | 'NBS';
  codigoFiscal: string;
  faturamentoMensalCents: number;
}

export interface ReclassResultItem {
  sku: string;
  descricao: string;
  tipoItem: 'NCM' | 'NBS';
  codigoFiscal: string;
  faturamentoMensalCents: number;
  cstRecomendado: string;
  cClassTrib: string;
  regraDescricao: string;
  anexoNumero: string | null;
  alertaExcecao: boolean;
  percRedCbsBps: number;
  percRedIbsBps: number;
  impostoCheioAnualCents: number;
  impostoReclassificadoAnualCents: number;
  economiaAnualCents: number;
  fundamentacaoLegal: string;
}

export interface ReclassSummary {
  yearRef: number;
  totalItems: number;
  reducedItems: number;
  exceptionAlertCount: number;
  totalImpostoCheioAnualCents: number;
  totalImpostoReclassificadoAnualCents: number;
  economiaAnualCents: number;
  items: ReclassResultItem[];
}

export type SimplesAnexo = 'I' | 'II' | 'III' | 'IV' | 'V';

export interface RegimeSimInput {
  companyId?: string;
  yearRef: number;
  anexoDesejado: SimplesAnexo;
  rbt12Cents: number;
  folha12Cents: number;
  receitaMensalCents: number;
  creditosInsumosMensalCents: number;
  pctClientesB2bBps: number;
  aliquotaIssBps: number;
  lucroContabilBps: number;
}

export interface RegimeOptionBreakdown {
  id: 'simples_das' | 'simples_hibrido' | 'regime_regular';
  titulo: string;
  cargaMensalCents: number;
  aliquotaEfetivaBps: number;
  creditoGeradoB2bCents: number;
  custoLiquidoClienteB2bCents: number;
  detalhes: string[];
}

export interface RegimeSimResult {
  yearRef: number;
  fatorRBps: number;
  fatorRAplicado: boolean;
  anexoEfetivo: SimplesAnexo;
  recommended: 'simples_das' | 'simples_hibrido' | 'regime_regular';
  economiaMensalVsDasCents: number;
  economiaAnualVsDasCents: number;
  parecerTecnico: string;
  options: RegimeOptionBreakdown[];
}

export interface XmlAuditIssue {
  code: string;
  severity: 'ERROR' | 'WARN' | 'OK';
  message: string;
  itemNumber?: number;
}

export interface XmlAuditItemResult {
  itemNumber: number;
  descricao: string;
  codigoNcmOuNbs: string;
  cst: string;
  cClassTrib: string;
  vBaseCalculoCents: number;
  vCbsCents: number;
  vIbsUfCents: number;
  vIbsMunCents: number;
  vIbsTotalCents: number;
}

export interface XmlAuditResult {
  docModel: '55' | '65' | 'NFSE';
  chaveAcesso: string;
  emitenteNome: string;
  emitenteCnpj: string;
  tomadorNome: string;
  valorDocumentoCents: number;
  ibsCbsTotalCents: number;
  statusConformidade: 'CONFORME' | 'ALERTA' | 'REJEICAO_RISCO';
  issues: XmlAuditIssue[];
  items: XmlAuditItemResult[];
  generatedIbsCbsXml: string;
  danfsePdfBase64: string;
}

export interface CompanyRecord {
  id: string;
  cnpj: string;
  razaoSocial: string;
  nomeFantasia: string | null;
  regimeAtual: 'simples' | 'presumido' | 'real';
  cnaePrincipal: string | null;
  ufSigla: string;
  rbt12Cents: number;
  folha12Cents: number;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  crcRegister: string | null;
  officeName: string | null;
}
