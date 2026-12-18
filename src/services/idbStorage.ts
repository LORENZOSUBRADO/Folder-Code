import { FileRecord, FolderRecord, ProjectRecord } from '../types';
import { getExtension, getMimeTypeForName } from '../utils/fileUtils';

const DB_NAME = 'codevault_db';
const DB_VERSION = 1;
const INIT_FLAG = 'codevault_initialized_v1';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('projects')) {
        db.createObjectStore('projects', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('folders')) {
        db.createObjectStore('folders', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('files')) {
        db.createObjectStore('files', { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB'));
  });
}

function getAllFromStore<T>(db: IDBDatabase, storeName: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as T[]) || []);
    req.onerror = () => reject(req.error || new Error(`Failed reading ${storeName}`));
  });
}

function putInStore<T>(db: IDBDatabase, storeName: string, value: T): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error(`Failed writing ${storeName}`));
  });
}

function deleteFromStore(db: IDBDatabase, storeName: string, id: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error(`Failed deleting from ${storeName}`));
  });
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

async function seedStarterWorkspace(db: IDBDatabase): Promise<void> {
  const now = Date.now();
  const projectId = 'proj_starter';
  const folderId = 'fld_starter';

  const starterProject: ProjectRecord = {
    id: projectId,
    name: 'Starter Web App',
    description: 'Sample workspace with starter source files to explore CodeVault.',
    rootFolderId: folderId,
    createdAt: now - 3600_000,
    updatedAt: now - 1800_000,
  };

  const starterFolder: FolderRecord = {
    id: folderId,
    name: 'Starter Web App',
    parentId: null,
    projectId,
    createdAt: now - 3600_000,
    updatedAt: now - 1800_000,
    isTrashed: false,
    trashedAt: null,
  };

  const htmlCode = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Starter Page</title>
</head>
<body>
  <h1>Welcome to CodeVault</h1>
  <p>Edit this HTML file directly in the Code Editor.</p>
</body>
</html>
`;

  const pyCode = `# Starter Python script
def calculate_total(items):
  return sum(item["price"] for item in items)

sample = [{"name": "Notebook", "price": 12}, {"name": "Pen", "price": 3}]
print("Total:", calculate_total(sample))
`;

  const readmeCode = `# Starter Web App

Organize your source files, documents, and notes inside project folders.

- Edit code with syntax highlighting and line numbers
- Star important files to add them to Favorites
- Download files or connect local files via File System Access API
`;

  const starterFiles: FileRecord[] = [
    {
      id: 'fil_starter_html',
      name: 'index.html',
      extension: getExtension('index.html'),
      mimeType: getMimeTypeForName('index.html'),
      size: new Blob([htmlCode]).size,
      folderId,
      projectId,
      isCodeText: true,
      textContent: htmlCode,
      isFavorite: true,
      isTrashed: false,
      trashedAt: null,
      createdAt: now - 3500_000,
      updatedAt: now - 1800_000,
      lastOpenedAt: now - 1800_000,
    },
    {
      id: 'fil_starter_py',
      name: 'main.py',
      extension: getExtension('main.py'),
      mimeType: getMimeTypeForName('main.py'),
      size: new Blob([pyCode]).size,
      folderId,
      projectId,
      isCodeText: true,
      textContent: pyCode,
      isFavorite: false,
      isTrashed: false,
      trashedAt: null,
      createdAt: now - 3400_000,
      updatedAt: now - 1600_000,
      lastOpenedAt: now - 1600_000,
    },
    {
      id: 'fil_starter_md',
      name: 'README.md',
      extension: getExtension('README.md'),
      mimeType: getMimeTypeForName('README.md'),
      size: new Blob([readmeCode]).size,
      folderId,
      projectId,
      isCodeText: true,
      textContent: readmeCode,
      isFavorite: false,
      isTrashed: false,
      trashedAt: null,
      createdAt: now - 3300_000,
      updatedAt: now - 1500_000,
      lastOpenedAt: null,
    },
  ];

  await putInStore(db, 'projects', starterProject);
  await putInStore(db, 'folders', starterFolder);
  for (const f of starterFiles) {
    await putInStore(db, 'files', f);
  }
}

export async function loadAllWorkspaceData(): Promise<{
  projects: ProjectRecord[];
  folders: FolderRecord[];
  files: FileRecord[];
}> {
  const db = await openDatabase();
  const initialized = localStorage.getItem(INIT_FLAG);
  let [projects, folders, files] = await Promise.all([
    getAllFromStore<ProjectRecord>(db, 'projects'),
    getAllFromStore<FolderRecord>(db, 'folders'),
    getAllFromStore<FileRecord>(db, 'files'),
  ]);

  if (!initialized && projects.length === 0 && folders.length === 0 && files.length === 0) {
    await seedStarterWorkspace(db);
    localStorage.setItem(INIT_FLAG, '1');
    [projects, folders, files] = await Promise.all([
      getAllFromStore<ProjectRecord>(db, 'projects'),
      getAllFromStore<FolderRecord>(db, 'folders'),
      getAllFromStore<FileRecord>(db, 'files'),
    ]);
  } else if (!initialized) {
    localStorage.setItem(INIT_FLAG, '1');
  }

  return { projects, folders, files };
}

export async function saveProject(project: ProjectRecord): Promise<void> {
  const db = await openDatabase();
  await putInStore(db, 'projects', project);
}

export async function deleteProjectRecord(id: string): Promise<void> {
  const db = await openDatabase();
  await deleteFromStore(db, 'projects', id);
}

export async function saveFolder(folder: FolderRecord): Promise<void> {
  const db = await openDatabase();
  await putInStore(db, 'folders', folder);
}

export async function deleteFolderRecord(id: string): Promise<void> {
  const db = await openDatabase();
  await deleteFromStore(db, 'folders', id);
}

export async function saveFile(file: FileRecord): Promise<void> {
  const db = await openDatabase();
  await putInStore(db, 'files', file);
}

export async function deleteFileRecord(id: string): Promise<void> {
  const db = await openDatabase();
  await deleteFromStore(db, 'files', id);
}
