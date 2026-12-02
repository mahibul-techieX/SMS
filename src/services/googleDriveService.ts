import {
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  User as FirebaseUser
} from 'firebase/auth';
import { firebaseAuth } from './firebaseCloudSync';

export const SCOPES = ['https://www.googleapis.com/auth/drive.file'];

const driveAuthProvider = new GoogleAuthProvider();
SCOPES.forEach((scope) => {
  driveAuthProvider.addScope(scope);
});
driveAuthProvider.setCustomParameters({
  prompt: 'consent'
});

// In-memory access token cache (never stored in localStorage or sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;
let connectedDriveUser: FirebaseUser | null = null;

type DriveStateListener = () => void;
const listeners = new Set<DriveStateListener>();

function notifyDriveListeners() {
  listeners.forEach((cb) => cb());
}

export function subscribeDriveAuth(listener: DriveStateListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export interface DriveBackupFile {
  id: string;
  name: string;
  size?: string;
  createdTime?: string;
  modifiedTime?: string;
  webViewLink?: string;
}

// Initialize auth state listener
export const initDriveAuth = (
  onAuthSuccess?: (user: FirebaseUser, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(firebaseAuth, async (user: FirebaseUser | null) => {
    if (user) {
      connectedDriveUser = user;
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      connectedDriveUser = null;
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
    notifyDriveListeners();
  });
};

export const connectGoogleDrive = async (): Promise<{
  user: FirebaseUser;
  accessToken: string;
} | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(firebaseAuth, driveAuthProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to obtain Google Drive access token from Google sign-in.');
    }

    cachedAccessToken = credential.accessToken;
    connectedDriveUser = result.user;
    notifyDriveListeners();
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error('Google Drive sign-in error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const getDriveAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const getConnectedDriveUser = (): FirebaseUser | null => {
  return cachedAccessToken ? connectedDriveUser : null;
};

export const isGoogleDriveConnected = (): boolean => {
  return Boolean(cachedAccessToken && connectedDriveUser);
};

export const disconnectGoogleDrive = async (): Promise<void> => {
  cachedAccessToken = null;
  connectedDriveUser = null;
  notifyDriveListeners();
};

export const listSchoolBackupFiles = async (): Promise<DriveBackupFile[]> => {
  const token = await getDriveAccessToken();
  if (!token) {
    throw new Error('Google Drive is not connected. Please sign in with Google first.');
  }

  const query = encodeURIComponent("trashed = false and mimeType = 'application/json'");
  const fields = encodeURIComponent('files(id,name,size,createdTime,modifiedTime,webViewLink)');
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=${fields}&orderBy=modifiedTime desc&pageSize=20`,
    {
      headers: {
        Authorization: `Bearer ${token}`
      }
    }
  );

  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      cachedAccessToken = null;
      notifyDriveListeners();
      throw new Error('Google Drive session expired or requires permission. Please reconnect.');
    }
    const errText = await res.text();
    throw new Error(`Failed to list Google Drive backups: ${errText}`);
  }

  const data = await res.json();
  return (data.files || []) as DriveBackupFile[];
};

export const uploadSchoolBackupToDrive = async (
  filename: string,
  jsonContent: string
): Promise<DriveBackupFile> => {
  const token = await getDriveAccessToken();
  if (!token) {
    throw new Error('Google Drive is not connected. Please sign in with Google first.');
  }

  const metadata = {
    name: filename,
    mimeType: 'application/json',
    description: 'SchoolDesk Institutional Fee & Student Ledger Snapshot Backup'
  };

  const boundary = '-------SchoolDeskDriveBoundary314159265358979323846';
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  const multipartBody =
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(metadata) +
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    jsonContent +
    closeDelimiter;

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,size,createdTime,modifiedTime,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary="${boundary}"`
      },
      body: multipartBody
    }
  );

  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      cachedAccessToken = null;
      notifyDriveListeners();
      throw new Error('Google Drive authorization expired. Please sign in with Google again.');
    }
    const errText = await res.text();
    throw new Error(`Failed to upload backup to Google Drive: ${errText}`);
  }

  return (await res.json()) as DriveBackupFile;
};

export const downloadSchoolBackupFromDrive = async (fileId: string): Promise<string> => {
  const token = await getDriveAccessToken();
  if (!token) {
    throw new Error('Google Drive is not connected. Please sign in with Google first.');
  }

  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      cachedAccessToken = null;
      notifyDriveListeners();
      throw new Error('Google Drive authorization expired. Please sign in with Google again.');
    }
    throw new Error('Failed to download backup snapshot from Google Drive.');
  }

  return await res.text();
};

export const deleteSchoolBackupFromDrive = async (fileId: string): Promise<void> => {
  const token = await getDriveAccessToken();
  if (!token) {
    throw new Error('Google Drive is not connected. Please sign in with Google first.');
  }

  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  if (!res.ok && res.status !== 204) {
    if (res.status === 401 || res.status === 403) {
      cachedAccessToken = null;
      notifyDriveListeners();
      throw new Error('Google Drive authorization expired. Please sign in with Google again.');
    }
    throw new Error('Failed to delete backup file from Google Drive.');
  }
};
