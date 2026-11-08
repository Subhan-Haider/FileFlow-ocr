import { execFile } from 'child_process';
import { promisify } from 'util';
import { SystemCapabilities } from '../types';

const execFileAsync = promisify(execFile);

let cachedCapabilities: SystemCapabilities | null = null;
let lastCheckTime = 0;
const CACHE_TTL_MS = 60 * 1000; // 1 minute cache

/**
 * Checks if a specific command-line binary exists and can be executed safely
 */
async function checkCommand(cmd: string, args: string[] = ['--version']): Promise<boolean> {
  try {
    const isWindows = process.platform === 'win32';
    const binary = isWindows && !cmd.endsWith('.exe') ? `${cmd}.exe` : cmd;
    await execFileAsync(binary, args, { timeout: 2500 });
    return true;
  } catch {
    return false;
  }
}

/**
 * Detects all system-level tools available in the host/container environment
 */
export async function getSystemCapabilities(): Promise<SystemCapabilities> {
  const now = Date.now();
  if (cachedCapabilities && now - lastCheckTime < CACHE_TTL_MS) {
    return cachedCapabilities;
  }

  const [libreOffice, pandoc, poppler, ffmpeg, systemTesseract] = await Promise.all([
    checkCommand('soffice').then((ok) => (ok ? true : checkCommand('libreoffice'))),
    checkCommand('pandoc'),
    checkCommand('pdftotext', ['-v']),
    checkCommand('ffmpeg', ['-version']),
    checkCommand('tesseract', ['--version']),
  ]);

  const capabilities: SystemCapabilities = {
    libreOffice,
    pandoc,
    poppler,
    ffmpeg,
    systemTesseract,
    embeddedTesseract: true, // Pure JS / WASM Tesseract.js is always built-in!
    sharpImageEngine: true, // Native sharp is built-in!
    supportedInputFormats: [
      'pdf', 'docx', 'doc', 'txt', 'rtf', 'odt', 'html', 'htm', 'md', 'epub',
      'xlsx', 'xls', 'ods', 'csv', 'tsv', 'json', 'xml',
      'png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'tiff',
      'zip', 'tar', 'gz', 'srt', 'vtt', 'pptx', 'ppt',
    ],
    supportedOutputFormats: [
      'pdf', 'docx', 'txt', 'html', 'md', 'csv', 'tsv', 'json', 'xml',
      'png', 'jpg', 'webp', 'gif', 'bmp', 'tiff', 'zip', 'srt', 'vtt',
    ],
  };

  cachedCapabilities = capabilities;
  lastCheckTime = now;
  return capabilities;
}

/**
 * Safely executes a command using execFile (safe against command injection)
 */
export async function safeExec(
  command: string,
  args: string[],
  options: { timeoutMs?: number; maxBuffer?: number; cwd?: string } = {}
): Promise<{ stdout: string; stderr: string }> {
  const timeout = options.timeoutMs || 30000; // 30s limit
  const maxBuffer = options.maxBuffer || 10 * 1024 * 1024; // 10MB buffer

  return execFileAsync(command, args, {
    timeout,
    maxBuffer,
    cwd: options.cwd,
    shell: false, // Never execute through shell
  });
}

