'use client';

import React, { useState } from 'react';
import {
  Braces,
  FileText,
  GitCompare,
  Copy,
  Check,
  Download,
  Trash2,
  Table,
  Search,
  ArrowUpDown,
  AlignLeft,
  ChevronRight,
  ChevronDown,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import {
  computeTextStats,
  removeExtraSpaces,
  trimLines,
  normalizeLineEndings,
  removeBlankLines,
  removeDuplicateLines,
  sortLines,
  capitalizeSentences,
  findAndReplace,
  formatJson,
  minifyJson,
  jsonToCsv,
  csvToJson,
  computeDiff,
  DiffResult,
} from '@/lib/local-processor';

type ActiveTab = 'json' | 'text' | 'diff';

export const TextJsonToolkit: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('json');

  // JSON state
  const [jsonInput, setJsonInput] = useState<string>(
    '{\n  "service": "FileFlow",\n  "status": "ready",\n  "features": ["text-extract", "archive", "diff", "json"],\n  "activeUsers": 4200,\n  "settings": {\n    "localProcessing": true,\n    "retentionMinutes": 30\n  }\n}'
  );
  const [jsonError, setJsonError] = useState<{ message: string; line?: number; column?: number } | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);

  // Text state
  const [textInput, setTextInput] = useState<string>(
    'FileFlow is a modern, lightweight all-in-one file converter.\n\n   It processes your documents, extracts text, and explores archives.   \nIt works directly in your browser for privacy.\n\nFileFlow is a modern, lightweight all-in-one file converter.'
  );
  const [findWord, setFindWord] = useState('');
  const [replaceWord, setReplaceWord] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [copiedText, setCopiedText] = useState(false);

  // Diff state
  const [diffOriginal, setDiffOriginal] = useState<string>(
    'FileFlow is a modern file toolkit.\nVersion: 1.0.0\nPrivacy: 100% Client-side\nStatus: Beta'
  );
  const [diffModified, setDiffModified] = useState<string>(
    'FileFlow is a modern, high-speed file toolkit.\nVersion: 2.0.0\nPrivacy: 100% Client-side\nStatus: Production\nSecurity: Sandboxed'
  );
  const [diffResult, setDiffResult] = useState<DiffResult | null>(null);

  // ----------------------------------------------------
  // JSON Handlers
  // ----------------------------------------------------
  const handleFormatJson = (space: number = 2) => {
    const res = formatJson(jsonInput, space);
    if (res.error) {
      setJsonError({ message: res.error.error, line: res.error.line, column: res.error.column });
    } else if (res.formatted) {
      setJsonInput(res.formatted);
      setJsonError(null);
    }
  };

  const handleMinifyJson = () => {
    const res = minifyJson(jsonInput);
    if (res.error) {
      setJsonError({ message: res.error.error, line: res.error.line, column: res.error.column });
    } else if (res.minified) {
      setJsonInput(res.minified);
      setJsonError(null);
    }
  };

  const handleJsonToCsv = () => {
    const res = jsonToCsv(jsonInput);
    if (res.error) {
      setJsonError({ message: res.error });
    } else if (res.csv) {
      setTextInput(res.csv);
      setActiveTab('text');
      setJsonError(null);
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([jsonInput], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fileflow-formatted.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  // ----------------------------------------------------
  // Text Handlers
  // ----------------------------------------------------
  const textStats = computeTextStats(textInput);

  const handleTextAction = (action: string) => {
    switch (action) {
      case 'trim':
        setTextInput(trimLines(textInput));
        break;
      case 'extra-spaces':
        setTextInput(removeExtraSpaces(textInput));
        break;
      case 'blank-lines':
        setTextInput(removeBlankLines(textInput));
        break;
      case 'duplicate-lines':
        setTextInput(removeDuplicateLines(textInput));
        break;
      case 'sort-asc':
        setTextInput(sortLines(textInput, 'asc'));
        break;
      case 'sort-desc':
        setTextInput(sortLines(textInput, 'desc'));
        break;
      case 'uppercase':
        setTextInput(textInput.toUpperCase());
        break;
      case 'lowercase':
        setTextInput(textInput.toLowerCase());
        break;
      case 'capitalize':
        setTextInput(capitalizeSentences(textInput));
        break;
      case 'replace':
        if (findWord) {
          setTextInput(findAndReplace(textInput, findWord, replaceWord, caseSensitive));
        }
        break;
      case 'csv-to-json': {
        const res = csvToJson(textInput);
        if (res.json) {
          setJsonInput(res.json);
          setActiveTab('json');
        }
        break;
      }
    }
  };

  const handleDownloadText = () => {
    const blob = new Blob([textInput], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fileflow-text.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  // ----------------------------------------------------
  // Diff Handlers
  // ----------------------------------------------------
  const handleRunDiff = () => {
    const res = computeDiff(diffOriginal, diffModified);
    setDiffResult(res);
  };

  React.useEffect(() => {
    if (activeTab === 'diff') {
      handleRunDiff();
    }
  }, [diffOriginal, diffModified, activeTab]);

  return (
    <div className="w-full space-y-6">
      {/* Header with Tab switcher */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-surface-border dark:border-surface-darkBorder">
        <div>
          <h2 className="text-xl font-semibold text-surface-text dark:text-surface-darkText flex items-center gap-2">
            <Braces className="w-5 h-5 text-brand-500" />
            Text & JSON Developer Toolkit
          </h2>
          <p className="text-sm text-surface-secondary dark:text-surface-darkSecondary mt-0.5">
            Format, validate, compare, and transform text and structured datasets client-side.
          </p>
        </div>

        {/* Tab selection */}
        <div className="flex items-center p-1 bg-surface-bg dark:bg-surface-darkBg border border-surface-border dark:border-surface-darkBorder rounded-btn">
          <button
            onClick={() => setActiveTab('json')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-medium transition ${
              activeTab === 'json'
                ? 'bg-white dark:bg-surface-darkCard text-brand-600 dark:text-brand-400 shadow-sm'
                : 'text-surface-secondary hover:text-surface-text dark:hover:text-surface-darkText'
            }`}
          >
            <Braces className="w-3.5 h-3.5" />
            JSON Utilities
          </button>
          <button
            onClick={() => setActiveTab('text')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-medium transition ${
              activeTab === 'text'
                ? 'bg-white dark:bg-surface-darkCard text-brand-600 dark:text-brand-400 shadow-sm'
                : 'text-surface-secondary hover:text-surface-text dark:hover:text-surface-darkText'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Text Cleaner
          </button>
          <button
            onClick={() => setActiveTab('diff')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-medium transition ${
              activeTab === 'diff'
                ? 'bg-white dark:bg-surface-darkCard text-brand-600 dark:text-brand-400 shadow-sm'
                : 'text-surface-secondary hover:text-surface-text dark:hover:text-surface-darkText'
            }`}
          >
            <GitCompare className="w-3.5 h-3.5" />
            Text & File Diff
          </button>
        </div>
      </div>

      {/* ==================================================== */}
      {/* TAB 1: JSON Utilities */}
      {/* ==================================================== */}
      {activeTab === 'json' && (
        <div className="space-y-4">
          {/* JSON Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-white dark:bg-surface-darkCard rounded-card border border-surface-border dark:border-surface-darkBorder">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => handleFormatJson(2)}
                className="px-3 py-1.5 bg-brand-500 text-white rounded-btn text-xs font-medium hover:bg-brand-600 transition flex items-center gap-1.5 shadow-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Prettify (2 Spaces)
              </button>
              <button
                onClick={() => handleFormatJson(4)}
                className="px-3 py-1.5 bg-surface-bg dark:bg-surface-darkBg border border-surface-border dark:border-surface-darkBorder text-surface-text dark:text-surface-darkText rounded-btn text-xs font-medium hover:bg-surface-subtle transition"
              >
                Prettify (4 Spaces)
              </button>
              <button
                onClick={handleMinifyJson}
                className="px-3 py-1.5 bg-surface-bg dark:bg-surface-darkBg border border-surface-border dark:border-surface-darkBorder text-surface-text dark:text-surface-darkText rounded-btn text-xs font-medium hover:bg-surface-subtle transition"
              >
                Minify JSON
              </button>
              <button
                onClick={handleJsonToCsv}
                className="px-3 py-1.5 bg-surface-bg dark:bg-surface-darkBg border border-surface-border dark:border-surface-darkBorder text-surface-text dark:text-surface-darkText rounded-btn text-xs font-medium hover:bg-surface-subtle transition flex items-center gap-1.5"
              >
                <Table className="w-3.5 h-3.5 text-brand-500" />
                Convert to CSV
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(jsonInput);
                  setCopiedJson(true);
                  setTimeout(() => setCopiedJson(false), 2000);
                }}
                className="p-2 border border-surface-border dark:border-surface-darkBorder rounded-btn text-xs text-surface-secondary hover:text-surface-text dark:hover:text-surface-darkText"
                title="Copy to clipboard"
              >
                {copiedJson ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
              </button>
              <button
                onClick={handleDownloadJson}
                className="p-2 border border-surface-border dark:border-surface-darkBorder rounded-btn text-xs text-surface-secondary hover:text-surface-text dark:hover:text-surface-darkText"
                title="Download JSON"
              >
                <Download className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setJsonInput('');
                  setJsonError(null);
                }}
                className="p-2 border border-surface-border dark:border-surface-darkBorder rounded-btn text-xs text-surface-secondary hover:text-surface-error"
                title="Clear input"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Error reporting */}
          {jsonError && (
            <div className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-card flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <div className="text-xs">
                <span className="font-semibold text-red-700 dark:text-red-400">JSON Syntax Error: </span>
                <span className="text-red-600 dark:text-red-300">{jsonError.message}</span>
                {jsonError.line && (
                  <span className="ml-2 font-mono bg-red-100 dark:bg-red-900/50 px-1.5 py-0.5 rounded text-[11px] text-red-800 dark:text-red-200">
                    Line {jsonError.line}, Col {jsonError.column}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* JSON Textarea */}
          <div className="bg-white dark:bg-surface-darkCard rounded-card border border-surface-border dark:border-surface-darkBorder overflow-hidden">
            <textarea
              value={jsonInput}
              onChange={(e) => {
                setJsonInput(e.target.value);
                setJsonError(null);
              }}
              rows={16}
              className="w-full p-4 font-mono text-xs sm:text-sm bg-transparent text-surface-text dark:text-surface-darkText focus:outline-none resize-y leading-relaxed"
              placeholder="Paste raw JSON here..."
              spellCheck={false}
            />
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* TAB 2: Text Cleaner & Utilities */}
      {/* ==================================================== */}
      {activeTab === 'text' && (
        <div className="space-y-4">
          {/* Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="p-2.5 rounded-lg bg-white dark:bg-surface-darkCard border border-surface-border dark:border-surface-darkBorder text-center">
              <span className="text-[11px] text-surface-secondary dark:text-surface-darkSecondary">Characters</span>
              <p className="text-sm font-bold text-surface-text dark:text-surface-darkText mt-0.5">
                {textStats.characters.toLocaleString()}
              </p>
            </div>
            <div className="p-2.5 rounded-lg bg-white dark:bg-surface-darkCard border border-surface-border dark:border-surface-darkBorder text-center">
              <span className="text-[11px] text-surface-secondary dark:text-surface-darkSecondary">No Spaces</span>
              <p className="text-sm font-bold text-surface-text dark:text-surface-darkText mt-0.5">
                {textStats.charactersNoSpaces.toLocaleString()}
              </p>
            </div>
            <div className="p-2.5 rounded-lg bg-white dark:bg-surface-darkCard border border-surface-border dark:border-surface-darkBorder text-center">
              <span className="text-[11px] text-surface-secondary dark:text-surface-darkSecondary">Words</span>
              <p className="text-sm font-bold text-surface-text dark:text-surface-darkText mt-0.5">
                {textStats.words.toLocaleString()}
              </p>
            </div>
            <div className="p-2.5 rounded-lg bg-white dark:bg-surface-darkCard border border-surface-border dark:border-surface-darkBorder text-center">
              <span className="text-[11px] text-surface-secondary dark:text-surface-darkSecondary">Lines</span>
              <p className="text-sm font-bold text-surface-text dark:text-surface-darkText mt-0.5">
                {textStats.lines.toLocaleString()}
              </p>
            </div>
            <div className="p-2.5 rounded-lg bg-white dark:bg-surface-darkCard border border-surface-border dark:border-surface-darkBorder text-center col-span-2 sm:col-span-1">
              <span className="text-[11px] text-surface-secondary dark:text-surface-darkSecondary">Paragraphs</span>
              <p className="text-sm font-bold text-surface-text dark:text-surface-darkText mt-0.5">
                {textStats.paragraphs.toLocaleString()}
              </p>
            </div>
          </div>

          {/* Action Buttons Toolbar */}
          <div className="p-4 bg-white dark:bg-surface-darkCard rounded-card border border-surface-border dark:border-surface-darkBorder space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => handleTextAction('trim')}
                className="px-2.5 py-1.5 bg-surface-bg dark:bg-surface-darkBg border border-surface-border dark:border-surface-darkBorder rounded text-xs font-medium hover:bg-surface-subtle"
              >
                Trim Edges
              </button>
              <button
                onClick={() => handleTextAction('extra-spaces')}
                className="px-2.5 py-1.5 bg-surface-bg dark:bg-surface-darkBg border border-surface-border dark:border-surface-darkBorder rounded text-xs font-medium hover:bg-surface-subtle"
              >
                Remove Extra Spaces
              </button>
              <button
                onClick={() => handleTextAction('blank-lines')}
                className="px-2.5 py-1.5 bg-surface-bg dark:bg-surface-darkBg border border-surface-border dark:border-surface-darkBorder rounded text-xs font-medium hover:bg-surface-subtle"
              >
                Remove Blank Lines
              </button>
              <button
                onClick={() => handleTextAction('duplicate-lines')}
                className="px-2.5 py-1.5 bg-surface-bg dark:bg-surface-darkBg border border-surface-border dark:border-surface-darkBorder rounded text-xs font-medium hover:bg-surface-subtle text-brand-600 dark:text-brand-400 font-semibold"
              >
                Remove Duplicate Lines
              </button>
              <button
                onClick={() => handleTextAction('sort-asc')}
                className="px-2.5 py-1.5 bg-surface-bg dark:bg-surface-darkBg border border-surface-border dark:border-surface-darkBorder rounded text-xs font-medium hover:bg-surface-subtle flex items-center gap-1"
              >
                <ArrowUpDown className="w-3 h-3" /> Sort A-Z
              </button>
              <button
                onClick={() => handleTextAction('sort-desc')}
                className="px-2.5 py-1.5 bg-surface-bg dark:bg-surface-darkBg border border-surface-border dark:border-surface-darkBorder rounded text-xs font-medium hover:bg-surface-subtle flex items-center gap-1"
              >
                <ArrowUpDown className="w-3 h-3" /> Sort Z-A
              </button>
              <button
                onClick={() => handleTextAction('uppercase')}
                className="px-2.5 py-1.5 bg-surface-bg dark:bg-surface-darkBg border border-surface-border dark:border-surface-darkBorder rounded text-xs font-medium hover:bg-surface-subtle"
              >
                UPPERCASE
              </button>
              <button
                onClick={() => handleTextAction('lowercase')}
                className="px-2.5 py-1.5 bg-surface-bg dark:bg-surface-darkBg border border-surface-border dark:border-surface-darkBorder rounded text-xs font-medium hover:bg-surface-subtle"
              >
                lowercase
              </button>
              <button
                onClick={() => handleTextAction('capitalize')}
                className="px-2.5 py-1.5 bg-surface-bg dark:bg-surface-darkBg border border-surface-border dark:border-surface-darkBorder rounded text-xs font-medium hover:bg-surface-subtle"
              >
                Capitalize Sentences
              </button>
              <button
                onClick={() => handleTextAction('csv-to-json')}
                className="px-2.5 py-1.5 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800 rounded text-xs font-medium hover:bg-brand-100 flex items-center gap-1"
              >
                <Table className="w-3 h-3" /> Convert CSV to JSON
              </button>
            </div>

            {/* Find and Replace Sub-bar */}
            <div className="pt-2 border-t border-surface-border dark:border-surface-darkBorder flex flex-wrap items-center gap-2 text-xs">
              <span className="font-medium text-surface-secondary flex items-center gap-1">
                <Search className="w-3.5 h-3.5" /> Find & Replace:
              </span>
              <input
                type="text"
                placeholder="Find text..."
                value={findWord}
                onChange={(e) => setFindWord(e.target.value)}
                className="px-2 py-1 rounded border border-surface-border dark:border-surface-darkBorder bg-surface-bg dark:bg-surface-darkBg text-xs"
              />
              <input
                type="text"
                placeholder="Replace with..."
                value={replaceWord}
                onChange={(e) => setReplaceWord(e.target.value)}
                className="px-2 py-1 rounded border border-surface-border dark:border-surface-darkBorder bg-surface-bg dark:bg-surface-darkBg text-xs"
              />
              <label className="flex items-center gap-1 text-surface-secondary text-[11px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={caseSensitive}
                  onChange={(e) => setCaseSensitive(e.target.checked)}
                />
                Match case
              </label>
              <button
                onClick={() => handleTextAction('replace')}
                className="px-3 py-1 bg-brand-500 text-white rounded text-xs font-medium hover:bg-brand-600"
              >
                Replace All
              </button>
            </div>
          </div>

          {/* Text Area */}
          <div className="bg-white dark:bg-surface-darkCard rounded-card border border-surface-border dark:border-surface-darkBorder overflow-hidden">
            <textarea
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              rows={14}
              className="w-full p-4 font-mono text-xs sm:text-sm bg-transparent text-surface-text dark:text-surface-darkText focus:outline-none resize-y leading-relaxed"
              placeholder="Paste raw text or CSV data..."
            />
          </div>

          <div className="flex items-center justify-between">
            <button
              onClick={() => setTextInput('')}
              className="text-xs text-surface-secondary hover:text-surface-error"
            >
              Clear Editor
            </button>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(textInput);
                  setCopiedText(true);
                  setTimeout(() => setCopiedText(false), 2000);
                }}
                className="px-3 py-1.5 bg-surface-bg dark:bg-surface-darkBg border border-surface-border dark:border-surface-darkBorder rounded text-xs font-medium flex items-center gap-1.5"
              >
                {copiedText ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                Copy Text
              </button>
              <button
                onClick={handleDownloadText}
                className="px-3 py-1.5 bg-brand-500 text-white rounded text-xs font-medium hover:bg-brand-600 flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                Download TXT
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* TAB 3: Text & File Diff Comparison */}
      {/* ==================================================== */}
      {activeTab === 'diff' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-surface-secondary dark:text-surface-darkSecondary uppercase tracking-wider">
                Original Input
              </label>
              <div className="bg-white dark:bg-surface-darkCard rounded-card border border-surface-border dark:border-surface-darkBorder overflow-hidden">
                <textarea
                  value={diffOriginal}
                  onChange={(e) => setDiffOriginal(e.target.value)}
                  rows={8}
                  className="w-full p-3 font-mono text-xs bg-transparent text-surface-text dark:text-surface-darkText focus:outline-none resize-y"
                  placeholder="Paste original text here..."
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-surface-secondary dark:text-surface-darkSecondary uppercase tracking-wider">
                Modified Input
              </label>
              <div className="bg-white dark:bg-surface-darkCard rounded-card border border-surface-border dark:border-surface-darkBorder overflow-hidden">
                <textarea
                  value={diffModified}
                  onChange={(e) => setDiffModified(e.target.value)}
                  rows={8}
                  className="w-full p-3 font-mono text-xs bg-transparent text-surface-text dark:text-surface-darkText focus:outline-none resize-y"
                  placeholder="Paste modified text here..."
                />
              </div>
            </div>
          </div>

          {/* Diff Result Summary */}
          {diffResult && (
            <div className="space-y-3">
              <div className="flex items-center gap-4 text-xs font-medium text-surface-secondary dark:text-surface-darkSecondary">
                <span>Comparison Summary:</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  +{diffResult.addedCount} additions
                </span>
                <span className="text-red-600 dark:text-red-400 font-semibold">
                  -{diffResult.removedCount} deletions
                </span>
                <span>{diffResult.unchangedCount} unchanged lines</span>
              </div>

              {/* Rendered Diff View */}
              <div className="rounded-card border border-surface-border dark:border-surface-darkBorder bg-white dark:bg-surface-darkCard overflow-hidden font-mono text-xs divide-y divide-surface-border/50 dark:divide-surface-darkBorder/50">
                {diffResult.parts.map((part, index) => {
                  const isAdd = part.added;
                  const isDel = part.removed;
                  const bgClass = isAdd
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200'
                    : isDel
                    ? 'bg-red-50/70 dark:bg-red-950/30 text-red-800 dark:text-red-200 line-through'
                    : 'text-surface-text dark:text-surface-darkText';

                  return (
                    <div key={index} className={`px-4 py-1.5 flex items-start gap-3 ${bgClass}`}>
                      <span className="select-none font-bold shrink-0 w-3">
                        {isAdd ? '+' : isDel ? '-' : ' '}
                      </span>
                      <span className="whitespace-pre-wrap break-all">{part.value}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

