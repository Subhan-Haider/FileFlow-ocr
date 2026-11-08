/**
 * Central Configuration for FileFlow
 * Easily customize brand identity, tokens, and operational limits here.
 */

export const APP_CONFIG = {
  brandName: 'FileFlow',
  brandTagline: 'Simple tools for converting and working with your files.',
  brandHeadline: 'Every file. One simple converter.',
  brandSubheadline:
    'Upload files, extract clean text, convert documents, and process archives in seconds with zero sign-up.',
  
  // Design Tokens
  colors: {
    primaryGreen: '#16865B',
    darkGreen: '#10553B',
    pageBg: '#F7F9F8',
    cardBg: '#FFFFFF',
    primaryText: '#172B25',
    secondaryText: '#6B7771',
    border: '#E4EBE6',
    subtleGreen: '#EFF7F1',
    error: '#C63D3D',
    warning: '#A66A12',
    // Dark mode tokens
    darkBg: '#0D1411',
    darkCard: '#131D19',
    darkBorder: '#1E2D27',
    darkText: '#F0F5F2',
    darkSecondary: '#8CA095',
    darkSubtle: '#162E22',
  },

  // Operational limits
  limits: {
    maxLocalFileSizeMB: 100,
    maxServerFileSizeMB: 50,
    maxBatchFiles: 30,
    maxArchiveFiles: 2000,
    maxArchiveUncompressedBytes: 200 * 1024 * 1024, // 200MB
    retentionMinutes: 30,
  },

  // Navigation Links
  navLinks: [
    { label: 'Home', href: '/' },
    { label: 'Convert Files', href: '/convert' },
  ],
};
