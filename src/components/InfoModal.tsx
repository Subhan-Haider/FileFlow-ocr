'use client';

import React from 'react';
import { X, ShieldCheck, Mail, Scale, Info, CheckCircle2, Trash2, Cpu } from 'lucide-react';
import { APP_CONFIG } from '@/lib/config';

export type ModalType = 'about' | 'privacy' | 'terms' | 'contact' | null;

interface InfoModalProps {
  type: ModalType;
  onClose: () => void;
}

export function InfoModal({ type, onClose }: InfoModalProps) {
  if (!type) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-2xl max-h-[85vh] flex flex-col bg-white dark:bg-surface-darkCard border border-surface-border dark:border-surface-darkBorder rounded-cardLg shadow-elevated overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-5 bg-surface-bg dark:bg-surface-darkBg border-b border-surface-border dark:border-surface-darkBorder">
          <div className="flex items-center gap-2.5">
            {type === 'about' && (
              <div className="p-2 rounded-btn bg-brand-50 dark:bg-brand-950/40 text-brand-500">
                <Info className="w-5 h-5" />
              </div>
            )}
            {type === 'privacy' && (
              <div className="p-2 rounded-btn bg-brand-50 dark:bg-brand-950/40 text-brand-500">
                <ShieldCheck className="w-5 h-5" />
              </div>
            )}
            {type === 'terms' && (
              <div className="p-2 rounded-btn bg-brand-50 dark:bg-brand-950/40 text-brand-500">
                <Scale className="w-5 h-5" />
              </div>
            )}
            {type === 'contact' && (
              <div className="p-2 rounded-btn bg-brand-50 dark:bg-brand-950/40 text-brand-500">
                <Mail className="w-5 h-5" />
              </div>
            )}
            <div>
              <h2 className="text-base font-bold text-surface-text dark:text-surface-darkText">
                {type === 'about' && `About ${APP_CONFIG.brandName}`}
                {type === 'privacy' && 'Privacy Policy & Data Handling'}
                {type === 'terms' && 'Terms of Service'}
                {type === 'contact' && `Contact ${APP_CONFIG.brandName}`}
              </h2>
              <p className="text-xs text-surface-secondary dark:text-surface-darkSecondary">
                {type === 'about' && 'Lightweight, client-first file toolkit'}
                {type === 'privacy' && 'Local processing first with 30-minute automated server purge'}
                {type === 'terms' && 'Simple fair usage & acceptable upload guidelines'}
                {type === 'contact' && 'Get in touch with the development team'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-btn text-surface-secondary hover:text-surface-text dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-4 text-xs sm:text-sm text-surface-secondary dark:text-surface-darkSecondary leading-relaxed">
          {type === 'about' && (
            <>
              <p className="text-surface-text dark:text-surface-darkText font-medium">
                {APP_CONFIG.brandName} is a fast, lightweight all-in-one file converter and developer toolkit built from the ground up for privacy and productivity.
              </p>
              <p>
                Unlike traditional conversion websites loaded with advertisements, trackers, and hidden subscriptions, {APP_CONFIG.brandName} processes files directly in your browser whenever technically feasible. When server processing is required for heavy binary conversions, jobs run in isolated temporary environments.
              </p>
              <div className="space-y-2 pt-2">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-brand-500 shrink-0 mt-0.5" />
                  <span><strong>No Account Needed:</strong> Convert files immediately without signing up, sharing emails, or paying fees.</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-brand-500 shrink-0 mt-0.5" />
                  <span><strong>Client-Side First:</strong> JSON utilities, text extraction, local ZIP inspection, diffing, and metadata checks never transmit your data across the internet.</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-brand-500 shrink-0 mt-0.5" />
                  <span><strong>No AI Scraping:</strong> Your uploaded documents are never retained or used to train machine learning models.</span>
                </div>
              </div>
            </>
          )}

          {type === 'privacy' && (
            <>
              <div className="p-3 rounded-btn bg-brand-50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-800/60 text-brand-600 dark:text-brand-400 text-xs font-semibold flex items-center gap-2">
                <Trash2 className="w-4 h-4 shrink-0" />
                <span>Automated 30-Minute Permanent Purge Guarantee</span>
              </div>
              <p>
                <strong>1. Client-Side Operations:</strong> Files processed locally (such as text cleaning, JSON validation, local ZIP explorer, and file inspection) remain entirely on your computer inside your browser session. Their contents are never uploaded.
              </p>
              <p>
                <strong>2. Server-Required Operations:</strong> When a format requires server conversion tools (such as complex PDFs, OCR, or DOC office files), files are temporarily saved under random cryptographically generated UUIDs. An automated worker cleans up and permanently removes all files 30 minutes after upload.
              </p>
              <p>
                <strong>3. Zero Ad Networks & Zero Tracking:</strong> We do not track your activity, profile your usage, or share logs with third-party advertising companies.
              </p>
            </>
          )}

          {type === 'terms' && (
            <>
              <p>
                By using {APP_CONFIG.brandName}, you agree to use the service responsibly in accordance with applicable laws:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Do not upload malicious files, exploits, malware, viruses, or archive bombs designed to disrupt systems.</li>
                <li>Do not use automated scraping scripts to abuse server endpoints beyond reasonable human usage limits.</li>
                <li>Executable files (.exe, .dll, .bat, .sh) are rejected by server security filters.</li>
                <li>The service is provided &ldquo;as is&rdquo; without warranties of any kind. Users should keep local backups of their files.</li>
              </ul>
            </>
          )}

          {type === 'contact' && (
            <>
              <p className="text-surface-text dark:text-surface-darkText font-medium">
                Have questions, bug reports, or feature requests for {APP_CONFIG.brandName}?
              </p>
              <p>
                We welcome community feedback, tool suggestions, and security reports. You can reach out directly via:
              </p>
              <div className="p-4 rounded-card bg-surface-bg dark:bg-surface-darkBg border border-surface-border dark:border-surface-darkBorder space-y-2">
                <div className="flex items-center gap-2 text-xs font-mono text-surface-text dark:text-surface-darkText">
                  <Mail className="w-4 h-4 text-brand-500" />
                  <span>support@fileflow.internal</span>
                </div>
                <p className="text-xs text-surface-secondary dark:text-surface-darkSecondary">
                  Response time is typically within 24–48 business hours.
                </p>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-surface-bg dark:bg-surface-darkBg border-t border-surface-border dark:border-surface-darkBorder flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-brand-500 text-white rounded-btn text-xs font-semibold hover:bg-brand-600 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
