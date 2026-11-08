'use client';

import React, { useState, useRef } from 'react';
import {
  Copy,
  Check,
  Download,
  Search,
  Replace,
  Maximize2,
  Minimize2,
  FileText,
  FileCode,
  FileCheck,
  Trash2,
} from 'lucide-react';
import { Document, Packer, Paragraph, TextRun } from 'docx';

interface ExtractedTextEditorProps {
  initialText: string;
  sourceFilename?: string;
  onDownloadTxt?: (text: string) => void;
  onClear?: () => void;
}

export function ExtractedTextEditor({
  initialText,
  sourceFilename = 'extracted_text',
  onDownloadTxt,
  onClear,
}: ExtractedTextEditorProps) {
  const [text, setText] = useState(initialText);
  const [copied, setCopied] = useState(false);
  const [showFindReplace, setShowFindReplace] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [matchCount, setMatchCount] = useState<number | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fontSize, setFontSize] = useState<number>(13);

  const editorRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLPreElement>(null);

  React.useEffect(() => {
    setText(initialText);
  }, [initialText]);

  React.useEffect(() => {
    if (!findQuery) {
      setMatchCount(null);
      return;
    }
    const escapedQuery = findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const matches = text.match(new RegExp(escapedQuery, 'gi'));
    setMatchCount(matches?.length ?? 0);
  }, [findQuery, text]);

  React.useEffect(() => {
    const syncFullscreenState = () => {
      setIsFullscreen(document.fullscreenElement === editorRef.current);
    };

    document.addEventListener('fullscreenchange', syncFullscreenState);
    return () => document.removeEventListener('fullscreenchange', syncFullscreenState);
  }, []);

  const charCount = text.length;
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const lineCount = text ? text.split('\n').length : 0;
  const highlightActive = showFindReplace && findQuery.length > 0;
  const highlightParts = highlightActive
    ? text.split(new RegExp(`(${findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'))
    : [];

  const handleSelectAll = () => {
    if (textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.select();
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const handleFindChange = (query: string) => {
    setFindQuery(query);
  };

  const handleReplaceOnce = () => {
    if (!findQuery) return;
    const regex = new RegExp(findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const newText = text.replace(regex, replaceQuery);
    setText(newText);
    handleFindChange(findQuery);
  };

  const handleReplaceAll = () => {
    if (!findQuery) return;
    const regex = new RegExp(findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    const newText = text.replace(regex, replaceQuery);
    setText(newText);
    handleFindChange(findQuery);
  };

  const handleDownloadTxt = () => {
    if (onDownloadTxt) {
      onDownloadTxt(text);
      return;
    }
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${sourceFilename.replace(/\.[^.]+$/, '')}_extracted.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportMarkdown = () => {
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${sourceFilename.replace(/\.[^.]+$/, '')}_extracted.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportDocx = async () => {
    try {
      const paragraphs = text.split(/\r?\n/).map(
        (line) =>
          new Paragraph({
            children: [new TextRun(line)],
          })
      );

      const doc = new Document({
        sections: [
          {
            properties: {},
            children: paragraphs,
          },
        ],
      });

      const blob = await Packer.toBlob(doc);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${sourceFilename.replace(/\.[^.]+$/, '')}_extracted.docx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to export DOCX:', err);
    }
  };

  const handleClear = () => {
    setText('');
    if (onClear) onClear();
  };

  const handleFullscreenToggle = async () => {
    const editor = editorRef.current;
    if (!editor) return;

    try {
      if (document.fullscreenElement === editor) {
        await document.exitFullscreen();
      } else {
        await editor.requestFullscreen();
      }
    } catch (error) {
      console.error('Could not toggle fullscreen editor:', error);
    }
  };

  return (
    <div
      ref={editorRef}
      className={`text-editor-card flex flex-col bg-white dark:bg-surface-darkCard border border-surface-border dark:border-surface-darkBorder rounded-card shadow-soft transition-all overflow-hidden ${isFullscreen ? 'text-editor-fullscreen' : 'w-full'}`}
    >
      {/* Action Toolbar */}
      <div className="text-editor-toolbar flex flex-wrap items-center justify-between gap-2 p-3 bg-surface-bg dark:bg-surface-darkBg border-b border-surface-border dark:border-surface-darkBorder">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-btn bg-white dark:bg-surface-darkCard border border-surface-border dark:border-surface-darkBorder text-xs font-semibold text-brand-500">
            <FileText className="w-3.5 h-3.5" />
            <span>Extracted Text</span>
          </div>

          <span className="text-editor-source" title={sourceFilename}>{sourceFilename}</span>
          <span className="text-[11px] text-surface-secondary dark:text-surface-darkSecondary hidden sm:inline">
            {wordCount.toLocaleString()} words • {charCount.toLocaleString()} chars • {lineCount} lines
          </span>
          <button
            onClick={handleFullscreenToggle}
            type="button"
            className="text-editor-fullscreen-toggle"
            aria-label={isFullscreen ? 'Exit fullscreen editor' : 'Open fullscreen editor'}
            title={isFullscreen ? 'Exit fullscreen' : 'Open fullscreen'}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>

        <div className="text-editor-actions flex flex-wrap items-center gap-1.5">
          {/* Select All */}
          <button
            onClick={handleSelectAll}
            type="button"
            className="px-2.5 py-1 text-xs font-medium rounded-btn bg-white dark:bg-surface-darkCard border border-surface-border dark:border-surface-darkBorder hover:bg-surface-subtle text-surface-text dark:text-surface-darkText transition"
          >
            Select All
          </button>

          {/* Copy */}
          <button
            onClick={handleCopy}
            type="button"
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-btn bg-white dark:bg-surface-darkCard border border-surface-border dark:border-surface-darkBorder hover:bg-surface-subtle text-surface-text dark:text-surface-darkText transition"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-brand-500" />
                <span className="text-brand-500 font-semibold">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>

          {/* Find toggle */}
          <button
            onClick={() => setShowFindReplace(!showFindReplace)}
            type="button"
            className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-btn border transition ${
              showFindReplace
                ? 'bg-brand-50 dark:bg-brand-950/40 border-brand-300 text-brand-600'
                : 'bg-white dark:bg-surface-darkCard border-surface-border text-surface-text dark:text-surface-darkText'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Find</span>
          </button>

          {/* Download TXT */}
          <button
            onClick={handleDownloadTxt}
            type="button"
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-btn bg-brand-500 hover:bg-brand-600 text-white shadow-soft transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>TXT</span>
          </button>

          {/* Export Markdown */}
          <button
            onClick={handleExportMarkdown}
            type="button"
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-btn bg-white dark:bg-surface-darkCard border border-surface-border dark:border-surface-darkBorder hover:bg-surface-subtle text-surface-text dark:text-surface-darkText transition"
            title="Export as Markdown (.md)"
          >
            <FileCode className="w-3.5 h-3.5 text-brand-500" />
            <span>MD</span>
          </button>

          {/* Export DOCX */}
          <button
            onClick={handleExportDocx}
            type="button"
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-btn bg-white dark:bg-surface-darkCard border border-surface-border dark:border-surface-darkBorder hover:bg-surface-subtle text-surface-text dark:text-surface-darkText transition"
            title="Export as Word document (.docx)"
          >
            <FileCheck className="w-3.5 h-3.5 text-brand-500" />
            <span>DOCX</span>
          </button>

          {/* Clear text */}
          <button
            onClick={handleClear}
            type="button"
            className="p-1.5 text-surface-secondary hover:text-surface-error transition"
            title="Clear text"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

        </div>
      </div>

      {/* Find & Replace Bar */}
      {showFindReplace && (
        <div className="text-editor-find flex flex-wrap items-center gap-2 p-2.5 bg-brand-50/60 dark:bg-brand-950/40 border-b border-brand-200/60 dark:border-brand-900/40 text-xs">
          <div className="flex items-center gap-1.5 bg-white dark:bg-surface-darkCard px-2 py-1 rounded-btn border border-surface-border dark:border-surface-darkBorder">
            <Search className="w-3.5 h-3.5 text-surface-secondary" />
            <input
              type="text"
              placeholder="Find..."
              value={findQuery}
              onChange={(e) => handleFindChange(e.target.value)}
              className="bg-transparent text-surface-text dark:text-surface-darkText focus:outline-none w-32 sm:w-44 text-xs"
            />
            {matchCount !== null && (
              <span className="text-[10px] text-surface-secondary font-medium">
                {matchCount} match{matchCount === 1 ? '' : 'es'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 bg-white dark:bg-surface-darkCard px-2 py-1 rounded-btn border border-surface-border dark:border-surface-darkBorder">
            <Replace className="w-3.5 h-3.5 text-surface-secondary" />
            <input
              type="text"
              placeholder="Replace..."
              value={replaceQuery}
              onChange={(e) => setReplaceQuery(e.target.value)}
              className="bg-transparent text-surface-text dark:text-surface-darkText focus:outline-none w-32 sm:w-44 text-xs"
            />
          </div>

          <button
            onClick={handleReplaceOnce}
            type="button"
            className="px-2.5 py-1 rounded-btn bg-white dark:bg-surface-darkCard border border-surface-border text-surface-text font-medium"
          >
            Replace
          </button>

          <button
            onClick={handleReplaceAll}
            type="button"
            className="px-2.5 py-1 rounded-btn bg-brand-500 text-white font-medium"
          >
            All
          </button>
        </div>
      )}

      {/* Editor Textarea */}
      <div className="text-editor-input-wrap">
        {highlightActive && (
          <pre
            ref={highlightRef}
            className="text-editor-highlight-overlay"
            style={{ fontSize: `${fontSize}px` }}
            aria-hidden="true"
          >
            {highlightParts.map((part, index) =>
              index % 2 === 1 ? <mark key={index}>{part}</mark> : <span key={index}>{part}</span>
            )}
            {text.endsWith('\n') ? '\n' : ''}
          </pre>
        )}
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onScroll={(e) => {
            if (highlightRef.current) {
              highlightRef.current.scrollTop = e.currentTarget.scrollTop;
              highlightRef.current.scrollLeft = e.currentTarget.scrollLeft;
            }
          }}
          style={{ fontSize: `${fontSize}px` }}
          rows={isFullscreen ? 26 : 12}
          className={`text-editor-input w-full p-4 font-mono text-surface-text dark:text-surface-darkText bg-white dark:bg-surface-darkCard focus:outline-none resize-y leading-relaxed ${highlightActive ? 'editor-input-highlight-active' : ''}`}
          placeholder="Extracted text will appear here in reading order..."
        />
      </div>

      {/* Footer Info */}
      <div className="text-editor-footer flex items-center justify-between px-3.5 py-1.5 bg-surface-bg dark:bg-surface-darkBg border-t border-surface-border dark:border-surface-darkBorder text-[11px] text-surface-secondary dark:text-surface-darkSecondary">
        <span>Preserves paragraphs, tables, and line breaks</span>
        <div className="flex items-center gap-1.5">
          <span>Font:</span>
          <button
            onClick={() => setFontSize(Math.max(11, fontSize - 1))}
            className="px-1.5 py-0.5 rounded-btn bg-black/5 dark:bg-white/5 font-semibold"
          >
            -
          </button>
          <span className="font-mono">{fontSize}px</span>
          <button
            onClick={() => setFontSize(Math.min(20, fontSize + 1))}
            className="px-1.5 py-0.5 rounded-btn bg-black/5 dark:bg-white/5 font-semibold"
          >
            +
          </button>
        </div>
      </div>
    </div>
  );
}
