import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  Unsubscribe
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { db as localDb } from './db';
import { IssuedSchoolLicense, SupportTicket, LicenseTier, LicenseFeatures } from '../types';

const app = initializeApp(firebaseConfig);
const dbId =
  (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId ||
  'ai-studio-schoolfeemanager-6d210799-f91f-4f0e-a08c-368640c654e9';
export const firestoreDb = getFirestore(app, dbId);
export const firebaseAuth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: firebaseAuth.currentUser?.uid,
      email: firebaseAuth.currentUser?.email,
      emailVerified: firebaseAuth.currentUser?.emailVerified,
      isAnonymous: firebaseAuth.currentUser?.isAnonymous,
      tenantId: firebaseAuth.currentUser?.tenantId,
      providerInfo:
        firebaseAuth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email
        })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Validate connection to Firestore at startup
async function testConnection() {
  try {
    await getDocFromServer(doc(firestoreDb, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

// Blueprint validation constants synchronized with firebase-blueprint.json
const ID_REGEX = /^[a-zA-Z0-9_\-]+$/;
const MAX_ID_LEN = 64;
const MAX_SCHOOL_NAME_LEN = 200;
const MAX_SCHOOL_CODE_LEN = 64;
const MAX_CONTACT_PERSON_LEN = 120;
const MAX_CONTACT_PHONE_LEN = 40;
const MAX_HARDWARE_FP_LEN = 80;
const MAX_NOTES_LEN = 500;
const MAX_SUBJECT_LEN = 200;
const MAX_DESC_LEN = 1000;

function sanitizeId(raw: string, fallback: string): string {
  const cleaned = (raw || fallback).replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, MAX_ID_LEN);
  return ID_REGEX.test(cleaned) && cleaned.length >= 1 ? cleaned : fallback;
}

function sanitizeString(raw: string | undefined, maxLen: number, fallback: string): string {
  const str = (raw || '').trim();
  if (!str) return fallback.slice(0, maxLen);
  return str.slice(0, maxLen);
}

export interface ConnectedSchoolCloudRecord {
  id: string;
  schoolName: string;
  schoolCode: string;
  activeLicenseKey: string;
  tier: LicenseTier;
  validUntil: string;
  maxStudents: number;
  enrolledStudents: number;
  hardwareFingerprint: string;
  feeCollection: boolean;
  barcodeIdCards: boolean;
  whatsappAlerts: boolean;
  financialReports: boolean;
  cloudBackup: boolean;
  auditLogs: boolean;
  multiUserAccess: boolean;
  unlimitedStudents: boolean;
  ownerId: string;
}

type CloudSyncListener = () => void;

class CloudLicensingDatabaseService {
  private currentUser: FirebaseUser | null = null;
  private authReady: boolean = false;
  private connectedSchools: ConnectedSchoolCloudRecord[] = [];
  private listeners: Set<CloudSyncListener> = new Set();
  private activeUnsubscribes: Unsubscribe[] = [];
  private lastSyncTimestamp: string | null = null;

  constructor() {
    onAuthStateChanged(firebaseAuth, async (user) => {
      this.currentUser = user;
      this.authReady = true;
      this.cleanupSnapshots();

      if (user && user.emailVerified) {
        try {
          await this.seedInitialCloudDataIfEmpty(user.uid);
          this.attachRealtimeSnapshots(user.uid);
        } catch (err) {
          console.error('Cloud seed/listener initialization error:', err);
        }
      }
      this.notifyListeners();
    });
  }

  public subscribe(listener: CloudSyncListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners() {
    this.listeners.forEach((cb) => cb());
  }

  public getCurrentUser(): FirebaseUser | null {
    return this.currentUser;
  }

  public isAuthReady(): boolean {
    return this.authReady;
  }

  public getConnectedSchools(): ConnectedSchoolCloudRecord[] {
    if (this.connectedSchools.length > 0) {
      return this.connectedSchools;
    }
    // Always include the local connected school workstation so UI is populated
    const localLic = localDb.getLicense();
    const settings = localDb.getSettings();
    const studentsCount = localDb.getAllStudents().length;
    return [
      {
        id: sanitizeId(settings.affiliationNo || 'PAHS-GUW-01', 'PAHS-GUW-01'),
        schoolName: settings.schoolName || localLic.organizationName,
        schoolCode: settings.affiliationNo || 'PAHS-GUW-01',
        activeLicenseKey: localLic.licenseKey,
        tier: localLic.tier,
        validUntil: localLic.validUntil,
        maxStudents: localLic.maxStudents,
        enrolledStudents: studentsCount,
        hardwareFingerprint: localLic.hardwareFingerprint,
        feeCollection: localLic.features.feeCollection,
        barcodeIdCards: localLic.features.barcodeIdCards,
        whatsappAlerts: localLic.features.whatsappAlerts,
        financialReports: localLic.features.financialReports,
        cloudBackup: localLic.features.cloudBackup,
        auditLogs: localLic.features.auditLogs,
        multiUserAccess: localLic.features.multiUserAccess,
        unlimitedStudents: localLic.features.unlimitedStudents,
        ownerId: this.currentUser?.uid || 'local-workstation'
      }
    ];
  }

  public getLastSyncTimestamp(): string | null {
    return this.lastSyncTimestamp;
  }

  public async signInWithGoogle(): Promise<FirebaseUser | null> {
    const cred = await signInWithPopup(firebaseAuth, googleProvider);
    return cred.user;
  }

  public async signOutCloud(): Promise<void> {
    this.cleanupSnapshots();
    await signOut(firebaseAuth);
  }

  private cleanupSnapshots() {
    this.activeUnsubscribes.forEach((unsub) => unsub());
    this.activeUnsubscribes = [];
  }

  private async seedInitialCloudDataIfEmpty(uid: string): Promise<void> {
    // 1. Seed current connected school workstation
    await this.syncCurrentWorkstationToCloud();

    // 2. Seed existing issued licenses into Firestore if not present
    const path = 'issued_licenses';
    try {
      const q = query(collection(firestoreDb, path), where('ownerId', '==', uid));
      const snap = await getDocs(q);
      if (snap.empty) {
        const localIssued = localDb.getIssuedLicenses();
        for (const lic of localIssued) {
          await this.upsertIssuedLicenseToCloud(lic);
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }

    // 3. Seed support tickets if empty
    const ticketsPath = 'support_tickets';
    try {
      const qTickets = query(collection(firestoreDb, ticketsPath), where('ownerId', '==', uid));
      const tSnap = await getDocs(qTickets);
      if (tSnap.empty) {
        const localTickets = localDb.getSupportTickets();
        for (const tck of localTickets) {
          await this.upsertSupportTicketToCloud(tck);
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, ticketsPath);
    }
  }

  private attachRealtimeSnapshots(uid: string): void {
    // 1. Listen to issued_licenses
    const licensesPath = 'issued_licenses';
    const qLicenses = query(collection(firestoreDb, licensesPath), where('ownerId', '==', uid));
    const unsubLicenses = onSnapshot(
      qLicenses,
      (snapshot) => {
        snapshot.docChanges().forEach((change) => {
          const data = change.doc.data();
          if (change.type === 'added' || change.type === 'modified') {
            const existingList = localDb.getIssuedLicenses();
            const found = existingList.find(
              (item) => item.id === data.id || item.licenseKey === data.licenseKey
            );
            const features: LicenseFeatures = {
              feeCollection: Boolean(data.feeCollection),
              barcodeIdCards: Boolean(data.barcodeIdCards),
              whatsappAlerts: Boolean(data.whatsappAlerts),
              financialReports: Boolean(data.financialReports),
              cloudBackup: Boolean(data.cloudBackup),
              auditLogs: Boolean(data.auditLogs),
              multiUserAccess: Boolean(data.multiUserAccess),
              unlimitedStudents: Boolean(data.unlimitedStudents)
            };
            if (found) {
              localDb.updateIssuedLicense(found.id, {
                schoolName: data.schoolName,
                schoolCode: data.schoolCode,
                tier: data.tier as LicenseTier,
                status: data.status,
                validUntil: data.validUntil,
                maxStudents: Number(data.maxStudents) || 500,
                contactPerson: data.contactPerson,
                contactPhone: data.contactPhone,
                hardwareFingerprint: data.hardwareFingerprint,
                notes: data.notes,
                features
              });
            } else {
              localDb.issueNewSchoolLicense({
                licenseKey: data.licenseKey,
                schoolName: data.schoolName,
                schoolCode: data.schoolCode,
                tier: data.tier as LicenseTier,
                status: data.status,
                validUntil: data.validUntil,
                maxStudents: Number(data.maxStudents) || 500,
                contactPerson: data.contactPerson,
                contactEmail: 'admin@school.edu.in',
                contactPhone: data.contactPhone,
                hardwareFingerprint: data.hardwareFingerprint,
                notes: data.notes || '',
                features
              });
            }
          }
        });
        this.lastSyncTimestamp = new Date().toLocaleTimeString('en-IN');
        this.notifyListeners();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, licensesPath);
      }
    );

    // 2. Listen to connected_schools
    const schoolsPath = 'connected_schools';
    const qSchools = query(collection(firestoreDb, schoolsPath), where('ownerId', '==', uid));
    const unsubSchools = onSnapshot(
      qSchools,
      (snapshot) => {
        const list: ConnectedSchoolCloudRecord[] = [];
        const currentSettings = localDb.getSettings();
        const mySchoolId = sanitizeId(currentSettings.affiliationNo || 'PAHS-GUW-01', 'PAHS-GUW-01');

        snapshot.forEach((docSnap) => {
          const d = docSnap.data();
          const record: ConnectedSchoolCloudRecord = {
            id: d.id,
            schoolName: d.schoolName,
            schoolCode: d.schoolCode,
            activeLicenseKey: d.activeLicenseKey,
            tier: d.tier as LicenseTier,
            validUntil: d.validUntil,
            maxStudents: Number(d.maxStudents) || 500,
            enrolledStudents: Number(d.enrolledStudents) || 0,
            hardwareFingerprint: d.hardwareFingerprint,
            feeCollection: Boolean(d.feeCollection),
            barcodeIdCards: Boolean(d.barcodeIdCards),
            whatsappAlerts: Boolean(d.whatsappAlerts),
            financialReports: Boolean(d.financialReports),
            cloudBackup: Boolean(d.cloudBackup),
            auditLogs: Boolean(d.auditLogs),
            multiUserAccess: Boolean(d.multiUserAccess),
            unlimitedStudents: Boolean(d.unlimitedStudents),
            ownerId: d.ownerId
          };
          list.push(record);

          // If this cloud document matches our active workstation, keep our local license synchronized
          if (record.id === mySchoolId) {
            const localLic = localDb.getLicense();
            if (
              localLic.licenseKey !== record.activeLicenseKey ||
              localLic.tier !== record.tier ||
              localLic.validUntil !== record.validUntil ||
              localLic.maxStudents !== record.maxStudents
            ) {
              localDb.updateLicense({
                licenseKey: record.activeLicenseKey,
                organizationName: record.schoolName,
                tier: record.tier,
                isTrial: record.tier === 'trial',
                validUntil: record.validUntil,
                maxStudents: record.maxStudents,
                features: {
                  feeCollection: record.feeCollection,
                  barcodeIdCards: record.barcodeIdCards,
                  whatsappAlerts: record.whatsappAlerts,
                  financialReports: record.financialReports,
                  cloudBackup: record.cloudBackup,
                  auditLogs: record.auditLogs,
                  multiUserAccess: record.multiUserAccess,
                  unlimitedStudents: record.unlimitedStudents
                }
              });
            }
          }
        });
        this.connectedSchools = list;
        this.lastSyncTimestamp = new Date().toLocaleTimeString('en-IN');
        this.notifyListeners();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, schoolsPath);
      }
    );

    // 3. Listen to support_tickets
    const ticketsPath = 'support_tickets';
    const qTickets = query(collection(firestoreDb, ticketsPath), where('ownerId', '==', uid));
    const unsubTickets = onSnapshot(
      qTickets,
      () => {
        this.lastSyncTimestamp = new Date().toLocaleTimeString('en-IN');
        this.notifyListeners();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, ticketsPath);
      }
    );

    this.activeUnsubscribes.push(unsubLicenses, unsubSchools, unsubTickets);
  }

  public async upsertIssuedLicenseToCloud(lic: IssuedSchoolLicense): Promise<void> {
    if (!this.currentUser || !this.currentUser.emailVerified) return;
    const docId = sanitizeId(lic.id, 'LIC-DEFAULT');
    const path = `issued_licenses/${docId}`;
    const docRef = doc(firestoreDb, 'issued_licenses', docId);

    const baseFields = {
      schoolName: sanitizeString(lic.schoolName, MAX_SCHOOL_NAME_LEN, 'Client School'),
      schoolCode: sanitizeString(lic.schoolCode, MAX_SCHOOL_CODE_LEN, 'SCH-01'),
      tier: lic.tier,
      status: lic.status,
      validUntil: sanitizeString(lic.validUntil, 32, '2026-12-31'),
      maxStudents: Math.min(100000, Math.max(10, Math.round(Number(lic.maxStudents) || 500))),
      contactPerson: sanitizeString(lic.contactPerson, MAX_CONTACT_PERSON_LEN, 'Principal'),
      contactPhone: sanitizeString(lic.contactPhone, MAX_CONTACT_PHONE_LEN, '+91 98640 00000'),
      hardwareFingerprint: sanitizeString(
        lic.hardwareFingerprint,
        MAX_HARDWARE_FP_LEN,
        'SRA-HW-AS-9871-E3'
      ),
      notes: (lic.notes || '').slice(0, MAX_NOTES_LEN),
      feeCollection: Boolean(lic.features.feeCollection),
      barcodeIdCards: Boolean(lic.features.barcodeIdCards),
      whatsappAlerts: Boolean(lic.features.whatsappAlerts),
      financialReports: Boolean(lic.features.financialReports),
      cloudBackup: Boolean(lic.features.cloudBackup),
      auditLogs: Boolean(lic.features.auditLogs),
      multiUserAccess: Boolean(lic.features.multiUserAccess),
      unlimitedStudents: Boolean(lic.features.unlimitedStudents),
      updatedAt: serverTimestamp()
    };

    try {
      const existingSnap = await getDoc(docRef);
      if (existingSnap.exists()) {
        await updateDoc(docRef, baseFields);
      } else {
        await setDoc(docRef, {
          id: docId,
          licenseKey: sanitizeId(lic.licenseKey, 'SRA-ENT-2026-KEY1'),
          issuedAt: sanitizeString(lic.issuedAt, 32, new Date().toISOString().split('T')[0]),
          ownerId: this.currentUser.uid,
          createdAt: serverTimestamp(),
          ...baseFields
        });
      }
      this.lastSyncTimestamp = new Date().toLocaleTimeString('en-IN');
      this.notifyListeners();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  public async deleteIssuedLicenseFromCloud(licenseId: string): Promise<void> {
    if (!this.currentUser || !this.currentUser.emailVerified) return;
    const docId = sanitizeId(licenseId, 'LIC-DEFAULT');
    const path = `issued_licenses/${docId}`;
    try {
      await deleteDoc(doc(firestoreDb, 'issued_licenses', docId));
      this.lastSyncTimestamp = new Date().toLocaleTimeString('en-IN');
      this.notifyListeners();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  public async syncCurrentWorkstationToCloud(): Promise<void> {
    if (!this.currentUser || !this.currentUser.emailVerified) return;
    const settings = localDb.getSettings();
    const lic = localDb.getLicense();
    const studentsCount = localDb.getAllStudents().length;
    const docId = sanitizeId(settings.affiliationNo || 'PAHS-GUW-01', 'PAHS-GUW-01');
    const path = `connected_schools/${docId}`;
    const docRef = doc(firestoreDb, 'connected_schools', docId);

    const updatePayload = {
      schoolName: sanitizeString(
        settings.schoolName || lic.organizationName,
        MAX_SCHOOL_NAME_LEN,
        'Pragjyotish Academy'
      ),
      schoolCode: sanitizeString(settings.affiliationNo, MAX_SCHOOL_CODE_LEN, 'PAHS-GUW-01'),
      activeLicenseKey: sanitizeId(lic.licenseKey, 'SRA-ENT-2026-KEY1'),
      tier: lic.tier,
      validUntil: sanitizeString(lic.validUntil, 32, '2026-12-31'),
      maxStudents: Math.min(100000, Math.max(10, Math.round(Number(lic.maxStudents) || 500))),
      enrolledStudents: Math.min(100000, Math.max(0, studentsCount)),
      hardwareFingerprint: sanitizeString(
        lic.hardwareFingerprint,
        MAX_HARDWARE_FP_LEN,
        'SRA-HW-AS-9871-E3'
      ),
      feeCollection: Boolean(lic.features.feeCollection),
      barcodeIdCards: Boolean(lic.features.barcodeIdCards),
      whatsappAlerts: Boolean(lic.features.whatsappAlerts),
      financialReports: Boolean(lic.features.financialReports),
      cloudBackup: Boolean(lic.features.cloudBackup),
      auditLogs: Boolean(lic.features.auditLogs),
      multiUserAccess: Boolean(lic.features.multiUserAccess),
      unlimitedStudents: Boolean(lic.features.unlimitedStudents),
      updatedAt: serverTimestamp()
    };

    try {
      const existingSnap = await getDoc(docRef);
      if (existingSnap.exists()) {
        await updateDoc(docRef, updatePayload);
      } else {
        await setDoc(docRef, {
          id: docId,
          ownerId: this.currentUser.uid,
          createdAt: serverTimestamp(),
          ...updatePayload
        });
      }
      this.lastSyncTimestamp = new Date().toLocaleTimeString('en-IN');
      this.notifyListeners();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  public async upsertSupportTicketToCloud(tck: SupportTicket): Promise<void> {
    if (!this.currentUser || !this.currentUser.emailVerified) return;
    const docId = sanitizeId(tck.id, 'TCK-DEFAULT');
    const path = `support_tickets/${docId}`;
    const docRef = doc(firestoreDb, 'support_tickets', docId);

    try {
      const existingSnap = await getDoc(docRef);
      if (existingSnap.exists()) {
        await updateDoc(docRef, {
          status: tck.status,
          assignedEngineer: sanitizeString(
            tck.assignedEngineer,
            MAX_CONTACT_PERSON_LEN,
            'Rajesh Bordoloi (Lead Support)'
          ),
          updatedAt: serverTimestamp()
        });
      } else {
        await setDoc(docRef, {
          id: docId,
          ticketNo: sanitizeId(tck.ticketNo, 'SR-2026-001'),
          schoolName: sanitizeString(tck.schoolName, MAX_SCHOOL_NAME_LEN, 'Client School'),
          contactPerson: sanitizeString(tck.contactPerson, MAX_CONTACT_PERSON_LEN, 'Accountant'),
          phone: sanitizeString(tck.phone, MAX_CONTACT_PHONE_LEN, '+91 98640 12345'),
          category: tck.category,
          priority: tck.priority,
          status: tck.status,
          subject: sanitizeString(tck.subject, MAX_SUBJECT_LEN, 'Support Request'),
          description: (tck.description || '').slice(0, MAX_DESC_LEN),
          assignedEngineer: sanitizeString(
            tck.assignedEngineer,
            MAX_CONTACT_PERSON_LEN,
            'Rajesh Bordoloi (Lead Support)'
          ),
          ownerId: this.currentUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }
      this.lastSyncTimestamp = new Date().toLocaleTimeString('en-IN');
      this.notifyListeners();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  public async deleteSupportTicketFromCloud(ticketId: string): Promise<void> {
    if (!this.currentUser || !this.currentUser.emailVerified) return;
    const docId = sanitizeId(ticketId, 'TCK-DEFAULT');
    const path = `support_tickets/${docId}`;
    try {
      await deleteDoc(doc(firestoreDb, 'support_tickets', docId));
      this.lastSyncTimestamp = new Date().toLocaleTimeString('en-IN');
      this.notifyListeners();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
}

export const cloudLicensingDb = new CloudLicensingDatabaseService();
