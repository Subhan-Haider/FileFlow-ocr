// Lightweight client-side file queue transfer between Home and Convert Files pages

let pendingFiles: File[] = [];

export function setPendingFiles(files: File[]): void {
  pendingFiles = [...files];
}

export function getPendingFiles(): File[] {
  const files = [...pendingFiles];
  pendingFiles = []; // drain queue
  return files;
}

