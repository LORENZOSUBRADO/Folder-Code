import { CloudDownload, CloudUpload, RefreshCw, Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  downloadDriveFile,
  DriveFileSummary,
  exportFileToDrive,
  listDriveFiles,
} from '../services/googleDrive';
import { FileRecord } from '../types';
import { formatBytes, formatDate } from '../utils/fileUtils';
import { FileIcon } from './FileIcon';

export function DriveImportModal({
  open,
  accessToken,
  onClose,
  onReconnectRequired,
  onImportedFile,
}: {
  open: boolean;
  accessToken: string | null;
  onClose: () => void;
  onReconnectRequired: () => void;
  onImportedFile: (file: File) => Promise<void>;
}) {
  const [files, setFiles] = useState<DriveFileSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [importingId, setImportingId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  const loadFiles = async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const list = await listDriveFiles(accessToken);
      setFiles(list);
    } catch (err) {
      if (err instanceof Error && err.message === 'DRIVE_UNAUTHORIZED') {
        onReconnectRequired();
        onClose();
        return;
      }
      setError(err instanceof Error ? err.message : 'Unable to load files from Google Drive.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && accessToken) {
      setQuery('');
      void loadFiles();
    }
  }, [open, accessToken]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return files;
    return files.filter((f) => f.name.toLowerCase().includes(q));
  }, [files, query]);

  if (!open) return null;

  const handleImport = async (driveFile: DriveFileSummary) => {
    if (!accessToken || importingId) return;
    setImportingId(driveFile.id);
    setError(null);
    try {
      const { file } = await downloadDriveFile(accessToken, driveFile);
      await onImportedFile(file);
    } catch (err) {
      if (err instanceof Error && err.message === 'DRIVE_UNAUTHORIZED') {
        onReconnectRequired();
        onClose();
        return;
      }
      setError(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setImportingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl max-h-[85vh] flex flex-col shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Import from Google Drive</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select a file from your Drive to copy into CodeVault.
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => void loadFiles()}
              disabled={loading}
              aria-label="Refresh Google Drive files"
              className="p-2 rounded-full text-slate-500 hover:bg-sky-50 hover:text-sky-700"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-2 rounded-full text-slate-400 hover:text-slate-800 hover:bg-slate-100"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="px-5 py-3 border-b border-slate-100 bg-[#F8FBFF]">
          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter Google Drive files..."
              className="w-full min-h-[38px] pl-9 pr-3 py-1.5 rounded-full border border-sky-100 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {error && (
            <div className="p-3 rounded-xl border border-rose-200 bg-rose-50 text-xs text-rose-700">
              {error}
            </div>
          )}

          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-14 rounded-xl bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-slate-800">No Drive files found</p>
              <p className="text-xs text-slate-500 mt-1">
                {query ? 'Try a different filter keyword.' : 'Your Google Drive has no downloadable files.'}
              </p>
            </div>
          ) : (
            filtered.map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-xl border border-slate-200/90 hover:border-sky-200 hover:bg-sky-50/30 flex items-center justify-between gap-3 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-sky-50 flex items-center justify-center shrink-0">
                    <FileIcon fileName={item.name} mimeType={item.mimeType} className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{item.name}</p>
                    <p className="text-xs text-slate-500 tabular-nums truncate">
                      {item.size > 0 ? formatBytes(item.size) : 'Google Doc'}
                      {item.modifiedTime
                        ? ` · ${formatDate(new Date(item.modifiedTime).getTime())}`
                        : ''}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleImport(item)}
                  disabled={importingId !== null}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 disabled:opacity-50 inline-flex items-center gap-1.5 shrink-0"
                >
                  <CloudDownload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{importingId === item.id ? 'Importing...' : 'Import'}</span>
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function DriveExportModal({
  open,
  accessToken,
  files,
  initialFile,
  onClose,
  onReconnectRequired,
  onExported,
}: {
  open: boolean;
  accessToken: string | null;
  files: FileRecord[];
  initialFile: FileRecord | null;
  onClose: () => void;
  onReconnectRequired: () => void;
  onExported: (exportedName: string) => void;
}) {
  const [selectedId, setSelectedId] = useState<string>('');
  const [confirmStep, setConfirmStep] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setSelectedId(initialFile?.id || files[0]?.id || '');
      setConfirmStep(false);
      setError(null);
    }
  }, [open, initialFile, files]);

  if (!open) return null;

  const selectedFile = files.find((f) => f.id === selectedId) || null;

  const handleExportConfirm = async () => {
    if (!accessToken || !selectedFile || exporting) return;
    setExporting(true);
    setError(null);
    try {
      const content = selectedFile.isCodeText
        ? new Blob([selectedFile.textContent], {
            type: selectedFile.mimeType || 'text/plain;charset=utf-8',
          })
        : selectedFile.blob || new Blob([], { type: selectedFile.mimeType || 'application/octet-stream' });

      const result = await exportFileToDrive(accessToken, {
        name: selectedFile.name,
        mimeType: selectedFile.mimeType || 'application/octet-stream',
        content,
      });
      onExported(result.name || selectedFile.name);
      onClose();
    } catch (err) {
      if (err instanceof Error && err.message === 'DRIVE_UNAUTHORIZED') {
        onReconnectRequired();
        onClose();
        return;
      }
      setError(err instanceof Error ? err.message : 'Export to Google Drive failed.');
      setConfirmStep(false);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-slate-900">Export to Google Drive</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-800 hover:bg-slate-100"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {files.length === 0 ? (
          <p className="text-sm text-slate-600 py-4">
            Create or upload a file in CodeVault first before exporting to Google Drive.
          </p>
        ) : confirmStep && selectedFile ? (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-[#F4F9FF] border border-sky-100 space-y-1">
              <p className="text-xs font-medium text-sky-900">Confirm Google Drive Upload</p>
              <p className="text-xs text-slate-600">
                Upload <span className="font-semibold text-slate-900">{selectedFile.name}</span> (
                {formatBytes(selectedFile.size)}) to your connected Google Drive?
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmStep(false)}
                disabled={exporting}
                className="min-h-[40px] px-4 py-2 rounded-full border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => void handleExportConfirm()}
                disabled={exporting}
                className="min-h-[40px] px-4 py-2 rounded-full bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <CloudUpload className="w-4 h-4" aria-hidden="true" />
                <span>{exporting ? 'Uploading...' : 'Confirm Export'}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label htmlFor="drive-export-file" className="block text-xs font-medium text-slate-700 mb-1.5">
                Choose CodeVault file to export
              </label>
              <select
                id="drive-export-file"
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                {files.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({formatBytes(f.size)})
                  </option>
                ))}
              </select>
            </div>

            {error && (
              <p className="text-xs text-rose-600" role="alert">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] px-4 py-2 rounded-full border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => setConfirmStep(true)}
                disabled={!selectedFile}
                className="min-h-[40px] px-4 py-2 rounded-full bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <CloudUpload className="w-4 h-4" aria-hidden="true" />
                <span>Continue</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
