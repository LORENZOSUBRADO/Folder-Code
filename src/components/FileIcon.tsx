import {
  File,
  FileArchive,
  FileAudio,
  FileCode2,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
} from 'lucide-react';
import { getExtension } from '../utils/fileUtils';

interface FileIconProps {
  fileName: string;
  mimeType?: string;
  className?: string;
}

export function FileIcon({ fileName, mimeType = '', className = 'w-5 h-5' }: FileIconProps) {
  const ext = getExtension(fileName);

  if (mimeType.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(ext)) {
    return <FileImage className={`${className} text-sky-600`} aria-hidden="true" />;
  }
  if (mimeType.startsWith('video/') || ['mp4', 'webm', 'mov'].includes(ext)) {
    return <FileVideo className={`${className} text-violet-600`} aria-hidden="true" />;
  }
  if (mimeType.startsWith('audio/') || ['mp3', 'wav', 'ogg'].includes(ext)) {
    return <FileAudio className={`${className} text-amber-600`} aria-hidden="true" />;
  }
  if (ext === 'zip' || ext === 'rar' || ext === 'tar' || ext === 'gz' || mimeType === 'application/zip') {
    return <FileArchive className={`${className} text-amber-700`} aria-hidden="true" />;
  }
  if (ext === 'csv' || ext === 'xlsx' || ext === 'xls') {
    return <FileSpreadsheet className={`${className} text-emerald-600`} aria-hidden="true" />;
  }
  if (
    ['c', 'cpp', 'cc', 'java', 'py', 'js', 'jsx', 'ts', 'tsx', 'html', 'htm', 'css', 'php', 'sql', 'json', 'xml', 'sh'].includes(
      ext,
    )
  ) {
    return <FileCode2 className={`${className} text-sky-600`} aria-hidden="true" />;
  }
  if (ext === 'pdf' || ext === 'doc' || ext === 'docx' || ext === 'txt' || ext === 'md' || mimeType.startsWith('text/')) {
    return <FileText className={`${className} text-slate-600`} aria-hidden="true" />;
  }

  return <File className={`${className} text-slate-500`} aria-hidden="true" />;
}
