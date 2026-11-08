/**
 * FileFlow Central Capability Registry
 * The single source of truth for all tools, local vs server processing methods,
 * supported formats, and operational constraints.
 */

export type ProcessingMethod = 'local' | 'server' | 'hybrid';

export type ToolCategory =
  | 'text-extract'
  | 'archive'
  | 'batch-convert'
  | 'inspector'
  | 'text-json'
  | 'diff'
  | 'documents'
  | 'images'
  | 'spreadsheets';

export interface ToolDefinition {
  id: string;
  name: string;
  category: ToolCategory;
  categoryLabel: string;
  description: string;
  iconName: string;
  inputFormats: string[];
  outputFormats: string[];
  processingMethod: ProcessingMethod;
  defaultTarget?: string;
  maxInputSizeMB: number;
  previewSupported: boolean;
  batchSupported: boolean;
  isPopular?: boolean;
  processingNote: string;
  routeWorkspaceMode: 'extract' | 'archive' | 'batch' | 'inspector' | 'toolkit' | 'diff';
}

export const TOOL_REGISTRY: ToolDefinition[] = [
  // 1. Text Extraction
  {
    id: 'text-extractor',
    name: 'Universal Text Extractor',
    category: 'text-extract',
    categoryLabel: 'Text Extraction',
    description: 'Extract readable clean text from PDF, DOCX, RTF, HTML, Markdown, EPUB, and archives.',
    iconName: 'FileText',
    inputFormats: ['pdf', 'docx', 'doc', 'rtf', 'odt', 'html', 'htm', 'md', 'epub', 'txt', 'csv', 'tsv', 'json', 'xml'],
    outputFormats: ['txt', 'docx', 'md'],
    processingMethod: 'hybrid',
    defaultTarget: 'txt',
    maxInputSizeMB: 50,
    previewSupported: true,
    batchSupported: true,
    isPopular: true,
    processingNote: 'TXT, HTML, MD, JSON, and CSV run locally in browser. PDFs & office docs use secure server extraction.',
    routeWorkspaceMode: 'extract',
  },
  {
    id: 'pdf-to-txt',
    name: 'PDF to Text',
    category: 'text-extract',
    categoryLabel: 'Text Extraction',
    description: 'Extract raw text streams and preserve paragraph layouts from PDF documents.',
    iconName: 'FileText',
    inputFormats: ['pdf'],
    outputFormats: ['txt', 'docx', 'md'],
    processingMethod: 'server',
    defaultTarget: 'txt',
    maxInputSizeMB: 50,
    previewSupported: true,
    batchSupported: true,
    isPopular: true,
    processingNote: 'Processes securely in server memory and streams text directly back to your workspace.',
    routeWorkspaceMode: 'extract',
  },
  {
    id: 'docx-to-txt',
    name: 'DOCX to Clean Text',
    category: 'text-extract',
    categoryLabel: 'Text Extraction',
    description: 'Extract paragraphs, lists, and tables in reading order from Word documents.',
    iconName: 'FileEdit',
    inputFormats: ['docx', 'doc', 'odt', 'rtf'],
    outputFormats: ['txt', 'md'],
    processingMethod: 'hybrid',
    defaultTarget: 'txt',
    maxInputSizeMB: 50,
    previewSupported: true,
    batchSupported: true,
    isPopular: true,
    processingNote: 'Processed via high-fidelity document parser.',
    routeWorkspaceMode: 'extract',
  },
  {
    id: 'html-to-txt',
    name: 'HTML to Text / Markdown',
    category: 'text-extract',
    categoryLabel: 'Text Extraction',
    description: 'Strip dangerous scripts, styles, and tags, converting web pages to structured text or Markdown.',
    iconName: 'Code',
    inputFormats: ['html', 'htm'],
    outputFormats: ['txt', 'md'],
    processingMethod: 'local',
    defaultTarget: 'txt',
    maxInputSizeMB: 20,
    previewSupported: true,
    batchSupported: true,
    isPopular: true,
    processingNote: 'Processed locally in your browser with zero server uploads.',
    routeWorkspaceMode: 'extract',
  },

  // 2. Archive Explorer
  {
    id: 'archive-explorer',
    name: 'ZIP & 7Z Archive Explorer',
    category: 'archive',
    categoryLabel: 'Archive Tools',
    description: 'Browse archive hierarchies, preview files, extract selected entries, or download as clean ZIPs safely.',
    iconName: 'Archive',
    inputFormats: ['zip', '7z', 'tar', 'gz', 'tgz'],
    outputFormats: ['zip', 'txt'],
    processingMethod: 'hybrid',
    defaultTarget: 'zip',
    maxInputSizeMB: 100,
    previewSupported: true,
    batchSupported: false,
    isPopular: true,
    processingNote: 'ZIP files are browsed 100% locally in your browser. 7Z and TAR use sandboxed server inspection.',
    routeWorkspaceMode: 'archive',
  },

  // 3. Batch Conversion
  {
    id: 'batch-convert',
    name: 'Batch Format Converter',
    category: 'batch-convert',
    categoryLabel: 'Batch Operations',
    description: 'Queue multiple files, select output targets per-file or batch, and download all as a ZIP.',
    iconName: 'Layers',
    inputFormats: ['pdf', 'docx', 'txt', 'html', 'md', 'xlsx', 'csv', 'json', 'png', 'jpg', 'webp'],
    outputFormats: ['txt', 'pdf', 'docx', 'csv', 'json', 'zip'],
    processingMethod: 'hybrid',
    maxInputSizeMB: 50,
    previewSupported: true,
    batchSupported: true,
    isPopular: true,
    processingNote: 'Executes lightweight operations locally and routes binary transcodings to secure server workers.',
    routeWorkspaceMode: 'batch',
  },

  // 4. File Inspector
  {
    id: 'file-inspector',
    name: 'Technical File Inspector',
    category: 'inspector',
    categoryLabel: 'File Analysis',
    description: 'Inspect magic byte headers, real MIME types, dimensions, word counts, and detect extension mismatches.',
    iconName: 'Search',
    inputFormats: ['*'],
    outputFormats: ['json', 'txt'],
    processingMethod: 'local',
    maxInputSizeMB: 100,
    previewSupported: true,
    batchSupported: true,
    isPopular: true,
    processingNote: 'Analyzes byte headers and technical metadata 100% locally in your browser.',
    routeWorkspaceMode: 'inspector',
  },

  // 5. Text & JSON Toolkit
  {
    id: 'text-json-toolkit',
    name: 'Text & JSON Toolkit',
    category: 'text-json',
    categoryLabel: 'Utilities',
    description: 'Prettify/minify JSON, validate with exact line/col errors, JSON tree viewer, CSV conversions, and text sanitizers.',
    iconName: 'Braces',
    inputFormats: ['json', 'csv', 'txt', 'xml'],
    outputFormats: ['json', 'csv', 'txt'],
    processingMethod: 'local',
    defaultTarget: 'json',
    maxInputSizeMB: 25,
    previewSupported: true,
    batchSupported: false,
    isPopular: true,
    processingNote: 'Runs 100% locally in your browser. Your sensitive JSON & text data never leaves your device.',
    routeWorkspaceMode: 'toolkit',
  },
  {
    id: 'csv-to-json',
    name: 'CSV / TSV to JSON Converter',
    category: 'text-json',
    categoryLabel: 'Utilities',
    description: 'Transform tabular CSV and TSV spreadsheets into structured JSON arrays of objects.',
    iconName: 'FileSpreadsheet',
    inputFormats: ['csv', 'tsv'],
    outputFormats: ['json', 'txt'],
    processingMethod: 'local',
    defaultTarget: 'json',
    maxInputSizeMB: 25,
    previewSupported: true,
    batchSupported: true,
    isPopular: true,
    processingNote: 'Runs 100% locally in your browser.',
    routeWorkspaceMode: 'toolkit',
  },
  {
    id: 'json-to-csv',
    name: 'JSON to CSV Converter',
    category: 'text-json',
    categoryLabel: 'Utilities',
    description: 'Flatten structured JSON objects and arrays into standard tabular CSV files.',
    iconName: 'Table',
    inputFormats: ['json'],
    outputFormats: ['csv'],
    processingMethod: 'local',
    defaultTarget: 'csv',
    maxInputSizeMB: 25,
    previewSupported: true,
    batchSupported: true,
    isPopular: false,
    processingNote: 'Runs 100% locally in your browser.',
    routeWorkspaceMode: 'toolkit',
  },

  // 6. Text Diff & Comparison
  {
    id: 'text-diff',
    name: 'Text & File Comparator',
    category: 'diff',
    categoryLabel: 'Comparison',
    description: 'Compare two text snippets or documents side-by-side with color-coded additions, deletions, and stats.',
    iconName: 'GitCompare',
    inputFormats: ['txt', 'md', 'json', 'csv', 'html'],
    outputFormats: ['txt'],
    processingMethod: 'local',
    maxInputSizeMB: 10,
    previewSupported: true,
    batchSupported: false,
    isPopular: true,
    processingNote: 'Runs 100% locally in your browser with zero network latency.',
    routeWorkspaceMode: 'diff',
  },

  // 7. Additional Popular Tools
  {
    id: 'image-to-text',
    name: 'Image OCR Text Extractor',
    category: 'images',
    categoryLabel: 'Image Tools',
    description: 'Extract printed and handwritten text from photos, scans, and screenshots with neural OCR.',
    iconName: 'Image',
    inputFormats: ['png', 'jpg', 'jpeg', 'webp', 'bmp', 'tiff'],
    outputFormats: ['txt', 'docx', 'pdf'],
    processingMethod: 'server',
    defaultTarget: 'txt',
    maxInputSizeMB: 25,
    previewSupported: true,
    batchSupported: true,
    isPopular: true,
    processingNote: 'Processed via neural OCR engine.',
    routeWorkspaceMode: 'extract',
  },
  {
    id: 'txt-to-pdf',
    name: 'Text to Styled PDF',
    category: 'documents',
    categoryLabel: 'Document Conversion',
    description: 'Generate clean, paginated, and formatted PDF documents from plain text or Markdown.',
    iconName: 'FileCheck',
    inputFormats: ['txt', 'md'],
    outputFormats: ['pdf'],
    processingMethod: 'server',
    defaultTarget: 'pdf',
    maxInputSizeMB: 25,
    previewSupported: true,
    batchSupported: true,
    isPopular: true,
    processingNote: 'Rendered with vector typography on the server.',
    routeWorkspaceMode: 'batch',
  },
];

export function getToolById(id: string): ToolDefinition | undefined {
  return TOOL_REGISTRY.find((t) => t.id === id);
}

export function getToolsByCategory(category: ToolCategory | 'all'): ToolDefinition[] {
  if (category === 'all') return TOOL_REGISTRY;
  return TOOL_REGISTRY.filter((t) => t.category === category);
}

export function getPopularTools(): ToolDefinition[] {
  return TOOL_REGISTRY.filter((t) => t.isPopular);
}

/**
 * Determine the processing method badge and description for a given file and target format.
 */
export function determineProcessingMethod(
  filename: string,
  targetFormat?: string
): {
  method: ProcessingMethod;
  label: string;
  badgeClass: string;
  description: string;
} {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  const target = targetFormat?.toLowerCase() || '';

  // Local-first formats
  const isLocalSource = ['txt', 'md', 'html', 'htm', 'csv', 'tsv', 'json', 'xml'].includes(ext);
  const isLocalTarget = !target || ['txt', 'md', 'html', 'csv', 'tsv', 'json'].includes(target);

  if (ext === 'zip' && (!target || target === 'zip')) {
    return {
      method: 'local',
      label: 'Local Browser',
      badgeClass: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60',
      description: 'Processed locally in your browser. File contents are not uploaded.',
    };
  }

  if (isLocalSource && isLocalTarget) {
    return {
      method: 'local',
      label: 'Local Browser',
      badgeClass: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60',
      description: 'Processed locally in your browser with zero network transfer.',
    };
  }

  // Server formats
  return {
    method: 'server',
    label: 'Secure Server',
    badgeClass: 'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-400 border border-sky-200 dark:border-sky-800/60',
    description: 'This file requires secure server processing and is purged after 30 minutes.',
  };
}

