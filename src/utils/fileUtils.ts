import { FileRecord, FolderRecord, ProjectRecord } from '../types';

export const CODE_TEXT_EXTENSIONS = new Set([
  'c',
  'cpp',
  'cc',
  'cxx',
  'h',
  'hpp',
  'java',
  'py',
  'js',
  'mjs',
  'cjs',
  'jsx',
  'ts',
  'tsx',
  'html',
  'htm',
  'css',
  'scss',
  'php',
  'sql',
  'json',
  'xml',
  'svg',
  'txt',
  'md',
  'markdown',
  'yaml',
  'yml',
  'sh',
  'env',
  'csv',
]);

export function getExtension(fileName: string): string {
  const parts = fileName.trim().split('.');
  if (parts.length < 2) return '';
  return (parts.pop() || '').toLowerCase();
}

export function isCodeOrTextFile(fileName: string, mimeType = ''): boolean {
  const ext = getExtension(fileName);
  if (CODE_TEXT_EXTENSIONS.has(ext)) return true;
  if (mimeType.startsWith('text/')) return true;
  if (
    mimeType === 'application/json' ||
    mimeType === 'application/xml' ||
    mimeType === 'application/javascript' ||
    mimeType === 'application/x-httpd-php'
  ) {
    return true;
  }
  return false;
}

export function detectLanguage(fileName: string): string {
  const ext = getExtension(fileName);
  const map: Record<string, string> = {
    c: 'C',
    cpp: 'C++',
    cc: 'C++',
    cxx: 'C++',
    h: 'C/C++ Header',
    hpp: 'C++ Header',
    java: 'Java',
    py: 'Python',
    js: 'JavaScript',
    mjs: 'JavaScript',
    cjs: 'JavaScript',
    jsx: 'JavaScript (JSX)',
    ts: 'TypeScript',
    tsx: 'TypeScript (TSX)',
    html: 'HTML',
    htm: 'HTML',
    css: 'CSS',
    scss: 'SCSS',
    php: 'PHP',
    sql: 'SQL',
    json: 'JSON',
    xml: 'XML',
    svg: 'SVG / XML',
    txt: 'Plain Text',
    md: 'Markdown',
    markdown: 'Markdown',
    yaml: 'YAML',
    yml: 'YAML',
    sh: 'Shell',
    csv: 'CSV',
    pdf: 'PDF Document',
    doc: 'Word Document',
    docx: 'Word Document',
    zip: 'ZIP Archive',
    png: 'PNG Image',
    jpg: 'JPEG Image',
    jpeg: 'JPEG Image',
    gif: 'GIF Image',
    webp: 'WebP Image',
  };
  return map[ext] || (ext ? ext.toUpperCase() : 'File');
}

export function getMimeTypeForName(fileName: string, fallback = 'application/octet-stream'): string {
  const ext = getExtension(fileName);
  const map: Record<string, string> = {
    c: 'text/x-c',
    cpp: 'text/x-c++src',
    java: 'text/x-java-source',
    py: 'text/x-python',
    js: 'application/javascript',
    ts: 'text/typescript',
    html: 'text/html',
    css: 'text/css',
    php: 'application/x-httpd-php',
    sql: 'application/sql',
    json: 'application/json',
    xml: 'application/xml',
    txt: 'text/plain',
    md: 'text/markdown',
    pdf: 'application/pdf',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    gif: 'image/gif',
    webp: 'image/webp',
    svg: 'image/svg+xml',
    zip: 'application/zip',
  };
  return map[ext] || fallback || 'application/octet-stream';
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, idx);
  return `${value >= 10 || idx === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[idx]}`;
}

export function formatDate(ms: number): string {
  if (!ms) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(ms));
}

export function getFolderPathString(
  folderId: string | null,
  folders: FolderRecord[],
  projects: ProjectRecord[],
): string {
  if (!folderId) return 'All Files';
  const parts: string[] = [];
  let currentId: string | null = folderId;
  const visited = new Set<string>();
  while (currentId && !visited.has(currentId)) {
    visited.add(currentId);
    const folder = folders.find((f) => f.id === currentId);
    if (!folder) break;
    parts.unshift(folder.name);
    currentId = folder.parentId;
  }
  if (parts.length === 0) return 'All Files';
  const firstFolder = folders.find((f) => f.id === folderId);
  if (firstFolder?.projectId) {
    const project = projects.find((p) => p.id === firstFolder.projectId);
    if (project && parts[0] !== project.name) {
      return `Projects / ${parts.join(' / ')}`;
    }
  }
  return `All Files / ${parts.join(' / ')}`;
}

export function getFileTemplate(fileName: string): string {
  const ext = getExtension(fileName);
  switch (ext) {
    case 'py':
      return '# Python script\n\ndef main():\n  print("Hello from CodeVault")\n\nif __name__ == "__main__":\n  main()\n';
    case 'js':
      return '// JavaScript file\n\nfunction main() {\n  console.log("Hello from CodeVault");\n}\n\nmain();\n';
    case 'ts':
      return '// TypeScript file\n\nfunction greet(name: string): string {\n  return `Hello, ${name}`;\n}\n\nconsole.log(greet("CodeVault"));\n';
    case 'html':
      return '<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <title>Document</title>\n</head>\n<body>\n  <h1>Hello World</h1>\n</body>\n</html>\n';
    case 'css':
      return '/* Stylesheet */\n\nbody {\n  margin: 0;\n  font-family: system-ui, sans-serif;\n}\n';
    case 'java':
      return 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("Hello from CodeVault");\n  }\n}\n';
    case 'c':
      return '#include <stdio.h>\n\nint main() {\n  printf("Hello from CodeVault\\n");\n  return 0;\n}\n';
    case 'cpp':
      return '#include <iostream>\n\nint main() {\n  std::cout << "Hello from CodeVault" << std::endl;\n  return 0;\n}\n';
    case 'php':
      return '<?php\necho "Hello from CodeVault";\n';
    case 'sql':
      return '-- SQL Query\nSELECT id, name\nFROM items\nORDER BY name ASC;\n';
    case 'json':
      return '{\n  "name": "codevault-item",\n  "version": "1.0.0"\n}\n';
    case 'md':
      return '# Notes\n\nWrite your documentation here.\n';
    default:
      return '';
  }
}

export function triggerDownload(file: FileRecord): void {
  const blob = file.isCodeText
    ? new Blob([file.textContent], { type: file.mimeType || 'text/plain;charset=utf-8' })
    : file.blob || new Blob([], { type: file.mimeType || 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = file.name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
