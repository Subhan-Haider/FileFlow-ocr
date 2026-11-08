'use client';

import React, { useState, useEffect } from 'react';
import {
  Archive,
  File,
  Folder,
  Download,
  Search,
  X,
  FileText,
  AlertTriangle,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import { ArchiveEntry, ArchiveInspectionResult } from '@/lib/types';

interface ArchiveViewerModalProps {
  file: File;
  isOpen: boolean;
  onClose: () => void;
  onExtractedText?: (text: string) => void;
}

export function ArchiveViewerModal({
  file,
  isOpen,
  onClose,
  onExtractedText,
}: ArchiveViewerModalProps) {
  const [loading, setLoading] = useState(true);
  const [extracting, setExtracting] = useState<string | null>(null);
  const [inspection, setInspection] = useState<ArchiveInspectionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    inspectArchiveContents();
  }, [isOpen, file]);

  const inspectArchiveContents = async () => {
    setLoading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/archive/inspect', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to inspect archive');
      }

      setInspection(data);
    } catch (err: any) {
      setError(err.message || 'Error parsing archive');
    } finally {
      setLoading(false);
    }
  };

  const handleExtractSingle = async (entry: ArchiveEntry) => {
    setExtracting(entry.path);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('entryPath', entry.path);

      const res = await fetch('/api/archive/extract', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Extraction failed');
      }

      window.location.href = data.downloadUrl;
    } catch (err: any) {
      alert(`Extraction failed: ${err.message}`);
    } finally {
      setExtracting(null);
    }
  };

  const handleExtractAllZip = async () => {
    setExtracting('ALL_ZIP');
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('extractAll', 'true');

      const res = await fetch('/api/archive/extract', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Batch extraction failed');
      }

      window.location.href = data.downloadUrl;
    } catch (err: any) {
      alert(`Extraction failed: ${err.message}`);
    } finally {
      setExtracting(null);
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  if (!isOpen) return null;

  const filteredEntries = (inspection?.entries || []).filter((e) =>
    e.path.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-3xl max-h-[85vh] flex flex-col bg-white dark:bg-[#131D19] border border-[#E4EBE6] dark:border-[#1E2D27] rounded-cardLg shadow-elevated overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 bg-[#F7F9F7] dark:bg-[#0E1613] border-b border-[#E4EBE6] dark:border-[#1E2D27]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-btn bg-[#EFF8F2] dark:bg-[#12241C] text-[#16865B] border border-[#B6E0C4]/60 dark:border-[#1F3129]">
              <Archive className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#172B25] dark:text-[#F0F5F2] flex items-center gap-2">
                <span>Archive Viewer:</span>
                <span className="font-mono text-xs text-[#16865B] truncate max-w-xs">
                  {file.name}
                </span>
              </h2>
              {inspection && (
                <p className="text-[11px] text-[#6B7C73] dark:text-[#85998F]">
                  {inspection.totalFiles} files • Total unpacked: {formatBytes(inspection.totalSize)} • Compressed: {formatBytes(inspection.compressedSize)}
                </p>
              )}
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-btn text-[#6B7C73] hover:text-[#172B25] dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-white dark:bg-[#131D19] border-b border-[#E4EBE6] dark:border-[#1E2D27]">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-[#F7F9F7] dark:bg-[#0E1613] border border-[#E4EBE6] dark:border-[#1E2D27] rounded-btn text-xs w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-[#6B7C73]" />
            <input
              type="text"
              placeholder="Filter files in archive..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-transparent text-[#172B25] dark:text-[#F0F5F2] focus:outline-none w-full text-xs"
            />
          </div>

          <button
            onClick={handleExtractAllZip}
            disabled={loading || extracting !== null}
            type="button"
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-btn bg-[#16865B] hover:bg-[#106B47] text-white shadow-soft disabled:opacity-50 transition-all"
          >
            {extracting === 'ALL_ZIP' ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Repacking...</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                <span>Download All as ZIP</span>
              </>
            )}
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-1.5">
          {loading && (
            <div className="py-12 flex flex-col items-center justify-center space-y-2 text-[#6B7C73] text-xs">
              <Loader2 className="w-6 h-6 text-[#16865B] animate-spin" />
              <p>Inspecting archive entries safely...</p>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-btn bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!loading && !error && filteredEntries.length === 0 && (
            <div className="py-10 text-center text-[#6B7C73] text-xs">
              No matching files found inside this archive.
            </div>
          )}

          {!loading && !error && filteredEntries.length > 0 && (
            <div className="divide-y divide-[#E4EBE6] dark:divide-[#1E2D27] border border-[#E4EBE6] dark:border-[#1E2D27] rounded-btn overflow-hidden">
              {filteredEntries.map((entry, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2.5 hover:bg-[#EFF8F2]/50 dark:hover:bg-[#12241C]/50 transition-colors text-xs"
                >
                  <div className="flex items-center gap-2.5 truncate max-w-md">
                    {entry.isDirectory ? (
                      <Folder className="w-4 h-4 text-amber-500 shrink-0" />
                    ) : entry.isTextExtractable ? (
                      <FileText className="w-4 h-4 text-[#16865B] shrink-0" />
                    ) : (
                      <File className="w-4 h-4 text-[#6B7C73] shrink-0" />
                    )}

                    <span className="font-mono text-[#172B25] dark:text-[#F0F5F2] truncate text-xs">
                      {entry.path}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-[#6B7C73] text-[11px]">
                      {entry.isDirectory ? 'DIR' : formatBytes(entry.size)}
                    </span>

                    {!entry.isDirectory && (
                      <button
                        onClick={() => handleExtractSingle(entry)}
                        disabled={extracting !== null}
                        type="button"
                        className="flex items-center gap-1 px-2 py-0.5 rounded-btn bg-[#F7F9F7] dark:bg-[#0E1613] hover:bg-[#16865B] hover:text-white border border-[#E4EBE6] dark:border-[#1E2D27] text-[#172B25] dark:text-[#F0F5F2] transition-colors text-[11px] font-medium"
                      >
                        {extracting === entry.path ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Download className="w-3 h-3" />
                        )}
                        <span>Extract</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-[#F7F9F7] dark:bg-[#0E1613] border-t border-[#E4EBE6] dark:border-[#1E2D27] flex items-center justify-between text-[11px] text-[#6B7C73] dark:text-[#85998F]">
          <div className="flex items-center gap-1.5 text-[#16865B]">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Path-traversal and archive bomb protection active.</span>
          </div>

          <button
            onClick={onClose}
            className="px-3 py-1 rounded-btn bg-[#E4EBE6] dark:bg-[#1E2D27] text-[#172B25] dark:text-[#F0F5F2] font-semibold"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
