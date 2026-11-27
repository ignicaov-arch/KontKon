export interface Nt008PdfInput {
  docModel: '55' | '65' | 'NFSE';
  chaveAcesso: string;
  emitenteNome: string;
  emitenteCnpj: string;
  tomadorNome: string;
  valorDocumentoCents: number;
  ibsCbsTotalCents: number;
  statusConformidade: 'CONFORME' | 'ALERTA' | 'REJEICAO_RISCO';
  canhoto?: boolean;
  resumoChecks?: string[];
}

function escapePdfString(raw: string): string {
  const ascii = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, '?');
  return ascii.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function formatCentsBrlAscii(cents: number): string {
  const val = (cents / 100).toFixed(2).replace('.', ',');
  return `R$ ${val}`;
}

function encodeAsciiBase64(ascii: string): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(ascii, 'latin1').toString('base64');
  }
  return btoa(ascii);
}

function buildContentStream(input: Nt008PdfInput): string {
  const title =
    input.docModel === 'NFSE'
      ? 'DANFSe PADRAO NACIONAL - LAYOUT NT 008 (RTC)'
      : `ESPELHO PREVENTIVO RTC - MODELO ${input.docModel}`;

  const lines: string[] = [
    title,
    '----------------------------------------------------------------',
    `Status Conformidade: ${input.statusConformidade}`,
    `Chave / Identificador: ${input.chaveAcesso}`,
    `Emitente / Prestador: ${input.emitenteNome} (CNPJ: ${input.emitenteCnpj || 'N/I'})`,
    `Tomador / Destinatario: ${input.tomadorNome}`,
    `Valor do Documento: ${formatCentsBrlAscii(input.valorDocumentoCents)}`,
    `Total IBS + CBS Apurado: ${formatCentsBrlAscii(input.ibsCbsTotalCents)}`,
    '----------------------------------------------------------------',
    ...(input.resumoChecks ?? []).slice(0, 8)
  ];

  if (input.canhoto !== false) {
    lines.push('----------------------------------------------------------------');
    lines.push('CANHOTO DE RECEBIMENTO: Data ___/___/_____ Assinatura ___________');
  }

  const ops: string[] = ['BT', '/F1 10 Tf', '50 780 Td', '15 TL'];
  lines.forEach((line, idx) => {
    const escaped = escapePdfString(line);
    if (idx === 0) {
      ops.push(`(${escaped}) Tj`);
    } else {
      ops.push(`T* (${escaped}) Tj`);
    }
  });
  ops.push('ET');
  return ops.join('\n');
}

/**
 * Gera documento PDF-1.4 valido em Base64 (layout NT-008 DANFSe / Auditoria RTC).
 */
export function buildNt008DanfsePdfBase64(input: Nt008PdfInput): string {
  const stream = buildContentStream(input);
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    `5 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`
  ];

  let body = '%PDF-1.4\n';
  const offsets: number[] = [];
  for (const obj of objects) {
    offsets.push(body.length);
    body += obj;
  }

  const xrefOffset = body.length;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    xref += `${String(offset).padStart(10, '0')} 00000 n \n`;
  }

  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return encodeAsciiBase64(body + xref + trailer);
}
