import { XMLParser } from 'fast-xml-parser';
import {
  asXmlArray,
  asXmlRecord,
  decimalToScaledInt,
  extractDeclaredIbsCbs,
  findTaxSubnode,
  readXmlStr,
  type ParsedXmlDocument,
  type ParsedXmlItem,
  type XmlNode
} from './xmlNodeHelpers';

export type { DeclaredIbsCbs, ParsedXmlDocument, ParsedXmlItem } from './xmlNodeHelpers';

const MAX_XML_BYTES = 2_000_000;
const XXE_FORBIDDEN_RE = /<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i;

function parseNfeRoot(root: XmlNode): ParsedXmlDocument | null {
  const nfeProc = asXmlRecord(root.nfeProc);
  const nfe = asXmlRecord(nfeProc?.NFe ?? root.NFe);
  const infNFe = asXmlRecord(nfe?.infNFe);
  if (!infNFe) return null;

  const ide = asXmlRecord(infNFe.ide);
  const docModel: '55' | '65' = readXmlStr(ide, 'mod') === '65' ? '65' : '55';
  const emit = asXmlRecord(infNFe.emit);
  const dest = asXmlRecord(infNFe.dest);
  const total = asXmlRecord(asXmlRecord(infNFe.total)?.ICMSTot);
  const prot = asXmlRecord(asXmlRecord(nfeProc?.protNFe)?.infProt);
  const idAttr = readXmlStr(infNFe, '@_Id').replace(/^NFe/i, '');

  const items: ParsedXmlItem[] = asXmlArray(infNFe.det).map((det, idx) => {
    const prod = asXmlRecord(det.prod);
    const imposto = asXmlRecord(det.imposto);
    const icms = findTaxSubnode(imposto, 'ICMS');
    const pis = findTaxSubnode(imposto, 'PIS');
    const cofins = findTaxSubnode(imposto, 'COFINS');
    const issqn = asXmlRecord(imposto?.ISSQN);
    return {
      itemNumber: Number.parseInt(readXmlStr(det, '@_nItem') || String(idx + 1), 10) || idx + 1,
      descricao: readXmlStr(prod, 'xProd') || `Item ${idx + 1}`,
      codigoNcmOuNbs: readXmlStr(prod, 'NCM', 'NBS').replace(/\D/g, ''),
      vProdCents: decimalToScaledInt(readXmlStr(prod, 'vProd'), 2),
      vDescCents: decimalToScaledInt(readXmlStr(prod, 'vDesc'), 2),
      vFreteCents: decimalToScaledInt(readXmlStr(prod, 'vFrete'), 2),
      vIcmsCents: decimalToScaledInt(readXmlStr(icms, 'vICMS'), 2),
      vIssCents: decimalToScaledInt(readXmlStr(issqn, 'vISSQN'), 2),
      vPisCents: decimalToScaledInt(readXmlStr(pis, 'vPIS'), 2),
      vCofinsCents: decimalToScaledInt(readXmlStr(cofins, 'vCOFINS'), 2),
      declaredIbsCbs: extractDeclaredIbsCbs(asXmlRecord(imposto?.IBSCBS))
    };
  });

  return {
    docModel,
    chaveAcesso: readXmlStr(prot, 'chNFe') || idAttr || 'SEM-CHAVE',
    emitenteNome: readXmlStr(emit, 'xNome') || 'Emitente nao informado',
    emitenteCnpj: readXmlStr(emit, 'CNPJ', 'CPF'),
    tomadorNome: readXmlStr(dest, 'xNome') || 'Consumidor Final',
    valorDocumentoCents: decimalToScaledInt(readXmlStr(total, 'vNF'), 2),
    items
  };
}

function parseNfseRoot(root: XmlNode): ParsedXmlDocument | null {
  const nfse = asXmlRecord(root.NFSe);
  const infNFSe = asXmlRecord(nfse?.infNFSe);
  const dps = asXmlRecord(infNFSe?.DPS ?? root.DPS);
  const infDPS = asXmlRecord(dps?.infDPS);
  if (!infNFSe && !infDPS) return null;

  const prest = asXmlRecord(infDPS?.prest ?? infNFSe?.emit);
  const toma = asXmlRecord(infDPS?.toma);
  const cServ = asXmlRecord(asXmlRecord(infDPS?.serv)?.cServ);
  const valores = asXmlRecord(infDPS?.valores);
  const vServPrest = asXmlRecord(valores?.vServPrest);
  const trib = asXmlRecord(valores?.trib);
  const tribMun = asXmlRecord(trib?.tribMun);
  const piscofins = asXmlRecord(asXmlRecord(trib?.tribFed)?.piscofins);
  const vServCents = decimalToScaledInt(readXmlStr(vServPrest, 'vServ', 'vReceb'), 2);
  const descCond = asXmlRecord(valores?.vDescCondIncond);

  return {
    docModel: 'NFSE',
    chaveAcesso: readXmlStr(infNFSe, '@_Id').replace(/^NFS/i, '') || readXmlStr(infDPS, '@_Id') || 'DPS-SEM-ID',
    emitenteNome: readXmlStr(prest, 'xNome') || 'Prestador nao informado',
    emitenteCnpj: readXmlStr(prest, 'CNPJ', 'CPF'),
    tomadorNome: readXmlStr(toma, 'xNome') || 'Tomador nao informado',
    valorDocumentoCents: vServCents,
    items: [
      {
        itemNumber: 1,
        descricao: readXmlStr(cServ, 'xDescServ') || 'Servico Prestado',
        codigoNcmOuNbs: readXmlStr(cServ, 'cNBS', 'cTribNac').replace(/\D/g, ''),
        vProdCents: vServCents,
        vDescCents: decimalToScaledInt(readXmlStr(descCond, 'vDescIncond'), 2),
        vFreteCents: 0,
        vIcmsCents: 0,
        vIssCents: decimalToScaledInt(readXmlStr(tribMun, 'vISSQN'), 2),
        vPisCents: decimalToScaledInt(readXmlStr(piscofins, 'vPis'), 2),
        vCofinsCents: decimalToScaledInt(readXmlStr(piscofins, 'vCofins'), 2),
        declaredIbsCbs: extractDeclaredIbsCbs(asXmlRecord(trib?.IBSCBS ?? infNFSe?.IBSCBS))
      }
    ]
  };
}

/**
 * Faz parse seguro de XML fiscal (NF-e 55, NFC-e 65 ou NFS-e Nacional) bloqueando vetores XXE.
 */
export function parseSafeTaxXml(xmlContent: string): ParsedXmlDocument {
  if (typeof xmlContent !== 'string' || xmlContent.trim().length < 20) {
    throw new Error('XML vazio ou invalido.');
  }
  if (xmlContent.length > MAX_XML_BYTES) {
    throw new Error('Arquivo XML excede o limite maximo de 2MB.');
  }
  if (XXE_FORBIDDEN_RE.test(xmlContent)) {
    throw new Error('Seguranca XXE: diretivas DOCTYPE, ENTITY ou stylesheet sao proibidas.');
  }

  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    parseTagValue: false,
    trimValues: true
  });
  const parsed = asXmlRecord(parser.parse(xmlContent));
  if (!parsed) throw new Error('Nao foi possivel interpretar a estrutura XML.');

  const doc = parseNfeRoot(parsed) ?? parseNfseRoot(parsed);
  if (!doc || doc.items.length === 0) {
    throw new Error('Modelo fiscal nao reconhecido (suportados: NF-e 55, NFC-e 65 e NFS-e Nacional).');
  }
  return doc;
}
