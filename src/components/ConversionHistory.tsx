'use client';

import React from 'react';
import { History, Download, Trash2, CheckCircle2, FileText, ArrowRight } from 'lucide-react';
import { ConversionResult } from '@/lib/types';

interface HistoryItem {
  id: string;
  originalName: string;
  outputName: string;
  format: string;
  size: number;
  downloadUrl: string;
  timestamp: string;
  extractedText?: string;
}

interface ConversionHistoryProps {
  history: HistoryItem[];
  onClearHistory: () => void;
  onViewText?: (text: string, filename: string) => void;
}

export function ConversionHistory({
  history,
  onClearHistory,
  onViewText,
}: ConversionHistoryProps) {
  if (history.length === 0) return null;

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-brand-600 dark:text-brand-400" />
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Current Session History ({history.length})
          </h3>
        </div>

        <button
          onClick={onClearHistory}
          type="button"
          className="flex items-center gap-1 text-xs text-slate-400 hover:text-rose-600 transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear History</span>
        </button>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-100 dark:border-slate-800 rounded-xl overflow-hidden">
        {history.map((item, idx) => (
          <div
            key={idx}
            className="flex items-center justify-between p-3 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
          >
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <div className="truncate">
                <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                  {item.outputName}
                </span>
                <span className="text-[11px] text-slate-400 ml-2">
                  ({formatSize(item.size)}) • {item.timestamp}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {item.extractedText && onViewText && (
                <button
                  onClick={() => onViewText(item.extractedText!, item.outputName)}
                  className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-950/60 dark:hover:text-brand-400 text-slate-700 dark:text-slate-300 text-[11px] font-medium"
                >
                  View Text
                </button>
              )}

              <a
                href={item.downloadUrl}
                download={item.outputName}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-50 dark:bg-brand-950/60 border border-brand-200 dark:border-brand-800 text-brand-700 dark:text-brand-300 hover:bg-brand-100 text-[11px] font-medium transition-colors"
              >
                <Download className="w-3 h-3" />
                <span>Download</span>
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

