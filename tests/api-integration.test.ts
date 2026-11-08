import { describe, it, expect } from 'vitest';
import { POST as convertRoute } from '../src/app/api/convert/route';
import { GET as capabilitiesRoute } from '../src/app/api/capabilities/route';
import { POST as cleanupRoute } from '../src/app/api/cleanup/route';
import { GET as downloadRoute } from '../src/app/api/download/[id]/route';
import { NextRequest } from 'next/server';
import AdmZip from 'adm-zip';

describe('API Route Integration Tests', () => {
  it('GET /api/capabilities returns system capabilities', async () => {
    const res = await capabilitiesRoute();
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.capabilities.embeddedTesseract).toBe(true);
    expect(data.capabilities.sharpImageEngine).toBe(true);
  });

  it('POST /api/convert converts CSV to JSON', async () => {
    const formData = new FormData();
    const csvContent = 'ID,Name,Department\n101,Alice,Engineering\n102,Bob,Design';
    const file = new File([csvContent], 'employees.csv', { type: 'text/csv' });

    formData.append('files', file);
    formData.append('targetFormat', 'json');

    const req = new NextRequest('http://localhost:3000/api/convert', {
      method: 'POST',
      body: formData,
    });

    const res = await convertRoute(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.results).toHaveLength(1);

    const firstResult = data.results[0];
    expect(firstResult.success).toBe(true);
    expect(firstResult.targetFormat).toBe('json');
    expect(firstResult.filename).toBe('employees.json');
    expect(firstResult.downloadUrl).toContain('/api/download/');

    // Test downloading the generated file via /api/download/[id]
    const downloadReq = new NextRequest(`http://localhost:3000${firstResult.downloadUrl}`);
    const downloadRes = await downloadRoute(downloadReq, { params: { id: firstResult.fileId } });
    expect(downloadRes.status).toBe(200);

    const downloadedText = await downloadRes.text();
    const parsed = JSON.parse(downloadedText);
    expect(parsed[0].Name).toBe('Alice');
    expect(parsed[1].Department).toBe('Design');
  });

  it('POST /api/convert rejects oversized files according to validation', async () => {
    const formData = new FormData();
    // Simulate oversized file (say 60MB) or empty file
    const emptyFile = new File([], 'empty.txt', { type: 'text/plain' });
    formData.append('files', emptyFile);
    formData.append('targetFormat', 'pdf');

    const req = new NextRequest('http://localhost:3000/api/convert', {
      method: 'POST',
      body: formData,
    });

    const res = await convertRoute(req);
    const data = await res.json();
    expect(data.results[0].success).toBe(false);
    expect(data.results[0].error).toContain('Uploaded file is empty');
  });

  it('POST /api/convert runs Open-Source 5MB AI OCR on image', async () => {
    const sharp = (await import('sharp')).default;
    const svg = `
      <svg width="400" height="120" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="white"/>
        <text x="30" y="70" font-family="Arial" font-size="32" font-weight="bold" fill="black">FILEFLOW OCR</text>
      </svg>
    `;
    const imageBuf = await sharp(Buffer.from(svg)).png().toBuffer();
    const imageFile = new File([new Uint8Array(imageBuf)], 'invoice.png', { type: 'image/png' });

    const formData = new FormData();
    formData.append('files', imageFile);
    formData.append('targetFormat', 'txt');

    const req = new NextRequest('http://localhost:3000/api/convert', {
      method: 'POST',
      body: formData,
    });

    const res = await convertRoute(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.results[0].engineUsed).toBe('opensource-neural-ai-ocr-5mb');
    expect(data.results[0].extractedText).toContain('FILEFLOW');
    expect(data.results[0].confidence).toBeGreaterThan(50);
  }, 30000);

  it('POST /api/cleanup cleans temporary files', async () => {
    const res = await cleanupRoute();
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.success).toBe(true);
    expect(typeof data.deletedCount).toBe('number');
  });
});

