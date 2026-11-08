# FileFlow - Complete Online File Converter & OCR Platform

[![GitHub Repo](https://img.shields.io/badge/GitHub-FileFlow--ocr-181717?logo=github)](https://github.com/Subhan-Haider/FileFlow-ocr)
[![Next.js](https://img.shields.io/badge/Next.js-14.2-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.4-38bdf8?logo=tailwind-css)](https://tailwindcss.com/)
[![Tests](https://img.shields.io/badge/Tests-20%20Passed-emerald)](https://vitest.dev/)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ed?logo=docker)](https://docker.com)
[![License](https://img.shields.io/badge/License-MIT-purple)](https://github.com/Subhan-Haider/FileFlow-ocr/blob/main/LICENSE)

FileFlow is an all-in-one, privacy-first online file converter and text extraction platform. It allows users to convert documents, images, spreadsheets, archives, and subtitles with automated cleanup, zero user tracking, and an interactive workspace.

---

## ✨ Features & Architecture

### 1. Document & Text Conversion
- **Supported Formats**: `PDF`, `DOCX`, `DOC`, `TXT`, `RTF`, `ODT`, `HTML`, `Markdown (MD)`, `EPUB`, `PPTX`.
- **Pure Node.js Conversion**:
  - `DOCX` ↔ `TXT`, `HTML`, `Markdown` (powered by `mammoth`, `docx`, and `turndown`).
  - `TXT` / `Markdown` → `PDF` (vector paginated layout with heading recognition via `pdfkit`).
  - `PDF` → `TXT` (low-level stream parsing via `pdf-parse`).
  - `RTF` → `TXT` (control word parsing and character decoding).
  - `EPUB` → `TXT` / `HTML` / `Markdown` (XHTML chapter extraction via `adm-zip`).
  - `PPTX` → `TXT` (slide XML text element extraction).
  - `Markdown` ↔ `HTML` (`marked` & `turndown`).
- **LibreOffice Headless Mode**: Automatic detection and delegation for high-fidelity office conversions (e.g. `DOC/DOCX/PPTX` to `PDF`) when running with LibreOffice or in Docker.

### 2. Neural OCR (Optical Character Recognition)
- **Supported Image Formats**: `PNG`, `JPG`, `JPEG`, `WebP`, `BMP`, `TIFF`, `GIF`.
- **Pure JS / WebAssembly Neural OCR**: Multi-language recognition via `tesseract.js` (`eng`, `spa`, `fra`, `deu`, `ita`, `por`, `chi_sim`, `jpn`, `rus`, `ara`, `hin`, `kor`).
- **Image Preprocessing**: Auto-grayscale, contrast normalization, and sharpening via `sharp`.
- **Export Options**: Export extracted text directly to `.TXT`, `.DOCX` (Word document), or `.PDF`.
- **Interactive Text Workspace**: Character & word counters, "Select All", "Copy to Clipboard", "Find & Replace", font scaling, and direct downloads.

### 3. Spreadsheets & Tabular Data
- **Supported Formats**: `XLSX`, `XLS`, `ODS`, `CSV`, `TSV`, `JSON`, `XML`.
- **Bidirectional Conversions**:
  - `XLSX` / `XLS` / `ODS` → `CSV`, `JSON`, `HTML table`, `TXT`, `TSV`, `PDF`.
  - `CSV` / `TSV` ↔ `JSON`.
  - `JSON` ↔ `XML` (via `fast-xml-parser`).
- **Interactive Data Table Viewer**: Searchable, paginated data grid preview for spreadsheets.

### 4. Archives & Safe Extraction Sandbox
- **Supported Formats**: `ZIP`, `TAR`, `GZ`, `TGZ`, `7Z`.
- **Interactive Archive Tree Viewer**: Inspect files, paths, and compressed/uncompressed sizes before extracting.
- **Single File Extraction**: Safely extract specific files directly.
- **Batch Repacking**: Safely repack TAR or GZ archives into standardized ZIPs.
- **Bulk Text Extraction**: Extract readable documents (`.txt`, `.md`, `.html`, `.csv`, `.json`, `.xml`, `.docx`) from inside archives into a consolidated view.

### 5. Subtitles & Media
- **Supported Subtitles**: `SRT` ↔ `WebVTT (VTT)` ↔ `TXT` ↔ `JSON`.
- Timestamp reformatting and dialogue extraction without timestamps.
- Video/Audio container detection and subtitle extraction when `ffmpeg` is available.

---

## 🔒 Security & Privacy Guarantees

- **Automatic TTL Deletion**: Temporary uploads and converted files are automatically purged after 30 minutes via an automated cleanup worker (`/api/cleanup`).
- **Randomized UUID Filenames**: User files are stored on disk using random UUIDs (`${uuidv4()}_${safeName}`).
- **Decompression Bomb Defense**: Archive inspection verifies:
  - Max entry count: `1,000 files`
  - Max uncompressed size: `150 MB`
  - Max compression ratio: `100:1`
- **Path Traversal Defense**: All entry paths and target paths are sanitized to prevent `../` or root directory escapes.
- **Zero Code Execution**: Uploaded files and archive entries are never executed on the host server.
- **Magic Byte Validation**: File headers are inspected (`%PDF-`, `\x89PNG`, `\xFF\xD8\xFF`, `PK\x03\x04`, `BM`, etc.) to block disguised binaries or spoofed extensions.

---

## 🚀 Quick Start (Local Node.js)

### Prerequisites
- Node.js 18+ (tested on Node 20 and Node 24)
- npm or yarn

### Installation
```bash
# 1. Clone repository
git clone https://github.com/Subhan-Haider/FileFlow-ocr.git
cd FileFlow-ocr

# 2. Install dependencies
npm install

# 3. Run unit & integration tests
npm test

# 4. Start development server
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🐳 Docker Deployment (Full Toolchain Included)

FileFlow includes a multi-stage `Dockerfile` and `docker-compose.yml` pre-configured with:
- **LibreOffice headless** (office document conversion)
- **Poppler-utils** (`pdftotext`)
- **Tesseract OCR** with language packs
- **Pandoc** (document conversion)
- **FFmpeg** (audio/video transcode & subtitle extraction)

### 1-Command Startup:
```bash
docker compose up -d
```
Access the application at `http://localhost:3000`.

To view container logs:
```bash
docker compose logs -f
```

---

## 🧪 Testing

The codebase includes comprehensive unit and integration tests using Vitest:

```bash
npm test
```

### Test Suite Covers:
- `tests/security.test.ts`:
  - Path traversal neutralization (`resolveSafePath`, `sanitizeFilename`)
  - File magic byte signatures (PDF, PNG, JPG, ZIP)
  - Executable binary blocking (`MZ`, `ELF`)
  - File size limits
- `tests/converters.test.ts`:
  - Plain text to PDF and DOCX generation
  - RTF control word stripping and text extraction
  - CSV to JSON and JSON to CSV transformation
  - XML to JSON and JSON to XML serialization
  - Subtitle parsing (SRT to VTT, SRT to dialogue TXT)
  - Archive safety inspection and single-file extraction
  - Sharp image resizing, format transcoding, and rotation
- `tests/api-integration.test.ts`:
  - End-to-end `POST /api/convert`
  - `GET /api/download/[id]` with secure RFC 5987 headers
  - `GET /api/capabilities` diagnostics
  - `POST /api/cleanup` automated purging

---

## 📋 Supported Conversions Matrix

| Category | Input Formats | Native Node Engine Output | Docker / System Tool Output |
| :--- | :--- | :--- | :--- |
| **Documents** | `PDF` | `TXT`, `HTML`, `DOCX` | High-fidelity text & vector via Poppler |
| | `DOCX` | `PDF`, `TXT`, `HTML`, `MD` | Pixel-perfect PDF via LibreOffice |
| | `DOC` (Legacy) | `TXT`, `PDF`, `DOCX` | Native LibreOffice headless |
| | `TXT` | `PDF`, `DOCX`, `HTML`, `MD` | Pandoc multi-format rendering |
| | `RTF` | `TXT`, `PDF`, `DOCX`, `HTML` | LibreOffice RTF parser |
| | `ODT` | `TXT`, `PDF`, `HTML`, `DOCX` | LibreOffice ODT parser |
| | `HTML` / `HTM` | `TXT`, `MD`, `PDF`, `DOCX` | Headless rendering |
| | `Markdown (MD)` | `HTML`, `TXT`, `PDF`, `DOCX` | Pandoc LaTeX/PDF |
| | `EPUB` | `TXT`, `HTML`, `MD`, `PDF` | Calibre / Pandoc EPUB |
| | `PPTX` / `PPT` | `TXT`, `HTML`, `PDF` | LibreOffice Impress PDF |
| **Images & OCR** | `PNG`, `JPG`, `WebP`, `TIFF`, `GIF`, `BMP` | `PNG`, `JPG`, `WebP`, `TIFF`, `GIF`, `BMP`, `PDF`, `TXT` (OCR), `DOCX` (OCR) | System Tesseract CLI |
| **Spreadsheets** | `XLSX`, `XLS`, `ODS`, `CSV`, `TSV` | `CSV`, `JSON`, `HTML Table`, `TXT`, `TSV`, `XLSX`, `PDF` | LibreOffice Calc |
| **Data** | `JSON`, `XML`, `CSV`, `TSV` | `CSV`, `JSON`, `XML`, `TXT` | Fast-XML / PapaParse |
| **Archives** | `ZIP`, `TAR`, `GZ`, `TGZ`, `7Z` | `ZIP` (repack), `TXT` (extract all readable text), single file extraction | 7z system binary |
| **Subtitles** | `SRT`, `WebVTT` | `VTT`, `SRT`, `TXT` (dialogue), `JSON` (cues) | FFmpeg subtitle extract |

---

## ⚙️ Environment Variables

Copy `.env.example` to `.env`:

```env
PORT=3000
STORAGE_TTL_MINUTES=30
MAX_FILE_SIZE_MB=50
MAX_ARCHIVE_UNCOMPRESSED_MB=150
NODE_ENV=production
```

---

## 📄 License

MIT License. Free for commercial and non-commercial personal use.

