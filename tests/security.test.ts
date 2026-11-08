import { describe, it, expect } from 'vitest';
import { sanitizeFilename, resolveSafePath } from '../src/lib/security/path-sanitizer';
import { validateUploadedFile, inspectFileMagicBytes } from '../src/lib/security/file-validator';

describe('Security & File Validation', () => {
  it('sanitizes malicious filenames with directory traversal', () => {
    expect(sanitizeFilename('../../../etc/passwd')).toBe('passwd');
    expect(sanitizeFilename('..\\..\\windows\\system32\\cmd.exe')).toBe('cmd.exe');
    expect(sanitizeFilename('file<invalid>:name*?.txt')).toBe('file_invalid__name__.txt');
  });

  it('prevents path traversal using resolveSafePath', () => {
    const base = 'C:\\temp\\sandbox';
    expect(() => resolveSafePath(base, '../../secrets.txt')).toThrow('Path traversal attempt');
  });

  it('detects magic bytes correctly', () => {
    const pdfHeader = Buffer.from('%PDF-1.4\n');
    expect(inspectFileMagicBytes(pdfHeader)).toBe('pdf');

    const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    expect(inspectFileMagicBytes(pngHeader)).toBe('png');

    const jpgHeader = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
    expect(inspectFileMagicBytes(jpgHeader)).toBe('jpg');

    const zipHeader = Buffer.from([0x50, 0x4b, 0x03, 0x04]);
    expect(inspectFileMagicBytes(zipHeader)).toBe('zip');
  });

  it('blocks executable binary files', () => {
    const exeBuffer = Buffer.from([0x4d, 0x5a, 0x90, 0x00]); // MZ header
    const validation = validateUploadedFile('malware.exe', exeBuffer);
    expect(validation.isValid).toBe(false);
    expect(validation.error).toContain('Executable binaries or scripts are not permitted');
  });

  it('enforces maximum file size limit', () => {
    const fakeBuffer = Buffer.alloc(100);
    const validation = validateUploadedFile('test.txt', fakeBuffer, { maxSizeBytes: 50 });
    expect(validation.isValid).toBe(false);
    expect(validation.error).toContain('File is too large');
  });
});

