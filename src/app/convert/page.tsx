'use client';

import React, { useState, useEffect, Suspense, useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { FileUploader } from '@/components/FileUploader';
import { ExtractedTextEditor } from '@/components/ExtractedTextEditor';
import { ArchiveExplorer } from '@/components/ArchiveExplorer';
import { DataPreviewModal } from '@/components/DataPreviewModal';
import { getPendingFiles } from '@/lib/file-transfer';
import { APP_CONFIG } from '@/lib/config';
import {
  getSupportedTargets,
  normalizeExtension,
  ALL_FORMATS,
} from '@/lib/format-matrix';
import {
  formatBytes,
  extractTextFromHtml,
  jsonToCsv,
  csvToJson,
} from '@/lib/local-processor';
import { SpreadsheetPreview } from '@/lib/types';
import JSZip from 'jszip';
import {
  FileText,
  FileCode,
  FileSpreadsheet,
  Image as ImageIcon,
  Archive,
  Download,
  Trash2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Eye,
  ArrowRight,
  ShieldCheck,
  ChevronRight,
  Search,
  FileType,
  X,
  FileCheck,
  Sparkles,
  Layers,
  Table,
  UploadCloud,
} from 'lucide-react';

interface QueuedItem {
  id: string;
  file: File;
  name: string;
  size: number;
  extension: string;
  detectedFormat: string;
  outputFormat: string;
  status: 'queued' | 'converting' | 'completed' | 'failed';
  isLocal: boolean;
  downloadUrl?: string;
  downloadFilename?: string;
  outputSize?: number;
  extractedText?: string;
  error?: string;
  confidence?: number;
  engineUsed?: string;
  wordCount?: number;
}

// Tool lookup for user-friendly banner
const KNOWN_TOOLS: Record<
  string,
  { name: string; target: string; desc: string; icon: any }
> = {
  'pdf-to-txt': {
    name: 'PDF to TXT Extractor',
    target: 'txt',
    desc: 'Extract readable clean text and preserve paragraph structure from PDF files.',
    icon: FileText,
  },
  'docx-to-txt': {
    name: 'DOCX to Plain Text',
    target: 'txt',
    desc: 'Strip Word styles and extract unformatted readable text from DOCX documents.',
    icon: FileCheck,
  },
  'txt-to-pdf': {
    name: 'TXT to PDF Converter',
    target: 'pdf',
    desc: 'Convert plain text notes or Markdown into vector paginated PDF documents.',
    icon: FileText,
  },
  'image-to-text': {
    name: 'Neural AI OCR (5MB Open-Source Model)',
    target: 'txt',
    desc: 'Extract editable text from images, photos, and scanned documents with embedded 5MB neural AI model.',
    icon: Sparkles,
  },
  'html-to-txt': {
    name: 'HTML to Text Extractor',
    target: 'txt',
    desc: 'Strip scripts, styles, and tags, converting web pages into clean formatted text.',
    icon: FileCode,
  },
  'csv-to-json': {
    name: 'CSV to JSON Converter',
    target: 'json',
    desc: 'Transform tabular CSV and TSV spreadsheets into structured JSON arrays of objects.',
    icon: Table,
  },
  'json-to-csv': {
    name: 'JSON to CSV Converter',
    target: 'csv',
    desc: 'Flatten structured JSON objects and arrays into standard tabular CSV files.',
    icon: Table,
  },
  'archive-explorer': {
    name: 'ZIP / 7Z Archive Explorer',
    target: 'zip',
    desc: 'Explore archive contents, preview internal files, and extract safe files without unpacking.',
    icon: Archive,
  },
  'docx-to-pdf': {
    name: 'DOCX to PDF Converter',
    target: 'pdf',
    desc: 'Render Word documents into styled paginated PDF files.',
    icon: FileCheck,
  },
  'pdf-to-docx': {
    name: 'PDF to DOCX Converter',
    target: 'docx',
    desc: 'Convert PDF content into editable Microsoft Word documents.',
    icon: FileCheck,
  },
  'markdown-to-html': {
    name: 'Markdown to HTML Converter',
    target: 'html',
    desc: 'Compile formatted Markdown notes and docs into semantic HTML.',
    icon: FileCode,
  },
  'jpg-to-png': {
    name: 'JPG to PNG Converter',
    target: 'png',
    desc: 'Lossless transcoding of JPEG photos into PNG format.',
    icon: ImageIcon,
  },
  'image-to-webp': {
    name: 'Image to WebP Optimizer',
    target: 'webp',
    desc: 'Compress and optimize images for the web with WebP format.',
    icon: ImageIcon,
  },
  'xlsx-to-csv': {
    name: 'XLSX to CSV Converter',
    target: 'csv',
    desc: 'Export Excel spreadsheet sheets into standard comma-separated text.',
    icon: FileSpreadsheet,
  },
  'csv-to-xlsx': {
    name: 'CSV to XLSX Converter',
    target: 'xlsx',
    desc: 'Convert tabular CSV files into formatted Microsoft Excel workbooks.',
    icon: FileSpreadsheet,
  },
  'pdf-to-json': {
    name: 'PDF to JSON Data',
    target: 'json',
    desc: 'Extract structured text, paragraphs, and metadata from PDF into JSON format.',
    icon: FileCode,
  },
  'pdf-to-html': {
    name: 'PDF to HTML Converter',
    target: 'html',
    desc: 'Convert PDF documents into semantic, responsive HTML web pages.',
    icon: FileCode,
  },
  'json-to-pdf': {
    name: 'JSON to PDF Document',
    target: 'pdf',
    desc: 'Render structured JSON data, resumes, or profiles into paginated vector PDFs.',
    icon: FileCheck,
  },
  'json-to-docx': {
    name: 'JSON to Word (DOCX)',
    target: 'docx',
    desc: 'Convert structured JSON content into formatted Microsoft Word documents.',
    icon: FileCheck,
  },
  'json-to-xlsx': {
    name: 'JSON to Excel (XLSX)',
    target: 'xlsx',
    desc: 'Transform JSON data lists and key-values into Excel workbooks.',
    icon: FileSpreadsheet,
  },
  'subtitles-converter': {
    name: 'Subtitles Converter (SRT ↔ VTT)',
    target: 'vtt',
    desc: 'Convert video subtitle files between SRT and WebVTT formats.',
    icon: FileType,
  },
};

function ConvertWorkspaceContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const toolParam = searchParams.get('tool') || '';
  const targetParam = searchParams.get('target') || '';

  const activeToolInfo = KNOWN_TOOLS[toolParam] || null;

  const [files, setFiles] = useState<QueuedItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isCombining, setIsCombining] = useState(false);
  const [batchTarget, setBatchTarget] = useState<string>(targetParam || '');

  // Live previews
  const [selectedPreviewItem, setSelectedPreviewItem] = useState<QueuedItem | null>(null);
  const [archiveFileToExplore, setArchiveFileToExplore] = useState<File | null>(null);
  const [spreadsheetPreview, setSpreadsheetPreview] = useState<{
    data: SpreadsheetPreview;
    filename: string;
  } | null>(null);

  // Available batch targets filtered to only formats supported by currently queued files
  const availableBatchTargets = useMemo(() => {
    if (files.length <= 1) return [];
    const targetMap = new Map<string, { id: string; name: string; category: string }>();
    for (const item of files) {
      const tgts = getSupportedTargets(item.extension);
      for (const t of tgts) {
        if (!targetMap.has(t.id)) {
          targetMap.set(t.id, { id: t.id, name: t.name, category: t.category });
        }
      }
    }
    const list = Array.from(targetMap.values());
    const groups: { label: string; options: typeof list }[] = [
      { label: 'Documents', options: list.filter((t) => ['docx', 'rtf', 'odt', 'html', 'md'].includes(t.id)) },
      { label: 'Text & AI OCR', options: list.filter((t) => ['txt'].includes(t.id)) },
      { label: 'PDF Document', options: list.filter((t) => ['pdf'].includes(t.id)) },
      { label: 'Spreadsheets & Data', options: list.filter((t) => ['xlsx', 'csv', 'json', 'xml'].includes(t.id)) },
      { label: 'Images', options: list.filter((t) => ['png', 'jpg', 'webp', 'tiff'].includes(t.id)) },
      { label: 'Archives', options: list.filter((t) => ['zip', 'tar', 'gz'].includes(t.id)) },
    ];
    return groups.filter((g) => g.options.length > 0);
  }, [files]);

  // Sync batchTarget when searchParams change
  useEffect(() => {
    if (targetParam) {
      setBatchTarget(targetParam);
    }

    const incoming = getPendingFiles();
    if (incoming.length > 0) {
      handleIncomingFiles(incoming, targetParam || undefined);
    }
  }, [targetParam]);

  // Handle incoming files with smart pre-selected target format
  const handleIncomingFiles = (newFiles: File[], overrideTarget?: string) => {
    const defaultTarget = overrideTarget || batchTarget || targetParam;

    const items: QueuedItem[] = newFiles.map((f) => {
      const ext = normalizeExtension(f.name);
      const targets = getSupportedTargets(ext);

      // Check if defaultTarget is valid for this file
      let target =
        defaultTarget && targets.some((t) => t.id === defaultTarget)
          ? defaultTarget
          : targets[0]?.id || 'txt';

      const isLocal =
        (['txt', 'md', 'html', 'htm', 'csv', 'tsv', 'json'].includes(ext) &&
          ['txt', 'md', 'html', 'csv', 'json'].includes(target)) ||
        (ext === 'zip' && target === 'zip');

      return {
        id: `${f.name}-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        file: f,
        name: f.name,
        size: f.size,
        extension: ext,
        detectedFormat: ALL_FORMATS[ext]?.name || ext.toUpperCase(),
        outputFormat: target,
        status: 'queued',
        isLocal,
      };
    });

    setFiles((prev) => [...prev, ...items]);

    // If single archive uploaded, automatically make archive explorer available
    if (newFiles.length === 1 && ['zip', '7z', 'tar', 'gz'].includes(normalizeExtension(newFiles[0].name))) {
      setArchiveFileToExplore(newFiles[0]);
    }
  };

  const handleRemove = (id: string) => {
    setFiles((prev) => {
      const updated = prev.filter((item) => item.id !== id);
      if (selectedPreviewItem?.id === id) {
        setSelectedPreviewItem(null);
      }
      return updated;
    });
  };

  const handleTargetChange = (id: string, newTarget: string) => {
    setFiles((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const isLocal =
            (['txt', 'md', 'html', 'htm', 'csv', 'tsv', 'json'].includes(item.extension) &&
              ['txt', 'md', 'html', 'csv', 'json'].includes(newTarget)) ||
            (item.extension === 'zip' && newTarget === 'zip');
          return {
            ...item,
            outputFormat: newTarget,
            isLocal,
            status: 'queued',
            downloadUrl: undefined,
            downloadFilename: undefined,
            extractedText: undefined,
            confidence: undefined,
            engineUsed: undefined,
            wordCount: undefined,
            error: undefined,
          };
        }
        return item;
      })
    );
  };

  const handleApplyBatchTarget = (target: string) => {
    setBatchTarget(target);
    if (!target) return;

    setFiles((prev) =>
      prev.map((item) => {
        const supported = getSupportedTargets(item.extension);
        if (supported.some((t) => t.id === target)) {
          const isLocal =
            (['txt', 'md', 'html', 'htm', 'csv', 'tsv', 'json'].includes(item.extension) &&
              ['txt', 'md', 'html', 'csv', 'json'].includes(target)) ||
            (item.extension === 'zip' && target === 'zip');
          return {
            ...item,
            outputFormat: target,
            isLocal,
            status: 'queued',
            downloadUrl: undefined,
            downloadFilename: undefined,
            extractedText: undefined,
            confidence: undefined,
            engineUsed: undefined,
            wordCount: undefined,
            error: undefined,
          };
        }
        return item;
      })
    );
  };

  // Convert a single file directly
  const handleConvertSingleFile = async (id: string) => {
    const item = files.find((f) => f.id === id);
    if (!item || isProcessing) return;
    setIsProcessing(true);
    setFiles((prev) =>
      prev.map((f) => (f.id === id ? { ...f, status: 'converting', error: undefined } : f))
    );

    try {
      const ext = item.extension;
      const target = item.outputFormat;
      let localText: string | null = null;

      if (['html', 'htm'].includes(ext) && target === 'txt') {
        const html = await item.file.text();
        localText = extractTextFromHtml(html);
      } else if (ext === 'json' && target === 'csv') {
        const raw = await item.file.text();
        const res = jsonToCsv(raw);
        if (res.error) throw new Error(res.error);
        localText = res.csv || '';
      } else if (['csv', 'tsv'].includes(ext) && target === 'json') {
        const raw = await item.file.text();
        const res = csvToJson(raw);
        if (res.error) throw new Error(res.error);
        localText = res.json || '';
      } else if (['txt', 'md'].includes(ext) && target === 'txt') {
        localText = await item.file.text();
      } else if (['txt', 'md', 'html', 'htm'].includes(ext) && target === 'json') {
        const text = await item.file.text();
        const cleanText = ['html', 'htm'].includes(ext) ? extractTextFromHtml(text) : text;
        const lines = cleanText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        const words = cleanText.split(/\s+/).filter(Boolean);
        localText = JSON.stringify(
          {
            filename: item.name,
            sourceFormat: ext,
            characterCount: cleanText.length,
            wordCount: words.length,
            lineCount: lines.length,
            paragraphs: lines,
            text: cleanText,
          },
          null,
          2
        );
      } else if (ext === 'json' && target === 'txt') {
        const raw = await item.file.text();
        try {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed.text === 'string' && parsed.text.trim()) {
            localText = parsed.text.trim();
          } else if (parsed && Array.isArray(parsed.paragraphs)) {
            localText = parsed.paragraphs.join('\n\n');
          } else {
            localText = JSON.stringify(parsed, null, 2);
          }
        } catch {
          localText = raw;
        }
      } else if (ext === 'json' && target === 'md') {
        const raw = await item.file.text();
        try {
          const parsed = JSON.parse(raw);
          localText =
            (parsed && parsed.text) ||
            (parsed && Array.isArray(parsed.paragraphs)
              ? parsed.paragraphs.join('\n\n')
              : JSON.stringify(parsed, null, 2));
        } catch {
          localText = raw;
        }
      } else if (ext === 'json' && target === 'html') {
        const raw = await item.file.text();
        try {
          const parsed = JSON.parse(raw);
          const text =
            (parsed && parsed.text) ||
            (parsed && Array.isArray(parsed.paragraphs)
              ? parsed.paragraphs.join('\n\n')
              : JSON.stringify(parsed, null, 2));
          localText = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${item.name}</title><style>body{font-family:system-ui,sans-serif;max-width:800px;margin:2rem auto;padding:0 1rem;line-height:1.6;color:#1e293b;}pre{background:#f8fafc;padding:1rem;border:1px solid #e2e8f0;border-radius:6px;white-space:pre-wrap;}</style></head><body><pre>${text.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</pre></body></html>`;
        } catch {
          localText = `<pre>${raw.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</pre>`;
        }
      }

      if (localText !== null) {
        const blob = new Blob([localText], {
          type: target === 'json' ? 'application/json' : 'text/plain',
        });
        const downloadUrl = URL.createObjectURL(blob);
        const outName = `${item.name.replace(/\.[^/.]+$/, '')}.${target}`;

        setFiles((prev) =>
          prev.map((f) =>
            f.id === id
              ? {
                ...f,
                status: 'completed',
                downloadUrl,
                downloadFilename: outName,
                outputSize: blob.size,
                extractedText: localText || undefined,
              }
              : f
          )
        );
      } else {
        const formData = new FormData();
        formData.append('files', item.file);
        formData.append('targetFormat', target);

        const res = await fetch('/api/convert', { method: 'POST', body: formData });
        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          throw new Error(data.error || 'Server conversion failed');
        }

        const firstResult = data.results?.[0] || data;
        if (!firstResult.success) {
          throw new Error(firstResult.error || data.error || 'Conversion failed on server');
        }

        setFiles((prev) =>
          prev.map((f) =>
            f.id === id
              ? {
                ...f,
                status: 'completed',
                downloadUrl: firstResult.downloadUrl || data.downloadUrl,
                downloadFilename: firstResult.filename || data.filename,
                outputSize: firstResult.size,
                extractedText: firstResult.extractedText || data.extractedText,
                confidence: firstResult.confidence ?? data.confidence,
                engineUsed: firstResult.engineUsed ?? data.engineUsed,
                wordCount: firstResult.wordCount ?? data.wordCount,
              }
              : f
          )
        );
      }
    } catch (err: any) {
      console.error(`Error converting ${item.name}:`, err);
      setFiles((prev) =>
        prev.map((f) =>
          f.id === id
            ? {
              ...f,
              status: 'failed',
              error: err.message || 'Conversion failed. Please try again.',
            }
            : f
        )
      );
    } finally {
      setIsProcessing(false);
    }
  };

  // Convert Files Engine (Batch)
  const handleConvertFiles = async () => {
    if (isProcessing || files.length === 0) return;

    // If all files are currently completed, reset them to queued so user can re-convert
    let currentFiles = [...files];
    const hasUnfinished = currentFiles.some((f) => f.status === 'queued' || f.status === 'failed');
    if (!hasUnfinished) {
      currentFiles = currentFiles.map((f) => ({
        ...f,
        status: 'queued',
        downloadUrl: undefined,
        downloadFilename: undefined,
        error: undefined,
      }));
      setFiles(currentFiles);
    }

    setIsProcessing(true);

    for (let i = 0; i < currentFiles.length; i++) {
      const item = currentFiles[i];
      if (item.status === 'completed') continue;

      setFiles((prev) =>
        prev.map((f, idx) => (idx === i ? { ...f, status: 'converting', error: undefined } : f))
      );

      try {
        const ext = item.extension;
        const target = item.outputFormat;
        let localText: string | null = null;

        // 1. Client-Side Local Conversions
        if (['html', 'htm'].includes(ext) && target === 'txt') {
          const html = await item.file.text();
          localText = extractTextFromHtml(html);
        } else if (ext === 'json' && target === 'csv') {
          const raw = await item.file.text();
          const res = jsonToCsv(raw);
          if (res.error) throw new Error(res.error);
          localText = res.csv || '';
        } else if (['csv', 'tsv'].includes(ext) && target === 'json') {
          const raw = await item.file.text();
          const res = csvToJson(raw);
          if (res.error) throw new Error(res.error);
          localText = res.json || '';
        } else if (['txt', 'md'].includes(ext) && target === 'txt') {
          localText = await item.file.text();
        } else if (['txt', 'md', 'html', 'htm'].includes(ext) && target === 'json') {
          const text = await item.file.text();
          const cleanText = ['html', 'htm'].includes(ext) ? extractTextFromHtml(text) : text;
          const lines = cleanText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
          const words = cleanText.split(/\s+/).filter(Boolean);
          localText = JSON.stringify(
            {
              filename: item.name,
              sourceFormat: ext,
              characterCount: cleanText.length,
              wordCount: words.length,
              lineCount: lines.length,
              paragraphs: lines,
              text: cleanText,
            },
            null,
            2
          );
        } else if (ext === 'json' && target === 'txt') {
          const raw = await item.file.text();
          try {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed.text === 'string' && parsed.text.trim()) {
              localText = parsed.text.trim();
            } else if (parsed && Array.isArray(parsed.paragraphs)) {
              localText = parsed.paragraphs.join('\n\n');
            } else {
              localText = JSON.stringify(parsed, null, 2);
            }
          } catch {
            localText = raw;
          }
        } else if (ext === 'json' && target === 'md') {
          const raw = await item.file.text();
          try {
            const parsed = JSON.parse(raw);
            localText =
              (parsed && parsed.text) ||
              (parsed && Array.isArray(parsed.paragraphs)
                ? parsed.paragraphs.join('\n\n')
                : JSON.stringify(parsed, null, 2));
          } catch {
            localText = raw;
          }
        } else if (ext === 'json' && target === 'html') {
          const raw = await item.file.text();
          try {
            const parsed = JSON.parse(raw);
            const text =
              (parsed && parsed.text) ||
              (parsed && Array.isArray(parsed.paragraphs)
                ? parsed.paragraphs.join('\n\n')
                : JSON.stringify(parsed, null, 2));
            localText = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${item.name}</title><style>body{font-family:system-ui,sans-serif;max-width:800px;margin:2rem auto;padding:0 1rem;line-height:1.6;color:#1e293b;}pre{background:#f8fafc;padding:1rem;border:1px solid #e2e8f0;border-radius:6px;white-space:pre-wrap;}</style></head><body><pre>${text.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</pre></body></html>`;
          } catch {
            localText = `<pre>${raw.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</pre>`;
          }
        }

        if (localText !== null) {
          const blob = new Blob([localText], {
            type: target === 'json' ? 'application/json' : 'text/plain',
          });
          const downloadUrl = URL.createObjectURL(blob);
          const outName = `${item.name.replace(/\.[^/.]+$/, '')}.${target}`;

          setFiles((prev) =>
            prev.map((f, idx) =>
              idx === i
                ? {
                  ...f,
                  status: 'completed',
                  downloadUrl,
                  downloadFilename: outName,
                  outputSize: blob.size,
                  extractedText: localText || undefined,
                }
                : f
            )
          );
        } else {
          // 2. Server Conversion Engine
          const formData = new FormData();
          formData.append('files', item.file);
          formData.append('targetFormat', target);

          const res = await fetch('/api/convert', { method: 'POST', body: formData });
          const data = await res.json().catch(() => ({}));

          if (!res.ok) {
            throw new Error(data.error || 'Server conversion failed');
          }

          const firstResult = data.results?.[0] || data;

          if (!firstResult.success) {
            throw new Error(firstResult.error || data.error || 'Conversion failed on server');
          }

          setFiles((prev) =>
            prev.map((f, idx) =>
              idx === i
                ? {
                  ...f,
                  status: 'completed',
                  downloadUrl: firstResult.downloadUrl || data.downloadUrl,
                  downloadFilename: firstResult.filename || data.filename,
                  outputSize: firstResult.size,
                  extractedText: firstResult.extractedText || data.extractedText,
                  confidence: firstResult.confidence ?? data.confidence,
                  engineUsed: firstResult.engineUsed ?? data.engineUsed,
                  wordCount: firstResult.wordCount ?? data.wordCount,
                }
                : f
            )
          );
        }
      } catch (err: any) {
        console.error(`Error converting ${item.name}:`, err);
        setFiles((prev) =>
          prev.map((f, idx) =>
            idx === i
              ? {
                ...f,
                status: 'failed',
                error: err.message || 'Conversion failed. Please try again.',
              }
              : f
          )
        );
      }
    }

    setIsProcessing(false);
  };

  // Download All as ZIP
  const handleDownloadAllZip = async () => {
    const readyItems = files.filter((f) => f.status === 'completed' && f.downloadUrl);
    if (readyItems.length === 0) return;

    try {
      const zip = new JSZip();
      for (const item of readyItems) {
        const resp = await fetch(item.downloadUrl!);
        const blob = await resp.blob();
        zip.file(item.downloadFilename || `${item.name}.${item.outputFormat}`, blob);
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fileflow-converted-${Date.now()}.zip`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert('Failed to package all files into ZIP.');
    }
  };

  const handleCombineCompletedFiles = async () => {
    const readyItems = files.filter((file) => file.status === 'completed' && file.downloadUrl);
    if (readyItems.length < 2 || isCombining) return;

    setIsCombining(true);
    try {
      const formData = new FormData();
      for (const item of readyItems) {
        const response = await fetch(item.downloadUrl!);
        if (!response.ok) throw new Error(`Could not load ${item.downloadFilename || item.name}.`);
        const blob = await response.blob();
        formData.append('files', blob, item.downloadFilename || `${item.name}.${item.outputFormat}`);
        formData.append('extractedTexts', item.extractedText || '');
      }

      const response = await fetch('/api/combine', { method: 'POST', body: formData });
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.error || 'Could not combine the completed files.');
      }

      const combinedBlob = await response.blob();
      const url = URL.createObjectURL(combinedBlob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `fileflow-combined-${Date.now()}.docx`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Could not combine the completed files.');
    } finally {
      setIsCombining(false);
    }
  };

  // Inspect spreadsheet data
  const handleInspectSpreadsheet = async (item: QueuedItem) => {
    try {
      const form = new FormData();
      form.append('file', item.file);
      const res = await fetch('/api/preview', { method: 'POST', body: form });
      const data = await res.json();
      if (data.success && data.type === 'spreadsheet') {
        setSpreadsheetPreview({ data: data.data, filename: item.name });
      } else {
        alert('Could not preview spreadsheet data.');
      }
    } catch {
      alert('Spreadsheet preview failed.');
    }
  };

  const queuedCount = files.filter((f) => f.status === 'queued').length;
  const completedCount = files.filter((f) => f.status === 'completed').length;
  const failedCount = files.filter((f) => f.status === 'failed').length;
  const completedItems = files.filter((file) => file.status === 'completed' && file.downloadUrl);
  const canCombineCompletedFiles = completedItems.length > 1 && completedItems.every((item) =>
    Boolean(item.extractedText) || ['txt', 'md', 'csv', 'tsv', 'json', 'html', 'htm', 'xml', 'rtf', 'pdf', 'docx', 'xls', 'xlsx', 'ods'].includes(item.outputFormat.toLowerCase())
  );

  const getFormatBadge = (ext: string) => {
    const e = ext.toLowerCase();
    if (['pdf'].includes(e)) {
      return {
        icon: <FileText className="w-4 h-4 text-rose-600 dark:text-rose-400" />,
        container: 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/50',
        badge: 'bg-rose-100/70 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300',
        label: 'PDF',
      };
    }
    if (['docx', 'doc', 'rtf', 'odt'].includes(e)) {
      return {
        icon: <FileCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />,
        container: 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-900/50',
        badge: 'bg-blue-100/70 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300',
        label: 'DOC',
      };
    }
    if (['xlsx', 'xls', 'ods', 'csv', 'tsv'].includes(e)) {
      return {
        icon: <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
        container: 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/50',
        badge: 'bg-emerald-100/70 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
        label: 'DATA',
      };
    }
    if (['json', 'xml'].includes(e)) {
      return {
        icon: <FileCode className="w-4 h-4 text-purple-600 dark:text-purple-400" />,
        container: 'bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-900/50',
        badge: 'bg-purple-100/70 text-purple-700 dark:bg-purple-950/70 dark:text-purple-300',
        label: 'JSON',
      };
    }
    if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'tiff'].includes(e)) {
      return {
        icon: <ImageIcon className="w-4 h-4 text-teal-600 dark:text-teal-400" />,
        container: 'bg-teal-50 dark:bg-teal-950/40 border-teal-200 dark:border-teal-900/50',
        badge: 'bg-teal-100/70 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300',
        label: 'IMG',
      };
    }
    if (['zip', '7z', 'tar', 'gz'].includes(e)) {
      return {
        icon: <Archive className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
        container: 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/50',
        badge: 'bg-amber-100/70 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
        label: 'ZIP',
      };
    }
    return {
      icon: <FileType className="w-4 h-4 text-brand-600 dark:text-brand-400" />,
      container: 'bg-brand-50 dark:bg-brand-950/40 border-brand-200 dark:border-brand-800/50',
      badge: 'bg-brand-100/70 text-brand-700 dark:bg-brand-950/70 dark:text-brand-300',
      label: ext.toUpperCase(),
    };
  };

  return (
    <div className="convert-workspace w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Keep the workspace breadcrumb with the active file queue. */}
      {files.length > 0 && <div className="convert-heading flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-surface-border dark:border-surface-darkBorder">
        <div>
          <div className="convert-breadcrumb flex items-center gap-2 text-xs text-surface-secondary dark:text-surface-darkSecondary mb-1 font-medium">
            <Link href="/" className="hover:text-brand-500 transition">
              Home
            </Link>
            <span>/</span>
            <span className="text-brand-500 font-semibold">Convert Files</span>
            {activeToolInfo && (
              <>
                <span>/</span>
                <span className="text-surface-text dark:text-surface-darkText font-medium">
                  {activeToolInfo.name}
                </span>
              </>
            )}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-surface-text dark:text-surface-darkText">
            Convert Files Workspace
          </h1>
          <p className="text-xs sm:text-sm text-surface-secondary dark:text-surface-darkSecondary mt-0.5">
            Upload files, customize formats, convert batches, and download converted results.
          </p>
        </div>

      </div>}

        {/* Active Pre-Selected Tool Banner */}
        {activeToolInfo && (
          <div className="p-4 sm:p-5 rounded-card bg-brand-50/70 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-800/60 shadow-soft flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fade-in">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-btn bg-brand-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                {React.createElement(activeToolInfo.icon, { className: 'w-5 h-5' })}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-surface-text dark:text-surface-darkText">
                    {activeToolInfo.name}
                  </h3>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-brand-500 text-white">
                    Target: .{activeToolInfo.target.toUpperCase()}
                  </span>
                </div>
                <p className="text-xs text-surface-secondary dark:text-surface-darkSecondary mt-0.5 leading-relaxed">
                  {activeToolInfo.desc}
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                router.push('/convert');
                setBatchTarget('');
              }}
              className="text-xs font-medium text-surface-secondary hover:text-surface-text dark:hover:text-surface-darkText px-3 py-1.5 rounded border border-surface-border dark:border-surface-darkBorder shrink-0 bg-white dark:bg-surface-darkCard"
            >
              Reset Tool
            </button>
          </div>
        )}

        {/* Archive Explorer Active View */}
        {archiveFileToExplore && (
          <div className="p-5 bg-white dark:bg-surface-darkCard rounded-card border border-brand-500/50 shadow-soft space-y-4 animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-surface-border dark:border-surface-darkBorder">
              <span className="text-sm font-bold text-surface-text dark:text-surface-darkText flex items-center gap-2">
                <Archive className="w-4 h-4 text-brand-500" />
                Archive Explorer: {archiveFileToExplore.name}
              </span>
              <button
                onClick={() => setArchiveFileToExplore(null)}
                className="text-xs text-surface-secondary hover:text-surface-text px-2 py-1 rounded border border-surface-border"
              >
                Close Archive Explorer
              </button>
            </div>
            <ArchiveExplorer
              initialFile={archiveFileToExplore}
              onExtractTextToEditor={(text, name) => {
                setSelectedPreviewItem({
                  id: `extracted-${name}`,
                  file: archiveFileToExplore,
                  name,
                  size: text.length,
                  extension: 'txt',
                  detectedFormat: 'Plain Text',
                  outputFormat: 'txt',
                  status: 'completed',
                  isLocal: true,
                  extractedText: text,
                });
              }}
            />
          </div>
        )}

        {/* When NO files uploaded: Show clean upload area */}
        {files.length === 0 ? (
          <section className="convert-empty-hero home-hero" aria-labelledby="convert-empty-title">
            <h1 id="convert-empty-title">Files, <span>in flow.</span></h1>
            <p className="hero-copy">Convert and organize your files in one simple workspace.</p>

            <div className="upload-panel">
              <FileUploader onFilesSelected={handleIncomingFiles} compact />
            </div>

            <section className="workflow" aria-label="How it works">
              <span className="workflow-caption">THREE SIMPLE STEPS</span>
              <div className="workflow-steps">
                <div className="workflow-step"><span className="step-number">01</span><span>Upload a file</span></div>
                <span className="step-connector" aria-hidden="true" />
                <div className="workflow-step"><span className="step-number">02</span><span>Choose a format</span></div>
                <span className="step-connector" aria-hidden="true" />
                <div className="workflow-step"><span className="step-number">03</span><span>Download</span></div>
              </div>
            </section>

            <section className="formats-strip" aria-label="Supported formats">
              <span className="formats-caption">SUPPORTED FORMATS</span>
              <div className="format-chips">
                {['PDF', 'DOCX', 'XLSX', 'CSV', 'JPG', 'PNG', 'JSON', 'ZIP', 'MD'].map((format) => (
                  <span className="format-chip" key={format}>{format}</span>
                ))}
              </div>
            </section>
          </section>
        ) : (
          /* When files ARE uploaded: Two-column desktop layout, clean single-column mobile */
          <div className={`convert-columns grid grid-cols-1 xl:grid-cols-12 gap-6 items-start ${selectedPreviewItem ? 'has-preview' : ''}`}>
            {/* LEFT COLUMN: Queue & Action Controls */}
            <div className={`${selectedPreviewItem ? 'xl:col-span-8' : 'xl:col-span-12'} space-y-4`}>
              {/* Top Workspace Action Bar */}
              <div className="convert-toolbar p-4 bg-white dark:bg-surface-darkCard rounded-card border border-surface-border dark:border-surface-darkBorder shadow-soft flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="convert-queue-status">
                  <span className="convert-queue-count">
                    <span className="convert-queue-number">{files.length}</span>
                    <span className="convert-queue-label">{files.length === 1 ? 'file' : 'files'}</span>
                  </span>
                  {queuedCount > 0 && (
                    <span className="convert-queue-pill convert-queue-pill-queued">
                      <RefreshCw className="w-3.5 h-3.5" />
                      {queuedCount} queued
                    </span>
                  )}
                  {completedCount > 0 && (
                    <span className="convert-queue-pill convert-queue-pill-completed">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {completedCount} completed
                    </span>
                  )}
                  {failedCount > 0 && (
                    <span className="convert-queue-pill convert-queue-pill-failed">
                      <AlertCircle className="w-3.5 h-3.5" />
                      {failedCount} failed
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
                  {/* Batch format selector: ONLY show when multiple files are in queue */}
                  {files.length > 1 && availableBatchTargets.length > 0 && (
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="text-surface-secondary dark:text-surface-darkSecondary hidden sm:inline font-medium">
                        Batch:
                      </span>
                      <select
                        value={batchTarget}
                        onChange={(e) => handleApplyBatchTarget(e.target.value)}
                        className="px-2.5 py-1.5 rounded-btn bg-surface-bg dark:bg-surface-darkBg border border-surface-border dark:border-surface-darkBorder text-xs text-surface-text dark:text-surface-darkText focus:outline-none font-medium"
                      >
                        <option value="">Apply format to all {files.length} files...</option>
                        {availableBatchTargets.map((group) => (
                          <optgroup key={group.label} label={group.label}>
                            {group.options.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                .{opt.id.toUpperCase()} - {opt.name}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Clear all */}
                  <button
                    onClick={() => {
                      setFiles([]);
                      setSelectedPreviewItem(null);
                    }}
                    disabled={isProcessing}
                    className="p-1.5 text-surface-secondary hover:text-surface-error rounded border border-surface-border dark:border-surface-darkBorder transition disabled:opacity-50"
                    title="Clear all files"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  {/* Retry failed */}
                  {failedCount > 0 && (
                    <button
                      onClick={handleConvertFiles}
                      disabled={isProcessing}
                      className="px-3 py-1.5 rounded-btn border border-surface-border text-xs font-semibold text-surface-text hover:bg-surface-subtle transition flex items-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Retry
                    </button>
                  )}

                  {/* Download All */}
                  {completedCount > 1 && (
                    <>
                      <button
                        onClick={handleCombineCompletedFiles}
                        disabled={!canCombineCompletedFiles || isCombining}
                        title={canCombineCompletedFiles ? 'Combine completed files into one Word document' : 'Complete files in text or document formats to combine them'}
                        className="convert-combine-button px-3 py-1.5 rounded-btn border text-xs font-semibold transition flex items-center gap-1.5 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        {isCombining ? 'Combining…' : 'Combine into DOCX'}
                      </button>
                      <button
                        onClick={handleDownloadAllZip}
                        className="px-3 py-1.5 rounded-btn bg-surface-bg dark:bg-surface-darkBg border border-surface-border text-xs font-semibold text-brand-600 dark:text-brand-400 hover:bg-surface-subtle transition flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download All (.ZIP)
                      </button>
                    </>
                  )}

                  {/* Convert Files CTA */}
                  <button
                    onClick={handleConvertFiles}
                    disabled={isProcessing}
                    className="px-4 py-1.5 bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white rounded-btn text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
                  >
                    {isProcessing ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Converting...</span>
                      </>
                    ) : (
                      <>
                        <span>{files.length === 1 ? 'Convert File' : 'Convert All Files'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Compact File Rows */}
              <div className="space-y-2.5">
                {files.map((item) => {
                  const targets = getSupportedTargets(item.extension);
                  const isArchive = ['zip', '7z', 'tar', 'gz'].includes(item.extension);
                  const isSpreadsheet = ['xlsx', 'xls', 'ods', 'csv', 'tsv'].includes(item.extension);
                  const isImage = ['png', 'jpg', 'jpeg', 'webp', 'bmp', 'tiff', 'gif'].includes(item.extension);
                  const isOcrTarget = isImage && ['txt', 'docx', 'json', 'pdf', 'html', 'md'].includes(item.outputFormat);
                  const badge = getFormatBadge(item.extension);

                  return (
                    <div
                      key={item.id}
                      className={`convert-file-card p-3.5 sm:p-4 bg-white dark:bg-surface-darkCard rounded-card border transition-all ${selectedPreviewItem?.id === item.id
                        ? 'border-brand-500 ring-2 ring-brand-500/10'
                        : 'border-surface-border dark:border-surface-darkBorder hover:border-surface-border/80'
                        }`}
                    >
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        {/* Left: Icon, Name, Size, Detected format */}
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className={`w-9 h-9 rounded-btn flex items-center justify-center shrink-0 border ${badge.container}`}>
                            {badge.icon}
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-xs sm:text-sm font-semibold text-surface-text dark:text-surface-darkText truncate">
                              {item.name}
                            </h4>
                            <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] text-surface-secondary dark:text-surface-darkSecondary">
                              <span>{formatBytes(item.size)}</span>
                              <span>•</span>
                              <span>{item.detectedFormat}</span>
                              {isImage ? (
                                null
                              ) : item.isLocal ? (
                                <>
                                  <span>•</span>
                                  <span className="px-1.5 py-0.2 rounded font-medium bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400">Local Browser</span>
                                </>
                              ) : null}
                              {item.status === 'completed' && item.confidence !== undefined && (
                                <span className="px-1.5 py-0.5 rounded font-bold bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800/60 flex items-center gap-1 text-[10px]">
                                  <CheckCircle2 className="w-3 h-3 text-brand-600" /> {item.confidence}% AI Accuracy ({item.wordCount || 0} words)
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Right: Target Selector, Status, Download & Actions */}
                        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
                          {/* Target Format selector: ALWAYS available so the user can change format or re-convert */}
                          <div className="flex items-center gap-1.5 text-xs">
                            <span className="text-surface-secondary text-[11px] font-medium">To:</span>
                            <select
                              value={item.outputFormat}
                              onChange={(e) => handleTargetChange(item.id, e.target.value)}
                              disabled={item.status === 'converting'}
                              className="px-2.5 py-1.5 rounded-btn bg-surface-bg dark:bg-surface-darkBg border border-surface-border dark:border-surface-darkBorder text-xs text-surface-text dark:text-surface-darkText focus:outline-none font-semibold disabled:opacity-50"
                            >
                              {targets.map((tgt) => {
                                const isOcr = isImage && ['txt', 'docx', 'json', 'pdf', 'html', 'md'].includes(tgt.id);
                                return (
                                  <option key={tgt.id} value={tgt.id}>
                                    .{tgt.id.toUpperCase()} - {tgt.name} {isOcr ? '(AI OCR 5MB)' : ''}
                                  </option>
                                );
                              })}
                            </select>
                          </div>

                          {/* If queued, show single Convert CTA button */}
                          {item.status === 'queued' && (
                            <button
                              onClick={() => handleConvertSingleFile(item.id)}
                              disabled={isProcessing}
                              className="px-3.5 py-1.5 bg-brand-500 hover:bg-brand-600 text-white rounded-btn text-xs font-bold shadow-xs transition flex items-center gap-1.5"
                            >
                              <span>Convert</span>
                            </button>
                          )}

                          {/* Converting state */}
                          {item.status === 'converting' && (
                            <div className="flex items-center gap-1.5 text-xs text-brand-600 dark:text-brand-400 font-semibold px-2 py-1.5">
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              <span>{isOcrTarget ? 'Running 5MB AI OCR...' : 'Converting...'}</span>
                            </div>
                          )}

                          {/* Failed error state */}
                          {item.status === 'failed' && (
                            <div className="text-xs text-red-600 dark:text-red-400 font-medium flex items-center gap-1">
                              <AlertCircle className="w-3.5 h-3.5" />
                              <span className="truncate max-w-[150px]">{item.error || 'Failed'}</span>
                            </div>
                          )}

                          {/* Completed state */}
                          {item.status === 'completed' && (
                            <div className="flex items-center gap-2">
                              {item.extractedText && (
                                <button
                                  onClick={() => setSelectedPreviewItem(item)}
                                  className={`px-2.5 py-1.5 rounded-btn border text-xs font-semibold transition flex items-center gap-1 ${selectedPreviewItem?.id === item.id
                                    ? 'bg-brand-50 border-brand-300 text-brand-600'
                                    : 'border-surface-border text-surface-secondary hover:text-brand-500'
                                    }`}
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Preview</span>
                                </button>
                              )}

                              {item.downloadUrl && (
                                <a
                                  href={item.downloadUrl}
                                  download={item.downloadFilename || `${item.name}.${item.outputFormat}`}
                                  className="px-3.5 py-1.5 rounded-btn bg-brand-500 text-white text-xs font-bold hover:bg-brand-600 transition flex items-center gap-1.5 shadow-sm"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                  <span>Download {item.outputFormat.toUpperCase()}</span>
                                </a>
                              )}
                            </div>
                          )}

                          {/* Quick Utility Actions */}
                          {isArchive && (
                            <button
                              onClick={() => setArchiveFileToExplore(item.file)}
                              className="px-2 py-1 bg-surface-bg dark:bg-surface-darkBg border border-surface-border text-xs font-medium text-amber-600 dark:text-amber-400 hover:bg-surface-subtle rounded flex items-center gap-1"
                              title="Explore files in archive"
                            >
                              <Archive className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Explore</span>
                            </button>
                          )}

                          {isSpreadsheet && (
                            <button
                              onClick={() => handleInspectSpreadsheet(item)}
                              className="px-2 py-1 bg-surface-bg dark:bg-surface-darkBg border border-surface-border text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:bg-surface-subtle rounded flex items-center gap-1"
                              title="Preview spreadsheet rows"
                            >
                              <Table className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Data</span>
                            </button>
                          )}

                          {/* Remove Action */}
                          <button
                            onClick={() => handleRemove(item.id)}
                            className="p-1 text-surface-secondary hover:text-surface-error rounded transition"
                            title="Remove file"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Quick Add More Files Box */}
              <div className="pt-2">
                <label className="convert-add-more flex items-center justify-center gap-2 p-4 border border-dashed border-surface-border dark:border-surface-darkBorder rounded-card hover:border-brand-500/50 hover:bg-brand-50/20 transition cursor-pointer text-xs font-semibold text-surface-secondary hover:text-brand-500">
                  <FileText className="w-4 h-4 text-brand-500" />
                  <span>Add more files to queue</span>
                  <input
                    type="file"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files) handleIncomingFiles(Array.from(e.target.files));
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            </div>

            {/* RIGHT COLUMN: Live Interactive Preview / Text Editor (Desktop Two-Column) */}
            {selectedPreviewItem && (
              <div className="preview-panel xl:col-span-4 space-y-3 xl:sticky xl:top-20 animate-fade-in">
                <div className="preview-panel-heading flex items-center justify-between pb-2 border-b border-surface-border dark:border-surface-darkBorder">
                  <span className="text-xs font-bold text-surface-text dark:text-surface-darkText flex items-center gap-1.5 font-mono">
                    <Eye className="w-3.5 h-3.5 text-brand-500" />
                    Preview: {selectedPreviewItem.downloadFilename || selectedPreviewItem.name}
                  </span>
                  <button
                    onClick={() => setSelectedPreviewItem(null)}
                    className="p-1 text-surface-secondary hover:text-surface-text"
                    title="Close preview"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {selectedPreviewItem.extractedText && (
                  <ExtractedTextEditor
                    initialText={selectedPreviewItem.extractedText}
                    sourceFilename={selectedPreviewItem.name}
                  />
                )}
              </div>
            )}
          </div>
        )}

        {/* Spreadsheet Data Modal */}
        {spreadsheetPreview && (
          <DataPreviewModal
            isOpen={true}
            filename={spreadsheetPreview.filename}
            preview={spreadsheetPreview.data}
            onClose={() => setSpreadsheetPreview(null)}
          />
        )}
      </div>
      );
}

      export default function ConvertPage() {
  return (
      <Suspense
        fallback={
          <div className="w-full max-w-6xl mx-auto p-12 text-center text-xs text-surface-secondary">
            Loading conversion workspace...
          </div>
        }
      >
        <ConvertWorkspaceContent />
      </Suspense>
      );
}
