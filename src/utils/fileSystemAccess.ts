export interface FileSystemFileHandleLike {
  name: string;
  getFile: () => Promise<File>;
  createWritable: () => Promise<{
    write: (data: string | Blob) => Promise<void>;
    close: () => Promise<void>;
  }>;
}

interface FileSystemDirectoryHandleLike {
  name: string;
  values: () => AsyncIterable<{ kind: 'file' | 'directory'; name: string } & Partial<FileSystemFileHandleLike>>;
}

interface WindowWithFSA extends Window {
  showOpenFilePicker?: (options?: { multiple?: boolean }) => Promise<FileSystemFileHandleLike[]>;
  showDirectoryPicker?: () => Promise<FileSystemDirectoryHandleLike>;
  showSaveFilePicker?: (options?: { suggestedName?: string }) => Promise<FileSystemFileHandleLike>;
}

const handleCache = new Map<string, FileSystemFileHandleLike>();

export function isFileSystemAccessSupported(): boolean {
  return typeof window !== 'undefined' && 'showOpenFilePicker' in window;
}

export function setLinkedFileHandle(fileId: string, handle: FileSystemFileHandleLike): void {
  handleCache.set(fileId, handle);
}

export function getLinkedFileHandle(fileId: string): FileSystemFileHandleLike | undefined {
  return handleCache.get(fileId);
}

export async function pickLocalFilesWithFSA(): Promise<
  { file: File; handle: FileSystemFileHandleLike }[]
> {
  const win = window as WindowWithFSA;
  if (!win.showOpenFilePicker) {
    throw new Error('File System Access API is not supported in this browser.');
  }
  const handles = await win.showOpenFilePicker({ multiple: true });
  const results: { file: File; handle: FileSystemFileHandleLike }[] = [];
  for (const handle of handles) {
    const file = await handle.getFile();
    results.push({ file, handle });
  }
  return results;
}

export async function pickLocalDirectoryWithFSA(): Promise<{
  directoryName: string;
  files: { file: File; handle: FileSystemFileHandleLike }[];
}> {
  const win = window as WindowWithFSA;
  if (!win.showDirectoryPicker) {
    throw new Error('Directory picker is not supported in this browser.');
  }
  const dirHandle = await win.showDirectoryPicker();
  const files: { file: File; handle: FileSystemFileHandleLike }[] = [];
  for await (const entry of dirHandle.values()) {
    if (entry.kind === 'file' && entry.getFile && entry.createWritable) {
      const handle = entry as FileSystemFileHandleLike;
      const file = await handle.getFile();
      files.push({ file, handle });
    }
  }
  return { directoryName: dirHandle.name, files };
}

export async function writeBackToHandle(fileId: string, textContent: string): Promise<boolean> {
  const handle = handleCache.get(fileId);
  if (!handle) return false;
  const writable = await handle.createWritable();
  await writable.write(textContent);
  await writable.close();
  return true;
}

export async function saveAsWithFSA(suggestedName: string, content: string | Blob): Promise<boolean> {
  const win = window as WindowWithFSA;
  if (!win.showSaveFilePicker) return false;
  const handle = await win.showSaveFilePicker({ suggestedName });
  const writable = await handle.createWritable();
  await writable.write(content);
  await writable.close();
  return true;
}
