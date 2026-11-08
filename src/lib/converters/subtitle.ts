export interface SubtitleCue {
  id?: string;
  start: string;
  end: string;
  text: string;
}

/**
 * Parses SRT formatted text into structured cues
 */
export function parseSrt(srtContent: string): SubtitleCue[] {
  const normalized = srtContent.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const blocks = normalized.trim().split(/\n\s*\n/);
  const cues: SubtitleCue[] = [];

  for (const block of blocks) {
    const lines = block.split('\n');
    if (lines.length < 2) continue;

    let id: string | undefined;
    let timeLineIdx = 0;

    // First line is ID if numeric
    if (/^\d+$/.test(lines[0].trim())) {
      id = lines[0].trim();
      timeLineIdx = 1;
    }

    const timeLine = lines[timeLineIdx];
    if (!timeLine || !timeLine.includes('-->')) continue;

    const [start, end] = timeLine.split('-->').map((s) => s.trim());
    const textLines = lines.slice(timeLineIdx + 1).join('\n').trim();

    if (start && end && textLines) {
      cues.push({ id, start, end, text: textLines });
    }
  }

  return cues;
}

/**
 * Parses VTT formatted text into structured cues
 */
export function parseVtt(vttContent: string): SubtitleCue[] {
  const normalized = vttContent.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  // Strip WEBVTT header
  const clean = normalized.replace(/^WEBVTT[^\n]*\n+/i, '').trim();
  const blocks = clean.split(/\n\s*\n/);
  const cues: SubtitleCue[] = [];

  for (const block of blocks) {
    const lines = block.split('\n');
    if (lines.length < 1) continue;

    let id: string | undefined;
    let timeLineIdx = 0;

    if (!lines[0].includes('-->') && lines.length > 1 && lines[1].includes('-->')) {
      id = lines[0].trim();
      timeLineIdx = 1;
    }

    const timeLine = lines[timeLineIdx];
    if (!timeLine || !timeLine.includes('-->')) continue;

    const [start, endPart] = timeLine.split('-->').map((s) => s.trim());
    const end = endPart.split(/\s+/)[0]; // strip alignment settings if any
    const textLines = lines.slice(timeLineIdx + 1).join('\n').trim();

    if (start && end && textLines) {
      cues.push({ id, start, end, text: textLines });
    }
  }

  return cues;
}

/**
 * Converts Subtitle cues to VTT format
 */
export function cuesToVtt(cues: SubtitleCue[]): string {
  let out = 'WEBVTT\n\n';
  cues.forEach((cue, index) => {
    // VTT uses dot instead of comma for milliseconds: 00:00:01.000
    const start = cue.start.replace(',', '.');
    const end = cue.end.replace(',', '.');
    out += `${index + 1}\n${start} --> ${end}\n${cue.text}\n\n`;
  });
  return out.trim() + '\n';
}

/**
 * Converts Subtitle cues to SRT format
 */
export function cuesToSrt(cues: SubtitleCue[]): string {
  let out = '';
  cues.forEach((cue, index) => {
    // SRT uses comma for milliseconds: 00:00:01,000
    let start = cue.start.replace('.', ',');
    let end = cue.end.replace('.', ',');

    // Ensure 00: prefix if only mm:ss
    if (start.split(':').length === 2) start = '00:' + start;
    if (end.split(':').length === 2) end = '00:' + end;

    out += `${index + 1}\n${start} --> ${end}\n${cue.text}\n\n`;
  });
  return out.trim() + '\n';
}

/**
 * Converts subtitle buffer between formats (SRT, VTT, TXT, JSON)
 */
export async function convertSubtitle(
  inputBuffer: Buffer,
  fromExt: string,
  toExt: string
): Promise<{ buffer: Buffer; mimeType: string; extractedText?: string }> {
  const content = inputBuffer.toString('utf-8');
  const from = fromExt.toLowerCase();
  const to = toExt.toLowerCase();

  const cues = from === 'srt' ? parseSrt(content) : parseVtt(content);

  if (to === 'vtt') {
    const vttStr = cuesToVtt(cues);
    return {
      buffer: Buffer.from(vttStr, 'utf-8'),
      mimeType: 'text/vtt',
      extractedText: vttStr,
    };
  }

  if (to === 'srt') {
    const srtStr = cuesToSrt(cues);
    return {
      buffer: Buffer.from(srtStr, 'utf-8'),
      mimeType: 'application/x-subrip',
      extractedText: srtStr,
    };
  }

  if (to === 'json') {
    const jsonStr = JSON.stringify(cues, null, 2);
    return {
      buffer: Buffer.from(jsonStr, 'utf-8'),
      mimeType: 'application/json',
      extractedText: jsonStr,
    };
  }

  if (to === 'txt') {
    // Pure dialogue text without timestamps
    const dialogue = cues.map((c) => c.text).join('\n\n');
    return {
      buffer: Buffer.from(dialogue, 'utf-8'),
      mimeType: 'text/plain',
      extractedText: dialogue,
    };
  }

  throw new Error(`Unsupported subtitle conversion from .${from} to .${to}`);
}

