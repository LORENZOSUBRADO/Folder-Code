import { FileRecord, FolderRecord, ProjectRecord } from '../types';
import { getExtension, getMimeTypeForName } from '../utils/fileUtils';

const DB_NAME = 'codevault_db';
const DB_VERSION = 1;
const INIT_FLAG = 'codevault_initialized_v1';

const IT111_INDEX_FALLBACK = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Log in to My Site</title>
<style>
  *{margin:0;padding:0;box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif}
  body{background:white;color:#000;padding:20px}
  .top{display:flex;justify-content:space-between;align-items:center;max-width:500px;margin:0 auto 40px}
  .logo{font-size:22px;font-weight:900}
  .logo span{color:#0ea5e9}
  .signup-btn{border:1px solid #e5e5e5;padding:8px 16px;border-radius:8px;background:white;cursor:pointer;font-size:16px}
  .container{max-width:420px;margin:0 auto;text-align:center}
  h1{font-size:38px;font-weight:700;margin-bottom:8px}
  .sub{color:#666;font-size:17px;margin-bottom:25px}
  input{width:100%;padding:14px 16px;border:1px solid #e5e5e5;border-radius:10px;font-size:17px;margin-bottom:14px;outline:none}
  .btn-black{width:100%;background:#000;color:white;border:none;padding:14px;border-radius:10px;font-size:18px;font-weight:600;cursor:pointer;margin-bottom:20px}
  .divider{height:1px;background:#eee;margin:20px 0}
  .btn-white{width:100%;background:white;border:1px solid #e5e5e5;padding:13px;border-radius:10px;font-size:18px;cursor:pointer;margin-bottom:12px;display:flex;align-items:center;justify-content:center;gap:10px}
  .icon{width:24px;height:24px;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:bold}
  .google{color:#4285F4;font-weight:900}
  .github{background:#000;color:white;border-radius:50%;width:24px;height:24px;font-size:14px}
  .bottom{margin-top:40px;font-size:17px}
  .bottom a{color:#0070f3;text-decoration:none}
  footer{margin-top:60px;display:flex;justify-content:center;gap:20px;color:#888;font-size:15px}
  footer a{color:#888;text-decoration:none}
</style>
</head>
<body>
<div class="top">
  <div class="logo">🌐 My<span>Site</span></div>
  <button class="signup-btn" onclick="alert('Sign Up clicked!')">Sign Up</button>
</div>
<div class="container">
  <h1>Log in to My Site</h1>
  <p class="sub">Welcome back! Please log in to continue.</p>
  <input id="email" type="email" placeholder="Email Address">
  <button class="btn-black" onclick="loginEmail()">Continue with Email</button>
  <div class="divider"></div>
  <button class="btn-white" onclick="loginSocial('Google')"><span class="icon google">G</span> Continue with Google</button>
  <button class="btn-white" onclick="loginSocial('GitHub')"><span class="icon github">◉</span> Continue with GitHub</button>
  <button class="btn-white" onclick="loginSocial('ChatGPT')"><span class="icon">🌀</span> Continue with ChatGPT</button>
  <button class="btn-white" onclick="loginSocial('SAML SSO')"><span class="icon">🔒</span> Continue with SAML SSO</button>
  <button class="btn-white" onclick="loginSocial('Passkey')"><span class="icon">👥</span> Continue with Passkey</button>
  <p class="bottom">Don't have an account? <a href="#" onclick="alert('Sign Up clicked!');return false;">Sign Up</a></p>
  <footer><a href="#">Terms</a><a href="#">Privacy Policy</a></footer>
</div>
<script>
function loginEmail(){
  let e = document.getElementById('email').value;
  if(!e){ alert('Please enter your Email Address!'); return; }
  alert('Welcome to My Site!');
  window.location.href = 'dashboard.html';
}
function loginSocial(name){
  alert('Logged in with ' + name + '!');
  window.location.href = 'dashboard.html';
}
</script>
</body>
</html>
`;

const IT111_DASHBOARD_FALLBACK = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>My Site - Dashboard</title>
<style>
  *{margin:0;padding:0;box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif}
  body{background:#fafafa;color:#000}
  nav{background:white;border-bottom:1px solid #eee;padding:15px 25px;display:flex;justify-content:space-between;align-items:center}
  .logo{font-size:22px;font-weight:900}.logo span{color:#0ea5e9}
  nav a{color:#555;text-decoration:none;margin-left:18px;font-size:15px}
  .logout{border:1px solid #eee;background:white;padding:8px 16px;border-radius:8px;cursor:pointer}
  .container{max-width:900px;margin:0 auto;padding:30px 20px}
  .welcome{background:#000;color:white;padding:35px;border-radius:16px;margin-bottom:25px}
  .welcome h1{font-size:32px;margin-bottom:8px}.welcome p{opacity:.8}
  .welcome button{background:white;color:#000;border:none;padding:11px 20px;border-radius:20px;font-weight:bold;cursor:pointer;margin-top:15px}
  h2{font-size:22px;margin:25px 0 15px}
  .grid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:15px}
  .card{background:white;border:1px solid #eee;padding:20px;border-radius:14px}
  .card span{font-size:30px}.card h3{margin:10px 0 5px}.card p{color:#666;font-size:14px}
  .card button{margin-top:12px;background:#000;color:white;border:none;padding:9px 15px;border-radius:8px;cursor:pointer;width:100%}
  .list{background:white;border:1px solid #eee;border-radius:14px;padding:5px 20px}
  .row{display:flex;justify-content:space-between;padding:15px 0;border-bottom:1px solid #f0f0f0}
  .tag{padding:4px 10px;border-radius:20px;font-size:12px;font-weight:bold}
  .live{background:#dcfce7;color:#16a34a}.draft{background:#fef9c3;color:#a16207}
  footer{text-align:center;color:#999;padding:25px}
  @media(max-width:600px){.grid{grid-template-columns:1fr}}
</style>
</head>
<body>
<nav>
  <div class="logo">🌐 My<span>Site</span></div>
  <div><a href="#">Dashboard</a><a href="#">Projects</a><a href="#">Settings</a>
  <button class="logout" onclick="window.location.href='index.html'">Log Out</button></div>
</nav>
<div class="container">
  <div class="welcome">
    <h1>Welcome back! 👋</h1>
    <p>You are logged in to My Site. Here are your projects.</p>
    <button onclick="newProject()">+ Create New Project</button>
  </div>
  <h2>📁 My Projects</h2>
  <div class="grid">
    <div class="card"><span>🏥</span><h3>Smart Health Center</h3><p>SDG 3 - Health Center System</p><button onclick="alert('Opening: Smart Health Center')">Open Project</button></div>
    <div class="card"><span>🍽️</span><h3>Food Waste Tracker</h3><p>SDG 12 - Canteen System</p><button onclick="alert('Opening: Food Waste Tracker')">Open Project</button></div>
    <div class="card"><span>💡</span><h3>Utility Payment</h3><p>C Program - Sequence, Decision, Loop</p><button onclick="alert('Opening: Utility Payment')">Open Project</button></div>
  </div>
  <h2>🕒 Recent Activity</h2>
  <div class="list">
    <div class="row"><b>Smart Health Center</b><span class="tag live">● Live</span></div>
    <div class="row"><b>Food Waste Tracker</b><span class="tag live">● Live</span></div>
    <div class="row"><b>Utility Payment Flowchart</b><span class="tag draft">Draft</span></div>
  </div>
</div>
<footer>© 2026 My Site | Made by Me</footer>
<script>
function newProject(){
  let name = prompt('Enter new project name:');
  if(name){ alert('New project "' + name + '" created!'); }
}
</script>
</body>
</html>
`;

async function fetchLocalAssetText(url: string, fallback: string): Promise<string> {
  try {
    const res = await fetch(url);
    if (res.ok) {
      const text = await res.text();
      if (text.trim().length > 0) return text;
    }
  } catch {
    // Fallback to bundled content if offline
  }
  return fallback;
}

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
  <p>Edit this HTML file directly in Code Studio.</p>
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

async function ensureLockedIt111Assets(
  db: IDBDatabase,
  projects: ProjectRecord[],
  folders: FolderRecord[],
  files: FileRecord[],
): Promise<boolean> {
  const now = Date.now();
  let mutated = false;

  const existingIt111Folder = folders.find(
    (f) => f.id === 'fld_it111' || f.name.toLowerCase() === 'it111',
  );
  const it111FolderId = existingIt111Folder?.id || 'fld_it111';
  const it111ProjectId = existingIt111Folder?.projectId || 'proj_it111';

  const existingIt111Project = projects.find(
    (p) => p.id === it111ProjectId || p.name.toLowerCase() === 'it111',
  );

  if (!existingIt111Project) {
    const it111Project: ProjectRecord = {
      id: it111ProjectId,
      name: 'IT111',
      description: 'Locked IT111 course website files (undeletable).',
      rootFolderId: it111FolderId,
      createdAt: now,
      updatedAt: now,
      isLocked: true,
    };
    await putInStore(db, 'projects', it111Project);
    mutated = true;
  } else if (!existingIt111Project.isLocked) {
    await putInStore(db, 'projects', { ...existingIt111Project, isLocked: true });
    mutated = true;
  }

  if (!existingIt111Folder) {
    const it111Folder: FolderRecord = {
      id: it111FolderId,
      name: 'IT111',
      parentId: null,
      projectId: it111ProjectId,
      createdAt: now,
      updatedAt: now,
      isTrashed: false,
      trashedAt: null,
      isLocked: true,
    };
    await putInStore(db, 'folders', it111Folder);
    mutated = true;
  } else if (!existingIt111Folder.isLocked || existingIt111Folder.isTrashed) {
    await putInStore(db, 'folders', {
      ...existingIt111Folder,
      isLocked: true,
      isTrashed: false,
      trashedAt: null,
    });
    mutated = true;
  }

  const lockedDefs = [
    {
      id: 'fil_it111_index',
      name: 'index.html',
      url: '/assets/aistudio/index_4053a4ef.html',
      fallback: IT111_INDEX_FALLBACK,
    },
    {
      id: 'fil_it111_dashboard',
      name: 'dashboard.html',
      url: '/assets/aistudio/dashboard_5f244b7e.html',
      fallback: IT111_DASHBOARD_FALLBACK,
    },
  ];

  for (const def of lockedDefs) {
    const existingFile = files.find(
      (f) =>
        f.id === def.id ||
        (f.folderId === it111FolderId && f.name.toLowerCase() === def.name.toLowerCase()),
    );

    if (!existingFile) {
      const content = await fetchLocalAssetText(def.url, def.fallback);
      const record: FileRecord = {
        id: def.id,
        name: def.name,
        extension: getExtension(def.name),
        mimeType: getMimeTypeForName(def.name),
        size: new Blob([content]).size,
        folderId: it111FolderId,
        projectId: it111ProjectId,
        isCodeText: true,
        textContent: content,
        isFavorite: true,
        isTrashed: false,
        trashedAt: null,
        createdAt: now,
        updatedAt: now,
        lastOpenedAt: now,
        isLocked: true,
      };
      await putInStore(db, 'files', record);
      mutated = true;
    } else if (!existingFile.isLocked || existingFile.isTrashed) {
      await putInStore(db, 'files', {
        ...existingFile,
        isLocked: true,
        isTrashed: false,
        trashedAt: null,
      });
      mutated = true;
    }
  }

  return mutated;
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

  const seededIt111 = await ensureLockedIt111Assets(db, projects, folders, files);
  if (seededIt111) {
    [projects, folders, files] = await Promise.all([
      getAllFromStore<ProjectRecord>(db, 'projects'),
      getAllFromStore<FolderRecord>(db, 'folders'),
      getAllFromStore<FileRecord>(db, 'files'),
    ]);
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
