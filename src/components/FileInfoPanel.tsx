import {
  ArrowLeftRight,
  Code2,
  Download,
  Eye,
  Globe,
  Info,
  Lock,
  Pencil,
  RotateCcw,
  Share2,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { FileRecord, FolderRecord, ProjectRecord } from '../types';
import {
  detectLanguage,
  formatBytes,
  formatDate,
  getFolderPathString,
} from '../utils/fileUtils';
import { FileIcon } from './FileIcon';

interface FileInfoPanelProps {
  file: FileRecord | null;
  folders: FolderRecord[];
  projects: ProjectRecord[];
  onClose: () => void;
  onOpenEditor: (file: FileRecord) => void;
  onOpenPortal: (file: FileRecord) => void;
  onPreview: (file: FileRecord) => void;
  onDownload: (file: FileRecord) => void;
  onToggleFavorite: (file: FileRecord) => void;
  onRename: (file: FileRecord) => void;
  onTransfer: (file: FileRecord) => void;
  onShare: (file: FileRecord) => void;
  onProperties: (file: FileRecord) => void;
  onDelete: (file: FileRecord) => void;
  onRestore?: (file: FileRecord) => void;
}

export function FileInfoPanel({
  file,
  folders,
  projects,
  onClose,
  onOpenEditor,
  onOpenPortal,
  onPreview,
  onDownload,
  onToggleFavorite,
  onRename,
  onTransfer,
  onShare,
  onProperties,
  onDelete,
  onRestore,
}: FileInfoPanelProps) {
  if (!file) {
    return (
      <aside className="hidden xl:flex flex-col w-72 shrink-0 bg-white border-l border-sky-100 p-6 justify-center text-center">
        <p className="text-sm font-medium text-slate-700">No file selected</p>
        <p className="text-xs text-slate-500 mt-1">
          Select a file to inspect its properties, or long-press any item on touch devices.
        </p>
      </aside>
    );
  }

  const location = getFolderPathString(file.folderId, folders, projects);
  const language = detectLanguage(file.name);
  const isHtml = file.extension === 'html' || file.extension === 'htm';
  const isPdf = file.extension === 'pdf' || file.mimeType === 'application/pdf';

  return (
    <aside
      aria-label="File Information Panel"
      className="flex flex-col h-full bg-white border-l border-sky-100 w-full sm:w-80 xl:w-72 shrink-0 overflow-y-auto"
    >
      <div className="h-14 px-4 border-b border-slate-100 flex items-center justify-between shrink-0">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
          File Info
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close file information panel"
          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full text-slate-400 hover:text-slate-800 hover:bg-sky-50"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="p-4 space-y-5 flex-1">
        {/* File Header */}
        <div className="flex items-start gap-3 pb-4 border-b border-slate-100">
          <div className="w-10 h-10 rounded-xl bg-sky-50 flex items-center justify-center shrink-0">
            <FileIcon fileName={file.name} mimeType={file.mimeType} className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold text-slate-900 break-words">{file.name}</h3>
            <p className="text-xs text-slate-500 mt-0.5">{language}</p>
          </div>
        </div>

        {/* Metadata List */}
        <dl className="space-y-3 text-xs">
          <div>
            <dt className="text-slate-500">File name</dt>
            <dd className="text-slate-900 font-medium mt-0.5 break-all">{file.name}</dd>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <dt className="text-slate-500">Extension</dt>
              <dd className="text-slate-900 font-mono mt-0.5">
                {file.extension ? `.${file.extension}` : 'None'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">File size</dt>
              <dd className="text-slate-900 font-mono tabular-nums mt-0.5">
                {formatBytes(file.size)}
              </dd>
            </div>
          </div>
          <div>
            <dt className="text-slate-500">Date modified</dt>
            <dd className="text-slate-900 tabular-nums mt-0.5">{formatDate(file.updatedAt)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">File location</dt>
            <dd className="text-slate-900 mt-0.5 break-words">{location}</dd>
          </div>
          <div>
            <dt className="text-slate-500">
              {file.isCodeText ? 'Programming language' : 'File type'}
            </dt>
            <dd className="text-slate-900 font-medium mt-0.5">{language}</dd>
          </div>
          {file.isLocked && (
            <div>
              <dt className="text-slate-500">Protection</dt>
              <dd className="text-sky-700 font-medium mt-0.5 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Locked · Undeletable</span>
              </dd>
            </div>
          )}
        </dl>

        {/* Actions */}
        <div className="pt-4 border-t border-slate-100 space-y-2">
          {!file.isTrashed ? (
            <>
              {file.isCodeText ? (
                <button
                  type="button"
                  onClick={() => onOpenEditor(file)}
                  className="w-full min-h-[40px] px-3 py-2 rounded-full bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 transition-colors flex items-center justify-center gap-2"
                >
                  <Code2 className="w-4 h-4" aria-hidden="true" />
                  <span>{file.isLocked ? 'View in Code Studio' : 'Open in Code Studio'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onPreview(file)}
                  className="w-full min-h-[40px] px-3 py-2 rounded-full bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 transition-colors flex items-center justify-center gap-2"
                >
                  <Eye className="w-4 h-4" aria-hidden="true" />
                  <span>{isPdf ? 'Open PDF View' : 'Preview File'}</span>
                </button>
              )}

              {isHtml && (
                <button
                  type="button"
                  onClick={() => onOpenPortal(file)}
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-full border border-sky-200 bg-[#F4F9FF] text-sky-900 text-xs font-medium hover:bg-sky-100 flex items-center justify-center gap-2"
                >
                  <Globe className="w-4 h-4 text-sky-600" aria-hidden="true" />
                  <span>Open in Website Portal</span>
                </button>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onTransfer(file)}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-medium hover:bg-sky-50 flex items-center justify-center gap-1.5"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                  <span>Transfer</span>
                </button>
                <button
                  type="button"
                  onClick={() => onShare(file)}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-medium hover:bg-sky-50 flex items-center justify-center gap-1.5"
                >
                  <Share2 className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                  <span>Share</span>
                </button>
                <button
                  type="button"
                  onClick={() => onProperties(file)}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-medium hover:bg-sky-50 flex items-center justify-center gap-1.5"
                >
                  <Info className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                  <span>Properties</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDownload(file)}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-medium hover:bg-sky-50 flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFavorite(file)}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-medium hover:bg-sky-50 flex items-center justify-center gap-1.5"
                >
                  <Star
                    className={`w-3.5 h-3.5 ${
                      file.isFavorite ? 'fill-amber-400 text-amber-500' : 'text-slate-500'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{file.isFavorite ? 'Favorited' : 'Favorite'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRename(file)}
                  disabled={Boolean(file.isLocked)}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-medium hover:bg-sky-50 disabled:opacity-45 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Rename</span>
                </button>
              </div>

              {file.isLocked ? (
                <div className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-sky-100 bg-[#F4F9FF] text-sky-800 text-xs font-medium flex items-center justify-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Locked &amp; Undeletable</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onDelete(file)}
                  className="w-full min-h-[38px] px-2.5 py-1.5 rounded-xl border border-rose-200 text-rose-700 text-xs font-medium hover:bg-rose-50 flex items-center justify-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              )}
            </>
          ) : (
            <div className="space-y-2">
              {onRestore && (
                <button
                  type="button"
                  onClick={() => onRestore(file)}
                  className="w-full min-h-[40px] px-3 py-2 rounded-full bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Restore File</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onDelete(file)}
                className="w-full min-h-[40px] px-3 py-2 rounded-full border border-rose-200 text-rose-700 text-xs font-medium hover:bg-rose-50 flex items-center justify-center gap-2"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>Delete Permanently</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
