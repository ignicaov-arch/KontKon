import type { RegimeSimInput } from '../../shared/contracts';

export interface DemoScenario {
  id: string;
  label: string;
  subtitle: string;
  regimeInput: RegimeSimInput;
  csvCatalogText: string;
  xmlLabel: string;
  sampleXml: string;
}

const NFE_BOMPRECO_1091_XML = `<?xml version="1.0" encoding="UTF-8"?>
<nfeProc versao="4.00">
  <NFe>
    <infNFe Id="NFe31261112345678000195550010000012041000012041">
      <ide><mod>55</mod></ide>
      <emit><CNPJ>12345678000195</CNPJ><xNome>Supermercado BomPreco Ltda</xNome></emit>
      <dest><xNome>Distribuidora Minas Gerais SA</xNome></dest>
      <det nItem="1">
        <prod><xProd>Arroz Branco Tipo 1 5kg</xProd><NCM>10063021</NCM><vProd>1000.00</vProd></prod>
        <imposto>
          <ICMS><ICMS00><vICMS>70.00</vICMS></ICMS00></ICMS>
          <IBSCBS>
            <CST>200</CST>
            <cClassTrib>200001</cClassTrib>
            <gIBSCBS>
              <vBC>930.00</vBC>
              <gIBSUF><pIBSUF>0.10</pIBSUF><vIBSUF>0.93</vIBSUF></gIBSUF>
              <gIBSMun><pIBSMun>0.00</pIBSMun><vIBSMun>0.00</vIBSMun></gIBSMun>
              <vIBS>0.99</vIBS>
              <gCBS><pCBS>0.90</pCBS><vCBS>8.42</vCBS></gCBS>
            </gIBSCBS>
          </IBSCBS>
        </imposto>
      </det>
      <total><ICMSTot><vNF>1000.00</vNF></ICMSTot></total>
    </infNFe>
  </NFe>
</nfeProc>`;

const NFSE_CLINICA_XML = `<?xml version="1.0" encoding="UTF-8"?>
<NFSe versao="1.00">
  <infNFSe Id="NFS31062002211223344000188000000000042">
    <DPS>
      <infDPS Id="DPS3106200221122334400018800042">
        <prest><CNPJ>11223344000188</CNPJ><xNome>Clinica Medica Vida Plena Ltda</xNome></prest>
        <toma><xNome>Unimed Belo Horizonte Cooperativa</xNome></toma>
        <serv><cServ><cTribNac>040101</cTribNac><cNBS>123011100</cNBS><xDescServ>Consulta Medica Especializada</xDescServ></cServ></serv>
        <valores>
          <vServPrest><vServ>2500.00</vServPrest>
          <trib><tribMun><vISSQN>50.00</vISSQN></tribMun></trib>
        </valores>
      </infDPS>
    </DPS>
  </infNFSe>
</NFSe>`;

const NFSE_TECHFLOW_XML = `<?xml version="1.0" encoding="UTF-8"?>
<NFSe versao="1.00">
  <infNFSe Id="NFS355030899887766000155000000000108">
    <DPS>
      <infDPS Id="DPS35503089988776600015500108">
        <prest><CNPJ>99887766000155</CNPJ><xNome>TechFlow Sistemas B2B Ltda</xNome></prest>
        <toma><xNome>Banco Industria Digital SA</xNome></toma>
        <serv><cServ><cTribNac>010501</cTribNac><cNBS>115021000</cNBS><xDescServ>Licenciamento SaaS Corporativo</xDescServ></cServ></serv>
        <valores>
          <vServPrest><vServ>15000.00</vServ></vServPrest>
          <trib>
            <tribMun><vISSQN>300.00</vISSQN></tribMun>
            <IBSCBS>
              <CST>000</CST>
              <cClassTrib>000001</cClassTrib>
              <gIBSCBS>
                <vBC>14700.00</vBC>
                <gIBSUF><pIBSUF>0.10</pIBSUF><vIBSUF>14.70</vIBSUF></gIBSUF>
                <gIBSMun><pIBSMun>0.00</pIBSMun><vIBSMun>0.00</vIBSMun></gIBSMun>
                <vIBS>14.70</vIBS>
                <gCBS><pCBS>0.90</pCBS><vCBS>132.30</vCBS></gCBS>
              </gIBSCBS>
            </IBSCBS>
          </trib>
        </valores>
      </infDPS>
    </DPS>
  </infNFSe>
</NFSe>`;

export const DEMO_SCENARIOS: readonly DemoScenario[] = [
  {
    id: 'supermercado-bompreco',
    label: 'Supermercado BomPreco',
    subtitle: 'Varejo Anexo I + NF-e erro 1091',
    regimeInput: {
      yearRef: 2027,
      anexoDesejado: 'I',
      rbt12Cents: 2_400_000_00,
      folha12Cents: 360_000_00,
      receitaMensalCents: 200_000_00,
      creditosInsumosMensalCents: 11_000_00,
      pctClientesB2bBps: 1000,
      aliquotaIssBps: 500,
      lucroContabilBps: 800
    },
    csvCatalogText: [
      'sku;descricao;tipo;codigo;faturamento',
      'ARZ-5KG;Arroz Branco Tipo 1 5kg;NCM;10063021;85000.00',
      'FEJ-1KG;Feijao Carioca 1kg;NCM;07133399;42000.00',
      'REF-2L;Refrigerante Cola 2L;NCM;22021000;38000.00',
      'CAF-500G;Cafe Torrado e Moido 500g;NCM;09012100;35000.00'
    ].join('\n'),
    xmlLabel: 'NF-e 55 (Erro proposital Rejeicao 1091)',
    sampleXml: NFE_BOMPRECO_1091_XML
  },
  {
    id: 'clinica-vida-plena',
    label: 'Clinica Medica Vida Plena',
    subtitle: 'Saude Fator R + NFS-e Nacional',
    regimeInput: {
      yearRef: 2027,
      anexoDesejado: 'V',
      rbt12Cents: 1_200_000_00,
      folha12Cents: 384_000_00,
      receitaMensalCents: 100_000_00,
      creditosInsumosMensalCents: 2_400_00,
      pctClientesB2bBps: 3500,
      aliquotaIssBps: 200,
      lucroContabilBps: 2500
    },
    csvCatalogText: [
      'sku;descricao;tipo;codigo;faturamento',
      'MED-CONS;Consultas Medicas Especializadas;NBS;123011100;65000.00',
      'MED-EXM;Exames Laboratoriais e Imagem;NBS;123019100;35000.00'
    ].join('\n'),
    xmlLabel: 'NFS-e Nacional (DPS sem grupo IBSCBS)',
    sampleXml: NFSE_CLINICA_XML
  },
  {
    id: 'techflow-sistemas-b2b',
    label: 'TechFlow Sistemas B2B',
    subtitle: 'SaaS 90% B2B + Simples Hibrido',
    regimeInput: {
      yearRef: 2033,
      anexoDesejado: 'V',
      rbt12Cents: 1_800_000_00,
      folha12Cents: 300_000_00,
      receitaMensalCents: 150_000_00,
      creditosInsumosMensalCents: 6_500_00,
      pctClientesB2bBps: 9000,
      aliquotaIssBps: 200,
      lucroContabilBps: 3200
    },
    csvCatalogText: [
      'sku;descricao;tipo;codigo;faturamento',
      'SAAS-ENT;Licenciamento SaaS Corporativo;NBS;115021000;120000.00',
      'CONS-TI;Consultoria Integracao APIs;NBS;115012000;30000.00'
    ].join('\n'),
    xmlLabel: 'NFS-e Nacional (IBSCBS Conforme)',
    sampleXml: NFSE_TECHFLOW_XML
  }
];
