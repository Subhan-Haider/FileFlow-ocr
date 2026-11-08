'use client';

import React, { useState } from 'react';
import {
  Archive,
  Folder,
  FolderOpen,
  FileText,
  Search,
  Download,
  CheckSquare,
  Square,
  Eye,
  ShieldCheck,
  AlertTriangle,
  ChevronRight,
  ChevronDown,
  File,
  Layers,
  X,
} from 'lucide-react';
import {
  LocalZipEntry,
  readLocalZipEntries,
  readZipFileText,
  createZipFromSelected,
  formatBytes,
} from '@/lib/local-processor';

interface ArchiveExplorerProps {
  initialFile?: File;
  onClear?: () => void;
  onExtractTextToEditor?: (text: string, filename: string) => void;
}

export const ArchiveExplorer: React.FC<ArchiveExplorerProps> = ({
  initialFile,
  onClear,
  onExtractTextToEditor,
}) => {
  const [file, setFile] = useState<File | null>(initialFile || null);
  const [loading, setLoading] = useState(false);
  const [entries, setEntries] = useState<LocalZipEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPaths, setSelectedPaths] = useState<Set<string>>(new Set());
  const [previewText, setPreviewText] = useState<{ name: string; content: string } | null>(null);
  const [isLocal, setIsLocal] = useState(true);
  const [stats, setStats] = useState<{
    fileCount: number;
    folderCount: number;
    uncompressedBytes: number;
  }>({ fileCount: 0, folderCount: 0, uncompressedBytes: 0 });

  React.useEffect(() => {
    if (initialFile) {
      handleLoadArchive(initialFile);
    }
  }, [initialFile]);

  const handleLoadArchive = async (archiveFile: File) => {
    setFile(archiveFile);
    setLoading(true);
    setPreviewText(null);
    setSelectedPaths(new Set());

    const ext = archiveFile.name.split('.').pop()?.toLowerCase();

    if (ext === 'zip') {
      setIsLocal(true);
      try {
        const zipEntries = await readLocalZipEntries(archiveFile);
        setEntries(zipEntries);

        let files = 0;
        let folders = 0;
        let totalBytes = 0;
        zipEntries.forEach((e) => {
          if (e.dir) folders++;
          else {
            files++;
            totalBytes += e.size;
          }
        });

        setStats({ fileCount: files, folderCount: folders, uncompressedBytes: totalBytes });
      } catch (err: any) {
        console.error('Failed to read ZIP archive:', err);
      } finally {
        setLoading(false);
      }
    } else {
      // 7z, tar, gz use server API
      setIsLocal(false);
      try {
        const formData = new FormData();
        formData.append('file', archiveFile);
        const res = await fetch('/api/archive/inspect', {
          method: 'POST',
          body: formData,
        });
        if (!res.ok) throw new Error('Failed to inspect archive on server');
        const data = await res.json();
        const mappedEntries: LocalZipEntry[] = (data.entries || []).map((e: any) => ({
          path: e.path,
          name: e.name,
          dir: e.dir,
          size: e.size,
          formattedSize: formatBytes(e.size),
          date: new Date(),
        }));
        setEntries(mappedEntries);
        setStats({
          fileCount: data.fileCount || 0,
          folderCount: data.folderCount || 0,
          uncompressedBytes: data.uncompressedSize || 0,
        });
      } catch (err) {
        console.error('Failed to inspect non-zip archive:', err);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleLoadArchive(e.dataTransfer.files[0]);
    }
  };

  // Toggle single selection
  const toggleSelect = (path: string) => {
    const updated = new Set(selectedPaths);
    if (updated.has(path)) updated.delete(path);
    else updated.add(path);
    setSelectedPaths(updated);
  };

  // Select all visible files
  const toggleSelectAll = () => {
    const visibleFiles = filteredEntries.filter((e) => !e.dir).map((e) => e.path);
    if (selectedPaths.size === visibleFiles.length && visibleFiles.length > 0) {
      setSelectedPaths(new Set());
    } else {
      setSelectedPaths(new Set(visibleFiles));
    }
  };

  // Preview readable file contents
  const handlePreview = async (entry: LocalZipEntry) => {
    if (!file) return;
    try {
      if (isLocal) {
        const text = await readZipFileText(file, entry.path);
        setPreviewText({ name: entry.name, content: text });
      } else {
        // Fetch single extracted file from server
        const res = await fetch('/api/archive/extract', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filename: file.name, targetFile: entry.path }),
        });
        if (!res.ok) throw new Error('Preview extraction failed');
        const text = await res.text();
        setPreviewText({ name: entry.name, content: text });
      }
    } catch (err) {
      alert('Could not preview this file format.');
    }
  };

  // Download selected files as a ZIP
  const handleDownloadSelectedZip = async () => {
    if (!file || selectedPaths.size === 0) return;
    try {
      if (isLocal) {
        const blob = await createZipFromSelected(file, Array.from(selectedPaths));
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `extracted-${file.name.replace(/\.[^/.]+$/, '')}.zip`;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        // Server extract
        const res = await fetch('/api/archive/extract', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            filename: file.name,
            selectedPaths: Array.from(selectedPaths),
          }),
        });
        if (!res.ok) throw new Error('Server extraction failed');
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `extracted-${file.name}.zip`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      alert('Failed to package selected files.');
    }
  };

  const filteredEntries = entries.filter((e) =>
    e.path.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="w-full space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-surface-border dark:border-surface-darkBorder">
        <div>
          <h2 className="text-xl font-semibold text-surface-text dark:text-surface-darkText flex items-center gap-2">
            <Archive className="w-5 h-5 text-brand-500" />
            ZIP & 7Z Archive Explorer
          </h2>
          <p className="text-sm text-surface-secondary dark:text-surface-darkSecondary mt-0.5">
            Safely inspect hierarchy, extract files, and preview document contents without unpacking locally.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {file && (
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${
                isLocal
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60'
                  : 'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-400 border border-sky-200 dark:border-sky-800/60'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {isLocal ? '100% Client-Side In-Browser' : 'Sandboxed Server Engine'}
            </span>
          )}
          {file && (
            <button
              onClick={() => {
                setFile(null);
                setEntries([]);
                setPreviewText(null);
                if (onClear) onClear();
              }}
              className="text-xs font-medium text-surface-secondary hover:text-surface-text dark:hover:text-surface-darkText px-2.5 py-1 rounded border border-surface-border dark:border-surface-darkBorder"
            >
              Close Archive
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
            input.accept = '.zip,.7z,.tar,.gz,.tgz';
            input.onchange = (e: any) => {
              if (e.target.files?.[0]) handleLoadArchive(e.target.files[0]);
            };
            input.click();
          }}
        >
          <Archive className="w-10 h-10 text-brand-500 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-surface-text dark:text-surface-darkText">
            Drop your ZIP or 7Z archive here to explore
          </h3>
          <p className="text-xs text-surface-secondary dark:text-surface-darkSecondary mt-1">
            ZIP archives are inspected 100% locally in your browser. 7Z, TAR, and GZ use isolated sandbox inspection.
          </p>
          <button className="mt-4 px-4 py-2 bg-brand-500 text-white rounded-btn text-xs font-medium hover:bg-brand-600 transition shadow-sm">
            Choose Archive File
          </button>
        </div>
      )}

      {loading && (
        <div className="p-8 text-center bg-white dark:bg-surface-darkCard rounded-card border border-surface-border dark:border-surface-darkBorder">
          <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-medium text-surface-text dark:text-surface-darkText">
            Safely parsing archive directory tree...
          </p>
        </div>
      )}

      {file && !loading && (
        <div className="space-y-4">
          {/* Archive Metadata Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-white dark:bg-surface-darkCard rounded-card border border-surface-border dark:border-surface-darkBorder">
              <span className="text-[11px] text-surface-secondary dark:text-surface-darkSecondary font-medium">
                Archive Name
              </span>
              <p className="text-sm font-bold text-surface-text dark:text-surface-darkText truncate mt-0.5">
                {file.name}
              </p>
            </div>
            <div className="p-3 bg-white dark:bg-surface-darkCard rounded-card border border-surface-border dark:border-surface-darkBorder">
              <span className="text-[11px] text-surface-secondary dark:text-surface-darkSecondary font-medium">
                Compressed Size
              </span>
              <p className="text-sm font-bold text-surface-text dark:text-surface-darkText mt-0.5">
                {formatBytes(file.size)}
              </p>
            </div>
            <div className="p-3 bg-white dark:bg-surface-darkCard rounded-card border border-surface-border dark:border-surface-darkBorder">
              <span className="text-[11px] text-surface-secondary dark:text-surface-darkSecondary font-medium">
                Total Files & Folders
              </span>
              <p className="text-sm font-bold text-surface-text dark:text-surface-darkText mt-0.5">
                {stats.fileCount} files, {stats.folderCount} folders
              </p>
            </div>
            <div className="p-3 bg-white dark:bg-surface-darkCard rounded-card border border-surface-border dark:border-surface-darkBorder">
              <span className="text-[11px] text-surface-secondary dark:text-surface-darkSecondary font-medium">
                Uncompressed Size
              </span>
              <p className="text-sm font-bold text-surface-text dark:text-surface-darkText mt-0.5">
                {formatBytes(stats.uncompressedBytes)}
              </p>
            </div>
          </div>

          {/* Action Toolbar & Search */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 bg-white dark:bg-surface-darkCard rounded-card border border-surface-border dark:border-surface-darkBorder">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-surface-secondary" />
              <input
                type="text"
                placeholder="Search archive files..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-btn bg-surface-bg dark:bg-surface-darkBg border border-surface-border dark:border-surface-darkBorder text-xs text-surface-text dark:text-surface-darkText focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={toggleSelectAll}
                className="px-3 py-1.5 rounded-btn border border-surface-border dark:border-surface-darkBorder text-xs font-medium text-surface-secondary hover:text-surface-text dark:hover:text-surface-darkText flex items-center gap-1.5"
              >
                {selectedPaths.size > 0 && selectedPaths.size === filteredEntries.filter((e) => !e.dir).length ? (
                  <CheckSquare className="w-3.5 h-3.5 text-brand-500" />
                ) : (
                  <Square className="w-3.5 h-3.5" />
                )}
                Select All
              </button>

              <button
                onClick={handleDownloadSelectedZip}
                disabled={selectedPaths.size === 0}
                className="px-3 py-1.5 bg-brand-500 disabled:opacity-50 text-white rounded-btn text-xs font-medium hover:bg-brand-600 transition flex items-center gap-1.5 shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                Download Selected as ZIP ({selectedPaths.size})
              </button>
            </div>
          </div>

          {/* Archive File Tree / List */}
          <div className="bg-white dark:bg-surface-darkCard rounded-card border border-surface-border dark:border-surface-darkBorder overflow-hidden">
            <div className="max-h-[380px] overflow-y-auto divide-y divide-surface-border dark:divide-surface-darkBorder">
              {filteredEntries.length === 0 ? (
                <div className="p-8 text-center text-xs text-surface-secondary">
                  No files matching your search query.
                </div>
              ) : (
                filteredEntries.map((entry) => {
                  const isSelected = selectedPaths.has(entry.path);
                  const isPreviewable =
                    !entry.dir &&
                    /\.(txt|md|csv|tsv|json|html|htm|xml|log|py|js|ts|css|svg)$/i.test(entry.name);

                  return (
                    <div
                      key={entry.path}
                      className="px-4 py-2.5 flex items-center justify-between hover:bg-surface-subtle/40 dark:hover:bg-surface-darkSubtle/20 transition text-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        {!entry.dir ? (
                          <button
                            onClick={() => toggleSelect(entry.path)}
                            className="text-surface-secondary hover:text-brand-500"
                          >
                            {isSelected ? (
                              <CheckSquare className="w-4 h-4 text-brand-500" />
                            ) : (
                              <Square className="w-4 h-4" />
                            )}
                          </button>
                        ) : (
                          <div className="w-4" />
                        )}

                        {entry.dir ? (
                          <Folder className="w-4 h-4 text-amber-500 shrink-0" />
                        ) : (
                          <FileText className="w-4 h-4 text-brand-500 shrink-0" />
                        )}

                        <span className="font-mono text-surface-text dark:text-surface-darkText truncate">
                          {entry.path}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 shrink-0 ml-4">
                        <span className="text-[11px] text-surface-secondary dark:text-surface-darkSecondary font-mono">
                          {entry.dir ? 'directory' : entry.formattedSize}
                        </span>

                        {isPreviewable && (
                          <button
                            onClick={() => handlePreview(entry)}
                            className="px-2 py-1 bg-surface-bg dark:bg-surface-darkBg border border-surface-border dark:border-surface-darkBorder rounded text-[11px] font-medium text-brand-600 dark:text-brand-400 hover:bg-surface-subtle flex items-center gap-1"
                          >
                            <Eye className="w-3 h-3" />
                            Preview
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Quick In-Place Text Preview Modal / Section */}
          {previewText && (
            <div className="p-4 bg-white dark:bg-surface-darkCard rounded-card border border-brand-500/40 space-y-3 animation-fade-in shadow-soft">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-surface-text dark:text-surface-darkText flex items-center gap-1.5 font-mono">
                  <FileText className="w-3.5 h-3.5 text-brand-500" />
                  Preview: {previewText.name}
                </span>
                <div className="flex items-center gap-2">
                  {onExtractTextToEditor && (
                    <button
                      onClick={() => onExtractTextToEditor(previewText.content, previewText.name)}
                      className="px-2.5 py-1 bg-brand-500 text-white rounded text-xs font-medium hover:bg-brand-600"
                    >
                      Open in Text Editor
                    </button>
                  )}
                  <button
                    onClick={() => setPreviewText(null)}
                    className="p-1 text-surface-secondary hover:text-surface-text"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <textarea
                readOnly
                value={previewText.content}
                rows={8}
                className="w-full p-3 font-mono text-xs bg-surface-bg dark:bg-surface-darkBg border border-surface-border dark:border-surface-darkBorder rounded text-surface-text dark:text-surface-darkText focus:outline-none resize-y"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

