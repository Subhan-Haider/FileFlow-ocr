import { describe, it, expect } from 'vitest';
import {
  computeTextStats,
  removeExtraSpaces,
  trimLines,
  normalizeLineEndings,
  removeBlankLines,
  removeDuplicateLines,
  sortLines,
  capitalizeSentences,
  findAndReplace,
  computeDiff,
  parseJsonWithPosition,
  formatJson,
  minifyJson,
  jsonToCsv,
  csvToJson,
  extractTextFromHtml,
} from '../src/lib/local-processor';
import { determineProcessingMethod, TOOL_REGISTRY } from '../src/lib/tool-registry';

describe('Local Text Utilities', () => {                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          
  it('computes accurate character, word, line, and paragraph counts', () => {
    const text = 'First paragraph with some words.\n\nSecond paragraph here.';
    const stats = computeTextStats(text);
    expect(stats.paragraphs).toBe(2);
    expect(stats.words).toBe(8);
    expect(stats.lines).toBe(3);
    expect(stats.characters).toBe(56);
  });

  it('removes duplicate lines while preserving order', () => {
    const input = 'alpha\nbeta\nalpha\ngamma\nbeta';
    const output = removeDuplicateLines(input);
    expect(output).toBe('alpha\nbeta\ngamma');0
  });

  it('removes extra spaces and blank lines', () => {
    const input = '  hello    world  \n\n\n  second line  ';
    const cleanSpaces = removeExtraSpaces(input);
    expect(cleanSpaces).toContain('hello world');
    const noBlanks = removeBlankLines(cleanSpaces);
    expect(noBlanks.split('\n')).toHaveLength(2);
  });

  it('sorts lines alphabetically ascending and descending', () => {
    const input = 'Banana\nApple\nCherry';
    expect(sortLines(input, 'asc')).toBe('Apple\nBanana\nCherry');
    expect(sortLines(input, 'desc')).toBe('Cherry\nBanana\nApple');
  });

  it('capitalizes sentences correctly', () => {
    const input = 'hello world. this is fine! what next? all good.';
    const res = capitalizeSentences(input);
    expect(res).toBe('Hello world. This is fine! What next? All good.');
  });

  it('finds and replaces words with case sensitivity option', () => {
    const input = 'FileFlow is great. fileflow is fast.';
    const caseSensitive = findAndReplace(input, 'FileFlow', 'Omni', true);
    expect(caseSensitive).toBe('Omni is great. fileflow is fast.');

    const caseInsensitive = findAndReplace(input, 'fileflow', 'Tool', false);
    expect(caseInsensitive).toBe('Tool is great. Tool is fast.');
  });
});

describe('Text Comparison & Diff', () => {
  it('identifies additions, deletions, and unchanged lines', () => {
    const original = 'Line 1\nLine 2\nLine 3';
    const modified = 'Line 1\nLine 2 updated\nLine 3\nLine 4';
    const diff = computeDiff(original, modified);

    expect(diff.addedCount).toBeGreaterThan(0);
    expect(diff.removedCount).toBeGreaterThan(0);
    expect(diff.unchangedCount).toBeGreaterThan(0);
  });
});

describe('JSON Utilities & Syntax Error Reporting', () => {
  it('formats valid JSON with custom indentation', () => {
    const raw = '{"a":1,"b":[2,3]}';
    const res = formatJson(raw, 2);
    expect(res.error).toBeUndefined();
    expect(res.formatted).toContain('\n  "a": 1');
  });

  it('minifies JSON into a single line', () => {
    const raw = '{\n  "service": "FileFlow"\n}';
    const res = minifyJson(raw);
    expect(res.minified).toBe('{"service":"FileFlow"}');
  });

  it('reports syntax error with line and column for invalid JSON', () => {
    const invalid = '{\n  "name": "FileFlow",\n  "broken": \n}';
    const parsed = parseJsonWithPosition(invalid);
    expect(parsed.error).toBeDefined();
    expect(parsed.error?.line).toBeDefined();
  });

  it('converts JSON array of objects to CSV', () => {
    const json = JSON.stringify([
      { id: 1, name: 'Alice', city: 'London' },
      { id: 2, name: 'Bob', city: 'Paris' },
    ]);
    const res = jsonToCsv(json);
    expect(res.csv).toBeDefined();
    expect(res.csv).toContain('id,name,city');
    expect(res.csv).toContain('1,Alice,London');
  });

  it('converts CSV to JSON array of objects', () => {
    const csv = 'product,price,inStock\nWidget,19.99,true\nGadget,29.99,false';
    const res = csvToJson(csv);
    expect(res.json).toBeDefined();
    const data = JSON.parse(res.json!);
    expect(data).toHaveLength(2);
    expect(data[0].product).toBe('Widget');
    expect(data[0].price).toBe(19.99);
    expect(data[0].inStock).toBe(true);
  });
});

describe('Untrusted HTML Sanitization & Text Extraction', () => {
  it('strips dangerous script, style, and iframe tags', () => {
    const html = `
      <html>
        <head>
          <style>body { color: red; }</style>
          <script>alert("exploit");</script>
        </head>
        <body>
          <h1>Document Heading</h1>
          <p>Paragraph with <script>console.log(1)</script>text.</p>
          <iframe src="http://evil.com"></iframe>
        </body>
      </html>
    `;
    const text = extractTextFromHtml(html);
    expect(text).not.toContain('alert');
    expect(text).not.toContain('color: red');
    expect(text).not.toContain('evil.com');
    expect(text).toContain('Document Heading');
    expect(text).toContain('Paragraph with text.');
  });
});

describe('Processing Capability Registry', () => {
  it('routes local-first formats to local browser processing', () => {
    const infoTxt = determineProcessingMethod('notes.txt', 'txt');
    expect(infoTxt.method).toBe('local');
    expect(infoTxt.label).toBe('Local Browser');

    const infoZip = determineProcessingMethod('archive.zip', 'zip');
    expect(infoZip.method).toBe('local');

    const infoCsv = determineProcessingMethod('data.csv', 'json');
    expect(infoCsv.method).toBe('local');
  });

  it('routes binary & heavy office formats to secure server processing', () => {
    const infoPdf = determineProcessingMethod('document.pdf', 'txt');
    expect(infoPdf.method).toBe('server');
    expect(infoPdf.label).toBe('Secure Server');

    const infoDocx = determineProcessingMethod('document.docx', 'pdf');
    expect(infoDocx.method).toBe('server');
  });

  it('contains registered tools covering all primary categories', () => {
    expect(TOOL_REGISTRY.length).toBeGreaterThanOrEqual(8);
    const categories = new Set(TOOL_REGISTRY.map((t) => t.category));
    expect(categories.has('text-extract')).toBe(true);
    expect(categories.has('archive')).toBe(true);
    expect(categories.has('batch-convert')).toBe(true);
    expect(categories.has('inspector')).toBe(true);
    expect(categories.has('text-json')).toBe(true);
    expect(categories.has('diff')).toBe(true);
  });
});
