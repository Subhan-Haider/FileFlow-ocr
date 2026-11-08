import Papa from 'papaparse';
import { XMLParser, XMLBuilder } from 'fast-xml-parser';
import * as XLSX from 'xlsx';
import { ConversionOptions } from '../types';
import { textToPdf, textToDocx } from './document';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function extractHumanTextFromJson(dataObj: any): string {
  if (typeof dataObj === 'string') return dataObj;

  // If JSON has explicit text field (e.g. from document conversion or resume JSON)
  if (dataObj && typeof dataObj.text === 'string' && dataObj.text.trim()) {
    return dataObj.text.trim();
  }

  // If JSON has paragraphs array
  if (dataObj && Array.isArray(dataObj.paragraphs)) {
    return dataObj.paragraphs.map((p: any) => String(p).trim()).filter(Boolean).join('\n\n');
  }

  // If JSON is an array of objects
  if (Array.isArray(dataObj)) {
    return dataObj
      .map((item, idx) => {
        if (typeof item === 'object' && item !== null) {
          const props = Object.entries(item)
            .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`)
            .join('\n');
          return `--- Item ${idx + 1} ---\n${props}`;
        }
        return String(item);
      })
      .join('\n\n');
  }

  // If JSON is a generic object
  if (typeof dataObj === 'object' && dataObj !== null) {
    const lines: string[] = [];
    for (const [key, val] of Object.entries(dataObj)) {
      if (typeof val === 'object' && val !== null) {
        lines.push(`## ${key}\n${JSON.stringify(val, null, 2)}`);
      } else {
        lines.push(`**${key}**: ${val}`);
      }
    }
    return lines.join('\n\n');
  }

  return JSON.stringify(dataObj, null, 2);
}

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  allowBooleanAttributes: true,
  parseTagValue: true,
});

const xmlBuilder = new XMLBuilder({
  format: true,
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  indentBy: '  ',
  suppressEmptyNode: false,
});

/**
 * Converts JSON buffer to CSV, TSV, XML, or formatted TXT
 */
export async function convertData(
  inputBuffer: Buffer,
  fromExt: string,
  toExt: string,
  options: ConversionOptions = {}
): Promise<{ buffer: Buffer; mimeType: string; extractedText?: string }> {
  const from = fromExt.toLowerCase();
  const to = toExt.toLowerCase();
  const rawString = inputBuffer.toString('utf-8').trim();

  let dataObj: any;

  // 1. Parse source data
  if (from === 'json') {
    try {
      dataObj = JSON.parse(rawString);
    } catch (e: any) {
      throw new Error(`Invalid JSON syntax: ${e.message}`);
    }
  } else if (from === 'xml') {
    try {
      dataObj = xmlParser.parse(rawString);
    } catch (e: any) {
      throw new Error(`Invalid XML syntax: ${e.message}`);
    }
  } else if (from === 'csv' || from === 'tsv') {
    const parsed = Papa.parse(rawString, {
      header: true,
      skipEmptyLines: true,
      delimiter: from === 'tsv' ? '\t' : (options.csvDelimiter || undefined),
    });
    if (parsed.errors && parsed.errors.length > 0) {
      const err = parsed.errors[0];
      console.warn(`CSV parser warning on row ${err.row}: ${err.message}`);
    }
    dataObj = parsed.data;
  } else {
    throw new Error(`Unsupported data format source: ${from}`);
  }

  // 2. Output target data
  if (to === 'json') {
    const indent = options.jsonPretty !== false ? 2 : 0;
    const jsonStr = JSON.stringify(dataObj, null, indent);
    return {
      buffer: Buffer.from(jsonStr, 'utf-8'),
      mimeType: 'application/json',
      extractedText: jsonStr,
    };
  }

  if (to === 'csv' || to === 'tsv') {
    const delimiter = to === 'tsv' ? '\t' : (options.csvDelimiter || ',');
    let arrayData = Array.isArray(dataObj) ? dataObj : [dataObj];

    // If dataObj is an object with a single array property (e.g. { users: [...] } from XML)
    if (!Array.isArray(dataObj) && typeof dataObj === 'object' && dataObj !== null) {
      const keys = Object.keys(dataObj);
      for (const k of keys) {
        if (Array.isArray(dataObj[k])) {
          arrayData = dataObj[k];
          break;
        }
      }
    }

    const csvStr = Papa.unparse(arrayData, {
      delimiter,
      header: options.includeHeaders !== false,
    });

    return {
      buffer: Buffer.from(csvStr, 'utf-8'),
      mimeType: to === 'tsv' ? 'text/tab-separated-values' : 'text/csv',
      extractedText: csvStr,
    };
  }

  if (to === 'xml') {
    let rootObj = dataObj;
    // Ensure XML has a single root element
    if (Array.isArray(dataObj)) {
      rootObj = { root: { item: dataObj } };
    } else if (typeof dataObj === 'object' && Object.keys(dataObj).length > 1) {
      rootObj = { root: dataObj };
    }

    const xmlStr = `<?xml version="1.0" encoding="UTF-8"?>\n${xmlBuilder.build(rootObj)}`;
    return {
      buffer: Buffer.from(xmlStr, 'utf-8'),
      mimeType: 'application/xml',
      extractedText: xmlStr,
    };
  }

  if (to === 'txt') {
    const txtStr = extractHumanTextFromJson(dataObj);
    return {
      buffer: Buffer.from(txtStr, 'utf-8'),
      mimeType: 'text/plain',
      extractedText: txtStr,
    };
  }

  if (to === 'pdf') {
    const humanText = extractHumanTextFromJson(dataObj);
    const pdfBuf = await textToPdf(humanText, options);
    return {
      buffer: pdfBuf,
      mimeType: 'application/pdf',
      extractedText: humanText,
    };
  }

  if (to === 'docx') {
    const humanText = extractHumanTextFromJson(dataObj);
    const docxBuf = await textToDocx(humanText, 'Data Document');
    return {
      buffer: docxBuf,
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      extractedText: humanText,
    };
  }

  if (to === 'html') {
    let contentHtml = '';
    const humanText = extractHumanTextFromJson(dataObj);
    if (Array.isArray(dataObj) && dataObj.length > 0 && typeof dataObj[0] === 'object') {
      const keys = Object.keys(dataObj[0]);
      const headerHtml = keys.map((k) => `<th>${escapeHtml(k)}</th>`).join('');
      const rowsHtml = dataObj
        .map(
          (row) =>
            `<tr>${keys.map((k) => `<td>${escapeHtml(String(row[k] ?? ''))}</td>`).join('')}</tr>`
        )
        .join('');
      contentHtml = `<table><thead><tr>${headerHtml}</tr></thead><tbody>${rowsHtml}</tbody></table>`;
    } else {
      contentHtml = `<pre>${escapeHtml(humanText)}</pre>`;
    }
    const fullHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Converted Data</title><style>body{font-family:system-ui,-apple-system,sans-serif;padding:2rem;max-width:900px;margin:0 auto;color:#1e293b;}table{border-collapse:collapse;width:100%;margin:1rem 0;}th,td{border:1px solid #cbd5e1;padding:8px 12px;text-align:left;}th{background:#f1f5f9;font-weight:600;}pre{background:#f8fafc;padding:1rem;border:1px solid #e2e8f0;border-radius:6px;white-space:pre-wrap;}</style></head><body>${contentHtml}</body></html>`;
    return {
      buffer: Buffer.from(fullHtml, 'utf-8'),
      mimeType: 'text/html',
      extractedText: humanText,
    };
  }

  if (to === 'md') {
    const humanText = extractHumanTextFromJson(dataObj);
    return {
      buffer: Buffer.from(humanText, 'utf-8'),
      mimeType: 'text/markdown',
      extractedText: humanText,
    };
  }

  if (to === 'rtf') {
    const humanText = extractHumanTextFromJson(dataObj);
    const escaped = humanText
      .replace(/\\/g, '\\\\')
      .replace(/{/g, '\\{')
      .replace(/}/g, '\\}')
      .replace(/\n/g, '\\par\n');
    const rtf = `{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Calibri;}}\\fs22 ${escaped}}`;
    return {
      buffer: Buffer.from(rtf, 'utf-8'),
      mimeType: 'application/rtf',
      extractedText: humanText,
    };
  }

  if (to === 'xlsx') {
    let rows: any[] = [];
    if (Array.isArray(dataObj)) {
      rows = dataObj;
    } else if (typeof dataObj === 'object' && dataObj !== null) {
      const arrKey = Object.keys(dataObj).find((k) => Array.isArray(dataObj[k]));
      if (arrKey) {
        rows = dataObj[arrKey].map((item: any, i: number) =>
          typeof item === 'object' ? item : { Index: i + 1, Value: item }
        );
      } else {
        rows = Object.entries(dataObj).map(([k, v]) => ({
          Key: k,
          Value: typeof v === 'object' ? JSON.stringify(v) : String(v),
        }));
      }
    }
    const ws = XLSX.utils.json_to_sheet(rows.length > 0 ? rows : [{ data: 'empty' }]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Data');
    const xlsxBuf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    return {
      buffer: xlsxBuf,
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      extractedText: typeof dataObj === 'string' ? dataObj : JSON.stringify(dataObj, null, 2),
    };
  }

  throw new Error(`Unsupported data conversion from .${from} to .${to}`);
}

