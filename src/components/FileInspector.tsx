'use client';

import React, { useState } from 'react';
import {
  FileText,
  Search,
  AlertTriangle,
  CheckCircle2,
  HardDrive,
  Cpu,
  Layers,
  Image as ImageIcon,
  Clock,
  Code,
  ShieldCheck,
  FileType,
} from 'lucide-react';
import { InspectedMetadata, inspectFileLocally, formatBytes } from '@/lib/local-processor';

interface FileInspectorProps {
  initialFile?: File;
  onClear?: () => void;
}

export const FileInspector: React.FC<FileInspectorProps> = ({ initialFile, onClear }) => {
  const [file, setFile] = useState<File | null>(initialFile || null);
  const [loading, setLoading] = useState<boolean>(false);
  const [metadata, setMetadata] = useState<InspectedMetadata | null>(null);

  React.useEffect(() => {
    if (initialFile) {
      handleInspect(initialFile);
    }
  }, [initialFile]);

  const handleInspect = async (f: File) => {
    setFile(f);
    setLoading(true);
    try {
      const meta = await inspectFileLocally(f);
      setMetadata(meta);
    } catch (err) {
      console.error('Inspection failed:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleInspect(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="w-full space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-surface-border dark:border-surface-darkBorder">
        <div>
          <h2 className="text-xl font-semibold text-surface-text dark:text-surface-darkText flex items-center gap-2">
            <Search className="w-5 h-5 text-brand-500" />
            File Inspector & Technical Analysis
          </h2>
          <p className="text-sm text-surface-secondary dark:text-surface-darkSecondary mt-0.5">
            Analyzes raw magic byte signatures, true MIME formats, and detects tampered extensions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60">
            <ShieldCheck className="w-3.5 h-3.5" />
            100% Local In-Browser Analysis
          </span>
          {file && (
            <button
              onClick={() => {
                setFile(null);
                setMetadata(null);
                if (onClear) onClear();
              }}
              className="text-xs font-medium text-surface-secondary hover:text-surface-text dark:hover:text-surface-darkText px-2.5 py-1 rounded border border-surface-border dark:border-surface-darkBorder"
            >
              Inspect Another
            </button>
          )}
        </div>
      </div>

      {!file && (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className="border-2 border-dashed border-brand-500/30 rounded-card p-10 text-center bg-brand-50/40 dark:bg-brand-950/20 hover:border-brand-500/60 transition-colors cursor-pointer"
          onClick={() => {
            const input = document.createElement('input');
            input.type = 'file';
            input.onchange = (e: any) => {
              if (e.target.files?.[0]) handleInspect(e.target.files[0]);
            };
            input.click();
          }}
        >
          <Search className="w-10 h-10 text-brand-500 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-surface-text dark:text-surface-darkText">
            Drop any file here to inspect technical metadata
          </h3>
          <p className="text-xs text-surface-secondary dark:text-surface-darkSecondary mt-1">
            Supports PDFs, Office documents, Images, Archives, Text files, and Binaries up to 100MB.
          </p>
          <button className="mt-4 px-4 py-2 bg-brand-500 text-white rounded-btn text-xs font-medium hover:bg-brand-600 transition shadow-sm">
            Choose File to Inspect
          </button>
        </div>
      )}

      {loading && (
        <div className="p-8 text-center bg-white dark:bg-surface-darkCard rounded-card border border-surface-border dark:border-surface-darkBorder">
          <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-medium text-surface-text dark:text-surface-darkText">
            Analyzing byte headers and metadata...
          </p>
        </div>
      )}

      {metadata && !loading && (
        <div className="space-y-6">
          {/* Integrity Warning if mismatched */}
          {metadata.warning && (
            <div className="p-4 rounded-card bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-surface-warning dark:text-surface-darkWarning shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-semibold text-surface-warning dark:text-surface-darkWarning">
                  File Discrepancy Detected
                </h4>
                <p className="text-xs text-surface-secondary dark:text-surface-darkSecondary mt-0.5">
                  {metadata.warning}
                </p>
              </div>
            </div>
          )}

          {/* Quick Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-card bg-white dark:bg-surface-darkCard border border-surface-border dark:border-surface-darkBorder">
              <span className="text-xs text-surface-secondary dark:text-surface-darkSecondary font-medium flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5 text-brand-500" />
                File Size
              </span>
              <p className="text-lg font-bold text-surface-text dark:text-surface-darkText mt-1">
                {metadata.fileSizeFormatted}
              </p>
              <span className="text-[11px] text-surface-secondary dark:text-surface-darkSecondary font-mono">
                {metadata.fileSizeBytes.toLocaleString()} bytes
              </span>
            </div>

            <div className="p-4 rounded-card bg-white dark:bg-surface-darkCard border border-surface-border dark:border-surface-darkBorder">
              <span className="text-xs text-surface-secondary dark:text-surface-darkSecondary font-medium flex items-center gap-1.5">
                <FileType className="w-3.5 h-3.5 text-brand-500" />
                Detected Format
              </span>
              <p className="text-base font-bold text-surface-text dark:text-surface-darkText mt-1 truncate">
                {metadata.detectedFormat}
              </p>
              <span className="text-[11px] text-surface-secondary dark:text-surface-darkSecondary font-mono">
                .{metadata.extension || 'none'}
              </span>
            </div>

            <div className="p-4 rounded-card bg-white dark:bg-surface-darkCard border border-surface-border dark:border-surface-darkBorder">
              <span className="text-xs text-surface-secondary dark:text-surface-darkSecondary font-medium flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-brand-500" />
                Signature Match
              </span>
              <p className="text-base font-bold mt-1">
                {metadata.extensionMatchesContent ? (
                  <span className="text-emerald-600 dark:text-emerald-400">Consistent</span>
                ) : (
                  <span className="text-amber-600 dark:text-amber-400">Mismatch</span>
                )}
              </p>
              <span className="text-[11px] text-surface-secondary dark:text-surface-darkSecondary">
                Magic byte check
              </span>
            </div>

            <div className="p-4 rounded-card bg-white dark:bg-surface-darkCard border border-surface-border dark:border-surface-darkBorder">
              <span className="text-xs text-surface-secondary dark:text-surface-darkSecondary font-medium flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-brand-500" />
                Processing
              </span>
              <p className="text-base font-bold text-surface-text dark:text-surface-darkText mt-1 capitalize">
                {metadata.processingMethod}
              </p>
              <span className="text-[11px] text-surface-secondary dark:text-surface-darkSecondary">
                {metadata.processingMethod === 'local' ? 'Client browser' : 'Server worker'}
              </span>
            </div>
          </div>

          {/* Details Table */}
          <div className="bg-white dark:bg-surface-darkCard rounded-card border border-surface-border dark:border-surface-darkBorder overflow-hidden">
            <div className="px-5 py-3 border-b border-surface-border dark:border-surface-darkBorder bg-surface-subtle/40 dark:bg-surface-darkSubtle/30 font-medium text-xs text-surface-secondary dark:text-surface-darkSecondary uppercase tracking-wider">
              Technical File Properties
            </div>
            <div className="divide-y divide-surface-border dark:divide-surface-darkBorder text-sm">
              <div className="px-5 py-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <span className="text-surface-secondary dark:text-surface-darkSecondary font-medium">Filename</span>
                <span className="sm:col-span-2 font-mono text-xs text-surface-text dark:text-surface-darkText break-all">
                  {metadata.filename}
                </span>
              </div>
              <div className="px-5 py-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <span className="text-surface-secondary dark:text-surface-darkSecondary font-medium">Browser MIME Type</span>
                <span className="sm:col-span-2 font-mono text-xs text-surface-text dark:text-surface-darkText">
                  {metadata.browserMime}
                </span>
              </div>
              <div className="px-5 py-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <span className="text-surface-secondary dark:text-surface-darkSecondary font-medium">Magic Byte Header</span>
                <span className="sm:col-span-2 font-mono text-xs text-brand-600 dark:text-brand-400 bg-brand-50/50 dark:bg-brand-950/30 px-2 py-0.5 rounded w-fit">
                  {metadata.magicSignatureHex}
                </span>
              </div>
              <div className="px-5 py-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <span className="text-surface-secondary dark:text-surface-darkSecondary font-medium">Last Modified</span>
                <span className="sm:col-span-2 text-xs text-surface-text dark:text-surface-darkText flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-surface-secondary" />
                  {file ? new Date(file.lastModified).toLocaleString() : 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* Conditional Image Details */}
          {metadata.imageDimensions && (
            <div className="p-5 rounded-card bg-white dark:bg-surface-darkCard border border-surface-border dark:border-surface-darkBorder space-y-3">
              <h4 className="text-sm font-semibold text-surface-text dark:text-surface-darkText flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-brand-500" />
                Image Dimensions & Canvas Metrics
              </h4>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="p-3 bg-surface-bg dark:bg-surface-darkBg rounded-lg">
                  <span className="text-xs text-surface-secondary dark:text-surface-darkSecondary">Width</span>
                  <p className="text-base font-bold text-surface-text dark:text-surface-darkText mt-0.5">
                    {metadata.imageDimensions.width}px
                  </p>
                </div>
                <div className="p-3 bg-surface-bg dark:bg-surface-darkBg rounded-lg">
                  <span className="text-xs text-surface-secondary dark:text-surface-darkSecondary">Height</span>
                  <p className="text-base font-bold text-surface-text dark:text-surface-darkText mt-0.5">
                    {metadata.imageDimensions.height}px
                  </p>
                </div>
                <div className="p-3 bg-surface-bg dark:bg-surface-darkBg rounded-lg">
                  <span className="text-xs text-surface-secondary dark:text-surface-darkSecondary">Aspect Ratio</span>
                  <p className="text-base font-bold text-surface-text dark:text-surface-darkText mt-0.5">
                    {metadata.imageDimensions.aspectRatio}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Conditional Text Metrics */}
          {metadata.textStats && (
            <div className="p-5 rounded-card bg-white dark:bg-surface-darkCard border border-surface-border dark:border-surface-darkBorder space-y-3">
              <h4 className="text-sm font-semibold text-surface-text dark:text-surface-darkText flex items-center gap-2">
                <FileText className="w-4 h-4 text-brand-500" />
                Document Content Metrics
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-3 bg-surface-bg dark:bg-surface-darkBg rounded-lg">
                  <span className="text-xs text-surface-secondary dark:text-surface-darkSecondary">Words</span>
                  <p className="text-base font-bold text-surface-text dark:text-surface-darkText mt-0.5">
                    {metadata.textStats.words.toLocaleString()}
                  </p>
                </div>
                <div className="p-3 bg-surface-bg dark:bg-surface-darkBg rounded-lg">
                  <span className="text-xs text-surface-secondary dark:text-surface-darkSecondary">Characters</span>
                  <p className="text-base font-bold text-surface-text dark:text-surface-darkText mt-0.5">
                    {metadata.textStats.characters.toLocaleString()}
                  </p>
                </div>
                <div className="p-3 bg-surface-bg dark:bg-surface-darkBg rounded-lg">
                  <span className="text-xs text-surface-secondary dark:text-surface-darkSecondary">Lines</span>
                  <p className="text-base font-bold text-surface-text dark:text-surface-darkText mt-0.5">
                    {metadata.textStats.lines.toLocaleString()}
                  </p>
                </div>
                <div className="p-3 bg-surface-bg dark:bg-surface-darkBg rounded-lg">
                  <span className="text-xs text-surface-secondary dark:text-surface-darkSecondary">Paragraphs</span>
                  <p className="text-base font-bold text-surface-text dark:text-surface-darkText mt-0.5">
                    {metadata.textStats.paragraphs.toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Conditional Archive Stats */}
          {metadata.archiveStats && (
            <div className="p-5 rounded-card bg-white dark:bg-surface-darkCard border border-surface-border dark:border-surface-darkBorder space-y-3">
              <h4 className="text-sm font-semibold text-surface-text dark:text-surface-darkText flex items-center gap-2">
                <Layers className="w-4 h-4 text-brand-500" />
                Archive Container Metrics
              </h4>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 bg-surface-bg dark:bg-surface-darkBg rounded-lg">
                  <span className="text-xs text-surface-secondary dark:text-surface-darkSecondary">Files</span>
                  <p className="text-base font-bold text-surface-text dark:text-surface-darkText mt-0.5">
                    {metadata.archiveStats.fileCount}
                  </p>
                </div>
                <div className="p-3 bg-surface-bg dark:bg-surface-darkBg rounded-lg">
                  <span className="text-xs text-surface-secondary dark:text-surface-darkSecondary">Folders</span>
                  <p className="text-base font-bold text-surface-text dark:text-surface-darkText mt-0.5">
                    {metadata.archiveStats.folderCount}
                  </p>
                </div>
                <div className="p-3 bg-surface-bg dark:bg-surface-darkBg rounded-lg">
                  <span className="text-xs text-surface-secondary dark:text-surface-darkSecondary">Uncompressed</span>
                  <p className="text-base font-bold text-surface-text dark:text-surface-darkText mt-0.5">
                    {formatBytes(metadata.archiveStats.uncompressedBytes)}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
