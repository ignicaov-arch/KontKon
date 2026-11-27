import { describe, expect, it } from 'vitest';
import { buildNt008DanfsePdfBase64 } from '../../src/domain/danfse/nt008PdfBuilder.ts';
import { generateDanfsePdfClient } from '../../src/domain/danfse/danfseWasmClient.ts';
import { DEMO_SCENARIOS } from '../../src/domain/fixtures/demoScenarios.ts';
import {
  applyBpsHalfEven,
  getTransitionRatesBps,
  ratearCentavosHalfEven,
  roundHalfEvenBps,
  roundHalfEvenCents
} from '../../src/domain/math/arredondamentoRtc.ts';
import { classifyItemsWithRules, parseReclassCsvText } from '../../src/domain/reclassificador/reclassificadorEngine.ts';
import { calculatePgdasProfile } from '../../src/domain/simples/pgdasCalculator.ts';
import { simulateRegimes } from '../../src/domain/simples/regimeSimulator.ts';
import { auditTaxXmlDocument } from '../../src/domain/xml/xmlPreventiveAuditor.ts';
import { parseSafeTaxXml } from '../../src/domain/xml/xmlSafeParser.ts';
import type { TaxClassRule } from '../../src/shared/contracts.ts';
import { escapeCsvCell, formatBrlFromCents, isValidCnpjDigits } from '../../src/shared/validationSchemas.ts';

describe('Politica numerica ArredondamentoUtils (HALF_EVEN) e validacoes compartilhadas', () => {
  it('quando arredonda empates exatamente no meio (.5), escolhe sempre o algarismo par (ABNT NBR 5891)', () => {
    expect(roundHalfEvenCents(5n, 2n)).toBe(2);
    expect(roundHalfEvenCents(7n, 2n)).toBe(4);
    expect(roundHalfEvenBps(-5n, 2n)).toBe(-2);
    expect(applyBpsHalfEven(100_00, 10)).toBe(10);
    expect(applyBpsHalfEven(930_00, 90)).toBe(837);
    expect(() => roundHalfEvenCents(1n, 0n)).toThrow(RangeError);
  });

  it('quando rateia centavos entre parcelas, fecha o total exatamente sem sobra ou perda', () => {
    const alloc = ratearCentavosHalfEven([10, 10, 10], 100);
    expect(alloc.reduce((a, b) => a + b, 0)).toBe(100);
    expect(alloc).toEqual([34, 33, 33]);
    expect(ratearCentavosHalfEven([], 100)).toEqual([]);
    expect(ratearCentavosHalfEven([0, 0], 100)).toEqual([0, 0]);
  });

  it('valida digitos de CNPJ, formatacao BRL e neutralizacao anti-CSV Injection', () => {
    expect(isValidCnpjDigits('11.222.333/0001-81')).toBe(true);
    expect(isValidCnpjDigits('11.222.333/0001-82')).toBe(false);
    expect(isValidCnpjDigits('00.000.000/0000-00')).toBe(false);
    expect(formatBrlFromCents(125_50)).toContain('125,50');
    expect(escapeCsvCell('=CMD|calc')).toBe('"\'=CMD|calc"');
    expect(escapeCsvCell('Empresa "Alpha"')).toBe('"Empresa ""Alpha"""');
  });

  it('retorna tabela de transicao oficial 2026 a 2033 dentro dos limites legais', () => {
    expect(getTransitionRatesBps(2026).totalBps).toBe(100);
    expect(getTransitionRatesBps(2033).totalBps).toBe(2650);
    expect(getTransitionRatesBps(2020).yearRef).toBe(2026);
    expect(getTransitionRatesBps(2040).yearRef).toBe(2033);
  });
});

describe('Motores fiscais: Reclassificador NCM/NBS, PGDAS Fator R, Simulador, Auditor XML e DANFSe', () => {
  it('quando reclassifica catalogo com Cesta Basica e excecao, aplica reducao e calcula economia anual', () => {
    const defaultRule: TaxClassRule = {
      cltrId: 1, cltrCd: '000001', sitrCd: '000',
      cltrDescricao: 'Padrao', tipoAliquota: 'Padrao', nomenclatura: 'NBS ou NCM',
      percRedCbsBps: 0, percRedIbsUfBps: 0, percRedIbsMunBps: 0,
      creditoAdquirenteCbs: 1, creditoAdquirenteIbs: 1,
      anexoNumero: null, fundamentacaoCurta: 'LC 214/2025', referenciaNormativa: 'Art. 1'
    };
    const zeroRule: TaxClassRule = {
      ...defaultRule, cltrId: 14, cltrCd: '200003', sitrCd: '200',
      cltrDescricao: 'Cesta Basica Nacional', percRedCbsBps: 10_000, percRedIbsUfBps: 10_000, percRedIbsMunBps: 10_000,
      anexoNumero: 'I'
    };
    const parsed = parseReclassCsvText(DEMO_SCENARIOS[0].csvCatalogText);
    expect(parsed).toHaveLength(4);

    const summary = classifyItemsWithRules({
      yearRef: 2027,
      items: parsed,
      defaultRule,
      rulesByCode: new Map([
        ['10063021', {
          cltr: zeroRule,
          matches: [{ code: '10063021', cltrCd: '200003', anexoNumero: 'I', isExcecao: false, descricao: 'Arroz' }]
        }]
      ])
    });

    expect(summary.reducedItems).toBe(1);
    expect(summary.economiaAnualCents).toBeGreaterThan(0);
    expect(summary.items[0].cClassTrib).toBe('200003');
  });

  it('quando Fator R >= 28% no Anexo V, migra automaticamente para Anexo III e compara os 3 regimes', () => {
    const pgdasComFator = calculatePgdasProfile({
      anexoDesejado: 'V',
      rbt12Cents: 1_200_000_00,
      folha12Cents: 384_000_00,
      aliquotaIssBps: 200
    });
    expect(pgdasComFator.fatorRAplicado).toBe(true);
    expect(pgdasComFator.anexoEfetivo).toBe('III');

    const pgdasSemFator = calculatePgdasProfile({
      anexoDesejado: 'V',
      rbt12Cents: 1_800_000_00,
      folha12Cents: 200_000_00,
      aliquotaIssBps: 200
    });
    expect(pgdasSemFator.fatorRAplicado).toBe(false);
    expect(pgdasSemFator.anexoEfetivo).toBe('V');

    const sim = simulateRegimes(DEMO_SCENARIOS[2].regimeInput);
    expect(sim.options).toHaveLength(3);
    expect(sim.recommended).toBeDefined();
    expect(sim.economiaAnualVsDasCents).toBeGreaterThanOrEqual(0);
  });

  it('bloqueia payload XML com XXE DOCTYPE/ENTITY, detecta Rejeicao 1091 e emite DANFSe PDF valido', async () => {
    expect(() =>
      parseSafeTaxXml('<?xml version="1.0"?><!DOCTYPE foo [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><NFe></NFe>')
    ).toThrow(/XXE|seguranca/i);

    const nfeRejeicao = auditTaxXmlDocument({
      xmlContent: DEMO_SCENARIOS[0].sampleXml,
      yearRef: 2026,
      canhoto: true
    });
    expect(nfeRejeicao.statusConformidade).toBe('REJEICAO_RISCO');
    expect(nfeRejeicao.issues.some((i) => i.code === 'VSN-REJ-1091')).toBe(true);
    expect(nfeRejeicao.generatedIbsCbsXml).toContain('<CST>200</CST>');

    const nfseAudit = auditTaxXmlDocument({
      xmlContent: DEMO_SCENARIOS[2].sampleXml,
      yearRef: 2026,
      canhoto: false
    });
    expect(nfseAudit.statusConformidade).toBe('CONFORME');

    // Testa REG-BASE-UNICA-2026 (vBC sem deducao de ICMS) e CST/cClassTrib invalidos
    const nfeBaseBruta = auditTaxXmlDocument({
      xmlContent: `<?xml version="1.0"?><NFe><infNFe><ide><mod>55</mod></ide>
        <emit><CNPJ>12345678000195</CNPJ><xNome>Emitente</xNome></emit><dest><xNome>Dest</xNome></dest>
        <det nItem="1"><prod><xProd>Prod</xProd><NCM>22021000</NCM><vProd>100.00</vProd></prod>
        <imposto><ICMS><ICMS00><vICMS>18.00</vICMS></ICMS00></ICMS>
        <IBSCBS><CST>00</CST><cClassTrib>123</cClassTrib><gIBSCBS><vBC>100.00</vBC>
        <gIBSUF><pIBSUF>0.10</pIBSUF><vIBSUF>0.10</vIBSUF></gIBSUF>
        <gIBSMun><pIBSMun>0.00</pIBSMun><vIBSMun>0.00</vIBSMun></gIBSMun>
        <vIBS>0.10</vIBS><gCBS><pCBS>0.90</pCBS><vCBS>0.90</vCBS></gCBS></gIBSCBS></IBSCBS></imposto></det>
        <total><ICMSTot><vNF>100.00</vNF></ICMSTot></total></infNFe></NFe>`,
      yearRef: 2026
    });
    expect(nfeBaseBruta.statusConformidade).toBe('REJEICAO_RISCO');
    expect(nfeBaseBruta.issues.some((i) => i.code === 'REG-BASE-UNICA-2026')).toBe(true);
    expect(nfeBaseBruta.issues.some((i) => i.code === 'CST-CLASS-CHECK')).toBe(true);

    // Testa Anexo IV e anos 2026, 2029, 2033 + rateio negativo e parse csv com virgula
    for (const yr of [2026, 2029, 2033]) {
      const s = simulateRegimes({ ...DEMO_SCENARIOS[0].regimeInput, yearRef: yr, anexoDesejado: 'IV' });
      expect(s.options).toHaveLength(3);
    }
    expect(parseReclassCsvText('SKU-1,Produto X,NBS,115021000,1200.50')).toHaveLength(1);
    expect(parseReclassCsvText('')).toEqual([]);
    expect(ratearCentavosHalfEven([20, 30], 99)).toEqual([40, 59]);
    expect(applyBpsHalfEven(-100_00, 10)).toBe(-10);

    const rawPdf = Buffer.from(buildNt008DanfsePdfBase64({
      docModel: 'NFSE',
      chaveAcesso: 'NFS123456',
      emitenteNome: 'Clinica (Teste)',
      emitenteCnpj: '11223344000188',
      tomadorNome: 'Tomador',
      valorDocumentoCents: 2500_00,
      ibsCbsTotalCents: 24_50,
      statusConformidade: 'CONFORME',
      canhoto: true
    }), 'base64').toString('latin1');
    expect(rawPdf.startsWith('%PDF-1.4')).toBe(true);
    expect(rawPdf).toContain('%%EOF');

    // Testa NFC-e mod 65 e NF-e com vFrete/vDesc e multi-itens
    const nfceAudit = auditTaxXmlDocument({
      xmlContent: `<?xml version="1.0"?><NFe><infNFe><ide><mod>65</mod></ide>
        <emit><CNPJ>12345678000195</CNPJ><xNome>Padaria Central</xNome></emit>
        <det nItem="1"><prod><xProd>Pao Frances</xProd><NCM>19059090</NCM><vProd>50.00</vProd><vFrete>5.00</vFrete><vDesc>2.00</vDesc></prod></det>
        <total><ICMSTot><vNF>53.00</vNF></ICMSTot></total></infNFe></NFe>`,
      yearRef: 2027
    });
    expect(nfceAudit.docModel).toBe('65');
    expect(nfceAudit.items[0].vBaseCalculoCents).toBe(53_00);
    expect(() => parseSafeTaxXml('')).toThrow();
    expect(() => parseSafeTaxXml('<semTagFiscal><outro>1</outro></semTagFiscal>')).toThrow();

    const nfseClinica = auditTaxXmlDocument({
      xmlContent: DEMO_SCENARIOS[1].sampleXml,
      yearRef: 2026
    });
    expect(nfseClinica.statusConformidade).toBe('ALERTA');
    expect(nfseClinica.generatedIbsCbsXml).toContain('<CST>000</CST>');

    // Simula bridge WASM no browser + fallback quando WASM lanca erro
    (globalThis as unknown as Record<string, unknown>).window = {
      danfseWasm: { ready: true, gerarPdf: () => ({ pdf: 'JVBERi0xLjQK' }) }
    };
    const wasmOk = await generateDanfsePdfClient(
      { xml: DEMO_SCENARIOS[2].sampleXml, stc: 0, canhoto: true },
      {
        docModel: 'NFSE',
        chaveAcesso: 'NFS1',
        emitenteNome: 'E',
        emitenteCnpj: '11223344000188',
        tomadorNome: 'T',
        valorDocumentoCents: 100,
        ibsCbsTotalCents: 1,
        statusConformidade: 'CONFORME',
        canhoto: true
      }
    );
    expect(wasmOk.engine).toBe('wasm');
    expect(wasmOk.pdfBase64).toBe('JVBERi0xLjQK');
    ((globalThis as unknown as { window: { danfseWasm: { gerarPdf: () => never } } }).window).danfseWasm.gerarPdf = () => {
      throw new Error('wasm panic');
    };
    const wasmFail = await generateDanfsePdfClient(
      { xml: DEMO_SCENARIOS[2].sampleXml, stc: 0, canhoto: false },
      {
        docModel: 'NFSE',
        chaveAcesso: 'NFS1',
        emitenteNome: 'E',
        emitenteCnpj: '11223344000188',
        tomadorNome: 'T',
        valorDocumentoCents: 100,
        ibsCbsTotalCents: 1,
        statusConformidade: 'CONFORME',
        canhoto: false
      }
    );
    expect(wasmFail.engine).toBe('fallback-ts');
    delete (globalThis as unknown as Record<string, unknown>).window;

    const clientPdf = await generateDanfsePdfClient(
      { xml: DEMO_SCENARIOS[2].sampleXml, stc: 0, canhoto: true },
      {
        docModel: 'NFSE',
        chaveAcesso: 'NFS123456',
        emitenteNome: 'Clinica Teste',
        emitenteCnpj: '11223344000188',
        tomadorNome: 'Tomador',
        valorDocumentoCents: 2500_00,
        ibsCbsTotalCents: 24_50,
        statusConformidade: 'CONFORME',
        canhoto: true
      }
    );
    expect(clientPdf.engine).toBe('fallback-ts');
    expect(clientPdf.pdfBase64.length).toBeGreaterThan(100);
  });
});
