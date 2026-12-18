import { Folder, Lock, MoreVertical, Star } from 'lucide-react';
import { PointerEvent, useRef } from 'react';
import { ContextMenuTarget, FileRecord, FolderRecord, ViewMode } from '../types';
import { detectLanguage, formatBytes, formatDate } from '../utils/fileUtils';
import { FileIcon } from './FileIcon';

interface FileListViewProps {
  folders: FolderRecord[];
  files: FileRecord[];
  viewMode: ViewMode;
  selectedFileId: string | null;
  onSelectFile: (file: FileRecord) => void;
  onOpenFolder: (folder: FolderRecord) => void;
  onOpenFile: (file: FileRecord) => void;
  onToggleFavorite: (file: FileRecord) => void;
  onContextMenu: (target: ContextMenuTarget) => void;
  emptyTitle: string;
  emptyDescription: string;
}

const LONG_PRESS_MS = 500;
const MOVE_THRESHOLD_PX = 10;

export function FileListView({
  folders,
  files,
  viewMode,
  selectedFileId,
  onSelectFile,
  onOpenFolder,
  onOpenFile,
  onToggleFavorite,
  onContextMenu,
  emptyTitle,
  emptyDescription,
}: FileListViewProps) {
  const timerRef = useRef<number | null>(null);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const longPressFiredRef = useRef(false);

  const clearLongPress = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    startPosRef.current = null;
  };

  const makeLongPressHandlers = (triggerMenu: (x: number, y: number) => void) => ({
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      longPressFiredRef.current = false;
      const x = e.clientX;
      const y = e.clientY;
      startPosRef.current = { x, y };
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        longPressFiredRef.current = true;
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(14);
        }
        triggerMenu(x, y);
      }, LONG_PRESS_MS);
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      if (!startPosRef.current) return;
      const dx = Math.abs(e.clientX - startPosRef.current.x);
      const dy = Math.abs(e.clientY - startPosRef.current.y);
      if (dx > MOVE_THRESHOLD_PX || dy > MOVE_THRESHOLD_PX) {
        clearLongPress();
      }
    },
    onPointerUp: () => clearLongPress(),
    onPointerCancel: () => clearLongPress(),
  });

  if (folders.length === 0 && files.length === 0) {
    return (
      <div className="bg-white border border-slate-200/80 rounded-2xl p-10 text-center">
        <p className="text-sm font-medium text-slate-800">{emptyTitle}</p>
        <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">{emptyDescription}</p>
      </div>
    );
  }

  if (viewMode === 'grid') {
    return (
      <div className="space-y-6">
        {folders.length > 0 && (
          <div>
            <p className="text-xs font-medium text-slate-500 mb-2.5">Folders</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
              {folders.map((folder) => {
                const lp = makeLongPressHandlers((x, y) =>
                  onContextMenu({ kind: 'folder', folder, x, y }),
                );
                return (
                  <div
                    key={folder.id}
                    {...lp}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      onContextMenu({ kind: 'folder', folder, x: e.clientX, y: e.clientY });
                    }}
                    className="bg-[#F4F9FF] border border-sky-100 hover:border-sky-300 hover:bg-sky-50/80 rounded-xl px-3 py-2 flex items-center justify-between gap-2 transition-colors select-none"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (longPressFiredRef.current) {
                          longPressFiredRef.current = false;
                          return;
                        }
                        onOpenFolder(folder);
                      }}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left py-1"
                    >
                      <Folder className="w-5 h-5 text-sky-600 fill-sky-500/20 shrink-0" aria-hidden="true" />
                      <span className="text-sm font-medium text-slate-900 truncate">{folder.name}</span>
                      {folder.isLocked && (
                        <Lock className="w-3.5 h-3.5 text-sky-600 shrink-0" aria-label="Locked" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const rect = e.currentTarget.getBoundingClientRect();
                        onContextMenu({ kind: 'folder', folder, x: rect.left, y: rect.bottom + 4 });
                      }}
                      aria-label={`Actions for folder ${folder.name}`}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full text-slate-400 hover:text-slate-800 hover:bg-white shrink-0"
                    >
                      <MoreVertical className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {files.length > 0 && (
          <div>
            {folders.length > 0 && <p className="text-xs font-medium text-slate-500 mb-2.5">Files</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
              {files.map((file) => {
                const isSelected = selectedFileId === file.id;
                const lp = makeLongPressHandlers((x, y) => {
                  onSelectFile(file);
                  onContextMenu({ kind: 'file', file, x, y });
                });
                return (
                  <div
                    key={file.id}
                    {...lp}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      onSelectFile(file);
                      onContextMenu({ kind: 'file', file, x: e.clientX, y: e.clientY });
                    }}
                    className={`border rounded-xl p-3 flex items-center justify-between gap-2 transition-colors select-none ${
                      isSelected
                        ? 'border-sky-400 bg-sky-50/70'
                        : 'bg-white border-slate-200/90 hover:border-sky-200 hover:bg-sky-50/30'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (longPressFiredRef.current) {
                          longPressFiredRef.current = false;
                          return;
                        }
                        onSelectFile(file);
                      }}
                      onDoubleClick={() => onOpenFile(file)}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left"
                    >
                      <div className="w-9 h-9 rounded-lg bg-sky-50 flex items-center justify-center shrink-0">
                        <FileIcon fileName={file.name} mimeType={file.mimeType} className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <p className="text-sm font-medium text-slate-900 truncate">{file.name}</p>
                          {file.isLocked && (
                            <Lock className="w-3 h-3 text-sky-600 shrink-0" aria-label="Locked" />
                          )}
                        </div>
                        <p className="text-xs text-slate-500 tabular-nums mt-0.5 truncate">
                          {detectLanguage(file.name)} · {formatBytes(file.size)}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center shrink-0">
                      {!file.isTrashed && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleFavorite(file);
                          }}
                          aria-label={file.isFavorite ? `Unfavorite ${file.name}` : `Favorite ${file.name}`}
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-full text-slate-400 hover:text-amber-500 hover:bg-white"
                        >
                          <Star
                            className={`w-4 h-4 ${
                              file.isFavorite ? 'fill-amber-400 text-amber-500' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectFile(file);
                          const rect = e.currentTarget.getBoundingClientRect();
                          onContextMenu({ kind: 'file', file, x: rect.left, y: rect.bottom + 4 });
                        }}
                        aria-label={`Actions for ${file.name}`}
                        className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-full text-slate-400 hover:text-slate-800 hover:bg-white"
                      >
                        <MoreVertical className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden">
      <div className="hidden sm:grid grid-cols-12 gap-3 px-4 py-2.5 border-b border-slate-100 bg-[#F8FBFF] text-xs font-medium text-slate-500">
        <div className="col-span-5">Name</div>
        <div className="col-span-3">Type</div>
        <div className="col-span-2 text-right">Size</div>
        <div className="col-span-2 text-right">Actions</div>
      </div>

      <ul className="divide-y divide-slate-100">
        {folders.map((folder) => {
          const lp = makeLongPressHandlers((x, y) =>
            onContextMenu({ kind: 'folder', folder, x, y }),
          );
          return (
            <li
              key={folder.id}
              {...lp}
              onContextMenu={(e) => {
                e.preventDefault();
                onContextMenu({ kind: 'folder', folder, x: e.clientX, y: e.clientY });
              }}
              className="grid grid-cols-12 items-center gap-3 px-4 py-2 hover:bg-sky-50/50 transition-colors select-none"
            >
              <button
                type="button"
                onClick={() => {
                  if (longPressFiredRef.current) {
                    longPressFiredRef.current = false;
                    return;
                  }
                  onOpenFolder(folder);
                }}
                className="col-span-9 sm:col-span-5 flex items-center gap-3 min-w-0 text-left py-1"
              >
                <Folder className="w-4 h-4 text-sky-600 fill-sky-500/20 shrink-0" aria-hidden="true" />
                <span className="text-sm font-medium text-slate-900 truncate">{folder.name}</span>
                {folder.isLocked && (
                  <Lock className="w-3.5 h-3.5 text-sky-600 shrink-0" aria-label="Locked" />
                )}
              </button>
              <div className="hidden sm:block col-span-3 text-xs text-slate-500">
                {folder.isLocked ? 'Locked Folder' : 'Folder'} · {formatDate(folder.updatedAt)}
              </div>
              <div className="hidden sm:block col-span-2 text-xs text-slate-400 text-right font-mono tabular-nums">
                —
              </div>
              <div className="col-span-3 sm:col-span-2 flex items-center justify-end">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const rect = e.currentTarget.getBoundingClientRect();
                    onContextMenu({ kind: 'folder', folder, x: rect.left, y: rect.bottom + 4 });
                  }}
                  aria-label={`Actions for folder ${folder.name}`}
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full text-slate-400 hover:text-slate-800 hover:bg-white"
                >
                  <MoreVertical className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          );
        })}

        {files.map((file) => {
          const isSelected = selectedFileId === file.id;
          const lp = makeLongPressHandlers((x, y) => {
            onSelectFile(file);
            onContextMenu({ kind: 'file', file, x, y });
          });
          return (
            <li
              key={file.id}
              {...lp}
              onContextMenu={(e) => {
                e.preventDefault();
                onSelectFile(file);
                onContextMenu({ kind: 'file', file, x: e.clientX, y: e.clientY });
              }}
              className={`grid grid-cols-12 items-center gap-3 px-4 py-2 transition-colors select-none ${
                isSelected ? 'bg-sky-50/80' : 'hover:bg-sky-50/40'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  if (longPressFiredRef.current) {
                    longPressFiredRef.current = false;
                    return;
                  }
                  onSelectFile(file);
                }}
                onDoubleClick={() => onOpenFile(file)}
                className="col-span-8 sm:col-span-5 flex items-center gap-3 min-w-0 text-left py-1"
              >
                <FileIcon fileName={file.name} mimeType={file.mimeType} className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{file.name}</p>
                    {file.isLocked && (
                      <Lock className="w-3 h-3 text-sky-600 shrink-0" aria-label="Locked" />
                    )}
                  </div>
                  <p className="sm:hidden text-xs text-slate-500 tabular-nums">
                    {detectLanguage(file.name)} · {formatBytes(file.size)}
                  </p>
                </div>
              </button>
              <div className="hidden sm:block col-span-3 text-xs text-slate-500 truncate">
                {detectLanguage(file.name)}
              </div>
              <div className="hidden sm:block col-span-2 text-xs text-slate-500 text-right font-mono tabular-nums">
                {formatBytes(file.size)}
              </div>
              <div className="col-span-4 sm:col-span-2 flex items-center justify-end gap-0.5">
                {!file.isTrashed && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(file);
                    }}
                    aria-label={file.isFavorite ? `Unfavorite ${file.name}` : `Favorite ${file.name}`}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full text-slate-400 hover:text-amber-500 hover:bg-white"
                  >
                    <Star
                      className={`w-4 h-4 ${
                        file.isFavorite ? 'fill-amber-400 text-amber-500' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectFile(file);
                    const rect = e.currentTarget.getBoundingClientRect();
                    onContextMenu({ kind: 'file', file, x: rect.left, y: rect.bottom + 4 });
                  }}
                  aria-label={`Actions for ${file.name}`}
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full text-slate-400 hover:text-slate-800 hover:bg-white"
                >
                  <MoreVertical className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
