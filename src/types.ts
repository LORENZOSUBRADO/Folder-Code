export type SidebarSection =
  | 'dashboard'
  | 'all-files'
  | 'projects'
  | 'editor'
  | 'portal'
  | 'recent'
  | 'favorites'
  | 'trash'
  | 'settings';

export type ViewMode = 'grid' | 'list';
export type SortField = 'name' | 'modified' | 'created' | 'size' | 'type';
export type SortDirection = 'asc' | 'desc';
export type EditorTheme = 'light' | 'dark';

export interface ProjectRecord {
  id: string;
  name: string;
  description: string;
  rootFolderId: string;
  createdAt: number;
  updatedAt: number;
  isLocked?: boolean;
}

export interface FolderRecord {
  id: string;
  name: string;
  parentId: string | null; // null = root of All Files
  projectId: string | null;
  createdAt: number;
  updatedAt: number;
  isTrashed: boolean;
  trashedAt: number | null;
  deviceSystem?: string;
  isLocked?: boolean;
}

export interface FileRecord {
  id: string;
  name: string;
  extension: string;
  mimeType: string;
  size: number;
  folderId: string | null; // null = root of All Files
  projectId: string | null;
  isCodeText: boolean;
  textContent: string;
  blob?: Blob;
  isFavorite: boolean;
  isTrashed: boolean;
  trashedAt: number | null;
  createdAt: number;
  updatedAt: number;
  lastOpenedAt: number | null;
  deviceSystem?: string;
  isLocked?: boolean;
}

export interface AppSettings {
  profileName: string;
  profileRole: string;
  defaultView: ViewMode;
  sortBy: SortField;
  sortDir: SortDirection;
  editorTheme: EditorTheme;
  tabSize: 2 | 4;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

export type ContextMenuTarget =
  | { kind: 'file'; file: FileRecord; x: number; y: number }
  | { kind: 'folder'; folder: FolderRecord; x: number; y: number };
