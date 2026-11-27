export type XmlNode = Record<string, unknown>;

export interface DeclaredIbsCbs {
  cst: string;
  cClassTrib: string;
  vBcCents: number;
  pCbsBps: number;
  vCbsCents: number;
  pIbsUfBps: number;
  vIbsUfCents: number;
  pIbsMunBps: number;
  vIbsMunCents: number;
  vIbsTotalCents: number;
}

export interface ParsedXmlItem {
  itemNumber: number;
  descricao: string;
  codigoNcmOuNbs: string;
  vProdCents: number;
  vDescCents: number;
  vFreteCents: number;
  vIcmsCents: number;
  vIssCents: number;
  vPisCents: number;
  vCofinsCents: number;
  declaredIbsCbs: DeclaredIbsCbs | null;
}

export interface ParsedXmlDocument {
  docModel: '55' | '65' | 'NFSE';
  chaveAcesso: string;
  emitenteNome: string;
  emitenteCnpj: string;
  tomadorNome: string;
  valorDocumentoCents: number;
  items: ParsedXmlItem[];
}

export function asXmlRecord(val: unknown): XmlNode | null {
  return val !== null && typeof val === 'object' && !Array.isArray(val) ? (val as XmlNode) : null;
}

export function asXmlArray(val: unknown): XmlNode[] {
  if (Array.isArray(val)) return val.map(asXmlRecord).filter((n): n is XmlNode => n !== null);
  const single = asXmlRecord(val);
  return single ? [single] : [];
}

export function readXmlStr(node: XmlNode | null, ...keys: string[]): string {
  if (!node) return '';
  for (const key of keys) {
    const val = node[key];
    if (typeof val === 'string' && val.trim()) return val.trim();
    if (typeof val === 'number') return String(val);
  }
  return '';
}

export function decimalToScaledInt(raw: string, scaleDecimals: number): number {
  const cleaned = raw.trim().replace(',', '.');
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return 0;
  const [intPart, fracRaw = ''] = cleaned.split('.');
  const padded = (fracRaw + '0'.repeat(scaleDecimals)).slice(0, scaleDecimals);
  return Number.parseInt(intPart, 10) * 10 ** scaleDecimals + Number.parseInt(padded, 10);
}

export function findTaxSubnode(imposto: XmlNode | null, prefix: string): XmlNode | null {
  if (!imposto) return null;
  for (const [k, v] of Object.entries(imposto)) {
    if (!k.startsWith(prefix)) continue;
    const rec = asXmlRecord(v);
    if (!rec) continue;
    for (const nested of Object.values(rec)) {
      const sub = asXmlRecord(nested);
      if (sub) return sub;
    }
    return rec;
  }
  return null;
}

export function extractDeclaredIbsCbs(node: XmlNode | null): DeclaredIbsCbs | null {
  if (!node) return null;
  const gIbsCbs = asXmlRecord(node.gIBSCBS) ?? node;
  const gIbsUf = asXmlRecord(gIbsCbs.gIBSUF);
  const gIbsMun = asXmlRecord(gIbsCbs.gIBSMun);
  const gCbs = asXmlRecord(gIbsCbs.gCBS);
  const vBcStr = readXmlStr(gIbsCbs, 'vBC');
  if (!vBcStr && !readXmlStr(node, 'CST') && !readXmlStr(node, 'cClassTrib')) return null;

  return {
    cst: readXmlStr(node, 'CST'),
    cClassTrib: readXmlStr(node, 'cClassTrib'),
    vBcCents: decimalToScaledInt(vBcStr, 2),
    pCbsBps: decimalToScaledInt(readXmlStr(gCbs, 'pCBS'), 2),
    vCbsCents: decimalToScaledInt(readXmlStr(gCbs, 'vCBS'), 2),
    pIbsUfBps: decimalToScaledInt(readXmlStr(gIbsUf, 'pIBSUF'), 2),
    vIbsUfCents: decimalToScaledInt(readXmlStr(gIbsUf, 'vIBSUF'), 2),
    pIbsMunBps: decimalToScaledInt(readXmlStr(gIbsMun, 'pIBSMun'), 2),
    vIbsMunCents: decimalToScaledInt(readXmlStr(gIbsMun, 'vIBSMun'), 2),
    vIbsTotalCents: decimalToScaledInt(readXmlStr(gIbsCbs, 'vIBS'), 2)
  };
}
