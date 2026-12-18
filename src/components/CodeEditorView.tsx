import {
  ChevronDown,
  ChevronUp,
  Columns2,
  Download,
  FilePlus2,
  Globe,
  Lock,
  Moon,
  Save,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { KeyboardEvent, ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { EditorTheme, FileRecord } from '../types';
import { detectLanguage, formatBytes } from '../utils/fileUtils';
import { tokenizeLine } from '../utils/syntaxHighlight';

interface CodeEditorViewProps {
  codeFiles: FileRecord[];
  activeFile: FileRecord | null;
  editorTheme: EditorTheme;
  tabSize: 2 | 4;
  onSelectFile: (file: FileRecord) => void;
  onSaveFile: (file: FileRecord, newContent: string) => Promise<void>;
  onDownloadFile: (file: FileRecord) => void;
  onOpenInPortal?: (file: FileRecord) => void;
  onNewFile: () => void;
  onToggleTheme: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

const LANGUAGE_OPTIONS = [
  'Auto',
  'JavaScript',
  'TypeScript',
  'Python',
  'Java',
  'C',
  'C++',
  'HTML',
  'CSS',
  'PHP',
  'SQL',
  'JSON',
  'XML',
  'Markdown',
  'Plain Text',
];

function renderMarkdownBlocks(markdown: string): ReactNode[] {
  const lines = markdown.split('\n');
  const nodes: ReactNode[] = [];
  let inCode = false;
  let codeBuf: string[] = [];

  lines.forEach((line, idx) => {
    if (line.trim().startsWith('```')) {
      if (!inCode) {
        inCode = true;
        codeBuf = [];
      } else {
        nodes.push(
          <pre
            key={`code-${idx}`}
            className="my-2 p-3 rounded-xl bg-slate-900 text-slate-100 text-xs font-mono overflow-x-auto"
          >
            <code>{codeBuf.join('\n')}</code>
          </pre>,
        );
        inCode = false;
        codeBuf = [];
      }
      return;
    }
    if (inCode) {
      codeBuf.push(line);
      return;
    }
    if (line.startsWith('### ')) {
      nodes.push(
        <h3 key={idx} className="text-sm font-semibold text-slate-900 mt-3 mb-1">
          {line.slice(4)}
        </h3>,
      );
    } else if (line.startsWith('## ')) {
      nodes.push(
        <h2 key={idx} className="text-base font-semibold text-slate-900 mt-4 mb-1.5">
          {line.slice(3)}
        </h2>,
      );
    } else if (line.startsWith('# ')) {
      nodes.push(
        <h1 key={idx} className="text-lg font-bold text-slate-900 mt-2 mb-2 pb-1 border-b border-slate-100">
          {line.slice(2)}
        </h1>,
      );
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      nodes.push(
        <li key={idx} className="ml-4 list-disc text-sm text-slate-700 leading-relaxed">
          {line.slice(2)}
        </li>,
      );
    } else if (line.trim() === '') {
      nodes.push(<div key={idx} className="h-2" />);
    } else {
      nodes.push(
        <p key={idx} className="text-sm text-slate-700 leading-relaxed">
          {line}
        </p>,
      );
    }
  });

  if (inCode && codeBuf.length > 0) {
    nodes.push(
      <pre
        key="code-tail"
        className="my-2 p-3 rounded-xl bg-slate-900 text-slate-100 text-xs font-mono overflow-x-auto"
      >
        <code>{codeBuf.join('\n')}</code>
      </pre>,
    );
  }
  return nodes;
}

export function CodeEditorView({
  codeFiles,
  activeFile,
  editorTheme,
  tabSize,
  onSelectFile,
  onSaveFile,
  onDownloadFile,
  onOpenInPortal,
  onNewFile,
  onToggleTheme,
  onDirtyChange,
}: CodeEditorViewProps) {
  const [draft, setDraft] = useState('');
  const [languageOverride, setLanguageOverride] = useState('Auto');
  const [saving, setSaving] = useState(false);
  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [matchCursor, setMatchCursor] = useState(0);
  const [showLivePreview, setShowLivePreview] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);
  const highlightRef = useRef<HTMLPreElement | null>(null);

  useEffect(() => {
    setDraft(activeFile?.textContent ?? '');
    setLanguageOverride('Auto');
    setMatchCursor(0);
    onDirtyChange(false);
  }, [activeFile?.id]);

  const isDirty = Boolean(activeFile && draft !== activeFile.textContent);

  useEffect(() => {
    onDirtyChange(isDirty);
  }, [isDirty, onDirtyChange]);

  const detectedLanguage = activeFile ? detectLanguage(activeFile.name) : 'Plain Text';
  const effectiveLanguage = languageOverride === 'Auto' ? detectedLanguage : languageOverride;

  const previewKind = useMemo(() => {
    if (!activeFile) return null;
    const ext = activeFile.extension.toLowerCase();
    if (ext === 'html' || ext === 'htm') return 'html' as const;
    if (ext === 'svg') return 'svg' as const;
    if (ext === 'md' || ext === 'markdown') return 'markdown' as const;
    return null;
  }, [activeFile]);

  const lines = useMemo(() => draft.split('\n'), [draft]);

  const findMatches = useMemo(() => {
    if (!findQuery) return [] as number[];
    const q = findQuery.toLowerCase();
    const text = draft.toLowerCase();
    const indices: number[] = [];
    let pos = 0;
    while (pos < text.length) {
      const idx = text.indexOf(q, pos);
      if (idx === -1) break;
      indices.push(idx);
      pos = idx + Math.max(1, q.length);
    }
    return indices;
  }, [draft, findQuery]);

  const syncScroll = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (gutterRef.current) gutterRef.current.scrollTop = ta.scrollTop;
    if (highlightRef.current) {
      highlightRef.current.scrollTop = ta.scrollTop;
      highlightRef.current.scrollLeft = ta.scrollLeft;
    }
  };

  const handleSave = async () => {
    if (!activeFile || saving) return;
    setSaving(true);
    try {
      await onSaveFile(activeFile, draft);
    } finally {
      setSaving(false);
    }
  };

  const jumpToMatch = (direction: 1 | -1) => {
    if (findMatches.length === 0 || !textareaRef.current) return;
    const nextIdx = (matchCursor + direction + findMatches.length) % findMatches.length;
    setMatchCursor(nextIdx);
    const start = findMatches[nextIdx];
    const end = start + findQuery.length;
    textareaRef.current.focus();
    textareaRef.current.setSelectionRange(start, end);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      void handleSave();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      setFindOpen(true);
      return;
    }

    const ta = e.currentTarget;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;

    if (e.key === 'Tab') {
      e.preventDefault();
      const spaces = ' '.repeat(tabSize);
      const next = draft.slice(0, start) + spaces + draft.slice(end);
      setDraft(next);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + spaces.length;
          textareaRef.current.selectionEnd = start + spaces.length;
        }
      });
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      const lineStart = draft.lastIndexOf('\n', start - 1) + 1;
      const currentLine = draft.slice(lineStart, start);
      const indentMatch = currentLine.match(/^\s*/);
      const baseIndent = indentMatch ? indentMatch[0] : '';
      const trimmedRight = currentLine.trimEnd();
      const needsExtra =
        trimmedRight.endsWith('{') || trimmedRight.endsWith(':') || trimmedRight.endsWith('[');
      const insert = '\n' + baseIndent + (needsExtra ? ' '.repeat(tabSize) : '');
      const next = draft.slice(0, start) + insert + draft.slice(end);
      setDraft(next);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          const cursor = start + insert.length;
          textareaRef.current.selectionStart = cursor;
          textareaRef.current.selectionEnd = cursor;
        }
      });
    }
  };

  const isDark = editorTheme === 'dark';

  const tokenColor = (kind: string): string => {
    if (isDark) {
      switch (kind) {
        case 'keyword':
          return 'text-sky-400 font-medium';
        case 'string':
          return 'text-emerald-400';
        case 'comment':
          return 'text-slate-500 italic';
        case 'number':
          return 'text-amber-300';
        case 'tag':
          return 'text-rose-400';
        default:
          return 'text-slate-100';
      }
    }
    switch (kind) {
      case 'keyword':
        return 'text-blue-700 font-medium';
      case 'string':
        return 'text-emerald-700';
      case 'comment':
        return 'text-slate-400 italic';
      case 'number':
        return 'text-amber-700';
      case 'tag':
        return 'text-rose-700';
      default:
        return 'text-slate-900';
    }
  };

  if (codeFiles.length === 0 || !activeFile) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
        <h2 className="text-base font-semibold text-slate-900">Code Studio</h2>
        <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
          Select an existing source file or create a new code file to edit with syntax highlighting, line numbers, and live preview.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onNewFile}
            className="min-h-[42px] px-4 py-2 rounded-full bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 flex items-center gap-2"
          >
            <FilePlus2 className="w-4 h-4" aria-hidden="true" />
            <span>New Code File</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden flex flex-col h-[calc(100vh-10rem)] min-h-[460px]">
      {/* Code Studio Toolbar */}
      <div className="px-3 sm:px-4 py-2.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-[#F8FBFF]">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <select
            aria-label="Select file to edit"
            value={activeFile.id}
            onChange={(e) => {
              const target = codeFiles.find((f) => f.id === e.target.value);
              if (target) onSelectFile(target);
            }}
            className="min-h-[38px] max-w-[200px] sm:max-w-[250px] px-3 py-1.5 rounded-full border border-sky-200 bg-white text-xs sm:text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            {codeFiles.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Language syntax"
            value={languageOverride}
            onChange={(e) => setLanguageOverride(e.target.value)}
            className="min-h-[38px] px-3 py-1.5 rounded-full border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            {LANGUAGE_OPTIONS.map((lang) => (
              <option key={lang} value={lang}>
                {lang === 'Auto' ? `${detectedLanguage}` : lang}
              </option>
            ))}
          </select>

          {activeFile.isLocked ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 whitespace-nowrap">
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Locked (Read-Only)</span>
            </span>
          ) : (
            isDirty && (
              <span className="text-xs font-medium text-amber-700 whitespace-nowrap">
                Unsaved changes
              </span>
            )
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {previewKind && (
            <button
              type="button"
              onClick={() => setShowLivePreview((v) => !v)}
              className={`min-h-[36px] px-3 py-1.5 rounded-full border text-xs font-medium flex items-center gap-1.5 transition-colors ${
                showLivePreview
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'border-sky-200 bg-white text-sky-900 hover:bg-sky-50'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Live Preview</span>
            </button>
          )}

          {previewKind === 'html' && onOpenInPortal && (
            <button
              type="button"
              onClick={() => onOpenInPortal({ ...activeFile, textContent: draft })}
              className="min-h-[36px] px-3 py-1.5 rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-sky-50 text-xs font-medium flex items-center gap-1.5"
            >
              <Globe className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
              <span className="hidden md:inline">Portal</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setFindOpen((v) => !v)}
            aria-label="Find in code"
            title="Find in code (Ctrl+F)"
            className={`min-h-[36px] px-3 py-1.5 rounded-full border text-xs font-medium flex items-center gap-1.5 transition-colors ${
              findOpen
                ? 'bg-sky-600 text-white border-sky-600'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-sky-50'
            }`}
          >
            <Search className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Find</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${isDark ? 'light' : 'dark'} editor theme`}
            title="Toggle editor theme"
            className="min-h-[36px] px-3 py-1.5 rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-sky-50 text-xs font-medium flex items-center gap-1.5"
          >
            {isDark ? <Sun className="w-3.5 h-3.5" aria-hidden="true" /> : <Moon className="w-3.5 h-3.5" aria-hidden="true" />}
            <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
          </button>

          <button
            type="button"
            onClick={() => onDownloadFile({ ...activeFile, textContent: draft })}
            className="min-h-[36px] px-3 py-1.5 rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-sky-50 text-xs font-medium flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Download</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={Boolean(activeFile.isLocked) || !isDirty || saving}
            className="min-h-[36px] px-4 py-1.5 rounded-full bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 disabled:opacity-45 disabled:cursor-not-allowed flex items-center gap-1.5 transition-colors"
          >
            {activeFile.isLocked ? (
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{activeFile.isLocked ? 'Locked' : saving ? 'Saving...' : 'Save'}</span>
          </button>
        </div>
      </div>

      {/* Find In Code Bar */}
      {findOpen && (
        <div className="px-3 sm:px-4 py-2 border-b border-slate-200 bg-white flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={findQuery}
            onChange={(e) => {
              setFindQuery(e.target.value);
              setMatchCursor(0);
            }}
            placeholder="Find in file..."
            className="min-h-[34px] flex-1 min-w-[160px] max-w-xs px-2.5 py-1 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {findMatches.length === 0
              ? '0 matches'
              : `${Math.min(matchCursor + 1, findMatches.length)} / ${findMatches.length}`}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => jumpToMatch(-1)}
              disabled={findMatches.length === 0}
              aria-label="Previous match"
              className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => jumpToMatch(1)}
              disabled={findMatches.length === 0}
              aria-label="Next match"
              className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setFindOpen(false);
                setFindQuery('');
              }}
              aria-label="Close find bar"
              className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Editor + Optional Live Preview Split */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        <div
          className={`relative flex-1 flex overflow-hidden font-mono text-[13px] leading-6 ${
            isDark ? 'bg-slate-950 text-slate-100' : 'bg-white text-slate-900'
          }`}
        >
          {/* Line Numbers Gutter */}
          <div
            ref={gutterRef}
            aria-hidden="true"
            className={`w-12 sm:w-14 shrink-0 py-4 pr-3 text-right select-none overflow-hidden border-r tabular-nums ${
              isDark
                ? 'bg-slate-900 border-slate-800 text-slate-500'
                : 'bg-slate-50 border-slate-200 text-slate-400'
            }`}
          >
            {lines.map((_, idx) => (
              <div key={idx} className="h-6 leading-6">
                {idx + 1}
              </div>
            ))}
          </div>

          {/* Highlight Layer + Editable Textarea */}
          <div className="relative flex-1 overflow-hidden">
            <pre
              ref={highlightRef}
              aria-hidden="true"
              className="absolute inset-0 m-0 p-4 overflow-hidden pointer-events-none whitespace-pre font-mono text-[13px] leading-6"
            >
              {lines.map((line, idx) => (
                <div key={idx} className="min-h-[24px]">
                  {tokenizeLine(line, effectiveLanguage).map((tok, tIdx) => (
                    <span key={tIdx} className={tokenColor(tok.kind)}>
                      {tok.text}
                    </span>
                  ))}
                </div>
              ))}
            </pre>

            <textarea
              ref={textareaRef}
              value={draft}
              readOnly={Boolean(activeFile.isLocked)}
              onChange={(e) => {
                if (activeFile.isLocked) return;
                setDraft(e.target.value);
              }}
              onScroll={syncScroll}
              onKeyDown={(e) => {
                if (activeFile.isLocked) return;
                handleKeyDown(e);
              }}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              aria-label={`Code Studio editor for ${activeFile.name}`}
              className={`relative z-10 w-full h-full p-4 m-0 bg-transparent text-transparent resize-none focus:outline-none overflow-auto whitespace-pre font-mono text-[13px] leading-6 ${
                isDark ? 'caret-white' : 'caret-slate-900'
              }`}
            />
          </div>
        </div>

        {/* Live Studio Preview Pane */}
        {showLivePreview && previewKind && (
          <div className="lg:w-1/2 h-1/2 lg:h-full border-t lg:border-t-0 lg:border-l border-sky-100 bg-white flex flex-col overflow-hidden">
            <div className="px-3.5 py-2 border-b border-slate-100 bg-[#F4F9FF] flex items-center justify-between text-xs font-medium text-sky-900">
              <span>Live Studio Preview · {activeFile.name}</span>
              <button
                type="button"
                onClick={() => setShowLivePreview(false)}
                className="text-slate-500 hover:text-slate-900"
              >
                Hide
              </button>
            </div>
            {previewKind === 'html' ? (
              <iframe
                srcDoc={draft}
                title={`Live preview of ${activeFile.name}`}
                sandbox="allow-scripts"
                className="w-full flex-1 bg-white"
              />
            ) : previewKind === 'svg' ? (
              <iframe
                srcDoc={`<!DOCTYPE html><html><body style="margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#f8fafc;">${draft}</body></html>`}
                title={`SVG preview of ${activeFile.name}`}
                sandbox=""
                className="w-full flex-1 bg-slate-50"
              />
            ) : (
              <div className="flex-1 overflow-y-auto p-5 bg-white">
                {renderMarkdownBlocks(draft)}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer Info Line */}
      <div className="px-4 py-1.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-[11px] text-slate-500 font-mono tabular-nums">
        <span>
          Code Studio · {effectiveLanguage} · {lines.length} lines
        </span>
        <span>
          Tab {tabSize} spaces · {formatBytes(new Blob([draft]).size)}
        </span>
      </div>
    </div>
  );
}
