import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const DRIVE_SCOPES = [
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.file',
];

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
for (const scope of DRIVE_SCOPES) {
  provider.addScope(scope);
}

// In-memory token cache only (never localStorage or sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;

export interface DriveAccountDetails {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string | null;
  storageUsedBytes: number | null;
  storageLimitBytes: number | null;
}

export interface DriveFileSummary {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  modifiedTime: string;
}

export function initDriveAuth(
  onAuthenticated: (user: User, token: string) => void,
  onSignedOut: () => void,
): () => void {
  return onAuthStateChanged(auth, (user) => {
    if (user && cachedAccessToken) {
      onAuthenticated(user, cachedAccessToken);
    } else if (!isSigningIn) {
      cachedAccessToken = null;
      onSignedOut();
    }
  });
}

export async function connectGoogleDrive(): Promise<{ user: User; accessToken: string }> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Could not obtain Google Drive access token.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export async function disconnectGoogleDrive(): Promise<void> {
  cachedAccessToken = null;
  await auth.signOut();
}

export function getCachedDriveToken(): string | null {
  return cachedAccessToken;
}

export function clearCachedDriveToken(): void {
  cachedAccessToken = null;
}

export async function fetchDriveAccountDetails(
  user: User,
  accessToken: string,
): Promise<DriveAccountDetails> {
  let storageUsedBytes: number | null = null;
  let storageLimitBytes: number | null = null;
  let driveName = user.displayName || 'Google Account';
  let driveEmail = user.email || '';
  let drivePhoto = user.photoURL || null;

  const res = await fetch(
    'https://www.googleapis.com/drive/v3/about?fields=user(displayName,emailAddress,photoLink),storageQuota(usage,limit)',
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );

  if (res.status === 401) {
    cachedAccessToken = null;
    throw new Error('DRIVE_UNAUTHORIZED');
  }

  if (res.ok) {
    const data = await res.json();
    if (data.user) {
      driveName = data.user.displayName || driveName;
      driveEmail = data.user.emailAddress || driveEmail;
      drivePhoto = data.user.photoLink || drivePhoto;
    }
    if (data.storageQuota) {
      const used = Number(data.storageQuota.usage);
      const limit = Number(data.storageQuota.limit);
      storageUsedBytes = Number.isFinite(used) ? used : null;
      storageLimitBytes = Number.isFinite(limit) && limit > 0 ? limit : null;
    }
  }

  return {
    uid: user.uid,
    displayName: driveName,
    email: driveEmail,
    photoURL: drivePhoto,
    storageUsedBytes,
    storageLimitBytes,
  };
}

export async function listDriveFiles(accessToken: string): Promise<DriveFileSummary[]> {
  const params = new URLSearchParams({
    pageSize: '30',
    orderBy: 'modifiedTime desc',
    q: "trashed = false and mimeType != 'application/vnd.google-apps.folder'",
    fields: 'files(id,name,mimeType,size,modifiedTime)',
  });
  const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (res.status === 401) {
    cachedAccessToken = null;
    throw new Error('DRIVE_UNAUTHORIZED');
  }
  if (!res.ok) {
    throw new Error(`Failed to list Google Drive files (${res.status})`);
  }
  const data = await res.json();
  return ((data.files as Array<Record<string, unknown>>) || []).map((item) => ({
    id: String(item.id || ''),
    name: String(item.name || 'Untitled'),
    mimeType: String(item.mimeType || 'application/octet-stream'),
    size: Number(item.size || 0),
    modifiedTime: String(item.modifiedTime || ''),
  }));
}

export async function downloadDriveFile(
  accessToken: string,
  driveFile: DriveFileSummary,
): Promise<{ file: File }> {
  let targetUrl = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(driveFile.id)}?alt=media`;
  let fileName = driveFile.name;
  let mimeType = driveFile.mimeType;

  // Handle Google Workspace native formats via Drive export
  if (driveFile.mimeType === 'application/vnd.google-apps.document') {
    targetUrl = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(driveFile.id)}/export?mimeType=text/plain`;
    if (!fileName.endsWith('.txt')) fileName = `${fileName}.txt`;
    mimeType = 'text/plain';
  } else if (driveFile.mimeType === 'application/vnd.google-apps.spreadsheet') {
    targetUrl = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(driveFile.id)}/export?mimeType=text/csv`;
    if (!fileName.endsWith('.csv')) fileName = `${fileName}.csv`;
    mimeType = 'text/csv';
  } else if (driveFile.mimeType === 'application/vnd.google-apps.presentation') {
    targetUrl = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(driveFile.id)}/export?mimeType=application/pdf`;
    if (!fileName.endsWith('.pdf')) fileName = `${fileName}.pdf`;
    mimeType = 'application/pdf';
  }

  const res = await fetch(targetUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (res.status === 401) {
    cachedAccessToken = null;
    throw new Error('DRIVE_UNAUTHORIZED');
  }
  if (!res.ok) {
    throw new Error(`Failed to import "${driveFile.name}" from Google Drive (${res.status})`);
  }

  const blob = await res.blob();
  return {
    file: new File([blob], fileName, { type: mimeType || blob.type || 'application/octet-stream' }),
  };
}

export async function exportFileToDrive(
  accessToken: string,
  params: { name: string; mimeType: string; content: Blob },
): Promise<{ id: string; name: string }> {
  const boundary = `codevault_${Date.now()}`;
  const metadata = JSON.stringify({
    name: params.name,
    mimeType: params.mimeType || 'application/octet-stream',
  });

  const body = new Blob(
    [
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n`,
      `--${boundary}\r\nContent-Type: ${params.mimeType || 'application/octet-stream'}\r\n\r\n`,
      params.content,
      `\r\n--${boundary}--`,
    ],
    { type: `multipart/related; boundary=${boundary}` },
  );

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      body,
    },
  );

  if (res.status === 401) {
    cachedAccessToken = null;
    throw new Error('DRIVE_UNAUTHORIZED');
  }
  if (!res.ok) {
    throw new Error(`Failed to export "${params.name}" to Google Drive (${res.status})`);
  }
  return res.json();
}
