import { FolderOpen, HardDrive, Smartphone } from 'lucide-react';
import { AppSettings, EditorTheme, SortField, ViewMode } from '../types';
import { DeviceSystemInfo } from '../utils/deviceSystem';
import { isFileSystemAccessSupported } from '../utils/fileSystemAccess';
import { formatBytes } from '../utils/fileUtils';

interface SettingsViewProps {
  settings: AppSettings;
  device: DeviceSystemInfo;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  stats: {
    fileCount: number;
    folderCount: number;
    projectCount: number;
    totalBytes: number;
  };
  onOpenLocalFilesFSA: () => void;
  onOpenLocalDirectoryFSA: () => void;
}

export function SettingsView({
  settings,
  device,
  onUpdateSettings,
  stats,
  onOpenLocalFilesFSA,
  onOpenLocalDirectoryFSA,
}: SettingsViewProps) {
  const fsaSupported = isFileSystemAccessSupported();

  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <h1 className="text-lg font-semibold text-slate-900">Settings</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Local profile, recognized device system, Code Studio preferences, and browser storage.
        </p>
      </div>

      {/* Recognized Device / Phone System */}
      <section className="bg-[#F4F9FF] border border-sky-100 rounded-2xl p-5 flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-sm font-semibold text-slate-900">Recognized Device System</h2>
          <p className="text-xs text-slate-600">
            {device.osName} · {device.formFactor} · {device.isTouch ? 'Touch Long-Press Menu Active' : 'Pointer / Context Menu Active'}
          </p>
          <p className="text-xs text-slate-500">
            Native Share: {device.supportsNativeShare ? 'Supported on this device' : 'Copy & Download fallback active'}
          </p>
        </div>
        <Smartphone className="w-5 h-5 text-sky-600 shrink-0" aria-hidden="true" />
      </section>

      {/* Profile */}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">Developer Profile</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="profile-name" className="block text-xs font-medium text-slate-600 mb-1.5">
              Display name
            </label>
            <input
              id="profile-name"
              type="text"
              value={settings.profileName}
              onChange={(e) => onUpdateSettings({ profileName: e.target.value })}
              className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label htmlFor="profile-role" className="block text-xs font-medium text-slate-600 mb-1.5">
              Role / Track
            </label>
            <input
              id="profile-role"
              type="text"
              value={settings.profileRole}
              onChange={(e) => onUpdateSettings({ profileRole: e.target.value })}
              className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>
      </section>

      {/* Workspace & Editor Preferences */}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">Workspace &amp; Code Studio</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="default-view" className="block text-xs font-medium text-slate-600 mb-1.5">
              Default file view
            </label>
            <select
              id="default-view"
              value={settings.defaultView}
              onChange={(e) => onUpdateSettings({ defaultView: e.target.value as ViewMode })}
              className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="grid">Grid View</option>
              <option value="list">List View</option>
            </select>
          </div>

          <div>
            <label htmlFor="default-sort" className="block text-xs font-medium text-slate-600 mb-1.5">
              Default sort field
            </label>
            <select
              id="default-sort"
              value={settings.sortBy}
              onChange={(e) => onUpdateSettings({ sortBy: e.target.value as SortField })}
              className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="modified">Date modified</option>
              <option value="created">Date created</option>
              <option value="name">Name</option>
              <option value="size">File size</option>
              <option value="type">File type</option>
            </select>
          </div>

          <div>
            <label htmlFor="editor-theme" className="block text-xs font-medium text-slate-600 mb-1.5">
              Code Studio theme
            </label>
            <select
              id="editor-theme"
              value={settings.editorTheme}
              onChange={(e) => onUpdateSettings({ editorTheme: e.target.value as EditorTheme })}
              className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="light">Light Theme</option>
              <option value="dark">Dark Theme</option>
            </select>
          </div>

          <div>
            <label htmlFor="tab-size" className="block text-xs font-medium text-slate-600 mb-1.5">
              Indentation tab size
            </label>
            <select
              id="tab-size"
              value={settings.tabSize}
              onChange={(e) => onUpdateSettings({ tabSize: Number(e.target.value) === 4 ? 4 : 2 })}
              className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value={2}>2 spaces</option>
              <option value={4}>4 spaces</option>
            </select>
          </div>
        </div>
      </section>

      {/* Local Storage & File System Access API */}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Local Storage &amp; File System</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Stored locally in Browser IndexedDB.
            </p>
          </div>
          <HardDrive className="w-5 h-5 text-sky-600 shrink-0" aria-hidden="true" />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 border-y border-slate-100 text-xs">
          <div>
            <p className="text-slate-500">Projects</p>
            <p className="text-base font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
              {stats.projectCount}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Folders</p>
            <p className="text-base font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
              {stats.folderCount}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Files</p>
            <p className="text-base font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
              {stats.fileCount}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Total Size</p>
            <p className="text-base font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
              {formatBytes(stats.totalBytes)}
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs text-slate-600">
            File System Access API:{' '}
            <span className="font-medium text-slate-900">
              {fsaSupported ? 'Supported in this browser' : 'Not supported in this browser (use Upload / Download)'}
            </span>
          </p>
          {fsaSupported && (
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={onOpenLocalFilesFSA}
                className="min-h-[38px] px-4 py-2 rounded-full border border-sky-200 bg-sky-50 text-xs font-medium text-sky-900 hover:bg-sky-100 flex items-center gap-2"
              >
                <FolderOpen className="w-4 h-4 text-sky-600" aria-hidden="true" />
                <span>Open Local File</span>
              </button>
              <button
                type="button"
                onClick={onOpenLocalDirectoryFSA}
                className="min-h-[38px] px-4 py-2 rounded-full border border-sky-200 bg-sky-50 text-xs font-medium text-sky-900 hover:bg-sky-100 flex items-center gap-2"
              >
                <FolderOpen className="w-4 h-4 text-sky-600" aria-hidden="true" />
                <span>Import Local Folder</span>
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
