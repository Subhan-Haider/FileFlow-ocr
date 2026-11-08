'use client';

import React, { useState } from 'react';
import { Search, X, ChevronLeft, ChevronRight, FileSpreadsheet } from 'lucide-react';
import { SpreadsheetPreview } from '@/lib/types';

interface DataPreviewModalProps {
  preview: SpreadsheetPreview;
  filename: string;
  isOpen: boolean;
  onClose: () => void;
}

export function DataPreviewModal({
  preview,
  filename,
  isOpen,
  onClose,
}: DataPreviewModalProps) {
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 15;

  if (!isOpen) return null;

  const filteredRows = preview.rows.filter((row) =>
    row.some((cell) =>
      String(cell || '')
        .toLowerCase()
        .includes(search.toLowerCase())
    )
  );

  const totalPages = Math.ceil(filteredRows.length / rowsPerPage) || 1;
  const paginatedRows = filteredRows.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-4xl max-h-[85vh] flex flex-col bg-white dark:bg-[#131D19] border border-[#E4EBE6] dark:border-[#1E2D27] rounded-cardLg shadow-elevated overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 bg-[#F7F9F7] dark:bg-[#0E1613] border-b border-[#E4EBE6] dark:border-[#1E2D27]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-btn bg-[#EFF8F2] dark:bg-[#12241C] text-[#16865B] border border-[#B6E0C4]/60 dark:border-[#1F3129]">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#172B25] dark:text-[#F0F5F2] flex items-center gap-2">
                <span>Spreadsheet Preview:</span>
                <span className="font-mono text-xs text-[#16865B] truncate max-w-xs">
                  {filename}
                </span>
              </h2>
              <p className="text-[11px] text-[#6B7C73] dark:text-[#85998F]">
                Sheet: <strong className="text-[#172B25] dark:text-[#F0F5F2]">{preview.activeSheet || 'Data'}</strong> • Showing {filteredRows.length} rows ({preview.headers.length} columns)
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-btn text-[#6B7C73] hover:text-[#172B25] dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Toolbar */}
        <div className="flex items-center justify-between gap-3 p-3 bg-white dark:bg-[#131D19] border-b border-[#E4EBE6] dark:border-[#1E2D27]">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-[#F7F9F7] dark:bg-[#0E1613] border border-[#E4EBE6] dark:border-[#1E2D27] rounded-btn text-xs w-64">
            <Search className="w-3.5 h-3.5 text-[#6B7C73]" />
            <input
              type="text"
              placeholder="Filter table rows..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-transparent text-[#172B25] dark:text-[#F0F5F2] focus:outline-none w-full text-xs"
            />
          </div>

          {/* Pagination */}
          <div className="flex items-center gap-2 text-xs text-[#6B7C73] dark:text-[#85998F]">
            <span>
              Page {currentPage} of {totalPages}
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="p-1 rounded-btn bg-[#F7F9F7] dark:bg-[#0E1613] border border-[#E4EBE6] dark:border-[#1E2D27] disabled:opacity-40"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
                className="p-1 rounded-btn bg-[#F7F9F7] dark:bg-[#0E1613] border border-[#E4EBE6] dark:border-[#1E2D27] disabled:opacity-40"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Table content */}
        <div className="flex-1 overflow-auto p-4">
          <div className="border border-[#E4EBE6] dark:border-[#1E2D27] rounded-btn overflow-hidden shadow-soft">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-[#F7F9F7] dark:bg-[#0E1613] sticky top-0 text-[#172B25] dark:text-[#F0F5F2] font-semibold border-b border-[#E4EBE6] dark:border-[#1E2D27]">
                <tr>
                  <th className="p-2 w-10 text-center text-[#6B7C73]/60">#</th>
                  {preview.headers.map((h, i) => (
                    <th key={i} className="p-2 font-medium border-l border-[#E4EBE6] dark:border-[#1E2D27]">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4EBE6] dark:divide-[#1E2D27] font-mono text-[11px]">
                {paginatedRows.length === 0 ? (
                  <tr>
                    <td colSpan={preview.headers.length + 1} className="p-8 text-center text-[#6B7C73]">
                      No matching records found
                    </td>
                  </tr>
                ) : (
                  paginatedRows.map((row, rowIdx) => (
                    <tr
                      key={rowIdx}
                      className="hover:bg-[#EFF8F2]/50 dark:hover:bg-[#12241C]/50 transition-colors"
                    >
                      <td className="p-2 text-center text-[#6B7C73]/60 font-sans text-xs">
                        {(currentPage - 1) * rowsPerPage + rowIdx + 1}
                      </td>
                      {preview.headers.map((_, colIdx) => (
                        <td
                          key={colIdx}
                          className="p-2 text-[#172B25] dark:text-[#F0F5F2] border-l border-[#E4EBE6]/60 dark:border-[#1E2D27]/60 truncate max-w-xs"
                        >
                          {String(row[colIdx] ?? '')}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 bg-[#F7F9F7] dark:bg-[#0E1613] border-t border-[#E4EBE6] dark:border-[#1E2D27] flex items-center justify-between text-xs text-[#6B7C73]">
          <span>Displaying first 50 rows of worksheet data</span>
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
