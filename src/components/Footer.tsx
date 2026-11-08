'use client';

import React from 'react';
import Link from 'next/link';
import { FileCheck2 } from 'lucide-react';
import { APP_CONFIG } from '@/lib/config';

export function Footer() {
  return (
    <footer className="border-t border-surface-border dark:border-surface-darkBorder bg-white/70 dark:bg-surface-darkCard/70 backdrop-blur-md py-8 px-4 sm:px-6 lg:px-8 mt-auto">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        {/* Left: Brand & Guarantee */}
        <div className="flex flex-col sm:flex-row items-center gap-3 text-xs text-surface-secondary dark:text-surface-darkSecondary">
          <Link href="/" className="flex items-center gap-2 font-bold text-surface-text dark:text-surface-darkText hover:text-brand-500 transition">
            <span className="w-6 h-6 rounded-md bg-brand-500 text-white flex items-center justify-center">
              <FileCheck2 className="w-3.5 h-3.5" />
            </span>
            <span>{APP_CONFIG.brandName}</span>
          </Link>
          <span className="hidden sm:inline">&bull;</span>
          <span>&copy; {new Date().getFullYear()} {APP_CONFIG.brandName}. All rights reserved.</span>
          <span className="hidden sm:inline">&bull;</span>
          <span>S. Tech Studio</span>
        </div>

        {/* Right: Clean Navigation Links */}
        <nav className="flex flex-wrap items-center justify-center gap-6 text-xs font-medium text-surface-secondary dark:text-surface-darkSecondary" aria-label="Footer links">
          <Link href="/" className="hover:text-brand-500 transition">
            Home
          </Link>
          <Link href="/convert" className="hover:text-brand-500 transition">
            Convert Files
          </Link>
          <a href="https://support.subhanh.com/" className="hover:text-brand-500 transition">
            Support
          </a>
          <a href="https://about.subhanh.com/" className="hover:text-brand-500 transition">
            About
          </a>
          <Link href="/privacy" className="hover:text-brand-500 text-surface-text dark:text-surface-darkText font-semibold transition flex items-center gap-1">
            Privacy Policy
          </Link>
          <Link href="/terms" className="hover:text-brand-500 text-surface-text dark:text-surface-darkText font-semibold transition flex items-center gap-1">
            Terms of Service
          </Link>
        </nav>
      </div>
    </footer>
  );
}
