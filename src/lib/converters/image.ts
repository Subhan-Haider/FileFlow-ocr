import sharp from 'sharp';
import PDFDocument from 'pdfkit';
import { ConversionOptions } from '../types';

export interface ImageMetadata {
  format?: string;
  width?: number;
  height?: number;
  channels?: number;
  density?: number;
  size: number;
}

/**
 * Gets image metadata (width, height, format, size)
 */
export async function getImageMetadata(buffer: Buffer): Promise<ImageMetadata> {
  const meta = await sharp(buffer).metadata();
  return {
    format: meta.format,
    width: meta.width,
    height: meta.height,
    channels: meta.channels,
    density: meta.density,
    size: buffer.length,
  };
}

/**
 * Converts image to a PDF buffer
 */
export async function imageToPdf(
  imageBuffer: Buffer,
  options: ConversionOptions = {}
): Promise<Buffer> {
  // Ensure image is in JPEG/PNG format for PDFKit compatibility
  const optimized = await sharp(imageBuffer)
    .rotate(options.imageRotate || 0)
    .toFormat('jpeg', { quality: options.imageQuality || 90 })
    .toBuffer();

  const meta = await sharp(optimized).metadata();
  const imgWidth = meta.width || 600;
  const imgHeight = meta.height || 800;

  return new Promise((resolve, reject) => {
    // Size the PDF page to fit the image with 20pt margin
    const margin = 20;
    const doc = new PDFDocument({
      size: [imgWidth + margin * 2, imgHeight + margin * 2],
      margin,
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.image(optimized, margin, margin, {
      width: imgWidth,
      height: imgHeight,
    });

    doc.end();
  });
}

/**
 * Converts image buffer to target format with optional rotation, resizing, and quality tuning
 */
export async function convertImage(
  inputBuffer: Buffer,
  targetFormat: string,
  options: ConversionOptions = {}
): Promise<{ buffer: Buffer; mimeType: string }> {
  const target = targetFormat.toLowerCase();

  // If target is PDF
  if (target === 'pdf') {
    const pdfBuf = await imageToPdf(inputBuffer, options);
    return { buffer: pdfBuf, mimeType: 'application/pdf' };
  }

  let pipeline = sharp(inputBuffer);

  // Apply rotation
  if (options.imageRotate && options.imageRotate !== 0) {
    pipeline = pipeline.rotate(options.imageRotate);
  }

  // Apply flip / flop
  if (options.imageFlip) {
    pipeline = pipeline.flip();
  }
  if (options.imageFlop) {
    pipeline = pipeline.flop();
  }

  // Apply resize
  if (options.imageWidth || options.imageHeight) {
    pipeline = pipeline.resize({
      width: options.imageWidth,
      height: options.imageHeight,
      fit: options.imageFit || 'inside',
      withoutEnlargement: true,
    });
  }

  const quality = options.imageQuality ? Math.max(1, Math.min(100, options.imageQuality)) : 85;

  let mimeType = 'image/jpeg';
  switch (target) {
    case 'png':
      pipeline = pipeline.png({ compressionLevel: 8 });
      mimeType = 'image/png';
      break;

    case 'jpg':
    case 'jpeg':
      pipeline = pipeline.jpeg({ quality, mozjpeg: true });
      mimeType = 'image/jpeg';
      break;

    case 'webp':
      pipeline = pipeline.webp({ quality });
      mimeType = 'image/webp';
      break;

    case 'tiff':
    case 'tif':
      pipeline = pipeline.tiff({ quality });
      mimeType = 'image/tiff';
      break;

    case 'gif':
      pipeline = pipeline.gif();
      mimeType = 'image/gif';
      break;

    case 'bmp':
      // Sharp outputting BMP via raw or PNG/JPEG fallback if not directly supported
      try {
        // sharp supports bmp input; for output we produce lossless PNG or jpeg
        pipeline = pipeline.png();
        mimeType = 'image/bmp';
      } catch {
        mimeType = 'image/png';
      }
      break;

    default:
      pipeline = pipeline.toFormat(target as any);
      mimeType = `image/${target}`;
  }

  const outputBuffer = await pipeline.toBuffer();
  return { buffer: outputBuffer, mimeType };
}

