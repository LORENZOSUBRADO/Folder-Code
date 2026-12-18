import {
  ArrowLeftRight,
  Check,
  CloudUpload,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Folder,
  FolderInput,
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
import { useEffect, useMemo, useState } from 'react';
import { ContextMenuTarget, FileRecord, FolderRecord, ProjectRecord } from '../types';
import { DeviceSystemInfo } from '../utils/deviceSystem';
import { detectLanguage, formatBytes, formatDate, getFolderPathString } from '../utils/fileUtils';
import { FileIcon } from './FileIcon';

const QUICK_EXTS = ['py', 'js', 'ts', 'html', 'css', 'java', 'c', 'cpp', 'php', 'sql', 'json', 'md', 'txt'];

export function ContextMenuPopover({
  target,
  device,
  onClose,
  onOpenFolder,
  onOpenEditor,
  onOpenPortal,
  onPreview,
  onDownload,
  onToggleFavorite,
  onRenameFile,
  onRenameFolder,
  onTransferFile,
  onShareTarget,
  onPropertiesTarget,
  onDeleteFile,
  onRestoreFile,
  onDeleteFolder,
  onRestoreFolder,
}: {
  target: ContextMenuTarget | null;
  device: DeviceSystemInfo;
  onClose: () => void;
  onOpenFolder: (folder: FolderRecord) => void;
  onOpenEditor: (file: FileRecord) => void;
  onOpenPortal: (file: FileRecord) => void;
  onPreview: (file: FileRecord) => void;
  onDownload: (file: FileRecord) => void;
  onToggleFavorite: (file: FileRecord) => void;
  onRenameFile: (file: FileRecord) => void;
  onRenameFolder: (folder: FolderRecord) => void;
  onTransferFile: (file: FileRecord) => void;
  onShareTarget: (item: { kind: 'file'; file: FileRecord } | { kind: 'folder'; folder: FolderRecord }) => void;
  onPropertiesTarget: (item: { kind: 'file'; file: FileRecord } | { kind: 'folder'; folder: FolderRecord }) => void;
  onDeleteFile: (file: FileRecord) => void;
  onRestoreFile: (file: FileRecord) => void;
  onDeleteFolder: (folder: FolderRecord) => void;
  onRestoreFolder: (folder: FolderRecord) => void;
}) {
  useEffect(() => {
    if (!target) return;
    const close = () => onClose();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('click', close);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('keydown', onKey);
    };
  }, [target, onClose]);

  if (!target) return null;

  const isHtml =
    target.kind === 'file' &&
    (target.file.extension === 'html' || target.file.extension === 'htm');
  const isPdf =
    target.kind === 'file' &&
    (target.file.extension === 'pdf' || target.file.mimeType === 'application/pdf');

  const btnClass = device.isMobile
    ? 'w-full min-h-[44px] px-4 py-2.5 text-left text-slate-800 hover:bg-sky-50 flex items-center gap-3 text-sm rounded-xl'
    : 'w-full px-3.5 py-2 text-left text-slate-800 hover:bg-sky-50/80 flex items-center gap-2.5 text-sm';

  const dangerBtnClass = device.isMobile
    ? 'w-full min-h-[44px] px-4 py-2.5 text-left text-rose-600 hover:bg-rose-50 flex items-center gap-3 text-sm rounded-xl'
    : 'w-full px-3.5 py-2 text-left text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 text-sm';

  const menuContent =
    target.kind === 'folder' ? (
      target.folder.isTrashed ? (
        <>
          <button
            type="button"
            onClick={() => {
              onRestoreFolder(target.folder);
              onClose();
            }}
            className={btnClass}
          >
            <RotateCcw className="w-4 h-4 text-sky-600" aria-hidden="true" />
            <span>Restore Folder</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onPropertiesTarget({ kind: 'folder', folder: target.folder });
              onClose();
            }}
            className={btnClass}
          >
            <Info className="w-4 h-4 text-slate-500" aria-hidden="true" />
            <span>Info &amp; Properties</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onDeleteFolder(target.folder);
              onClose();
            }}
            className={dangerBtnClass}
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Delete Permanently</span>
          </button>
        </>
      ) : (
        <>
          <button
            type="button"
            onClick={() => {
              onOpenFolder(target.folder);
              onClose();
            }}
            className={btnClass}
          >
            <Eye className="w-4 h-4 text-sky-600" aria-hidden="true" />
            <span>Open Folder</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onShareTarget({ kind: 'folder', folder: target.folder });
              onClose();
            }}
            className={btnClass}
          >
            <Share2 className="w-4 h-4 text-slate-500" aria-hidden="true" />
            <span>Share</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onPropertiesTarget({ kind: 'folder', folder: target.folder });
              onClose();
            }}
            className={btnClass}
          >
            <Info className="w-4 h-4 text-slate-500" aria-hidden="true" />
            <span>Info &amp; Properties</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onRenameFolder(target.folder);
              onClose();
            }}
            disabled={Boolean(target.folder.isLocked)}
            className={`${btnClass} disabled:opacity-45 disabled:cursor-not-allowed`}
          >
            <Pencil className="w-4 h-4 text-slate-500" aria-hidden="true" />
            <span>Rename</span>
          </button>
          <div className="my-1 border-t border-slate-100" />
          {target.folder.isLocked ? (
            <div className="px-3.5 py-2 text-xs font-medium text-sky-700 flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Locked &amp; Undeletable</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                onDeleteFolder(target.folder);
                onClose();
              }}
              className={dangerBtnClass}
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>Delete</span>
            </button>
          )}
        </>
      )
    ) : target.file.isTrashed ? (
      <>
        <button
          type="button"
          onClick={() => {
            onRestoreFile(target.file);
            onClose();
          }}
          className={btnClass}
        >
          <RotateCcw className="w-4 h-4 text-sky-600" aria-hidden="true" />
          <span>Restore File</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onPropertiesTarget({ kind: 'file', file: target.file });
            onClose();
          }}
          className={btnClass}
        >
          <Info className="w-4 h-4 text-slate-500" aria-hidden="true" />
          <span>Info &amp; Properties</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onDeleteFile(target.file);
            onClose();
          }}
          className={dangerBtnClass}
        >
          <Trash2 className="w-4 h-4" aria-hidden="true" />
          <span>Delete Permanently</span>
        </button>
      </>
    ) : (
      <>
        {target.file.isCodeText && (
          <button
            type="button"
            onClick={() => {
              onOpenEditor(target.file);
              onClose();
            }}
            className={btnClass}
          >
            <Code2 className="w-4 h-4 text-sky-600" aria-hidden="true" />
            <span>{target.file.isLocked ? 'View in Code Studio' : 'Open in Code Studio'}</span>
          </button>
        )}
        {isHtml && (
          <button
            type="button"
            onClick={() => {
              onOpenPortal(target.file);
              onClose();
            }}
            className={btnClass}
          >
            <Globe className="w-4 h-4 text-sky-600" aria-hidden="true" />
            <span>Open in Website Portal</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            onPreview(target.file);
            onClose();
          }}
          className={btnClass}
        >
          <Eye className="w-4 h-4 text-slate-500" aria-hidden="true" />
          <span>{isPdf ? 'PDF View' : 'Preview'}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onTransferFile(target.file);
            onClose();
          }}
          className={btnClass}
        >
          <ArrowLeftRight className="w-4 h-4 text-sky-600" aria-hidden="true" />
          <span>Transfer File</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onShareTarget({ kind: 'file', file: target.file });
            onClose();
          }}
          className={btnClass}
        >
          <Share2 className="w-4 h-4 text-slate-500" aria-hidden="true" />
          <span>Share</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onPropertiesTarget({ kind: 'file', file: target.file });
            onClose();
          }}
          className={btnClass}
        >
          <Info className="w-4 h-4 text-slate-500" aria-hidden="true" />
          <span>Info &amp; Properties</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onDownload(target.file);
            onClose();
          }}
          className={btnClass}
        >
          <Download className="w-4 h-4 text-slate-500" aria-hidden="true" />
          <span>Download</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onToggleFavorite(target.file);
            onClose();
          }}
          className={btnClass}
        >
          <Star
            className={`w-4 h-4 ${
              target.file.isFavorite ? 'fill-amber-400 text-amber-500' : 'text-slate-500'
            }`}
            aria-hidden="true"
          />
          <span>{target.file.isFavorite ? 'Remove Favorite' : 'Add to Favorites'}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onRenameFile(target.file);
            onClose();
          }}
          disabled={Boolean(target.file.isLocked)}
          className={`${btnClass} disabled:opacity-45 disabled:cursor-not-allowed`}
        >
          <Pencil className="w-4 h-4 text-slate-500" aria-hidden="true" />
          <span>Rename</span>
        </button>
        <div className="my-1 border-t border-slate-100" />
        {target.file.isLocked ? (
          <div className="px-3.5 py-2 text-xs font-medium text-sky-700 flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Locked &amp; Undeletable</span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              onDeleteFile(target.file);
              onClose();
            }}
            className={dangerBtnClass}
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Delete</span>
          </button>
        )}
      </>
    );

  // Phone / Mobile Touch Bottom Sheet File Menu
  if (device.isMobile) {
    return (
      <div
        className="fixed inset-0 z-50 bg-slate-900/40 flex items-end"
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          role="menu"
          className="w-full bg-white rounded-t-3xl border-t border-sky-100 shadow-2xl px-4 pt-3 pb-6 max-h-[82vh] overflow-y-auto"
        >
          <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-3" />
          <div className="flex items-center justify-between gap-3 pb-3 mb-2 border-b border-slate-100">
            <div className="flex items-center gap-2.5 min-w-0">
              {target.kind === 'folder' ? (
                <Folder className="w-5 h-5 text-sky-600 fill-sky-500/20 shrink-0" aria-hidden="true" />
              ) : (
                <FileIcon
                  fileName={target.file.name}
                  mimeType={target.file.mimeType}
                  className="w-5 h-5 shrink-0"
                />
              )}
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 truncate">
                  {target.kind === 'folder' ? target.folder.name : target.file.name}
                </p>
                <p className="text-[11px] text-slate-500">
                  {device.osName} · Long-Press File Menu
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close file menu"
              className="p-2 rounded-full text-slate-400 hover:bg-slate-100"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-0.5">{menuContent}</div>
        </div>
      </div>
    );
  }

  // Desktop Floating Context Menu
  const left = Math.min(target.x, (typeof window !== 'undefined' ? window.innerWidth : 1000) - 240);
  const top = Math.min(target.y, (typeof window !== 'undefined' ? window.innerHeight : 800) - 420);

  return (
    <div
      style={{ left: Math.max(8, left), top: Math.max(8, top) }}
      onClick={(e) => e.stopPropagation()}
      className="fixed z-50 w-56 bg-white border border-slate-200 rounded-2xl shadow-xl py-1.5"
      role="menu"
    >
      {menuContent}
    </div>
  );
}

export function PropertiesModal({
  target,
  folders,
  projects,
  device,
  onClose,
}: {
  target: { kind: 'file'; file: FileRecord } | { kind: 'folder'; folder: FolderRecord } | null;
  folders: FolderRecord[];
  projects: ProjectRecord[];
  device: DeviceSystemInfo;
  onClose: () => void;
}) {
  if (!target) return null;

  const isFile = target.kind === 'file';
  const name = isFile ? target.file.name : target.folder.name;
  const location = isFile
    ? getFolderPathString(target.file.folderId, folders, projects)
    : getFolderPathString(target.folder.parentId, folders, projects);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5 min-w-0">
            {isFile ? (
              <FileIcon
                fileName={target.file.name}
                mimeType={target.file.mimeType}
                className="w-5 h-5 shrink-0"
              />
            ) : (
              <Folder className="w-5 h-5 text-sky-600 fill-sky-500/20 shrink-0" aria-hidden="true" />
            )}
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-slate-900 truncate">Info &amp; Properties</h2>
              <p className="text-xs text-slate-500 truncate">{name}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-800 hover:bg-slate-100"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <dl className="mt-4 space-y-3 text-xs">
          <div className="flex justify-between gap-4 py-1 border-b border-slate-50">
            <dt className="text-slate-500">Name</dt>
            <dd className="text-slate-900 font-medium text-right break-all">{name}</dd>
          </div>
          <div className="flex justify-between gap-4 py-1 border-b border-slate-50">
            <dt className="text-slate-500">Kind</dt>
            <dd className="text-slate-900 text-right">
              {isFile ? detectLanguage(target.file.name) : 'Folder'}
            </dd>
          </div>
          {isFile && (
            <>
              <div className="flex justify-between gap-4 py-1 border-b border-slate-50">
                <dt className="text-slate-500">Extension</dt>
                <dd className="text-slate-900 font-mono text-right">
                  {target.file.extension ? `.${target.file.extension}` : 'None'}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-1 border-b border-slate-50">
                <dt className="text-slate-500">MIME Type</dt>
                <dd className="text-slate-900 font-mono text-right break-all">
                  {target.file.mimeType}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-1 border-b border-slate-50">
                <dt className="text-slate-500">Size</dt>
                <dd className="text-slate-900 font-mono tabular-nums text-right">
                  {formatBytes(target.file.size)} ({target.file.size.toLocaleString()} bytes)
                </dd>
              </div>
            </>
          )}
          <div className="flex justify-between gap-4 py-1 border-b border-slate-50">
            <dt className="text-slate-500">Location</dt>
            <dd className="text-slate-900 text-right break-words">{location}</dd>
          </div>
          <div className="flex justify-between gap-4 py-1 border-b border-slate-50">
            <dt className="text-slate-500">Created</dt>
            <dd className="text-slate-900 tabular-nums text-right">
              {formatDate(isFile ? target.file.createdAt : target.folder.createdAt)}
            </dd>
          </div>
          <div className="flex justify-between gap-4 py-1 border-b border-slate-50">
            <dt className="text-slate-500">Modified</dt>
            <dd className="text-slate-900 tabular-nums text-right">
              {formatDate(isFile ? target.file.updatedAt : target.folder.updatedAt)}
            </dd>
          </div>
          <div className="flex justify-between gap-4 py-1 border-b border-slate-50">
            <dt className="text-slate-500">Device System</dt>
            <dd className="text-slate-900 text-right">
              {(isFile ? target.file.deviceSystem : target.folder.deviceSystem) ||
                `${device.osName} · ${device.formFactor}`}
            </dd>
          </div>
          <div className="flex justify-between gap-4 py-1">
            <dt className="text-slate-500">Protection</dt>
            <dd className={`text-right font-medium ${(isFile ? target.file.isLocked : target.folder.isLocked) ? 'text-sky-700' : 'text-slate-900'}`}>
              {(isFile ? target.file.isLocked : target.folder.isLocked)
                ? 'Locked · Undeletable'
                : 'Standard'}
            </dd>
          </div>
        </dl>

        <div className="flex justify-end mt-5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] px-4 py-2 rounded-full bg-sky-600 text-white text-xs font-medium hover:bg-sky-700"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

export function ShareModal({
  target,
  device,
  onClose,
  onDownload,
  onNotify,
}: {
  target: { kind: 'file'; file: FileRecord } | { kind: 'folder'; folder: FolderRecord } | null;
  device: DeviceSystemInfo;
  onClose: () => void;
  onDownload: (file: FileRecord) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [target]);

  if (!target) return null;

  const isFile = target.kind === 'file';
  const name = isFile ? target.file.name : target.folder.name;

  const handleNativeShare = async () => {
    if (!device.supportsNativeShare) {
      onNotify('info', 'Native phone share sheet is unavailable in this browser. Use Copy or Download.');
      return;
    }
    try {
      if (isFile) {
        const blob = target.file.isCodeText
          ? new Blob([target.file.textContent], {
              type: target.file.mimeType || 'text/plain;charset=utf-8',
            })
          : target.file.blob;

        if (blob && typeof File !== 'undefined') {
          const shareFile = new File([blob], target.file.name, {
            type: target.file.mimeType || 'application/octet-stream',
          });
          if (navigator.canShare && navigator.canShare({ files: [shareFile] })) {
            await navigator.share({
              title: target.file.name,
              text: `Shared from CodeVault (${device.osName})`,
              files: [shareFile],
            });
            onNotify('success', `Shared ${target.file.name}`);
            onClose();
            return;
          }
        }
        await navigator.share({
          title: target.file.name,
          text: target.file.isCodeText
            ? target.file.textContent
            : `${target.file.name} (${formatBytes(target.file.size)})`,
        });
      } else {
        await navigator.share({
          title: target.folder.name,
          text: `CodeVault Folder: ${target.folder.name}`,
        });
      }
      onNotify('success', `Shared ${name}`);
      onClose();
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      onNotify('error', 'Could not open system share sheet.');
    }
  };

  const handleCopy = async () => {
    const textToCopy = isFile
      ? target.file.isCodeText
        ? target.file.textContent
        : `${target.file.name} (${detectLanguage(target.file.name)}, ${formatBytes(target.file.size)})`
      : `Folder: ${target.folder.name}`;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      onNotify('success', isFile && target.file.isCodeText ? 'Copied source code to clipboard' : 'Copied details to clipboard');
    } catch {
      onNotify('error', 'Clipboard permission unavailable.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-white border border-slate-200 rounded-2xl w-full max-w-sm p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900">Share</h2>
            <p className="text-xs text-slate-500 truncate mt-0.5">{name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-800 hover:bg-slate-100"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-2.5">
          {device.supportsNativeShare && (
            <button
              type="button"
              onClick={() => void handleNativeShare()}
              className="w-full min-h-[42px] px-4 py-2 rounded-full bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 flex items-center justify-center gap-2"
            >
              <Share2 className="w-4 h-4" aria-hidden="true" />
              <span>Share via {device.osName} Sheet</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => void handleCopy()}
            className="w-full min-h-[42px] px-4 py-2 rounded-full border border-sky-200 bg-[#F4F9FF] text-sky-900 text-xs font-medium hover:bg-sky-100 flex items-center justify-center gap-2"
          >
            {copied ? (
              <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
            ) : (
              <Copy className="w-4 h-4 text-sky-600" aria-hidden="true" />
            )}
            <span>
              {copied
                ? 'Copied'
                : isFile && target.file.isCodeText
                  ? 'Copy Source Code'
                  : 'Copy Item Summary'}
            </span>
          </button>

          {isFile && (
            <button
              type="button"
              onClick={() => {
                onDownload(target.file);
                onClose();
              }}
              className="w-full min-h-[42px] px-4 py-2 rounded-full border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-50 flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Download Copy</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function TransferModal({
  file,
  folders,
  projects,
  driveConnected,
  onClose,
  onMoveOrCopy,
  onExportToDrive,
}: {
  file: FileRecord | null;
  folders: FolderRecord[];
  projects: ProjectRecord[];
  driveConnected: boolean;
  onClose: () => void;
  onMoveOrCopy: (mode: 'move' | 'copy', file: FileRecord, destinationFolderId: string | null) => Promise<void>;
  onExportToDrive: (file: FileRecord) => void;
}) {
  const [actionMode, setActionMode] = useState<'move' | 'copy'>('move');
  const [targetId, setTargetId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (file) {
      setTargetId(file.folderId || '');
      setActionMode(file.isLocked ? 'copy' : 'move');
    }
  }, [file]);

  if (!file) return null;

  const activeFolders = folders.filter((f) => !f.isTrashed);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await onMoveOrCopy(actionMode, file, targetId || null);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900">Transfer File</h2>
            <p className="text-xs text-slate-500 truncate mt-0.5">{file.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-800 hover:bg-slate-100"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-full bg-[#F4F9FF] border border-sky-100">
            <button
              type="button"
              disabled={Boolean(file.isLocked)}
              onClick={() => setActionMode('move')}
              className={`min-h-[36px] rounded-full text-xs font-medium flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                actionMode === 'move' ? 'bg-sky-600 text-white' : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <FolderInput className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Move</span>
            </button>
            <button
              type="button"
              onClick={() => setActionMode('copy')}
              className={`min-h-[36px] rounded-full text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
                actionMode === 'copy' ? 'bg-sky-600 text-white' : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Duplicate</span>
            </button>
          </div>

          {file.isLocked && (
            <p className="text-[11px] text-sky-700 bg-[#F4F9FF] border border-sky-100 rounded-xl px-3 py-2 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Locked file: you can duplicate it or export to Google Drive, but the original stays in place.</span>
            </p>
          )}

          <div>
            <label htmlFor="transfer-dest-folder" className="block text-xs font-medium text-slate-700 mb-1.5">
              Destination CodeVault folder
            </label>
            <select
              id="transfer-dest-folder"
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="">All Files (Root)</option>
              {activeFolders.map((f) => (
                <option key={f.id} value={f.id}>
                  {getFolderPathString(f.id, folders, projects)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-4 py-2 rounded-full border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[40px] px-4 py-2 rounded-full bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 disabled:opacity-50"
            >
              {submitting ? 'Transferring...' : actionMode === 'move' ? 'Move File' : 'Copy File'}
            </button>
          </div>
        </form>

        <div className="mt-4 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={() => {
              onClose();
              onExportToDrive(file);
            }}
            className="w-full min-h-[40px] px-4 py-2 rounded-full border border-sky-200 bg-[#F4F9FF] text-sky-900 text-xs font-medium hover:bg-sky-100 flex items-center justify-center gap-2"
          >
            <CloudUpload className="w-4 h-4 text-sky-600" aria-hidden="true" />
            <span>{driveConnected ? 'Export to Google Drive' : 'Connect & Export to Google Drive'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function NewFileModal({
  open,
  defaultFolderId,
  folders,
  projects,
  onClose,
  onCreate,
}: {
  open: boolean;
  defaultFolderId: string | null;
  folders: FolderRecord[];
  projects: ProjectRecord[];
  onClose: () => void;
  onCreate: (name: string, folderId: string | null) => Promise<void>;
}) {
  const [name, setName] = useState('app.js');
  const [folderId, setFolderId] = useState<string>(defaultFolderId || '');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setName('script.py');
      setFolderId(defaultFolderId || '');
    }
  }, [open, defaultFolderId]);

  if (!open) return null;

  const activeFolders = folders.filter((f) => !f.isTrashed);

  const applyExtension = (ext: string) => {
    const base = name.includes('.') ? name.slice(0, name.lastIndexOf('.')) : name || 'untitled';
    setName(`${base}.${ext}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onCreate(name.trim(), folderId || null);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-slate-900">New File</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-800 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="new-file-name" className="block text-xs font-medium text-slate-700 mb-1.5">
              File name with extension
            </label>
            <input
              id="new-file-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. main.py or index.html"
              autoFocus
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div>
            <p className="text-xs text-slate-500 mb-1.5">Quick extensions</p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_EXTS.map((ext) => (
                <button
                  key={ext}
                  type="button"
                  onClick={() => applyExtension(ext)}
                  className="px-2 py-1 rounded-md border border-slate-200 bg-slate-50 text-xs font-mono text-slate-700 hover:bg-sky-50"
                >
                  .{ext}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="new-file-folder" className="block text-xs font-medium text-slate-700 mb-1.5">
              Destination folder
            </label>
            <select
              id="new-file-folder"
              value={folderId}
              onChange={(e) => setFolderId(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="">All Files (Root)</option>
              {activeFolders.map((f) => (
                <option key={f.id} value={f.id}>
                  {getFolderPathString(f.id, folders, projects)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-4 py-2 rounded-full border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim() || submitting}
              className="min-h-[40px] px-4 py-2 rounded-full bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 disabled:opacity-50"
            >
              {submitting ? 'Creating...' : 'Create File'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function NewFolderModal({
  open,
  defaultParentId,
  folders,
  projects,
  onClose,
  onCreate,
}: {
  open: boolean;
  defaultParentId: string | null;
  folders: FolderRecord[];
  projects: ProjectRecord[];
  onClose: () => void;
  onCreate: (name: string, parentId: string | null) => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [parentId, setParentId] = useState<string>(defaultParentId || '');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setName('');
      setParentId(defaultParentId || '');
    }
  }, [open, defaultParentId]);

  if (!open) return null;

  const activeFolders = folders.filter((f) => !f.isTrashed);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onCreate(name.trim(), parentId || null);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-slate-900">New Folder</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-800 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="new-folder-name" className="block text-xs font-medium text-slate-700 mb-1.5">
              Folder name
            </label>
            <input
              id="new-folder-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. src, assets, lab-exercises"
              autoFocus
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div>
            <label htmlFor="new-folder-parent" className="block text-xs font-medium text-slate-700 mb-1.5">
              Location
            </label>
            <select
              id="new-folder-parent"
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="">All Files (Root)</option>
              {activeFolders.map((f) => (
                <option key={f.id} value={f.id}>
                  {getFolderPathString(f.id, folders, projects)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-4 py-2 rounded-full border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim() || submitting}
              className="min-h-[40px] px-4 py-2 rounded-full bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 disabled:opacity-50"
            >
              {submitting ? 'Creating...' : 'Create Folder'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function NewProjectModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (name: string, description: string) => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setName('');
      setDescription('');
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onCreate(name.trim(), description.trim());
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-slate-900">New Project</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-800 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="project-name" className="block text-xs font-medium text-slate-700 mb-1.5">
              Project name
            </label>
            <input
              id="project-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Portfolio Website, Algorithms Lab"
              autoFocus
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div>
            <label htmlFor="project-desc" className="block text-xs font-medium text-slate-700 mb-1.5">
              Description
            </label>
            <textarea
              id="project-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Brief notes about this coding project..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-4 py-2 rounded-full border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim() || submitting}
              className="min-h-[40px] px-4 py-2 rounded-full bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 disabled:opacity-50"
            >
              {submitting ? 'Creating...' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function RenameModal({
  initialName,
  label,
  onClose,
  onRename,
}: {
  initialName: string | null;
  label: string;
  onClose: () => void;
  onRename: (newName: string) => Promise<void>;
}) {
  const [name, setName] = useState(initialName || '');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialName !== null) setName(initialName);
  }, [initialName]);

  if (initialName === null) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onRename(name.trim());
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-white border border-slate-200 rounded-2xl w-full max-w-sm p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-slate-900">Rename {label}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-800 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
            className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-4 py-2 rounded-full border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim() || submitting}
              className="min-h-[40px] px-4 py-2 rounded-full bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Save Name'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function PreviewModal({
  file,
  onClose,
  onOpenEditor,
  onOpenPortal,
  onDownload,
}: {
  file: FileRecord | null;
  onClose: () => void;
  onOpenEditor: (file: FileRecord) => void;
  onOpenPortal: (file: FileRecord) => void;
  onDownload: (file: FileRecord) => void;
}) {
  const objectUrl = useMemo(() => {
    if (!file || file.isCodeText || !file.blob) return '';
    return URL.createObjectURL(file.blob);
  }, [file]);

  useEffect(() => {
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [objectUrl]);

  if (!file) return null;

  const isImage = file.mimeType.startsWith('image/');
  const isPdf = file.mimeType === 'application/pdf' || file.extension === 'pdf';
  const isHtml = file.extension === 'html' || file.extension === 'htm';
  const isAudio = file.mimeType.startsWith('audio/');
  const isVideo = file.mimeType.startsWith('video/');

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-white border border-slate-200 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-slate-200 bg-[#F8FBFF] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileIcon fileName={file.name} mimeType={file.mimeType} className="w-5 h-5 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-slate-900 truncate">
                {isPdf ? `PDF View · ${file.name}` : file.name}
              </h2>
              <p className="text-xs text-slate-500 tabular-nums">
                {detectLanguage(file.name)} · {formatBytes(file.size)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {file.isCodeText && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenEditor(file);
                }}
                className="min-h-[36px] px-3 py-1.5 rounded-full bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 flex items-center gap-1.5"
              >
                <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Code Studio</span>
              </button>
            )}
            {isHtml && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPortal(file);
                }}
                className="min-h-[36px] px-3 py-1.5 rounded-full border border-sky-200 bg-white text-sky-900 text-xs font-medium hover:bg-sky-50 flex items-center gap-1.5"
              >
                <Globe className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                <span>Website Portal</span>
              </button>
            )}
            {isPdf && objectUrl && (
              <a
                href={objectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[36px] px-3 py-1.5 rounded-full border border-sky-200 bg-white text-sky-900 text-xs font-medium hover:bg-sky-50 inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                <span>Open PDF Tab</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => onDownload(file)}
              className="min-h-[36px] px-3 py-1.5 rounded-full border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="p-1.5 rounded-full text-slate-400 hover:text-slate-800 hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-4 bg-[#F4F9FF] flex items-center justify-center">
          {file.isCodeText ? (
            <pre className="w-full h-full max-h-[68vh] overflow-auto bg-white border border-slate-200 rounded-xl p-4 text-xs font-mono text-slate-800 whitespace-pre-wrap break-words">
              {file.textContent || '(Empty file)'}
            </pre>
          ) : isImage && objectUrl ? (
            <img
              src={objectUrl}
              alt={file.name}
              className="max-w-full max-h-[68vh] rounded-xl border border-slate-200 object-contain bg-white"
            />
          ) : isPdf && objectUrl ? (
            <div className="w-full h-[70vh] flex flex-col gap-2">
              <object
                data={objectUrl}
                type="application/pdf"
                className="w-full flex-1 rounded-xl border border-sky-100 bg-white"
              >
                <iframe
                  src={objectUrl}
                  title={`PDF View: ${file.name}`}
                  className="w-full h-full rounded-xl border border-sky-100 bg-white"
                />
              </object>
              <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
                <span className="flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                  <span>PDF View · Use Open PDF Tab or Download if mobile inline viewer is restricted.</span>
                </span>
              </div>
            </div>
          ) : isAudio && objectUrl ? (
            <audio controls src={objectUrl} className="w-full max-w-md" />
          ) : isVideo && objectUrl ? (
            <video controls src={objectUrl} className="max-w-full max-h-[68vh] rounded-xl bg-black" />
          ) : (
            <div className="text-center py-10 px-4 max-w-sm">
              <FileIcon fileName={file.name} mimeType={file.mimeType} className="w-10 h-10 mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-900">Preview not available for this format</p>
              <p className="text-xs text-slate-500 mt-1">
                {detectLanguage(file.name)} · {formatBytes(file.size)} · Modified {formatDate(file.updatedAt)}
              </p>
              <button
                type="button"
                onClick={() => onDownload(file)}
                className="mt-4 min-h-[40px] px-4 py-2 rounded-full bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 inline-flex items-center gap-2"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download File</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel,
  destructive = false,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4" onClick={onCancel}>
      <div
        className="bg-white border border-slate-200 rounded-2xl w-full max-w-sm p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        <p className="text-sm text-slate-600 mt-1.5">{message}</p>
        <div className="flex justify-end gap-2 mt-5">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[40px] px-4 py-2 rounded-full border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[40px] px-4 py-2 rounded-full text-sm font-medium text-white ${
              destructive ? 'bg-rose-600 hover:bg-rose-700' : 'bg-sky-600 hover:bg-sky-700'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
