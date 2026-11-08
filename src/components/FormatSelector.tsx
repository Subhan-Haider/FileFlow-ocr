'use client';

import React from 'react';
import { getSupportedTargets, normalizeExtension } from '@/lib/format-matrix';
import { FormatDefinition } from '@/lib/types';
import { FileText, Image as ImageIcon, Table, Database, Archive, Sparkles } from 'lucide-react';

interface FormatSelectorProps {
  inputExtension: string;
  selectedFormat: string;
  onChange: (newFormat: string) => void;
  disabled?: boolean;
}

export function FormatSelector({
  inputExtension,
  selectedFormat,
  onChange,
  disabled = false,
}: FormatSelectorProps) {
  const normInput = normalizeExtension(inputExtension);
  const targets = getSupportedTargets(normInput);

  if (targets.length === 0) {
    return (
      <span className="text-xs text-amber-600 dark:text-amber-400 font-medium">
        No direct conversions available
      </span>
    );
  }

  // Group by category
  const categories: Record<string, FormatDefinition[]> = {};
  targets.forEach((t) => {
    if (!categories[t.category]) categories[t.category] = [];
    categories[t.category].push(t);
  });

  return (
    <div className="flex items-center gap-2">
      <label htmlFor={`format-select-${inputExtension}`} className="text-xs font-medium text-slate-500 dark:text-slate-400">
        To:
      </label>
      <select
        id={`format-select-${inputExtension}`}
        value={selectedFormat}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50 cursor-pointer disabled:opacity-50"
      >
        {Object.entries(categories).map(([category, items]) => (
          <optgroup
            key={category}
            label={category.charAt(0).toUpperCase() + category.slice(1)}
            className="text-xs font-bold text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-950"
          >
            {items.map((item) => (
              <option
                key={item.id}
                value={item.id}
                className="text-xs font-normal text-slate-900 dark:text-white bg-white dark:bg-slate-900"
              >
                {item.id.toUpperCase()} - {item.name}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
}

