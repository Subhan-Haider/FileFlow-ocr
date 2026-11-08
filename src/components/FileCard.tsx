'use client';

import React, { useState } from 'react';
import {
  FileText,
  FileSpreadsheet,
  Image as ImageIcon,
  Archive,
  Film,
  Music,
  Trash2,
  Download,
  Play,
  RotateCcw,
  Sliders,
  CheckCircle2,
  AlertCircle,
  Eye,
  FileCode,
  Languages,
} from 'lucide-react';
import { normalizeExtension, getSupportedTargets } from '@/lib/format-matrix';
import { ConversionOptions, ConversionResult } from '@/lib/types';
import { FormatSelector } from './FormatSelector';
import { ImageEditorModal } from './ImageEditorModal';
import { ArchiveViewerModal } from './ArchiveViewerModal';
import { SUPPORTED_OCR_LANGUAGES } from '@/lib/types';

export interface FileItemState {
  id: string;
  file: File;
  inputFormat: string;
  targetFormat: string;
  status: 'idle' | 'uploading' | 'converting' | 'completed' | 'error';
  progress: number;
  options: ConversionOptions;
  result?: ConversionResult;
  error?: string;
}

interface FileCardProps {
  item: FileItemState;
  onUpdateTargetFormat: (id: string, newTarget: string) => void;
  onUpdateOptions: (id: string, opts: ConversionOptions) => void;
  onConvertSingle: (id: string) => void;
  onRemove: (id: string) => void;
  onViewText?: (text: string, filename: string) => void;
  onViewPreview?: (file: File) => void;
}

export function FileCard({
  item,
  onUpdateTargetFormat,
  onUpdateOptions,
  onConvertSingle,
  onRemove,
  onViewText,
  onViewPreview,
}: FileCardProps) {
  const [showOptions, setShowOptions] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);
  const [showArchiveModal, setShowArchiveModal] = useState(false);

  const ext = normalizeExtension(item.file.name);
  const isImage = ['png', 'jpg', 'jpeg', 'webp', 'bmp', 'tiff', 'gif'].includes(ext);
  const isArchive = ['zip', 'tar', 'gz', 'tgz'].includes(ext);
  const isSpreadsheet = ['xlsx', 'xls', 'ods', 'csv', 'tsv'].includes(ext);
  const isDoc = ['pdf', 'docx', 'doc', 'txt', 'rtf', 'odt', 'html', 'md', 'epub'].includes(ext);

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const getIcon = () => {
    if (isImage) return <ImageIcon className="w-5 h-5 text-purple-600 dark:text-purple-400" />;
    if (isSpreadsheet) return <FileSpreadsheet className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />;
    if (isArchive) return <Archive className="w-5 h-5 text-amber-600 dark:text-amber-400" />;
    return <FileText className="w-5 h-5 text-brand-600 dark:text-brand-400" />;
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md transition-all">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Left: Icon, File name, and details */}
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 shrink-0">
            {getIcon()}
          </div>

          <div className="min-w-0">
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white truncate max-w-xs sm:max-w-md">
              {item.file.name}
            </h4>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              <span>{formatSize(item.file.size)}</span>
              <span>•</span>
              <span className="uppercase font-mono px-1.5 py-0.2 bg-slate-100 dark:bg-slate-800 rounded text-[10px] font-bold text-slate-600 dark:text-slate-300">
                {ext}
              </span>
              {item.status === 'completed' && (
                <span className="text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Ready
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Center / Right: Format Selector & Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 self-end sm:self-center">
          {item.status !== 'completed' && (
            <FormatSelector
              inputExtension={ext}
              selectedFormat={item.targetFormat}
              onChange={(tgt) => onUpdateTargetFormat(item.id, tgt)}
              disabled={item.status === 'converting' || item.status === 'uploading'}
            />
          )}

          {/* Special Preview / Inspection Button */}
          {isArchive && (
            <button
              onClick={() => setShowArchiveModal(true)}
              type="button"
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
              title="Inspect Archive Contents"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Inspect</span>
            </button>
          )}

          {isImage && item.status !== 'completed' && (
            <button
              onClick={() => setShowImageModal(true)}
              type="button"
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
              title="Adjust Image Quality / Rotation"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Options</span>
            </button>
          )}

          {/* Quick Preview for doc / spreadsheet */}
          {onViewPreview && (isDoc || isSpreadsheet) && item.status !== 'completed' && (
            <button
              onClick={() => onViewPreview(item.file)}
              type="button"
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
              title="Quick Preview"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview</span>
            </button>
          )}

          {/* OCR language picker if target is TXT/DOCX from Image */}
          {isImage && (item.targetFormat === 'txt' || item.targetFormat === 'docx') && (
            <div className="flex items-center gap-1">
              <label htmlFor={`ocr-lang-${item.id}`} className="sr-only">OCR Language</label>
              <select
                id={`ocr-lang-${item.id}`}
                value={item.options.ocrLanguage || 'eng'}
                onChange={(e) =>
                  onUpdateOptions(item.id, { ...item.options, ocrLanguage: e.target.value })
                }
                className="px-2 py-1 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
              >
                {SUPPORTED_OCR_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Convert Single Button */}
          {item.status === 'idle' && (
            <button
              onClick={() => onConvertSingle(item.id)}
              type="button"
              className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-brand-600 hover:bg-brand-500 text-white shadow-sm transition-colors active:scale-95"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Convert</span>
            </button>
          )}

          {/* Download Button when completed */}
          {item.status === 'completed' && item.result?.downloadUrl && (
            <div className="flex items-center gap-1.5">
              <a
                href={item.result.downloadUrl}
                download={item.result.filename}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition-colors active:scale-95"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download {item.result.targetFormat.toUpperCase()}</span>
              </a>

              {/* View Text button if text was extracted */}
              {item.result.extractedText && onViewText && (
                <button
                  onClick={() => onViewText(item.result!.extractedText!, item.file.name)}
                  type="button"
                  className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-brand-50 dark:bg-brand-950/60 border border-brand-200 dark:border-brand-800 text-brand-700 dark:text-brand-300 hover:bg-brand-100 transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>View Text</span>
                </button>
              )}
            </div>
          )}

          {/* Retry Button on Error */}
          {item.status === 'error' && (
            <button
              onClick={() => onConvertSingle(item.id)}
              type="button"
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-200 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          )}

          {/* Remove / Cancel button */}
          <button
            onClick={() => onRemove(item.id)}
            type="button"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Remove File"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Progress Bar (during converting or uploading) */}
      {(item.status === 'converting' || item.status === 'uploading') && (
        <div className="mt-3 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
            <span>
              {item.status === 'uploading' ? 'Uploading file...' : 'Converting to ' + item.targetFormat.toUpperCase() + '...'}
            </span>
            <span>{item.progress}%</span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-brand-600 h-1.5 rounded-full transition-all duration-300"
              style={{ width: `${item.progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Error Banner */}
      {item.status === 'error' && item.error && (
        <div className="mt-2.5 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">Conversion Error</p>
            <p className="text-[11px] mt-0.5">{item.error}</p>
          </div>
        </div>
      )}

      {/* Modals */}
      {isImage && (
        <ImageEditorModal
          file={item.file}
          isOpen={showImageModal}
          onClose={() => setShowImageModal(false)}
          options={item.options}
          onOptionsChange={(opts) => onUpdateOptions(item.id, opts)}
        />
      )}

      {isArchive && (
        <ArchiveViewerModal
          file={item.file}
          isOpen={showArchiveModal}
          onClose={() => setShowArchiveModal(false)}
        />
      )}
    </div>
  );
}
