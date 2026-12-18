import {
  ArrowDownUp,
  ChevronRight,
  FilePlus2,
  FolderKanban,
  FolderOpen,
  FolderPlus,
  Info,
  LayoutGrid,
  List,
  Lock,
  Menu,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ChangeEvent, DragEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CodeEditorView } from './components/CodeEditorView';
import { FileIcon } from './components/FileIcon';
import { FileInfoPanel } from './components/FileInfoPanel';
import { FileListView } from './components/FileListView';
import { GoogleDriveCard } from './components/GoogleDriveCard';
import { DriveExportModal, DriveImportModal } from './components/GoogleDriveModals';
import {
  ConfirmModal,
  ContextMenuPopover,
  NewFileModal,
  NewFolderModal,
  NewProjectModal,
  PreviewModal,
  PropertiesModal,
  RenameModal,
  ShareModal,
  TransferModal,
} from './components/Modals';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import { WebsitePortalView } from './components/WebsitePortalView';
import {
  clearCachedDriveToken,
  connectGoogleDrive,
  disconnectGoogleDrive,
  DriveAccountDetails,
  fetchDriveAccountDetails,
  initDriveAuth,
} from './services/googleDrive';
import {
  createId,
  deleteFileRecord,
  deleteFolderRecord,
  deleteProjectRecord,
  loadAllWorkspaceData,
  saveFile,
  saveFolder,
  saveProject,
} from './services/idbStorage';
import {
  AppSettings,
  ContextMenuTarget,
  FileRecord,
  FolderRecord,
  ProjectRecord,
  SidebarSection,
  SortField,
  ToastMessage,
  ViewMode,
} from './types';
import { useDeviceSystem } from './utils/deviceSystem';
import {
  pickLocalDirectoryWithFSA,
  pickLocalFilesWithFSA,
  setLinkedFileHandle,
  writeBackToHandle,
} from './utils/fileSystemAccess';
import {
  detectLanguage,
  formatBytes,
  formatDate,
  getExtension,
  getFileTemplate,
  getMimeTypeForName,
  isCodeOrTextFile,
  triggerDownload,
} from './utils/fileUtils';

const SETTINGS_KEY = 'codevault_settings_v1';

const DEFAULT_SETTINGS: AppSettings = {
  profileName: 'Student Developer',
  profileRole: 'CodeVault Workspace',
  defaultView: 'grid',
  sortBy: 'modified',
  sortDir: 'desc',
  editorTheme: 'light',
  tabSize: 2,
};

function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function App() {
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [folders, setFolders] = useState<FolderRecord[]>([]);
  const [files, setFiles] = useState<FileRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [section, setSection] = useState<SidebarSection>('dashboard');
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>(settings.defaultView);
  const [sortBy, setSortBy] = useState<SortField>(settings.sortBy);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>(settings.sortDir);
  const [searchQuery, setSearchQuery] = useState('');

  const device = useDeviceSystem();
  const deviceLabel = `${device.osName} · ${device.formFactor}`;

  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const [editorFileId, setEditorFileId] = useState<string | null>(null);
  const [portalFileId, setPortalFileId] = useState<string | null>(null);
  const [editorDirty, setEditorDirty] = useState(false);

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [mobileInfoOpen, setMobileInfoOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuTarget | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Google Drive Auth & Modals
  const [driveAccount, setDriveAccount] = useState<DriveAccountDetails | null>(null);
  const [driveToken, setDriveToken] = useState<string | null>(null);
  const [driveConnecting, setDriveConnecting] = useState(false);
  const [driveLoadingAccount, setDriveLoadingAccount] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [driveImportOpen, setDriveImportOpen] = useState(false);
  const [driveExportState, setDriveExportState] = useState<{
    open: boolean;
    initialFile: FileRecord | null;
  }>({ open: false, initialFile: null });

  // Modals
  const [newFileOpen, setNewFileOpen] = useState(false);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState<
    { kind: 'file'; item: FileRecord } | { kind: 'folder'; item: FolderRecord } | null
  >(null);
  const [transferFile, setTransferFile] = useState<FileRecord | null>(null);
  const [shareTarget, setShareTarget] = useState<
    { kind: 'file'; file: FileRecord } | { kind: 'folder'; folder: FolderRecord } | null
  >(null);
  const [propertiesTarget, setPropertiesTarget] = useState<
    { kind: 'file'; file: FileRecord } | { kind: 'folder'; folder: FolderRecord } | null
  >(null);
  const [previewFile, setPreviewFile] = useState<FileRecord | null>(null);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    destructive?: boolean;
    onConfirm: () => void;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const pushToast = useCallback((type: ToastMessage['type'], text: string) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  useEffect(() => {
    const unsub = initDriveAuth(
      (user, token) => {
        setDriveToken(token);
        setDriveLoadingAccount(true);
        setDriveError(null);
        fetchDriveAccountDetails(user, token)
          .then((details) => setDriveAccount(details))
          .catch((err) => {
            if (err instanceof Error && err.message === 'DRIVE_UNAUTHORIZED') {
              clearCachedDriveToken();
              setDriveToken(null);
              setDriveAccount(null);
              setDriveError('Google Drive session expired. Please sign in again.');
            }
          })
          .finally(() => setDriveLoadingAccount(false));
      },
      () => {
        setDriveToken(null);
        setDriveAccount(null);
      },
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    let active = true;
    loadAllWorkspaceData()
      .then((data) => {
        if (!active) return;
        setProjects(data.projects);
        setFolders(data.folders);
        setFiles(data.files);
        const firstCode = data.files.find((f) => !f.isTrashed && f.isCodeText);
        if (firstCode) setEditorFileId(firstCode.id);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : 'Failed to load local workspace.');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const updateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      return next;
    });
    if (patch.defaultView) setViewMode(patch.defaultView);
    if (patch.sortBy) setSortBy(patch.sortBy);
  };

  // Active (non-trashed) items
  const activeFolders = useMemo(() => folders.filter((f) => !f.isTrashed), [folders]);
  const activeFiles = useMemo(() => files.filter((f) => !f.isTrashed), [files]);
  const trashedFolders = useMemo(() => folders.filter((f) => f.isTrashed), [folders]);
  const trashedFiles = useMemo(() => files.filter((f) => f.isTrashed), [files]);

  const selectedFile = useMemo(
    () => files.find((f) => f.id === selectedFileId) || null,
    [files, selectedFileId],
  );

  const editorFiles = useMemo(
    () => activeFiles.filter((f) => f.isCodeText).sort((a, b) => b.updatedAt - a.updatedAt),
    [activeFiles],
  );

  const htmlFiles = useMemo(
    () =>
      activeFiles
        .filter((f) => f.extension === 'html' || f.extension === 'htm')
        .sort((a, b) => b.updatedAt - a.updatedAt),
    [activeFiles],
  );

  const editorFile = useMemo(
    () => editorFiles.find((f) => f.id === editorFileId) || editorFiles[0] || null,
    [editorFiles, editorFileId],
  );

  const portalFile = useMemo(
    () => htmlFiles.find((f) => f.id === portalFileId) || htmlFiles[0] || null,
    [htmlFiles, portalFileId],
  );

  // Sorting helper
  const sortFilesList = useCallback(
    (list: FileRecord[]) => {
      const dir = sortDir === 'asc' ? 1 : -1;
      return [...list].sort((a, b) => {
        switch (sortBy) {
          case 'name':
            return a.name.localeCompare(b.name) * dir;
          case 'created':
            return (a.createdAt - b.createdAt) * dir;
          case 'size':
            return (a.size - b.size) * dir;
          case 'type':
            return a.extension.localeCompare(b.extension) * dir;
          case 'modified':
          default:
            return (a.updatedAt - b.updatedAt) * dir;
        }
      });
    },
    [sortBy, sortDir],
  );

  const sortFoldersList = useCallback(
    (list: FolderRecord[]) => {
      const dir = sortDir === 'asc' ? 1 : -1;
      return [...list].sort((a, b) => {
        if (sortBy === 'created') return (a.createdAt - b.createdAt) * dir;
        if (sortBy === 'modified') return (a.updatedAt - b.updatedAt) * dir;
        return a.name.localeCompare(b.name) * dir;
      });
    },
    [sortBy, sortDir],
  );

  // Global search matching file name, extension, folder name, project name
  const trimmedSearch = searchQuery.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (!trimmedSearch) return { folders: [] as FolderRecord[], files: [] as FileRecord[] };
    const matchingProjectIds = new Set(
      projects
        .filter((p) => p.name.toLowerCase().includes(trimmedSearch))
        .map((p) => p.id),
    );
    const matchingFolderIds = new Set(
      activeFolders
        .filter(
          (f) =>
            f.name.toLowerCase().includes(trimmedSearch) ||
            (f.projectId && matchingProjectIds.has(f.projectId)),
        )
        .map((f) => f.id),
    );

    const matchedFolders = activeFolders.filter(
      (f) =>
        f.name.toLowerCase().includes(trimmedSearch) ||
        (f.projectId && matchingProjectIds.has(f.projectId)),
    );

    const matchedFiles = activeFiles.filter((file) => {
      if (file.name.toLowerCase().includes(trimmedSearch)) return true;
      if (file.extension && `.${file.extension}`.toLowerCase().includes(trimmedSearch)) return true;
      if (file.folderId && matchingFolderIds.has(file.folderId)) return true;
      if (file.projectId && matchingProjectIds.has(file.projectId)) return true;
      return false;
    });

    return {
      folders: sortFoldersList(matchedFolders),
      files: sortFilesList(matchedFiles),
    };
  }, [trimmedSearch, projects, activeFolders, activeFiles, sortFoldersList, sortFilesList]);

  // Navigation guard if Code Editor has unsaved changes
  const navigateToSection = (nextSection: SidebarSection) => {
    if (section === 'editor' && editorDirty && nextSection !== 'editor') {
      setConfirmState({
        title: 'Unsaved code changes',
        message: 'You have unsaved edits in the Code Editor. Leave without saving?',
        confirmLabel: 'Leave Editor',
        destructive: true,
        onConfirm: () => {
          setConfirmState(null);
          setEditorDirty(false);
          setSection(nextSection);
        },
      });
      return;
    }
    setSection(nextSection);
  };

  // Breadcrumbs for All Files
  const folderBreadcrumbs = useMemo(() => {
    const chain: FolderRecord[] = [];
    let cursor = currentFolderId;
    const seen = new Set<string>();
    while (cursor && !seen.has(cursor)) {
      seen.add(cursor);
      const folder = activeFolders.find((f) => f.id === cursor);
      if (!folder) break;
      chain.unshift(folder);
      cursor = folder.parentId;
    }
    return chain;
  }, [currentFolderId, activeFolders]);

  // CRUD Operations
  const handleCreateFile = async (name: string, folderId: string | null) => {
    const duplicate = activeFiles.find(
      (f) => f.folderId === folderId && f.name.toLowerCase() === name.toLowerCase(),
    );
    if (duplicate) {
      pushToast('error', `A file named "${name}" already exists in this folder.`);
      return;
    }
    const parentFolder = folderId ? activeFolders.find((f) => f.id === folderId) : null;
    const content = getFileTemplate(name);
    const mimeType = getMimeTypeForName(name);
    const isCode = isCodeOrTextFile(name, mimeType);
    const now = Date.now();

    const newFile: FileRecord = {
      id: createId('fil'),
      name,
      extension: getExtension(name),
      mimeType,
      size: new Blob([content]).size,
      folderId,
      projectId: parentFolder?.projectId ?? null,
      isCodeText: isCode,
      textContent: content,
      isFavorite: false,
      isTrashed: false,
      trashedAt: null,
      createdAt: now,
      updatedAt: now,
      lastOpenedAt: now,
      deviceSystem: deviceLabel,
    };

    await saveFile(newFile);
    setFiles((prev) => [newFile, ...prev]);
    setSelectedFileId(newFile.id);
    if (isCode) {
      setEditorFileId(newFile.id);
      setSection('editor');
    }
    pushToast('success', `Created ${name}`);
  };

  const handleCreateFolder = async (name: string, parentId: string | null) => {
    const duplicate = activeFolders.find(
      (f) => f.parentId === parentId && f.name.toLowerCase() === name.toLowerCase(),
    );
    if (duplicate) {
      pushToast('error', `A folder named "${name}" already exists here.`);
      return;
    }
    const parentFolder = parentId ? activeFolders.find((f) => f.id === parentId) : null;
    const now = Date.now();

    const newFolder: FolderRecord = {
      id: createId('fld'),
      name,
      parentId,
      projectId: parentFolder?.projectId ?? null,
      createdAt: now,
      updatedAt: now,
      isTrashed: false,
      trashedAt: null,
      deviceSystem: deviceLabel,
    };

    await saveFolder(newFolder);
    setFolders((prev) => [newFolder, ...prev]);
    pushToast('success', `Created folder "${name}"`);
  };

  const handleCreateProject = async (name: string, description: string) => {
    const duplicate = projects.find((p) => p.name.toLowerCase() === name.toLowerCase());
    if (duplicate) {
      pushToast('error', `A project named "${name}" already exists.`);
      return;
    }
    const now = Date.now();
    const projectId = createId('proj');
    const rootFolderId = createId('fld');

    const projectFolder: FolderRecord = {
      id: rootFolderId,
      name,
      parentId: null,
      projectId,
      createdAt: now,
      updatedAt: now,
      isTrashed: false,
      trashedAt: null,
    };

    const project: ProjectRecord = {
      id: projectId,
      name,
      description,
      rootFolderId,
      createdAt: now,
      updatedAt: now,
    };

    await saveFolder(projectFolder);
    await saveProject(project);
    setFolders((prev) => [projectFolder, ...prev]);
    setProjects((prev) => [project, ...prev]);
    pushToast('success', `Project "${name}" created`);
  };

  const ingestUploadedFiles = async (
    incoming: { file: File; handle?: Parameters<typeof setLinkedFileHandle>[1] }[],
    targetFolderId: string | null,
  ) => {
    const targetFolder = targetFolderId ? activeFolders.find((f) => f.id === targetFolderId) : null;

    for (const item of incoming) {
      const { file, handle } = item;
      const existing = activeFiles.find(
        (f) => f.folderId === targetFolderId && f.name.toLowerCase() === file.name.toLowerCase(),
      );

      const writeRecord = async (replaceExisting?: FileRecord) => {
        const mimeType = file.type || getMimeTypeForName(file.name);
        const isCode = isCodeOrTextFile(file.name, mimeType);
        const textContent = isCode ? await file.text() : '';
        const now = Date.now();

        const record: FileRecord = {
          id: replaceExisting ? replaceExisting.id : createId('fil'),
          name: file.name,
          extension: getExtension(file.name),
          mimeType,
          size: file.size,
          folderId: targetFolderId,
          projectId: targetFolder?.projectId ?? null,
          isCodeText: isCode,
          textContent,
          blob: isCode ? undefined : file,
          isFavorite: replaceExisting ? replaceExisting.isFavorite : false,
          isTrashed: false,
          trashedAt: null,
          createdAt: replaceExisting ? replaceExisting.createdAt : now,
          updatedAt: now,
          lastOpenedAt: now,
          deviceSystem: deviceLabel,
        };

        await saveFile(record);
        if (handle) setLinkedFileHandle(record.id, handle);

        setFiles((prev) =>
          replaceExisting
            ? prev.map((f) => (f.id === record.id ? record : f))
            : [record, ...prev],
        );
        setSelectedFileId(record.id);
        pushToast('success', `${replaceExisting ? 'Replaced' : 'Uploaded'} ${file.name}`);
      };

      if (existing) {
        if (existing.isLocked) {
          pushToast('error', `"${file.name}" is locked and cannot be overwritten.`);
          continue;
        }
        await new Promise<void>((resolve) => {
          setConfirmState({
            title: 'File already exists',
            message: `"${file.name}" already exists in this folder. Replace it?`,
            confirmLabel: 'Replace File',
            destructive: true,
            onConfirm: () => {
              setConfirmState(null);
              void writeRecord(existing).finally(resolve);
            },
          });
        });
      } else {
        await writeRecord();
      }
    }
  };

  const handleUploadInputChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    e.target.value = '';
    if (selected.length === 0) return;
    const targetFolder = section === 'all-files' ? currentFolderId : null;
    await ingestUploadedFiles(
      selected.map((file) => ({ file })),
      targetFolder,
    );
  };

  const handleDropFiles = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const dropped = Array.from(e.dataTransfer.files || []);
    if (dropped.length === 0) return;
    const targetFolder = section === 'all-files' ? currentFolderId : null;
    await ingestUploadedFiles(
      dropped.map((file) => ({ file })),
      targetFolder,
    );
  };

  const handleOpenFile = async (file: FileRecord) => {
    const now = Date.now();
    const updated: FileRecord = { ...file, lastOpenedAt: now };
    await saveFile(updated);
    setFiles((prev) => prev.map((f) => (f.id === file.id ? updated : f)));
    setSelectedFileId(file.id);

    if (file.isCodeText) {
      if (editorDirty && editorFile && editorFile.id !== file.id) {
        setConfirmState({
          title: 'Unsaved changes',
          message: `Discard unsaved changes in "${editorFile.name}" and open "${file.name}"?`,
          confirmLabel: 'Discard & Open',
          destructive: true,
          onConfirm: () => {
            setConfirmState(null);
            setEditorDirty(false);
            setEditorFileId(file.id);
            setSection('editor');
          },
        });
        return;
      }
      setEditorFileId(file.id);
      setSection('editor');
    } else {
      setPreviewFile(updated);
    }
  };

  const handleSaveEditorContent = async (file: FileRecord, newContent: string) => {
    if (file.isLocked) {
      pushToast('error', `"${file.name}" is locked and read-only.`);
      return;
    }
    const now = Date.now();
    const updated: FileRecord = {
      ...file,
      textContent: newContent,
      size: new Blob([newContent]).size,
      updatedAt: now,
      lastOpenedAt: now,
    };
    await saveFile(updated);
    let wroteToDisk = false;
    try {
      wroteToDisk = await writeBackToHandle(file.id, newContent);
    } catch {
      // Handle permission expired or read-only; IndexedDB save succeeded
    }
    setFiles((prev) => prev.map((f) => (f.id === file.id ? updated : f)));
    setEditorDirty(false);
    pushToast('success', wroteToDisk ? `Saved ${file.name} (and local disk)` : `Saved ${file.name}`);
  };

  const handleToggleFavorite = async (file: FileRecord) => {
    const updated: FileRecord = { ...file, isFavorite: !file.isFavorite };
    await saveFile(updated);
    setFiles((prev) => prev.map((f) => (f.id === file.id ? updated : f)));
    pushToast('info', updated.isFavorite ? `Added ${file.name} to Favorites` : `Removed ${file.name} from Favorites`);
  };

  const handleRenameConfirm = async (newName: string) => {
    if (!renameTarget) return;
    if (renameTarget.item.isLocked) {
      pushToast('error', `"${renameTarget.item.name}" is locked and cannot be renamed.`);
      return;
    }
    if (renameTarget.kind === 'file') {
      const target = renameTarget.item;
      const dup = activeFiles.find(
        (f) =>
          f.id !== target.id &&
          f.folderId === target.folderId &&
          f.name.toLowerCase() === newName.toLowerCase(),
      );
      if (dup) {
        pushToast('error', `A file named "${newName}" already exists here.`);
        return;
      }
      const mimeType = getMimeTypeForName(newName, target.mimeType);
      const updated: FileRecord = {
        ...target,
        name: newName,
        extension: getExtension(newName),
        mimeType,
        isCodeText: target.isCodeText || isCodeOrTextFile(newName, mimeType),
        updatedAt: Date.now(),
      };
      await saveFile(updated);
      setFiles((prev) => prev.map((f) => (f.id === target.id ? updated : f)));
      pushToast('success', `Renamed to ${newName}`);
    } else {
      const target = renameTarget.item;
      const dup = activeFolders.find(
        (f) =>
          f.id !== target.id &&
          f.parentId === target.parentId &&
          f.name.toLowerCase() === newName.toLowerCase(),
      );
      if (dup) {
        pushToast('error', `A folder named "${newName}" already exists here.`);
        return;
      }
      const updated: FolderRecord = {
        ...target,
        name: newName,
        updatedAt: Date.now(),
      };
      await saveFolder(updated);
      setFolders((prev) => prev.map((f) => (f.id === target.id ? updated : f)));
      pushToast('success', `Renamed folder to ${newName}`);
    }
  };

  const handleConnectDrive = async () => {
    setDriveConnecting(true);
    setDriveError(null);
    try {
      const { user, accessToken } = await connectGoogleDrive();
      setDriveToken(accessToken);
      setDriveLoadingAccount(true);
      const details = await fetchDriveAccountDetails(user, accessToken);
      setDriveAccount(details);
      pushToast('success', `Connected Google Drive (${details.email || details.displayName})`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      if (!msg.includes('popup-closed-by-user')) {
        setDriveError(msg);
      }
    } finally {
      setDriveConnecting(false);
      setDriveLoadingAccount(false);
    }
  };

  const handleDisconnectDrive = async () => {
    await disconnectGoogleDrive();
    setDriveToken(null);
    setDriveAccount(null);
    setDriveError(null);
    pushToast('info', 'Disconnected Google Drive');
  };

  const handleOpenDriveExport = (file?: FileRecord | null) => {
    if (!driveToken || !driveAccount) {
      pushToast('info', 'Sign in with Google on the Homepage first to export to Google Drive.');
      setSection('dashboard');
      return;
    }
    setDriveExportState({ open: true, initialFile: file ?? null });
  };

  const handleOpenPortalForFile = (file: FileRecord) => {
    setPortalFileId(file.id);
    navigateToSection('portal');
  };

  const handleMoveOrCopyConfirm = async (
    mode: 'move' | 'copy',
    file: FileRecord,
    destinationFolderId: string | null,
  ) => {
    const destFolder = destinationFolderId
      ? activeFolders.find((f) => f.id === destinationFolderId)
      : null;

    if (mode === 'move') {
      if (file.isLocked) {
        pushToast('error', `"${file.name}" is locked and cannot be moved.`);
        return;
      }
      const dup = activeFiles.find(
        (f) =>
          f.id !== file.id &&
          f.folderId === destinationFolderId &&
          f.name.toLowerCase() === file.name.toLowerCase(),
      );
      if (dup) {
        pushToast('error', `"${file.name}" already exists in the destination folder.`);
        return;
      }
      const updated: FileRecord = {
        ...file,
        folderId: destinationFolderId,
        projectId: destFolder?.projectId ?? null,
        updatedAt: Date.now(),
      };
      await saveFile(updated);
      setFiles((prev) => prev.map((f) => (f.id === file.id ? updated : f)));
      pushToast('success', `Moved ${file.name}`);
    } else {
      let copyName = file.name;
      const existingNames = new Set(
        activeFiles
          .filter((f) => f.folderId === destinationFolderId)
          .map((f) => f.name.toLowerCase()),
      );
      if (existingNames.has(copyName.toLowerCase())) {
        const dotIdx = file.name.lastIndexOf('.');
        const base = dotIdx > 0 ? file.name.slice(0, dotIdx) : file.name;
        const ext = dotIdx > 0 ? file.name.slice(dotIdx) : '';
        let n = 1;
        while (existingNames.has(`${base} (copy${n > 1 ? ` ${n}` : ''})${ext}`.toLowerCase())) {
          n++;
        }
        copyName = `${base} (copy${n > 1 ? ` ${n}` : ''})${ext}`;
      }
      const now = Date.now();
      const copied: FileRecord = {
        ...file,
        id: createId('fil'),
        name: copyName,
        folderId: destinationFolderId,
        projectId: destFolder?.projectId ?? null,
        createdAt: now,
        updatedAt: now,
        lastOpenedAt: null,
        deviceSystem: deviceLabel,
        isLocked: false,
      };
      await saveFile(copied);
      setFiles((prev) => [copied, ...prev]);
      pushToast('success', `Copied as ${copyName}`);
    }
  };

  const requestDeleteFile = (file: FileRecord) => {
    if (file.isLocked) {
      pushToast('error', `"${file.name}" is locked and undeletable.`);
      return;
    }
    if (file.isTrashed) {
      setConfirmState({
        title: 'Delete file permanently?',
        message: `"${file.name}" will be permanently removed and cannot be recovered.`,
        confirmLabel: 'Delete Permanently',
        destructive: true,
        onConfirm: async () => {
          setConfirmState(null);
          await deleteFileRecord(file.id);
          setFiles((prev) => prev.filter((f) => f.id !== file.id));
          if (selectedFileId === file.id) setSelectedFileId(null);
          pushToast('info', `Permanently deleted ${file.name}`);
        },
      });
    } else {
      setConfirmState({
        title: 'Move file to Trash?',
        message: `"${file.name}" will be moved to Trash. You can restore it later.`,
        confirmLabel: 'Move to Trash',
        destructive: true,
        onConfirm: async () => {
          setConfirmState(null);
          const updated: FileRecord = { ...file, isTrashed: true, trashedAt: Date.now() };
          await saveFile(updated);
          setFiles((prev) => prev.map((f) => (f.id === file.id ? updated : f)));
          if (selectedFileId === file.id) setSelectedFileId(null);
          pushToast('info', `Moved ${file.name} to Trash`);
        },
      });
    }
  };

  const requestDeleteFolder = (folder: FolderRecord) => {
    const collectDescendants = (rootId: string): Set<string> => {
      const ids = new Set<string>([rootId]);
      let changed = true;
      while (changed) {
        changed = false;
        for (const f of folders) {
          if (f.parentId && ids.has(f.parentId) && !ids.has(f.id)) {
            ids.add(f.id);
            changed = true;
          }
        }
      }
      return ids;
    };

    const folderIds = collectDescendants(folder.id);
    const hasLockedDescendant =
      Boolean(folder.isLocked) ||
      folders.some((f) => folderIds.has(f.id) && Boolean(f.isLocked)) ||
      files.some((f) => f.folderId && folderIds.has(f.folderId) && Boolean(f.isLocked));

    if (hasLockedDescendant) {
      pushToast('error', `"${folder.name}" is locked and undeletable.`);
      return;
    }

    if (folder.isTrashed) {
      setConfirmState({
        title: 'Delete folder permanently?',
        message: `"${folder.name}" and all items inside it will be permanently deleted.`,
        confirmLabel: 'Delete Permanently',
        destructive: true,
        onConfirm: async () => {
          setConfirmState(null);
          const childFiles = files.filter((f) => f.folderId && folderIds.has(f.folderId));
          for (const f of childFiles) await deleteFileRecord(f.id);
          for (const id of folderIds) await deleteFolderRecord(id);
          setFiles((prev) => prev.filter((f) => !f.folderId || !folderIds.has(f.folderId)));
          setFolders((prev) => prev.filter((f) => !folderIds.has(f.id)));
          pushToast('info', `Permanently deleted folder "${folder.name}"`);
        },
      });
    } else {
      setConfirmState({
        title: 'Move folder to Trash?',
        message: `"${folder.name}" and its files will be moved to Trash.`,
        confirmLabel: 'Move to Trash',
        destructive: true,
        onConfirm: async () => {
          setConfirmState(null);
          const now = Date.now();
          const nextFiles = files.map((f) =>
            f.folderId && folderIds.has(f.folderId) ? { ...f, isTrashed: true, trashedAt: now } : f,
          );
          const nextFolders = folders.map((f) =>
            folderIds.has(f.id) ? { ...f, isTrashed: true, trashedAt: now } : f,
          );
          for (const f of nextFiles) {
            if (f.folderId && folderIds.has(f.folderId)) await saveFile(f);
          }
          for (const f of nextFolders) {
            if (folderIds.has(f.id)) await saveFolder(f);
          }
          setFiles(nextFiles);
          setFolders(nextFolders);
          if (currentFolderId && folderIds.has(currentFolderId)) setCurrentFolderId(null);
          pushToast('info', `Moved folder "${folder.name}" to Trash`);
        },
      });
    }
  };

  const handleRestoreFile = async (file: FileRecord) => {
    const parentExists = !file.folderId || activeFolders.some((f) => f.id === file.folderId);
    const updated: FileRecord = {
      ...file,
      isTrashed: false,
      trashedAt: null,
      folderId: parentExists ? file.folderId : null,
    };
    await saveFile(updated);
    setFiles((prev) => prev.map((f) => (f.id === file.id ? updated : f)));
    pushToast('success', `Restored ${file.name}`);
  };

  const handleRestoreFolder = async (folder: FolderRecord) => {
    const parentExists = !folder.parentId || activeFolders.some((f) => f.id === folder.parentId);
    const updated: FolderRecord = {
      ...folder,
      isTrashed: false,
      trashedAt: null,
      parentId: parentExists ? folder.parentId : null,
    };
    await saveFolder(updated);
    setFolders((prev) => prev.map((f) => (f.id === folder.id ? updated : f)));
    pushToast('success', `Restored folder "${folder.name}"`);
  };

  const handleEmptyTrash = () => {
    if (trashedFiles.length === 0 && trashedFolders.length === 0) return;
    setConfirmState({
      title: 'Empty Trash?',
      message: `Permanently delete ${trashedFolders.length} folder(s) and ${trashedFiles.length} file(s)?`,
      confirmLabel: 'Empty Trash',
      destructive: true,
      onConfirm: async () => {
        setConfirmState(null);
        for (const f of trashedFiles) await deleteFileRecord(f.id);
        for (const fld of trashedFolders) await deleteFolderRecord(fld.id);
        setFiles((prev) => prev.filter((f) => !f.isTrashed));
        setFolders((prev) => prev.filter((f) => !f.isTrashed));
        pushToast('info', 'Trash emptied');
      },
    });
  };

  const handleDeleteProject = (project: ProjectRecord) => {
    const hasLocked =
      Boolean(project.isLocked) ||
      folders.some((f) => f.projectId === project.id && Boolean(f.isLocked)) ||
      files.some((f) => f.projectId === project.id && Boolean(f.isLocked));
    if (hasLocked) {
      pushToast('error', `"${project.name}" is locked and undeletable.`);
      return;
    }
    setConfirmState({
      title: 'Delete project?',
      message: `Delete "${project.name}"? Its folder and files will be moved to Trash.`,
      confirmLabel: 'Delete Project',
      destructive: true,
      onConfirm: async () => {
        setConfirmState(null);
        const now = Date.now();
        const projFolders = folders.filter((f) => f.projectId === project.id);
        const projFolderIds = new Set(projFolders.map((f) => f.id));
        const nextFolders = folders.map((f) =>
          f.projectId === project.id ? { ...f, isTrashed: true, trashedAt: now, projectId: null } : f,
        );
        const nextFiles = files.map((f) =>
          f.projectId === project.id || (f.folderId && projFolderIds.has(f.folderId))
            ? { ...f, isTrashed: true, trashedAt: now, projectId: null }
            : f,
        );
        for (const fld of nextFolders) {
          if (projFolderIds.has(fld.id)) await saveFolder(fld);
        }
        for (const fil of nextFiles) {
          if (fil.isTrashed && fil.trashedAt === now) await saveFile(fil);
        }
        await deleteProjectRecord(project.id);
        setProjects((prev) => prev.filter((p) => p.id !== project.id));
        setFolders(nextFolders);
        setFiles(nextFiles);
        pushToast('info', `Deleted project "${project.name}"`);
      },
    });
  };

  const handleOpenLocalFilesFSA = async () => {
    try {
      const picked = await pickLocalFilesWithFSA();
      await ingestUploadedFiles(picked, section === 'all-files' ? currentFolderId : null);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      pushToast(
        'error',
        err instanceof Error
          ? `${err.message} You can use Upload File instead.`
          : 'Could not access local file picker.',
      );
    }
  };

  const handleOpenLocalDirectoryFSA = async () => {
    try {
      const { directoryName, files: picked } = await pickLocalDirectoryWithFSA();
      const folderId = createId('fld');
      const now = Date.now();
      const folder: FolderRecord = {
        id: folderId,
        name: directoryName,
        parentId: null,
        projectId: null,
        createdAt: now,
        updatedAt: now,
        isTrashed: false,
        trashedAt: null,
      };
      await saveFolder(folder);
      setFolders((prev) => [folder, ...prev]);
      await ingestUploadedFiles(picked, folderId);
      setCurrentFolderId(folderId);
      setSection('all-files');
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      pushToast(
        'error',
        err instanceof Error
          ? `${err.message} You can use Upload File instead.`
          : 'Could not access local directory picker.',
      );
    }
  };

  // Derived views
  const recentFiles = useMemo(
    () =>
      [...activeFiles]
        .sort((a, b) => (b.lastOpenedAt ?? b.updatedAt) - (a.lastOpenedAt ?? a.updatedAt))
        .slice(0, 12),
    [activeFiles],
  );

  const favoriteFiles = useMemo(
    () => sortFilesList(activeFiles.filter((f) => f.isFavorite)),
    [activeFiles, sortFilesList],
  );

  const currentFolderSubfolders = useMemo(
    () => sortFoldersList(activeFolders.filter((f) => f.parentId === currentFolderId)),
    [activeFolders, currentFolderId, sortFoldersList],
  );

  const currentFolderFiles = useMemo(
    () => sortFilesList(activeFiles.filter((f) => f.folderId === currentFolderId)),
    [activeFiles, currentFolderId, sortFilesList],
  );

  const totalStorageBytes = useMemo(
    () => files.reduce((sum, f) => sum + f.size, 0),
    [files],
  );

  return (
    <div
      className="min-h-screen h-screen flex bg-white text-slate-900 overflow-hidden"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => void handleDropFiles(e)}
    >
      {/* Hidden multi-file upload input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => void handleUploadInputChange(e)}
      />

      {/* Part A: Sidebar */}
      <Sidebar
        activeSection={section}
        onSelectSection={navigateToSection}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        counts={{
          allFiles: activeFiles.length,
          projects: projects.length,
          recent: recentFiles.length,
          favorites: favoriteFiles.length,
          trash: trashedFiles.length + trashedFolders.length,
        }}
        settings={settings}
      />

      {/* Part B: Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-white">
        {/* Chrome Files Top Toolbar */}
        <header className="h-14 px-3 sm:px-6 bg-white border-b border-sky-100 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-slate-700 hover:bg-sky-50 shrink-0"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>

            {/* Chrome-style Pill Search Bar */}
            <div className="relative flex-1 max-w-md">
              <Search
                className="w-4 h-4 text-sky-600/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search files, extensions, folders, or projects..."
                aria-label="Search files, extensions, folders, or projects"
                className="w-full min-h-[38px] pl-10 pr-8 py-1.5 rounded-full border border-sky-100 bg-[#F4F9FF] focus:bg-white text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-sky-50"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setNewFileOpen(true)}
              className="min-h-[36px] px-3 sm:px-3.5 py-1.5 rounded-full bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <FilePlus2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">New File</span>
            </button>

            <button
              type="button"
              onClick={() => setNewFolderOpen(true)}
              className="min-h-[36px] px-3 sm:px-3.5 py-1.5 rounded-full border border-sky-200 bg-[#F4F9FF] text-sky-900 text-xs font-medium hover:bg-sky-100 flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <FolderPlus className="w-4 h-4 text-sky-600 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">New Folder</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[36px] px-3 sm:px-3.5 py-1.5 rounded-full border border-slate-200 bg-white text-slate-800 text-xs font-medium hover:bg-sky-50 flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Upload className="w-4 h-4 text-sky-600 shrink-0" aria-hidden="true" />
              <span className="hidden md:inline">Upload</span>
            </button>

            {selectedFile && (
              <button
                type="button"
                onClick={() => setMobileInfoOpen(true)}
                aria-label="Toggle file info panel"
                className="xl:hidden min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full border border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100"
              >
                <Info className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Workspace Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          {loading ? (
            <div className="space-y-4 max-w-5xl">
              <div className="h-8 w-48 bg-slate-200 rounded-lg animate-pulse" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-20 bg-white border border-slate-200 rounded-xl animate-pulse" />
                ))}
              </div>
            </div>
          ) : loadError ? (
            <div className="bg-white border border-rose-200 rounded-xl p-6 max-w-md">
              <h2 className="text-base font-semibold text-rose-800">Storage Error</h2>
              <p className="text-sm text-slate-600 mt-1">{loadError}</p>
            </div>
          ) : trimmedSearch ? (
            /* Global Search Results */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-lg font-bold text-slate-900">
                    Search results for &ldquo;{searchQuery.trim()}&rdquo;
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {searchResults.folders.length} folders · {searchResults.files.length} files
                  </p>
                </div>
                <ViewAndSortBar
                  viewMode={viewMode}
                  onViewModeChange={setViewMode}
                  sortBy={sortBy}
                  sortDir={sortDir}
                  onSortChange={setSortBy}
                  onSortDirToggle={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
                />
              </div>

              <FileListView
                folders={searchResults.folders}
                files={searchResults.files}
                viewMode={viewMode}
                selectedFileId={selectedFileId}
                onSelectFile={(f) => setSelectedFileId(f.id)}
                onOpenFolder={(fld) => {
                  setSearchQuery('');
                  setCurrentFolderId(fld.id);
                  setSection('all-files');
                }}
                onOpenFile={(f) => void handleOpenFile(f)}
                onToggleFavorite={(f) => void handleToggleFavorite(f)}
                onContextMenu={setContextMenu}
                emptyTitle="No matching files or folders"
                emptyDescription="Try searching by another file name, extension (.py, .html, .pdf), folder, or project name."
              />
            </div>
          ) : section === 'dashboard' ? (
            /* Minimalist Homepage / Dashboard */
            <div className="space-y-6 max-w-6xl">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                    Welcome, {settings.profileName}
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {device.osName} · {device.formFactor} · {device.isTouch ? 'Long-press any item for File Menu' : 'Right-click or click ⋮ for File Menu'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setNewProjectOpen(true)}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-full border border-sky-200 bg-[#F4F9FF] text-xs font-medium text-sky-900 hover:bg-sky-100 flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto"
                >
                  <Plus className="w-4 h-4 text-sky-600" aria-hidden="true" />
                  <span>New Project</span>
                </button>
              </div>

              {/* Minimalist Google Drive Account & Import/Export Card */}
              <GoogleDriveCard
                account={driveAccount}
                connecting={driveConnecting}
                loadingAccount={driveLoadingAccount}
                errorMessage={driveError}
                onConnect={() => void handleConnectDrive()}
                onDisconnect={() => void handleDisconnectDrive()}
                onOpenImport={() => setDriveImportOpen(true)}
                onOpenExport={() => handleOpenDriveExport(null)}
              />

              {/* Recently Opened Files */}
              <section aria-labelledby="dash-recent-heading" className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 id="dash-recent-heading" className="text-xs font-medium text-slate-500">
                    Recent
                  </h2>
                  {recentFiles.length > 0 && (
                    <button
                      type="button"
                      onClick={() => navigateToSection('recent')}
                      className="text-xs font-medium text-sky-600 hover:underline"
                    >
                      View all
                    </button>
                  )}
                </div>

                {recentFiles.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 border border-dashed border-slate-200 rounded-xl text-center">
                    No recently opened files yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {recentFiles.slice(0, 4).map((file) => (
                      <button
                        key={file.id}
                        type="button"
                        onClick={() => void handleOpenFile(file)}
                        className="bg-white border border-slate-200/90 rounded-xl p-3 text-left hover:border-sky-300 hover:bg-sky-50/30 transition-colors flex items-center gap-3"
                      >
                        <div className="w-8 h-8 rounded-lg bg-sky-50 flex items-center justify-center shrink-0">
                          <FileIcon fileName={file.name} mimeType={file.mimeType} className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-slate-900 truncate">{file.name}</p>
                          <p className="text-xs text-slate-500 tabular-nums truncate">
                            {detectLanguage(file.name)} · {formatBytes(file.size)}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </section>

              {/* Project Folders */}
              <section aria-labelledby="dash-projects-heading" className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 id="dash-projects-heading" className="text-xs font-medium text-slate-500">
                    Project Folders
                  </h2>
                  <button
                    type="button"
                    onClick={() => navigateToSection('projects')}
                    className="text-xs font-medium text-sky-600 hover:underline"
                  >
                    Manage projects
                  </button>
                </div>

                {projects.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 border border-dashed border-slate-200 rounded-xl text-center">
                    No projects yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {projects.slice(0, 6).map((proj) => {
                      const projFiles = activeFiles.filter((f) => f.projectId === proj.id);
                      return (
                        <button
                          key={proj.id}
                          type="button"
                          onClick={() => {
                            setCurrentFolderId(proj.rootFolderId);
                            setSection('all-files');
                          }}
                          className="bg-[#F4F9FF] border border-sky-100 hover:border-sky-300 hover:bg-sky-50 rounded-xl p-3.5 text-left transition-colors"
                        >
                          <div className="flex items-center gap-2.5">
                            <FolderKanban className="w-4 h-4 text-sky-600 shrink-0" aria-hidden="true" />
                            <h3 className="text-sm font-medium text-slate-900 truncate">{proj.name}</h3>
                            {proj.isLocked && (
                              <Lock className="w-3.5 h-3.5 text-sky-600 shrink-0" aria-label="Locked" />
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-1 truncate">
                            {projFiles.length} {projFiles.length === 1 ? 'file' : 'files'} · {formatDate(proj.updatedAt)}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Workspace File List */}
              <section aria-labelledby="dash-files-heading" className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 id="dash-files-heading" className="text-xs font-medium text-slate-500">
                    My Files
                  </h2>
                  <ViewAndSortBar
                    viewMode={viewMode}
                    onViewModeChange={setViewMode}
                    sortBy={sortBy}
                    sortDir={sortDir}
                    onSortChange={setSortBy}
                    onSortDirToggle={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
                  />
                </div>

                <FileListView
                  folders={sortFoldersList(activeFolders.filter((f) => f.parentId === null))}
                  files={sortFilesList(activeFiles)}
                  viewMode={viewMode}
                  selectedFileId={selectedFileId}
                  onSelectFile={(f) => setSelectedFileId(f.id)}
                  onOpenFolder={(fld) => {
                    setCurrentFolderId(fld.id);
                    setSection('all-files');
                  }}
                  onOpenFile={(f) => void handleOpenFile(f)}
                  onToggleFavorite={(f) => void handleToggleFavorite(f)}
                  onContextMenu={setContextMenu}
                  emptyTitle="No files in workspace"
                  emptyDescription="Click New File, New Folder, or Upload above."
                />
              </section>
            </div>
          ) : section === 'all-files' ? (
            /* All Files Folder Browser */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <nav aria-label="Folder breadcrumbs" className="flex items-center flex-wrap gap-1 text-sm">
                  <button
                    type="button"
                    onClick={() => setCurrentFolderId(null)}
                    className={`px-2.5 py-1 rounded-full transition-colors ${
                      currentFolderId === null
                        ? 'font-semibold text-sky-900 bg-sky-50'
                        : 'text-slate-600 hover:bg-sky-50/70'
                    }`}
                  >
                    My Files
                  </button>
                  {folderBreadcrumbs.map((crumb, idx) => (
                    <div key={crumb.id} className="flex items-center gap-1">
                      <ChevronRight className="w-4 h-4 text-slate-400" aria-hidden="true" />
                      <button
                        type="button"
                        onClick={() => setCurrentFolderId(crumb.id)}
                        className={`px-2.5 py-1 rounded-full transition-colors ${
                          idx === folderBreadcrumbs.length - 1
                            ? 'font-semibold text-sky-900 bg-sky-50'
                            : 'text-slate-600 hover:bg-sky-50/70'
                        }`}
                      >
                        {crumb.name}
                      </button>
                    </div>
                  ))}
                </nav>

                <ViewAndSortBar
                  viewMode={viewMode}
                  onViewModeChange={setViewMode}
                  sortBy={sortBy}
                  sortDir={sortDir}
                  onSortChange={setSortBy}
                  onSortDirToggle={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
                />
              </div>

              <FileListView
                folders={currentFolderSubfolders}
                files={currentFolderFiles}
                viewMode={viewMode}
                selectedFileId={selectedFileId}
                onSelectFile={(f) => setSelectedFileId(f.id)}
                onOpenFolder={(fld) => setCurrentFolderId(fld.id)}
                onOpenFile={(f) => void handleOpenFile(f)}
                onToggleFavorite={(f) => void handleToggleFavorite(f)}
                onContextMenu={setContextMenu}
                emptyTitle="This folder is empty"
                emptyDescription="Create a file, add a subfolder, or drag and drop files here."
              />
            </div>
          ) : section === 'projects' ? (
            /* Minimalist My Projects */
            <div className="space-y-5 max-w-5xl">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h1 className="text-lg font-semibold text-slate-900">My Projects</h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Organized project folders for source files and documents.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setNewProjectOpen(true)}
                  className="min-h-[38px] px-4 py-1.5 rounded-full bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>New Project</span>
                </button>
              </div>

              {projects.length === 0 ? (
                <div className="bg-white border border-slate-200/80 rounded-2xl p-10 text-center">
                  <p className="text-sm font-medium text-slate-900">No projects created yet</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Create a project to organize source code and docs in its own folder.
                  </p>
                  <button
                    type="button"
                    onClick={() => setNewProjectOpen(true)}
                    className="mt-4 min-h-[38px] px-4 py-2 rounded-full bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Create First Project</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {projects.map((project) => {
                    const projectFiles = activeFiles.filter((f) => f.projectId === project.id);
                    const sourceCount = projectFiles.filter((f) => f.isCodeText).length;
                    const docCount = projectFiles.length - sourceCount;
                    return (
                      <div
                        key={project.id}
                        className="bg-white border border-slate-200/90 hover:border-sky-200 rounded-2xl p-4 flex flex-col justify-between gap-3 transition-colors"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-8 h-8 rounded-lg bg-sky-50 flex items-center justify-center shrink-0">
                                <FolderKanban className="w-4 h-4 text-sky-600" aria-hidden="true" />
                              </div>
                              <h2 className="text-sm font-semibold text-slate-900 truncate">
                                {project.name}
                              </h2>
                            </div>
                            {project.isLocked ? (
                              <span
                                title="Locked & Undeletable"
                                aria-label="Locked and undeletable"
                                className="p-1.5 rounded-full text-sky-600 bg-sky-50 shrink-0"
                              >
                                <Lock className="w-4 h-4" aria-hidden="true" />
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleDeleteProject(project)}
                                aria-label={`Delete project ${project.name}`}
                                className="p-1.5 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            )}
                          </div>

                          <p className="text-xs text-slate-600 mt-2">
                            {project.description || 'No description added.'}
                          </p>

                          <p className="text-xs text-slate-500 mt-3 tabular-nums">
                            {sourceCount} source · {docCount} docs · Updated {formatDate(project.updatedAt)}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setCurrentFolderId(project.rootFolderId);
                            setSection('all-files');
                          }}
                          className="w-full min-h-[38px] px-3 py-1.5 rounded-full border border-sky-200 bg-[#F4F9FF] text-sky-900 text-xs font-medium hover:bg-sky-100 flex items-center justify-center gap-1.5"
                        >
                          <FolderOpen className="w-4 h-4 text-sky-600" aria-hidden="true" />
                          <span>Open Project Folder</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : section === 'editor' ? (
            /* Code Studio */
            <CodeEditorView
              codeFiles={editorFiles}
              activeFile={editorFile}
              editorTheme={settings.editorTheme}
              tabSize={settings.tabSize}
              onSelectFile={(nextFile) => {
                if (editorDirty && editorFile && nextFile.id !== editorFile.id) {
                  setConfirmState({
                    title: 'Unsaved changes',
                    message: `Discard unsaved changes in "${editorFile.name}"?`,
                    confirmLabel: 'Discard & Switch',
                    destructive: true,
                    onConfirm: () => {
                      setConfirmState(null);
                      setEditorDirty(false);
                      setEditorFileId(nextFile.id);
                      setSelectedFileId(nextFile.id);
                    },
                  });
                  return;
                }
                setEditorFileId(nextFile.id);
                setSelectedFileId(nextFile.id);
              }}
              onSaveFile={handleSaveEditorContent}
              onDownloadFile={triggerDownload}
              onOpenInPortal={handleOpenPortalForFile}
              onNewFile={() => setNewFileOpen(true)}
              onToggleTheme={() =>
                updateSettings({ editorTheme: settings.editorTheme === 'dark' ? 'light' : 'dark' })
              }
              onDirtyChange={setEditorDirty}
            />
          ) : section === 'portal' ? (
            /* Website Portal Viewer */
            <WebsitePortalView
              htmlFiles={htmlFiles}
              initialFile={portalFile}
              onOpenCodeStudio={(f) => {
                setEditorFileId(f.id);
                setSelectedFileId(f.id);
                setSection('editor');
              }}
            />
          ) : section === 'recent' ? (
            /* Recent Files */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h1 className="text-lg font-semibold text-slate-900">Recent Files</h1>
                  <p className="text-xs text-slate-500 mt-0.5">Files opened or edited recently.</p>
                </div>
                <ViewAndSortBar
                  viewMode={viewMode}
                  onViewModeChange={setViewMode}
                  sortBy={sortBy}
                  sortDir={sortDir}
                  onSortChange={setSortBy}
                  onSortDirToggle={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
                />
              </div>

              <FileListView
                folders={[]}
                files={recentFiles}
                viewMode={viewMode}
                selectedFileId={selectedFileId}
                onSelectFile={(f) => setSelectedFileId(f.id)}
                onOpenFolder={() => {}}
                onOpenFile={(f) => void handleOpenFile(f)}
                onToggleFavorite={(f) => void handleToggleFavorite(f)}
                onContextMenu={setContextMenu}
                emptyTitle="No recent files"
                emptyDescription="Files you open, edit, or upload will show up here."
              />
            </div>
          ) : section === 'favorites' ? (
            /* Favorites */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h1 className="text-lg font-semibold text-slate-900">Favorites</h1>
                  <p className="text-xs text-slate-500 mt-0.5">Starred files for quick access.</p>
                </div>
                <ViewAndSortBar
                  viewMode={viewMode}
                  onViewModeChange={setViewMode}
                  sortBy={sortBy}
                  sortDir={sortDir}
                  onSortChange={setSortBy}
                  onSortDirToggle={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
                />
              </div>

              <FileListView
                folders={[]}
                files={favoriteFiles}
                viewMode={viewMode}
                selectedFileId={selectedFileId}
                onSelectFile={(f) => setSelectedFileId(f.id)}
                onOpenFolder={() => {}}
                onOpenFile={(f) => void handleOpenFile(f)}
                onToggleFavorite={(f) => void handleToggleFavorite(f)}
                onContextMenu={setContextMenu}
                emptyTitle="No favorite files yet"
                emptyDescription="Click the star icon on any file to pin it to Favorites."
              />
            </div>
          ) : section === 'trash' ? (
            /* Trash */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h1 className="text-lg font-semibold text-slate-900">Trash</h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Restore deleted items or permanently remove them.
                  </p>
                </div>
                {(trashedFiles.length > 0 || trashedFolders.length > 0) && (
                  <button
                    type="button"
                    onClick={handleEmptyTrash}
                    className="min-h-[36px] px-4 py-1.5 rounded-full border border-rose-200 bg-white text-rose-700 text-xs font-medium hover:bg-rose-50"
                  >
                    Empty Trash
                  </button>
                )}
              </div>

              <FileListView
                folders={trashedFolders}
                files={trashedFiles}
                viewMode={viewMode}
                selectedFileId={selectedFileId}
                onSelectFile={(f) => setSelectedFileId(f.id)}
                onOpenFolder={() => {}}
                onOpenFile={() => {}}
                onToggleFavorite={() => {}}
                onContextMenu={setContextMenu}
                emptyTitle="Trash is empty"
                emptyDescription="Deleted files and folders appear here before permanent removal."
              />
            </div>
          ) : (
            /* Settings */
            <SettingsView
              settings={settings}
              device={device}
              onUpdateSettings={updateSettings}
              stats={{
                fileCount: activeFiles.length,
                folderCount: activeFolders.length,
                projectCount: projects.length,
                totalBytes: totalStorageBytes,
              }}
              onOpenLocalFilesFSA={() => void handleOpenLocalFilesFSA()}
              onOpenLocalDirectoryFSA={() => void handleOpenLocalDirectoryFSA()}
            />
          )}
        </main>
      </div>

      {/* Part C: File Information Panel (Desktop) */}
      {section !== 'editor' && section !== 'portal' && section !== 'settings' && (
        <FileInfoPanel
          file={selectedFile}
          folders={folders}
          projects={projects}
          onClose={() => setSelectedFileId(null)}
          onOpenEditor={(f) => void handleOpenFile(f)}
          onOpenPortal={handleOpenPortalForFile}
          onPreview={(f) => setPreviewFile(f)}
          onDownload={triggerDownload}
          onToggleFavorite={(f) => void handleToggleFavorite(f)}
          onRename={(f) => setRenameTarget({ kind: 'file', item: f })}
          onTransfer={(f) => setTransferFile(f)}
          onShare={(f) => setShareTarget({ kind: 'file', file: f })}
          onProperties={(f) => setPropertiesTarget({ kind: 'file', file: f })}
          onDelete={requestDeleteFile}
          onRestore={(f) => void handleRestoreFile(f)}
        />
      )}

      {/* Mobile File Info Drawer */}
      {mobileInfoOpen && selectedFile && (
        <div className="xl:hidden fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileInfoOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">
            <FileInfoPanel
              file={selectedFile}
              folders={folders}
              projects={projects}
              onClose={() => setMobileInfoOpen(false)}
              onOpenEditor={(f) => {
                setMobileInfoOpen(false);
                void handleOpenFile(f);
              }}
              onOpenPortal={(f) => {
                setMobileInfoOpen(false);
                handleOpenPortalForFile(f);
              }}
              onPreview={(f) => {
                setMobileInfoOpen(false);
                setPreviewFile(f);
              }}
              onDownload={triggerDownload}
              onToggleFavorite={(f) => void handleToggleFavorite(f)}
              onRename={(f) => {
                setMobileInfoOpen(false);
                setRenameTarget({ kind: 'file', item: f });
              }}
              onTransfer={(f) => {
                setMobileInfoOpen(false);
                setTransferFile(f);
              }}
              onShare={(f) => {
                setMobileInfoOpen(false);
                setShareTarget({ kind: 'file', file: f });
              }}
              onProperties={(f) => {
                setMobileInfoOpen(false);
                setPropertiesTarget({ kind: 'file', file: f });
              }}
              onDelete={(f) => {
                setMobileInfoOpen(false);
                requestDeleteFile(f);
              }}
              onRestore={(f) => {
                setMobileInfoOpen(false);
                void handleRestoreFile(f);
              }}
            />
          </div>
        </div>
      )}

      {/* Context Menu / Long-Press Bottom Sheet */}
      <ContextMenuPopover
        target={contextMenu}
        device={device}
        onClose={() => setContextMenu(null)}
        onOpenFolder={(fld) => {
          setCurrentFolderId(fld.id);
          setSection('all-files');
        }}
        onOpenEditor={(f) => void handleOpenFile(f)}
        onOpenPortal={handleOpenPortalForFile}
        onPreview={(f) => setPreviewFile(f)}
        onDownload={triggerDownload}
        onToggleFavorite={(f) => void handleToggleFavorite(f)}
        onRenameFile={(f) => setRenameTarget({ kind: 'file', item: f })}
        onRenameFolder={(fld) => setRenameTarget({ kind: 'folder', item: fld })}
        onTransferFile={(f) => setTransferFile(f)}
        onShareTarget={(item) => setShareTarget(item)}
        onPropertiesTarget={(item) => setPropertiesTarget(item)}
        onDeleteFile={requestDeleteFile}
        onRestoreFile={(f) => void handleRestoreFile(f)}
        onDeleteFolder={requestDeleteFolder}
        onRestoreFolder={(fld) => void handleRestoreFolder(fld)}
      />

      {/* Modals */}
      <NewFileModal
        open={newFileOpen}
        defaultFolderId={section === 'all-files' ? currentFolderId : null}
        folders={folders}
        projects={projects}
        onClose={() => setNewFileOpen(false)}
        onCreate={handleCreateFile}
      />

      <NewFolderModal
        open={newFolderOpen}
        defaultParentId={section === 'all-files' ? currentFolderId : null}
        folders={folders}
        projects={projects}
        onClose={() => setNewFolderOpen(false)}
        onCreate={handleCreateFolder}
      />

      <NewProjectModal
        open={newProjectOpen}
        onClose={() => setNewProjectOpen(false)}
        onCreate={handleCreateProject}
      />

      <RenameModal
        initialName={renameTarget ? renameTarget.item.name : null}
        label={renameTarget?.kind === 'folder' ? 'Folder' : 'File'}
        onClose={() => setRenameTarget(null)}
        onRename={handleRenameConfirm}
      />

      <TransferModal
        file={transferFile}
        folders={folders}
        projects={projects}
        driveConnected={Boolean(driveAccount && driveToken)}
        onClose={() => setTransferFile(null)}
        onMoveOrCopy={handleMoveOrCopyConfirm}
        onExportToDrive={(f) => handleOpenDriveExport(f)}
      />

      <ShareModal
        target={shareTarget}
        device={device}
        onClose={() => setShareTarget(null)}
        onDownload={triggerDownload}
        onNotify={pushToast}
      />

      <PropertiesModal
        target={propertiesTarget}
        folders={folders}
        projects={projects}
        device={device}
        onClose={() => setPropertiesTarget(null)}
      />

      <PreviewModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
        onOpenEditor={(f) => void handleOpenFile(f)}
        onOpenPortal={handleOpenPortalForFile}
        onDownload={triggerDownload}
      />

      <DriveImportModal
        open={driveImportOpen}
        accessToken={driveToken}
        onClose={() => setDriveImportOpen(false)}
        onReconnectRequired={() => {
          setDriveToken(null);
          setDriveAccount(null);
          setDriveError('Google Drive session expired. Please sign in again.');
          pushToast('error', 'Google Drive session expired. Please sign in again.');
        }}
        onImportedFile={async (file) => {
          await ingestUploadedFiles(
            [{ file }],
            section === 'all-files' ? currentFolderId : null,
          );
        }}
      />

      <DriveExportModal
        open={driveExportState.open}
        accessToken={driveToken}
        files={activeFiles}
        initialFile={driveExportState.initialFile}
        onClose={() => setDriveExportState({ open: false, initialFile: null })}
        onReconnectRequired={() => {
          setDriveToken(null);
          setDriveAccount(null);
          setDriveError('Google Drive session expired. Please sign in again.');
          pushToast('error', 'Google Drive session expired. Please sign in again.');
        }}
        onExported={(exportedName) => {
          pushToast('success', `Exported "${exportedName}" to Google Drive`);
        }}
      />

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title ?? ''}
        message={confirmState?.message ?? ''}
        confirmLabel={confirmState?.confirmLabel ?? 'Confirm'}
        destructive={confirmState?.destructive}
        onCancel={() => setConfirmState(null)}
        onConfirm={() => confirmState?.onConfirm()}
      />

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-xs w-full pointer-events-none px-2 sm:px-0"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`pointer-events-auto px-4 py-2.5 rounded-full border shadow-md text-xs font-medium flex items-center justify-between gap-2 ${
                toast.type === 'error'
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : toast.type === 'success'
                    ? 'bg-sky-600 border-sky-600 text-white'
                    : 'bg-white border-sky-200 text-slate-800'
              }`}
            >
              <span>{toast.text}</span>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                aria-label="Dismiss notification"
                className="opacity-70 hover:opacity-100"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ViewAndSortBar({
  viewMode,
  onViewModeChange,
  sortBy,
  sortDir,
  onSortChange,
  onSortDirToggle,
}: {
  viewMode: ViewMode;
  onViewModeChange: (v: ViewMode) => void;
  sortBy: SortField;
  sortDir: 'asc' | 'desc';
  onSortChange: (s: SortField) => void;
  onSortDirToggle: () => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <select
        aria-label="Sort files by"
        value={sortBy}
        onChange={(e) => onSortChange(e.target.value as SortField)}
        className="min-h-[34px] px-3 py-1 rounded-full border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
      >
        <option value="modified">Date modified</option>
        <option value="created">Date created</option>
        <option value="name">Name</option>
        <option value="size">File size</option>
        <option value="type">File type</option>
      </select>

      <button
        type="button"
        onClick={onSortDirToggle}
        aria-label={`Sort direction: ${sortDir === 'asc' ? 'Ascending' : 'Descending'}`}
        title={sortDir === 'asc' ? 'Ascending' : 'Descending'}
        className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-sky-50"
      >
        <ArrowDownUp className="w-3.5 h-3.5" aria-hidden="true" />
      </button>

      <div className="flex items-center p-0.5 bg-[#F4F9FF] rounded-full border border-sky-100">
        <button
          type="button"
          onClick={() => onViewModeChange('grid')}
          aria-label="Grid View"
          className={`min-h-[28px] min-w-[32px] flex items-center justify-center rounded-full transition-colors ${
            viewMode === 'grid' ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onViewModeChange('list')}
          aria-label="List View"
          className={`min-h-[28px] min-w-[32px] flex items-center justify-center rounded-full transition-colors ${
            viewMode === 'list' ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <List className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export default App;
