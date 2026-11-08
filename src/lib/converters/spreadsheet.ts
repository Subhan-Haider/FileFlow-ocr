import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import { ConversionOptions, SheetInfo, SpreadsheetPreview } from '../types';
import { textToPdf, textToDocx } from './document';

export type { SheetInfo, SpreadsheetPreview };

/**
 * Parses any spreadsheet buffer (XLSX, XLS, ODS, CSV, TSV) into a Workbook object
 */
export function readWorkbook(buffer: Buffer, format: string): XLSX.WorkBook {
  if (format === 'csv' || format === 'tsv') {
    const text = buffer.toString('utf-8');
    return XLSX.read(text, { type: 'string', raw: false });
  }
  return XLSX.read(buffer, { type: 'buffer', cellDates: true });
}

/**
 * Returns summary of all sheets in a workbook
 */
export function getSheetsInfo(buffer: Buffer, format: string): SheetInfo[] {
  const wb = readWorkbook(buffer, format);
  return wb.SheetNames.map((name) => {
    const sheet = wb.Sheets[name];
    const range = XLSX.utils.decode_range(sheet['!ref'] || 'A1:A1');
    return {
      name,
      rowCount: range.e.r - range.s.r + 1,
      columnCount: range.e.c - range.s.c + 1,
    };
  });
}

/**
 * Generates preview data (headers + first 50 rows) for the UI data table viewer
 */
export function getSpreadsheetPreview(
  buffer: Buffer,
  format: string,
  sheetIndex: number = 0,
  maxRows: number = 50
): SpreadsheetPreview {
  const wb = readWorkbook(buffer, format);
  const targetSheetName = wb.SheetNames[sheetIndex] || wb.SheetNames[0];
  const sheet = wb.Sheets[targetSheetName];

  if (!sheet) {
    return {
      sheetNames: wb.SheetNames,
      activeSheet: '',
      headers: [],
      rows: [],
      totalRows: 0,
    };
  }

  // Parse as 2D array
  const data: (string | number | boolean | null)[][] = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: '',
  });

  const headers = (data[0] || []).map((h, i) => String(h || `Column ${i + 1}`));
  const rows = data.slice(1, maxRows + 1);

  return {
    sheetNames: wb.SheetNames,
    activeSheet: targetSheetName,
    headers,
    rows,
    totalRows: Math.max(0, data.length - 1),
  };
}

/**
 * Converts spreadsheet buffer into target format (CSV, JSON, HTML, TXT, TSV, XLSX, PDF)
 */
export async function convertSpreadsheet(
  inputBuffer: Buffer,
  fromExt: string,
  toExt: string,
  options: ConversionOptions = {}
): Promise<{ buffer: Buffer; mimeType: string; extractedText?: string }> {
  const from = fromExt.toLowerCase();
  const to = toExt.toLowerCase();

  const wb = readWorkbook(inputBuffer, from);
  const sheetIndex = options.sheetIndex || 0;
  const sheetName = wb.SheetNames[sheetIndex] || wb.SheetNames[0];
  const sheet = wb.Sheets[sheetName];

  if (!sheet) {
    throw new Error(`Sheet at index ${sheetIndex} could not be loaded`);
  }

  // Convert to CSV
  if (to === 'csv') {
    const delimiter = options.csvDelimiter || ',';
    const csvStr = XLSX.utils.sheet_to_csv(sheet, { FS: delimiter });
    return {
      buffer: Buffer.from(csvStr, 'utf-8'),
      mimeType: 'text/csv',
      extractedText: csvStr,
    };
  }

  // Convert to TSV
  if (to === 'tsv') {
    const tsvStr = XLSX.utils.sheet_to_csv(sheet, { FS: '\t' });
    return {
      buffer: Buffer.from(tsvStr, 'utf-8'),
      mimeType: 'text/tab-separated-values',
      extractedText: tsvStr,
    };
  }

  // Convert to JSON
  if (to === 'json') {
    const rows = XLSX.utils.sheet_to_json(sheet, { defval: null });
    const indent = options.jsonPretty !== false ? 2 : 0;
    const jsonStr = JSON.stringify(rows, null, indent);
    return {
      buffer: Buffer.from(jsonStr, 'utf-8'),
      mimeType: 'application/json',
      extractedText: jsonStr,
    };
  }

  // Convert to HTML table
  if (to === 'html') {
    const tableHtml = XLSX.utils.sheet_to_html(sheet);
    const fullHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${sheetName}</title><style>body{font-family:system-ui,sans-serif;padding:2rem;background:#f8fafc;}table{border-collapse:collapse;width:100%;background:#fff;border-radius:6px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.1);}th,td{border:1px solid #e2e8f0;padding:10px 14px;text-align:left;}th{background:#f1f5f9;font-weight:600;color:#334155;}tr:nth-child(even){background:#f8fafc;}</style></head><body><h2>${sheetName}</h2>${tableHtml}</body></html>`;
    return {
      buffer: Buffer.from(fullHtml, 'utf-8'),
      mimeType: 'text/html',
      extractedText: tableHtml,
    };
  }

  // Convert to TXT (formatted text table)
  if (to === 'txt') {
    const txtStr = XLSX.utils.sheet_to_txt(sheet);
    return {
      buffer: Buffer.from(txtStr, 'utf-8'),
      mimeType: 'text/plain',
      extractedText: txtStr,
    };
  }

  // Convert to XLSX
  if (to === 'xlsx') {
    const outBuf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    return {
      buffer: outBuf,
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    };
  }

  // Convert to PDF
  if (to === 'pdf') {
    const csvStr = XLSX.utils.sheet_to_csv(sheet);
    const pdfBuf = await textToPdf(`# Spreadsheet: ${sheetName}\n\n${csvStr}`, options);
    return {
      buffer: pdfBuf,
      mimeType: 'application/pdf',
      extractedText: csvStr,
    };
  }

  // Convert to DOCX
  if (to === 'docx') {
    const csvStr = XLSX.utils.sheet_to_csv(sheet);
    const docxBuf = await textToDocx(`# Spreadsheet: ${sheetName}\n\n${csvStr}`, `Spreadsheet - ${sheetName}`);
    return {
      buffer: docxBuf,
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      extractedText: csvStr,
    };
  }

  throw new Error(`Unsupported spreadsheet conversion from .${from} to .${to}`);
}
