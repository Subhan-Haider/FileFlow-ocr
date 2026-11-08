declare module 'adm-zip' {
  interface ZipEntry {
    entryName: string;
    name: string;
    isDirectory: boolean;
    header: {
      size: number;
      compressedSize: number;
      time?: Date | number;
    };
    getData(): Buffer;
  }

  export default class AdmZip {
    constructor(bufferOrPath?: Buffer | string);
    getEntries(): ZipEntry[];
    addFile(entryPath: string, content: Buffer, comment?: string): void;
    toBuffer(): Buffer;
    writeZip(targetPath?: string): void;
  }
}

declare module 'tar-stream' {
  import { Readable, Writable } from 'stream';

  export interface TarHeader {
    name: string;
    size: number;
    mode?: number;
    mtime?: Date;
    type?: string;
    linkname?: string;
    uname?: string;
    gname?: string;
  }

  export interface ExtractStream extends Writable {
    on(event: 'entry', listener: (header: TarHeader, stream: Readable, next: () => void) => void): this;
    on(event: 'finish', listener: () => void): this;
    on(event: 'error', listener: (err: Error) => void): this;
  }

  export interface PackStream extends Readable {
    entry(header: TarHeader, buffer?: Buffer, callback?: (err?: Error) => void): Writable;
    finalize(): void;
  }

  export function extract(): ExtractStream;
  export function pack(): PackStream;
}

declare module 'turndown' {
  export default class TurndownService {
    constructor(options?: {
      headingStyle?: 'setext' | 'atx';
      codeBlockStyle?: 'indented' | 'fenced';
    });
    turndown(html: string): string;
  }
}

