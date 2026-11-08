'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  FileUploader,
} from '@/components/FileUploader';
import { ExtractedTextEditor } from '@/components/ExtractedTextEditor';
import {
  Download,
  Play,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  FileText,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { ConversionOptions, ConversionResult } from '@/lib/types';
import { normalizeExtension } from '@/lib/format-matrix';

interface ToolPageLayoutProps {
  toolId: string;
  title: string;
  description: string;
  targetFormat: string;
  allowedInputExts: string[];
  optionsPanel?: (
    options: ConversionOptions,
    setOptions: React.Dispatch<React.SetStateAction<ConversionOptions>>
  ) => React.ReactNode;
  explanation: React.ReactNode;
}

export function ToolPageLayout({
  toolId,
  title,
  description,
  targetFormat,
  allowedInputExts,
  optionsPanel,
  explanation,
}: ToolPageLayoutProps) {
  const [file, setFile] = useState<File | null>(null);
  const [options, setOptions] = useState<ConversionOptions>({
    ocrLanguage: 'eng',
    imageQuality: 85,
    imageRotate: 0,
  });
  const [status, setStatus] = useState<'idle' | 'converting' | 'completed' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<ConversionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [extractedText, setExtractedText] = useState<string | null>(null);

  const handleFileSelected = (files: File[]) => {
    if (files.length === 0) return;
    const selected = files[0];
    const ext = normalizeExtension(selected.name);

    if (allowedInputExts.length > 0 && !allowedInputExts.includes(ext)) {
      setError(`Please upload a valid ${allowedInputExts.map((e) => `.${e}`).join(', ')} file.`);
      return;
    }

    setFile(selected);
    setStatus('idle');
    setResult(null);
    setError(null);
    setExtractedText(null);
  };

  const handleConvert = async () => {
    if (!file) return;

    setStatus('converting');
    setProgress(30);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('files', file);
      formData.append('targetFormat', targetFormat);
      formData.append('options', JSON.stringify(options));

      const res = await fetch('/api/convert', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      const resItem: ConversionResult = data.results ? data.results[0] : null;

      if (!res.ok || !resItem || !resItem.success) {
        throw new Error(resItem?.error || data.error || 'Conversion failed');
      }

      setProgress(100);
      setStatus('completed');
      setResult(resItem);

      if (resItem.extractedText) {
        setExtractedText(resItem.extractedText);
      }
    } catch (err: any) {
      setStatus('error');
      setError(err.message || 'Error occurred during conversion');
    }
  };

  const handleReset = () => {
    setFile(null);
    setStatus('idle');
    setResult(null);
    setError(null);
    setExtractedText(null);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Back button */}
      <Link
        href="/workspace"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-brand-600 transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Workspace</span>
      </Link>

      {/* Tool Header */}
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          {title}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
          {description}
        </p>
      </div>

      {/* Interactive Tool Box */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        {!file ? (
          <FileUploader onFilesSelected={handleFileSelected} />
        ) : (
          <div className="space-y-6">
            {/* File info card */}
            <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-brand-50 dark:bg-brand-950 text-brand-600 dark:text-brand-400">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-white truncate max-w-xs sm:max-w-md">
                    {file.name}
                  </h4>
                  <p className="text-xs text-slate-500">
                    {(file.size / 1024).toFixed(1)} KB • Target: <strong>{targetFormat.toUpperCase()}</strong>
                  </p>
                </div>
              </div>

              <button
                onClick={handleReset}
                type="button"
                className="text-xs font-medium text-slate-400 hover:text-rose-600 transition-colors"
              >
                Change File
              </button>
            </div>

            {/* Custom options panel if provided */}
            {optionsPanel && (
              <div className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                {optionsPanel(options, setOptions)}
              </div>
            )}

            {/* Convert action button */}
            {status === 'idle' && (
              <div className="flex justify-end">
                <button
                  onClick={handleConvert}
                  type="button"
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-sm shadow-sm hover:shadow transition-all"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Convert to {targetFormat.toUpperCase()}</span>
                </button>
              </div>
            )}

            {/* Progress bar */}
            {status === 'converting' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Processing conversion...</span>
                  <span>{progress}%</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-brand-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Error display */}
            {status === 'error' && error && (
              <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
                <button
                  onClick={handleConvert}
                  className="flex items-center gap-1 font-semibold underline"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Retry</span>
                </button>
              </div>
            )}

            {/* Completion Result */}
            {status === 'completed' && result && (
              <div className="p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div>
                    <h4 className="text-sm font-semibold text-emerald-900 dark:text-emerald-100">
                      Conversion Complete!
                    </h4>
                    <p className="text-xs text-emerald-700 dark:text-emerald-300">
                      {result.filename} ({(result.size / 1024).toFixed(1)} KB)
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleReset}
                    type="button"
                    className="px-3 py-2 text-xs font-medium rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors"
                  >
                    Convert Another
                  </button>

                  <a
                    href={result.downloadUrl}
                    download={result.filename}
                    className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download {targetFormat.toUpperCase()}</span>
                  </a>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Extracted Text Editor if available */}
        {extractedText && (
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-brand-600" />
              <span>Extracted Text</span>
            </h3>
            <ExtractedTextEditor
              initialText={extractedText}
              sourceFilename={file?.name || 'document'}
            />
          </div>
        )}
      </div>

      {/* Explanation & Guides */}
      <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 space-y-4">
        {explanation}
      </div>
    </div>
  );
}

