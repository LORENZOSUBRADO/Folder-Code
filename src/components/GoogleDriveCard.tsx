import { CloudDownload, CloudUpload, HardDrive, LogOut } from 'lucide-react';
import { useState } from 'react';
import { DriveAccountDetails } from '../services/googleDrive';
import { formatBytes } from '../utils/fileUtils';

interface GoogleDriveCardProps {
  account: DriveAccountDetails | null;
  connecting: boolean;
  loadingAccount: boolean;
  errorMessage: string | null;
  onConnect: () => void;
  onDisconnect: () => void;
  onOpenImport: () => void;
  onOpenExport: () => void;
}

export function GoogleDriveCard({
  account,
  connecting,
  loadingAccount,
  errorMessage,
  onConnect,
  onDisconnect,
  onOpenImport,
  onOpenExport,
}: GoogleDriveCardProps) {
  const [imgError, setImgError] = useState(false);

  const initials =
    account?.displayName
      ?.split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || 'G';

  const used = account?.storageUsedBytes ?? null;
  const limit = account?.storageLimitBytes ?? null;
  const usagePct =
    used !== null && limit !== null && limit > 0
      ? Math.min(100, Math.max(1, Math.round((used / limit) * 100)))
      : null;

  return (
    <section
      aria-labelledby="drive-account-heading"
      className="bg-white border border-sky-100 rounded-2xl p-4 sm:p-5"
    >
      {!account ? (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F4F9FF] border border-sky-100 flex items-center justify-center shrink-0">
              <HardDrive className="w-5 h-5 text-sky-600" aria-hidden="true" />
            </div>
            <div>
              <h2 id="drive-account-heading" className="text-sm font-semibold text-slate-900">
                Google Drive
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 max-w-md">
                Connect your Google account to import files into CodeVault, export code to Drive, and view account storage details.
              </p>
              {errorMessage && (
                <p className="text-xs text-rose-600 mt-1.5" role="alert">
                  {errorMessage}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onConnect}
            disabled={connecting}
            className="min-h-[40px] px-4 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-800 shadow-xs inline-flex items-center justify-center gap-2.5 shrink-0 disabled:opacity-60 transition-colors"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            <span>{connecting ? 'Connecting...' : 'Sign in with Google'}</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            {/* Account Info Details */}
            <div className="flex items-center gap-3 min-w-0">
              {account.photoURL && !imgError ? (
                <img
                  src={account.photoURL}
                  alt={account.displayName}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-11 h-11 rounded-full border border-sky-200 object-cover shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-full bg-sky-100 text-sky-800 text-sm font-semibold flex items-center justify-center shrink-0">
                  {initials}
                </div>
              )}

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 id="drive-account-heading" className="text-sm font-semibold text-slate-900 truncate">
                    {account.displayName}
                  </h2>
                  <span className="text-[11px] font-medium text-sky-700">Google Drive Connected</span>
                </div>
                <p className="text-xs text-slate-500 truncate">{account.email || 'Google Account'}</p>
                {loadingAccount ? (
                  <div className="h-3 w-36 bg-slate-100 rounded mt-1.5 animate-pulse" />
                ) : used !== null ? (
                  <p className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                    {limit !== null
                      ? `${formatBytes(used)} of ${formatBytes(limit)} Drive storage used`
                      : `${formatBytes(used)} Drive storage used`}
                  </p>
                ) : null}
              </div>
            </div>

            {/* Drive Actions */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenImport}
                className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 inline-flex items-center gap-1.5 transition-colors"
              >
                <CloudDownload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Import from Drive</span>
              </button>
              <button
                type="button"
                onClick={onOpenExport}
                className="min-h-[38px] px-3.5 py-1.5 rounded-full border border-sky-200 bg-[#F4F9FF] text-sky-900 text-xs font-medium hover:bg-sky-100 inline-flex items-center gap-1.5 transition-colors"
              >
                <CloudUpload className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                <span>Export to Drive</span>
              </button>
              <button
                type="button"
                onClick={onDisconnect}
                aria-label="Disconnect Google Drive"
                title="Disconnect Google Drive"
                className="min-h-[38px] px-3 py-1.5 rounded-full border border-slate-200 bg-white text-slate-600 hover:text-rose-700 hover:border-rose-200 hover:bg-rose-50 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Disconnect</span>
              </button>
            </div>
          </div>

          {usagePct !== null && (
            <div className="w-full h-1.5 bg-sky-50 rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-500 rounded-full transition-all"
                style={{ width: `${usagePct}%` }}
              />
            </div>
          )}

          {errorMessage && (
            <p className="text-xs text-rose-600" role="alert">
              {errorMessage}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
