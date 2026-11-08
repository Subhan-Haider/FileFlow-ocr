'use client';

import React, { useRef, useState } from 'react';
import { UploadCloud, AlertCircle } from 'lucide-react';
import { normalizeExtension } from '@/lib/format-matrix';

interface FileUploaderProps {
  onFilesSelected: (files: File[]) => void;
  maxSizeBytes?: number; // default 50MB
  compact?: boolean;
}

export function FileUploader({
  onFilesSelected,
  maxSizeBytes = 100 * 1024 * 1024, // 100MB
  compact = false,
}: FileUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    setErrorMessage(null);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processSelectedFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processSelectedFiles(Array.from(e.target.files));
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const processSelectedFiles = (incomingFiles: File[]) => {
    const validFiles: File[] = [];
    const errors: string[] = [];

    for (const file of incomingFiles) {
      if (file.size > maxSizeBytes) {
        errors.push(`${file.name} exceeds ${(maxSizeBytes / (1024 * 1024)).toFixed(0)}MB limit.`);
        continue;
      }
      if (file.size === 0) {
        errors.push(`${file.name} is empty.`);
        continue;
      }

      validFiles.push(file);
    }

    if (errors.length > 0) {
      setErrorMessage(errors.join(' '));
    } else {
      setErrorMessage(null);
    }

    if (validFiles.length > 0) {
      onFilesSelected(validFiles);
    }
  };

  return (
    <div className="w-full">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={(e) => {
          if (e.target !== fileInputRef.current) {
            fileInputRef.current?.click();
          }
        }}
        className={`relative border-2 border-dashed rounded-cardLg cursor-pointer transition-all duration-150 text-center select-none ${
          compact ? 'p-6' : 'p-8 sm:p-12'
        } ${
          isDragging
            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 ring-4 ring-brand-500/15 scale-[1.005]'
            : 'border-brand-500/35 dark:border-brand-500/40 bg-brand-50/50 dark:bg-brand-950/20 hover:border-brand-500 hover:bg-brand-50 dark:hover:bg-brand-950/40 shadow-soft'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleFileChange}
          onClick={(e) => e.stopPropagation()}
          className="hidden"
          aria-label="Upload files"
        />

        <div className="flex flex-col items-center justify-center pointer-events-none">
          {/* Animated/Glowing Icon Container */}
          <div className="relative mb-4">
            <div className="w-14 h-14 rounded-2xl bg-white dark:bg-surface-darkCard shadow-card border border-brand-200 dark:border-brand-800/60 flex items-center justify-center text-brand-500 transition-transform duration-200 group-hover:scale-105">
              <UploadCloud className="w-7 h-7 stroke-[2]" />
            </div>
            <div className="absolute -inset-1 rounded-2xl bg-brand-500/10 blur-sm -z-10" />
          </div>

          <h3 className="text-base sm:text-xl font-bold tracking-tight text-surface-text dark:text-surface-darkText">
            Drop your files here to start converting
          </h3>

          <p className="text-xs sm:text-sm text-surface-secondary dark:text-surface-darkSecondary mt-1.5 max-w-sm">
            Drag & drop files or choose from your computer
          </p>

          <button
            type="button"
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-btn text-xs font-semibold text-white bg-brand-500 hover:bg-brand-600 active:scale-[0.98] shadow-card transition-all pointer-events-auto"
            onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
          >
            <span>Browse Files</span>
            <span className="opacity-75 text-[10px] bg-white/20 px-1.5 py-0.5 rounded">Max 100MB</span>
          </button>

          {/* Quick Format Pills */}
          {!compact && <div className="mt-6 flex flex-wrap items-center justify-center gap-1.5 max-w-md">
            {['PDF', 'Word (DOCX)', 'Excel (XLSX)', 'CSV', 'Images & OCR', 'ZIP / 7Z', 'JSON', 'Markdown'].map((fmt) => (
              <span
                key={fmt}
                className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-white/80 dark:bg-surface-darkCard/80 border border-surface-border dark:border-surface-darkBorder text-surface-secondary dark:text-surface-darkSecondary shadow-xs"
              >
                {fmt}
              </span>
            ))}
          </div>}

          {!compact && <p className="mt-3 text-[11px] text-surface-secondary/80 dark:text-surface-darkSecondary/80">
            🔒 Private & sandboxed • 100% free • No registration required
          </p>}
        </div>
      </div>

      {errorMessage && (
        <div className="mt-3 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-btn flex items-center gap-2 text-xs text-red-700 dark:text-red-300 animate-fade-in">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
          <span>{errorMessage}</span>
        </div>
      )}
    </div>
  );
}
