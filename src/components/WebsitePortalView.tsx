import {
  Code2,
  ExternalLink,
  Globe,
  Monitor,
  RefreshCw,
  Smartphone,
  Tablet,
} from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { FileRecord } from '../types';

interface WebsitePortalViewProps {
  htmlFiles: FileRecord[];
  initialFile: FileRecord | null;
  onOpenCodeStudio: (file: FileRecord) => void;
}

type ViewportPreset = 'full' | 'tablet' | 'phone';

export function WebsitePortalView({
  htmlFiles,
  initialFile,
  onOpenCodeStudio,
}: WebsitePortalViewProps) {
  const [sourceMode, setSourceMode] = useState<'file' | 'url'>(initialFile ? 'file' : htmlFiles.length > 0 ? 'file' : 'url');
  const [selectedFileId, setSelectedFileId] = useState<string>(initialFile?.id || htmlFiles[0]?.id || '');
  const [urlInput, setUrlInput] = useState('https://example.com');
  const [activeUrl, setActiveUrl] = useState('https://example.com');
  const [viewport, setViewport] = useState<ViewportPreset>('full');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (initialFile) {
      setSourceMode('file');
      setSelectedFileId(initialFile.id);
    }
  }, [initialFile?.id]);

  const activeFile = htmlFiles.find((f) => f.id === selectedFileId) || htmlFiles[0] || null;

  const handleLoadUrl = (e: FormEvent) => {
    e.preventDefault();
    const raw = urlInput.trim();
    if (!raw) return;
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    setUrlInput(normalized);
    setActiveUrl(normalized);
    setSourceMode('url');
    setReloadKey((k) => k + 1);
  };

  const frameWidthClass =
    viewport === 'phone'
      ? 'w-[390px] max-w-full'
      : viewport === 'tablet'
        ? 'w-[768px] max-w-full'
        : 'w-full';

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden flex flex-col h-[calc(100vh-10rem)] min-h-[480px]">
      {/* Portal Address & Controls Bar */}
      <div className="px-3 sm:px-4 py-2.5 border-b border-sky-100 bg-[#F8FBFF] flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 flex-1 min-w-[220px]">
          <div className="flex items-center p-0.5 rounded-full bg-white border border-sky-100 shrink-0">
            <button
              type="button"
              onClick={() => setSourceMode('file')}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                sourceMode === 'file' ? 'bg-sky-600 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Saved HTML
            </button>
            <button
              type="button"
              onClick={() => setSourceMode('url')}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                sourceMode === 'url' ? 'bg-sky-600 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Web URL
            </button>
          </div>

          {sourceMode === 'file' ? (
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <select
                aria-label="Choose HTML file to preview in Website Portal"
                value={activeFile?.id || ''}
                onChange={(e) => {
                  setSelectedFileId(e.target.value);
                  setReloadKey((k) => k + 1);
                }}
                disabled={htmlFiles.length === 0}
                className="min-h-[36px] flex-1 max-w-xs px-3 py-1 rounded-full border border-sky-200 bg-white text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                {htmlFiles.length === 0 ? (
                  <option value="">No HTML files in CodeVault</option>
                ) : (
                  htmlFiles.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))
                )}
              </select>

              {activeFile && (
                <button
                  type="button"
                  onClick={() => onOpenCodeStudio(activeFile)}
                  className="min-h-[36px] px-3 py-1.5 rounded-full border border-sky-200 bg-white text-sky-900 text-xs font-medium hover:bg-sky-50 inline-flex items-center gap-1.5 shrink-0"
                >
                  <Code2 className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                  <span className="hidden sm:inline">Edit in Studio</span>
                </button>
              )}
            </div>
          ) : (
            <form onSubmit={handleLoadUrl} className="flex items-center gap-1.5 flex-1 min-w-0">
              <div className="relative flex-1 min-w-0">
                <Globe
                  className="w-3.5 h-3.5 text-sky-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://example.com"
                  aria-label="Website URL"
                  className="w-full min-h-[36px] pl-8 pr-3 py-1 rounded-full border border-sky-200 bg-white text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <button
                type="submit"
                className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 shrink-0"
              >
                Go
              </button>
            </form>
          )}
        </div>

        {/* Viewport & Reload Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="hidden sm:flex items-center p-0.5 rounded-full bg-white border border-sky-100">
            <button
              type="button"
              onClick={() => setViewport('full')}
              aria-label="Full width viewport"
              title="Desktop / Full width"
              className={`min-h-[30px] px-2.5 rounded-full text-xs inline-flex items-center gap-1 ${
                viewport === 'full' ? 'bg-sky-100 text-sky-900 font-medium' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Full</span>
            </button>
            <button
              type="button"
              onClick={() => setViewport('tablet')}
              aria-label="Tablet viewport"
              title="Tablet (768px)"
              className={`min-h-[30px] px-2.5 rounded-full text-xs inline-flex items-center gap-1 ${
                viewport === 'tablet' ? 'bg-sky-100 text-sky-900 font-medium' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Tablet className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Tablet</span>
            </button>
            <button
              type="button"
              onClick={() => setViewport('phone')}
              aria-label="Phone viewport"
              title="Phone (390px)"
              className={`min-h-[30px] px-2.5 rounded-full text-xs inline-flex items-center gap-1 ${
                viewport === 'phone' ? 'bg-sky-100 text-sky-900 font-medium' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Phone</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            aria-label="Reload portal"
            title="Reload"
            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-sky-50 hover:text-sky-700"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          {sourceMode === 'url' && activeUrl && (
            <a
              href={activeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[34px] px-3 py-1 rounded-full border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-sky-50 inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
              <span className="hidden sm:inline">Open Tab</span>
            </a>
          )}
        </div>
      </div>

      {/* Portal Viewport Canvas */}
      <div className="flex-1 bg-[#F4F9FF] p-3 sm:p-4 overflow-auto flex justify-center">
        {sourceMode === 'file' ? (
          activeFile ? (
            <iframe
              key={`${activeFile.id}_${reloadKey}`}
              srcDoc={activeFile.textContent || '<body><p>Empty HTML file</p></body>'}
              title={`Website Portal preview of ${activeFile.name}`}
              sandbox="allow-scripts"
              className={`${frameWidthClass} h-full bg-white border border-sky-100 rounded-xl shadow-xs`}
            />
          ) : (
            <div className="self-center text-center max-w-sm p-6 bg-white border border-slate-200 rounded-2xl">
              <Globe className="w-8 h-8 text-sky-600 mx-auto mb-2" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-900">No HTML file available</p>
              <p className="text-xs text-slate-500 mt-1">
                Create an .html file in CodeVault or switch to Web URL mode above to load a site.
              </p>
            </div>
          )
        ) : (
          <iframe
            key={`${activeUrl}_${reloadKey}`}
            src={activeUrl}
            title={`Website Portal viewer for ${activeUrl}`}
            className={`${frameWidthClass} h-full bg-white border border-sky-100 rounded-xl shadow-xs`}
          />
        )}
      </div>

      <div className="px-4 py-1.5 border-t border-slate-100 bg-white flex items-center justify-between text-[11px] text-slate-500">
        <span>
          {sourceMode === 'file' && activeFile
            ? `Previewing ${activeFile.name}`
            : `Portal URL: ${activeUrl}`}
        </span>
        {sourceMode === 'url' && (
          <span className="hidden sm:inline">
            If a site blocks embedding, use Open Tab above.
          </span>
        )}
      </div>
    </div>
  );
}
