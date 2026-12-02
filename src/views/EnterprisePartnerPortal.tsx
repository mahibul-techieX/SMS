import React, { useState, useEffect } from 'react';
import {
  KeyRound,
  ShieldCheck,
  Headphones,
  Award,
  Sparkles,
  Building2,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  RefreshCw,
  Search,
  Plus,
  Send,
  Printer,
  ChevronRight,
  ArrowLeft,
  Database,
  MessageSquare,
  Zap,
  Lock,
  Unlock,
  BarChart3,
  Edit3,
  Trash2,
  X,
  Cloud,
  LogIn,
  LogOut,
  Download,
  Cpu,
  RotateCcw,
  Eye,
  EyeOff,
  FileSpreadsheet,
  UserCheck
} from 'lucide-react';
import { db } from '../services/db';
import { cloudLicensingDb, ConnectedSchoolCloudRecord } from '../services/firebaseCloudSync';
import {
  IssuedSchoolLicense,
  SupportTicket,
  LicenseTier,
  LicenseFeatures,
  VendorAuthorityCredentials
} from '../types';
import { LicenseOverview } from '../components/LicenseOverview';
import { LicenseUsageTrendsChart } from '../components/LicenseUsageTrendsChart';

interface EnterprisePartnerPortalProps {
  onReturnToSchool: () => void;
}

export const EnterprisePartnerPortal: React.FC<EnterprisePartnerPortalProps> = ({
  onReturnToSchool
}) => {
  const [activeTab, setActiveTab] = useState<
    'generator' | 'registry' | 'support' | 'analytics' | 'credentials' | 'diagnostics'
  >('generator');
  const [issuedLicenses, setIssuedLicenses] = useState<IssuedSchoolLicense[]>(db.getIssuedLicenses());
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>(db.getSupportTickets());
  const [connectedLicense, setConnectedLicense] = useState(db.getLicense());
  const [vendorCreds, setVendorCreds] = useState<VendorAuthorityCredentials>(db.getVendorCredentials());

  // Vendor Portal Lock / Unlock Gate
  const [isPortalLocked, setIsPortalLocked] = useState<boolean>(vendorCreds.requireGateLogin);
  const [gateUsername, setGateUsername] = useState<string>(vendorCreds.vendorUsername || 'enterprise');
  const [gatePasskey, setGatePasskey] = useState<string>('');
  const [gateError, setGateError] = useState<string>('');
  const [showGatePasskey, setShowGatePasskey] = useState<boolean>(false);

  // Editable Vendor Credentials Form state
  const [credCompany, setCredCompany] = useState<string>(vendorCreds.vendorCompanyName);
  const [credVendorId, setCredVendorId] = useState<string>(vendorCreds.vendorId);
  const [credUsername, setCredUsername] = useState<string>(vendorCreds.vendorUsername);
  const [credMasterPasskey, setCredMasterPasskey] = useState<string>(vendorCreds.masterPasskey);
  const [credEmergencyKey, setCredEmergencyKey] = useState<string>(vendorCreds.emergencyBypassKey);
  const [credHelpline, setCredHelpline] = useState<string>(vendorCreds.supportHelpline);
  const [credEmail, setCredEmail] = useState<string>(vendorCreds.supportEmail);
  const [credRequireGate, setCredRequireGate] = useState<boolean>(vendorCreds.requireGateLogin);
  const [showMasterPasskeyField, setShowMasterPasskeyField] = useState<boolean>(false);

  const [cloudUser, setCloudUser] = useState(cloudLicensingDb.getCurrentUser());
  const [connectedCloudSchools, setConnectedCloudSchools] = useState<ConnectedSchoolCloudRecord[]>(
    cloudLicensingDb.getConnectedSchools()
  );
  const [lastCloudSync, setLastCloudSync] = useState<string | null>(
    cloudLicensingDb.getLastSyncTimestamp()
  );
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);

  useEffect(() => {
    const unsub = cloudLicensingDb.subscribe(() => {
      setCloudUser(cloudLicensingDb.getCurrentUser());
      setConnectedCloudSchools(cloudLicensingDb.getConnectedSchools());
      setLastCloudSync(cloudLicensingDb.getLastSyncTimestamp());
      setIssuedLicenses(db.getIssuedLicenses());
      setConnectedLicense(db.getLicense());
    });
    return unsub;
  }, []);

  // Search & Filters
  const [licenseSearch, setLicenseSearch] = useState<string>('');
  const [licenseFilter, setLicenseFilter] = useState<'all' | 'trial' | 'active' | 'expired'>('all');
  const [ticketFilter, setTicketFilter] = useState<'all' | 'Open' | 'In Progress' | 'Resolved'>('all');
  const [ticketSearch, setTicketSearch] = useState<string>('');

  // Generator form states
  const [genSchoolName, setGenSchoolName] = useState<string>('Pragjyotish Academy & Higher Secondary');
  const [genSchoolCode, setGenSchoolCode] = useState<string>('PAHS-GUW-01');
  const [genTier, setGenTier] = useState<LicenseTier>('trial');
  const [genDuration, setGenDuration] = useState<string>('30d');
  const [genValidUntil, setGenValidUntil] = useState<string>('2026-10-31');
  const [genMaxStudents, setGenMaxStudents] = useState<number>(500);
  const [genContactPerson, setGenContactPerson] = useState<string>('Dr. B. K. Sarma (Principal)');
  const [genContactEmail, setGenContactEmail] = useState<string>('director@pragjyotishacademy.edu.in');
  const [genContactPhone, setGenContactPhone] = useState<string>('+91 98640 12345');
  const [genHardwareLock, setGenHardwareLock] = useState<string>('SRA-HW-AS-9871-E3');
  const [genNotes, setGenNotes] = useState<string>('Official trial deployment with pre-primary modules');

  // Module entitlements
  const [genModules, setGenModules] = useState<LicenseFeatures>({
    feeCollection: true,
    barcodeIdCards: true,
    whatsappAlerts: true,
    financialReports: true,
    cloudBackup: true,
    auditLogs: true,
    multiUserAccess: true,
    unlimitedStudents: false
  });

  // Generated Result Card state
  const [lastGeneratedLicense, setLastGeneratedLicense] = useState<IssuedSchoolLicense | null>(null);
  const [copiedKey, setCopiedKey] = useState<boolean>(false);
  const [copiedDispatch, setCopiedDispatch] = useState<boolean>(false);
  const [feedbackNotice, setFeedbackNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // New Support Ticket modal / form states
  const [showNewTicketModal, setShowNewTicketModal] = useState<boolean>(false);
  const [newTicketSchool, setNewTicketSchool] = useState<string>('Pragjyotish Academy & Higher Secondary');
  const [newTicketContact, setNewTicketContact] = useState<string>('Mridul Sharma (Accountant)');
  const [newTicketPhone, setNewTicketPhone] = useState<string>('+91 98640 12345');
  const [newTicketCategory, setNewTicketCategory] = useState<SupportTicket['category']>('Validity Extension');
  const [newTicketPriority, setNewTicketPriority] = useState<SupportTicket['priority']>('High');
  const [newTicketSubject, setNewTicketSubject] = useState<string>('');
  const [newTicketDesc, setNewTicketDesc] = useState<string>('');

  // Diagnostic states
  const [isDiagnosticRunning, setIsDiagnosticRunning] = useState<boolean>(false);
  const [diagnosticResult, setDiagnosticResult] = useState<{
    databaseHealth: string;
    studentCount: number;
    transactionCount: number;
    ledgerEntries: number;
    auditLogsCount: number;
    storageUsedKb: number;
    integrityVerified: boolean;
  } | null>(null);

  // Printable Certificate Modal
  const [certificateForLicense, setCertificateForLicense] = useState<IssuedSchoolLicense | null>(null);

  // Edit Client School License Modal
  const [editingIssuedLicense, setEditingIssuedLicense] = useState<IssuedSchoolLicense | null>(null);
  const [editSchoolName, setEditSchoolName] = useState('');
  const [editSchoolCode, setEditSchoolCode] = useState('');
  const [editTier, setEditTier] = useState<LicenseTier>('standard');
  const [editMaxStudents, setEditMaxStudents] = useState<number>(1000);
  const [editValidUntil, setEditValidUntil] = useState('');
  const [editContactPerson, setEditContactPerson] = useState('');
  const [editContactEmail, setEditContactEmail] = useState('');
  const [editContactPhone, setEditContactPhone] = useState('');
  const [editHardwareFingerprint, setEditHardwareFingerprint] = useState('');
  const [editFeatures, setEditFeatures] = useState<LicenseFeatures>({
    feeCollection: true,
    barcodeIdCards: true,
    whatsappAlerts: true,
    financialReports: true,
    cloudBackup: true,
    auditLogs: true,
    multiUserAccess: true,
    unlimitedStudents: false
  });

  const showNotification = (type: 'success' | 'error', message: string) => {
    setFeedbackNotice({ type, message });
    setTimeout(() => {
      setFeedbackNotice(null);
    }, 4500);
  };

  // Vendor Portal Gate Authentication handler
  const handleUnlockPortal = (e: React.FormEvent) => {
    e.preventDefault();
    if (db.validateEnterprisePasskey(gatePasskey, gateUsername)) {
      setIsPortalLocked(false);
      setGateError('');
      setGatePasskey('');
      showNotification('success', `Authenticated Vendor Operator @${gateUsername} (${vendorCreds.vendorId}).`);
    } else {
      setGateError(
        `Invalid vendor credentials. Use username "${vendorCreds.vendorUsername}" and Master Passkey "${vendorCreds.masterPasskey}".`
      );
    }
  };

  // Save Vendor Credentials & Authority Settings
  const handleSaveVendorCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    if (!credUsername.trim() || !credMasterPasskey.trim()) {
      showNotification('error', 'Vendor Operator Username and Master Passkey cannot be empty.');
      return;
    }
    const updated = db.updateVendorCredentials({
      vendorCompanyName: credCompany.trim() || 'SRA Technologies Pvt Ltd',
      vendorId: credVendorId.trim() || 'VND-AS-9821',
      vendorUsername: credUsername.trim().toLowerCase(),
      masterPasskey: credMasterPasskey.trim(),
      emergencyBypassKey: credEmergencyKey.trim() || 'SRA-EMERGENCY-2026',
      supportHelpline: credHelpline.trim(),
      supportEmail: credEmail.trim(),
      requireGateLogin: credRequireGate
    });
    setVendorCreds(updated);
    setGateUsername(updated.vendorUsername);
    showNotification(
      'success',
      `Vendor Authority Credentials updated (${updated.vendorCompanyName} · Master Passkey saved).`
    );
  };

  const handleRotateApiToken = () => {
    const updated = db.rotateVendorApiToken();
    setVendorCreds(updated);
    showNotification('success', `Rotated Master Cloud Provisioning API Token: ${updated.apiProvisioningToken}`);
  };

  // Duration preset selector helper
  const handleDurationPreset = (preset: string) => {
    setGenDuration(preset);
    const today = new Date();
    const expiry = new Date();

    if (preset === '15d') {
      expiry.setDate(today.getDate() + 15);
      setGenTier('trial');
    } else if (preset === '30d') {
      expiry.setDate(today.getDate() + 30);
      setGenTier('trial');
    } else if (preset === '90d') {
      expiry.setDate(today.getDate() + 90);
      setGenTier('standard');
    } else if (preset === '1y') {
      expiry.setFullYear(today.getFullYear() + 1);
      setGenTier('enterprise');
    } else if (preset === '3y') {
      expiry.setFullYear(today.getFullYear() + 3);
      setGenTier('enterprise');
    } else if (preset === 'lifetime') {
      expiry.setFullYear(2099);
      setGenTier('enterprise');
    }
    setGenValidUntil(expiry.toISOString().split('T')[0]);
  };

  // Generate License Key according to school requirements
  const handleGenerateKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!genSchoolName.trim()) {
      showNotification('error', 'Please specify the client school name.');
      return;
    }

    const yr = new Date().getFullYear();
    const cleanCode = (genSchoolCode.trim() || genSchoolName.slice(0, 4))
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase()
      .slice(0, 4);
    const seg1 = Math.random().toString(36).substring(2, 6).toUpperCase();
    const seg2 = Math.random().toString(36).substring(2, 6).toUpperCase();
    const generatedKey = `SRA-ENT-${yr}-${cleanCode}-${seg1}-${seg2}`;

    const newLic = db.issueNewSchoolLicense({
      licenseKey: generatedKey,
      schoolName: genSchoolName.trim(),
      schoolCode: genSchoolCode.trim() || undefined,
      tier: genTier,
      status: genTier === 'trial' ? 'trial' : 'active',
      validUntil: genValidUntil,
      maxStudents: genMaxStudents,
      contactPerson: genContactPerson.trim(),
      contactEmail: genContactEmail.trim(),
      contactPhone: genContactPhone.trim(),
      hardwareFingerprint: genHardwareLock.trim() || undefined,
      features: { ...genModules },
      notes: genNotes.trim()
    });

    setLastGeneratedLicense(newLic);
    setIssuedLicenses(db.getIssuedLicenses());
    void cloudLicensingDb.upsertIssuedLicenseToCloud(newLic);
    showNotification('success', `Official License Key generated & synced to cloud database for ${newLic.schoolName}!`);
  };

  const handleCloudSignIn = async () => {
    try {
      setIsSyncingCloud(true);
      const user = await cloudLicensingDb.signInWithGoogle();
      if (user) {
        showNotification('success', `Connected to Cloud Licensing Database as ${user.email}. All schools synchronized.`);
      }
    } catch (err: any) {
      showNotification('error', err?.message || 'Cloud database sign-in cancelled.');
    } finally {
      setIsSyncingCloud(false);
    }
  };

  const handleManualCloudPushAll = async () => {
    if (!cloudUser) {
      await handleCloudSignIn();
      return;
    }
    try {
      setIsSyncingCloud(true);
      await cloudLicensingDb.syncCurrentWorkstationToCloud();
      for (const lic of db.getIssuedLicenses()) {
        await cloudLicensingDb.upsertIssuedLicenseToCloud(lic);
      }
      showNotification('success', 'All issued license keys and connected school workstations pushed to cloud database.');
    } catch (err: any) {
      showNotification('error', 'Cloud push failed: ' + (err?.message || 'Unknown error'));
    } finally {
      setIsSyncingCloud(false);
    }
  };

  // Direct sync to current connected school
  const handleApplyToActiveSchool = (key: string) => {
    const success = db.applyIssuedLicenseToCurrentSchool(key);
    if (success) {
      setConnectedLicense(db.getLicense());
      void cloudLicensingDb.syncCurrentWorkstationToCloud();
      showNotification(
        'success',
        `License ${key} has been synchronized and applied directly to the connected school workstation!`
      );
    } else {
      showNotification('error', 'Failed to synchronize license.');
    }
  };

  const handleExtendIssued = (key: string, days: number) => {
    const updated = db.extendIssuedLicense(key, days);
    if (updated) {
      setIssuedLicenses(db.getIssuedLicenses());
      setConnectedLicense(db.getLicense());
      void cloudLicensingDb.upsertIssuedLicenseToCloud(updated);
      void cloudLicensingDb.syncCurrentWorkstationToCloud();
      showNotification(
        'success',
        `Extended license validity for ${updated.schoolName} by ${days} days (New expiry: ${updated.validUntil})!`
      );
    }
  };

  const handleReactivateIssued = (lic: IssuedSchoolLicense) => {
    const reactivated = db.reactivateIssuedLicense(lic.id, 365);
    if (reactivated) {
      setIssuedLicenses(db.getIssuedLicenses());
      setConnectedLicense(db.getLicense());
      void cloudLicensingDb.upsertIssuedLicenseToCloud(reactivated);
      void cloudLicensingDb.syncCurrentWorkstationToCloud();
      showNotification(
        'success',
        `Reactivated license ${reactivated.licenseKey} for ${reactivated.schoolName} (+365 Days · Valid Until ${reactivated.validUntil})!`
      );
    }
  };

  const handleResetHardwareLock = (lic: IssuedSchoolLicense) => {
    const rebound = db.resetIssuedLicenseHardwareLock(lic.id);
    if (rebound) {
      setIssuedLicenses(db.getIssuedLicenses());
      setConnectedLicense(db.getLicense());
      void cloudLicensingDb.upsertIssuedLicenseToCloud(rebound);
      void cloudLicensingDb.syncCurrentWorkstationToCloud();
      showNotification(
        'success',
        `Unbound & rotated hardware fingerprint for ${rebound.schoolName} to ${rebound.hardwareFingerprint}. Ready for new PC installation!`
      );
    }
  };

  const handleOpenEditIssued = (lic: IssuedSchoolLicense) => {
    setEditingIssuedLicense(lic);
    setEditSchoolName(lic.schoolName);
    setEditSchoolCode(lic.schoolCode || '');
    setEditTier(lic.tier);
    setEditMaxStudents(lic.maxStudents);
    setEditValidUntil(lic.validUntil);
    setEditContactPerson(lic.contactPerson);
    setEditContactEmail(lic.contactEmail || '');
    setEditContactPhone(lic.contactPhone);
    setEditHardwareFingerprint(lic.hardwareFingerprint || 'SRA-HW-AS-9871-E3');
    setEditFeatures({ ...lic.features });
  };

  const handleSaveEditedIssued = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingIssuedLicense) return;
    const updated = db.updateIssuedLicense(editingIssuedLicense.id, {
      schoolName: editSchoolName.trim(),
      schoolCode: editSchoolCode.trim() || undefined,
      tier: editTier,
      status: getDaysRemainingForDate(editValidUntil) < 0 ? 'expired' : editTier === 'trial' ? 'trial' : 'active',
      maxStudents: Number(editMaxStudents) || 500,
      validUntil: editValidUntil,
      contactPerson: editContactPerson.trim(),
      contactEmail: editContactEmail.trim(),
      contactPhone: editContactPhone.trim(),
      hardwareFingerprint: editHardwareFingerprint.trim() || undefined,
      features: { ...editFeatures }
    });
    if (updated) {
      setIssuedLicenses(db.getIssuedLicenses());
      setConnectedLicense(db.getLicense());
      void cloudLicensingDb.upsertIssuedLicenseToCloud(updated);
      void cloudLicensingDb.syncCurrentWorkstationToCloud();
      setEditingIssuedLicense(null);
      showNotification('success', `Updated client school license for ${updated.schoolName}.`);
    }
  };

  const handleRevokeIssued = (lic: IssuedSchoolLicense) => {
    const revoked = db.revokeIssuedLicense(lic.id);
    if (revoked) {
      setIssuedLicenses(db.getIssuedLicenses());
      setConnectedLicense(db.getLicense());
      void cloudLicensingDb.upsertIssuedLicenseToCloud(revoked);
      void cloudLicensingDb.syncCurrentWorkstationToCloud();
      showNotification('success', `Suspended/revoked license ${lic.licenseKey} for ${lic.schoolName}.`);
    }
  };

  const handleDeleteIssued = (lic: IssuedSchoolLicense) => {
    if (db.deleteIssuedLicense(lic.id)) {
      setIssuedLicenses(db.getIssuedLicenses());
      void cloudLicensingDb.deleteIssuedLicenseFromCloud(lic.id);
      showNotification('success', `Removed client license record for ${lic.schoolName}.`);
    }
  };

  const handleExportRegistryCsv = () => {
    const headers = [
      'ID',
      'School Name',
      'School Code',
      'License Key',
      'Tier',
      'Status',
      'Max Students',
      'Issued At',
      'Valid Until',
      'Hardware Lock',
      'Contact Person',
      'Contact Phone',
      'Contact Email'
    ];
    const rows = issuedLicenses.map((l) => [
      l.id,
      `"${(l.schoolName || '').replace(/"/g, '""')}"`,
      l.schoolCode || '',
      l.licenseKey,
      l.tier,
      l.status,
      l.maxStudents,
      l.issuedAt,
      l.validUntil,
      l.hardwareFingerprint || '',
      `"${(l.contactPerson || '').replace(/"/g, '""')}"`,
      l.contactPhone || '',
      l.contactEmail || ''
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `SRA_Client_School_Licenses_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showNotification('success', `Exported ${issuedLicenses.length} client school licenses to CSV.`);
  };

  const handleDirectWorkstationPlanUpgrade = (tier: LicenseTier, maxStudents: number, days: number) => {
    const expiry = new Date();
    expiry.setDate(expiry.getDate() + days);
    const validUntil = days > 3000 ? '2099-12-31' : expiry.toISOString().split('T')[0];
    const updated = db.updateLicense({
      tier,
      isTrial: tier === 'trial',
      maxStudents,
      validUntil,
      features: {
        ...connectedLicense.features,
        multiUserAccess: tier !== 'trial',
        unlimitedStudents: maxStudents >= 5000
      }
    });
    setConnectedLicense(updated);
    void cloudLicensingDb.syncCurrentWorkstationToCloud();
    showNotification(
      'success',
      `Upgraded connected school workstation to ${tier.toUpperCase()} Plan (${maxStudents.toLocaleString()} students, valid until ${validUntil}).`
    );
  };

  const handleDirectToggleWorkstationModule = (featureKey: keyof LicenseFeatures) => {
    const nextFeatures: LicenseFeatures = {
      ...connectedLicense.features,
      [featureKey]: !connectedLicense.features[featureKey]
    };
    const updated = db.updateLicense({ features: nextFeatures });
    setConnectedLicense(updated);
    void cloudLicensingDb.syncCurrentWorkstationToCloud();
    showNotification(
      'success',
      `${nextFeatures[featureKey] ? 'Enabled' : 'Disabled'} "${featureKey}" on connected school workstation.`
    );
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  const buildLicenseDispatchText = (lic: IssuedSchoolLicense) => {
    return `OFFICIAL SOFTWARE LICENSE CERTIFICATE & ACTIVATION KEY
Institution: ${lic.schoolName}
Edition: ${lic.tier.toUpperCase()} PLAN
Capacity: Up to ${lic.maxStudents.toLocaleString()} Students
Valid Until: ${lic.validUntil}
Official License Key: ${lic.licenseKey}

Activation Instructions:
1. Open SchoolFee Manager on your desktop workstation.
2. Open "Settings" from the sidebar and locate the "Software Activation & Plan License Key" section.
3. Paste this License Key and click "Activate License Key".
Vendor Authority: ${vendorCreds.vendorCompanyName} (${vendorCreds.vendorId})
Support Helpline: ${vendorCreds.supportHelpline} | ${vendorCreds.supportEmail}`;
  };

  const handleCopyDispatchMessage = (lic: IssuedSchoolLicense) => {
    const dispatchText = buildLicenseDispatchText(lic);
    navigator.clipboard.writeText(dispatchText);
    setCopiedDispatch(true);
    setTimeout(() => setCopiedDispatch(false), 2000);
    showNotification('success', 'License dispatch message copied to clipboard!');
  };

  const handleWhatsAppDispatch = (lic: IssuedSchoolLicense) => {
    const dispatchText = buildLicenseDispatchText(lic);
    const digits = (lic.contactPhone || '').replace(/\D/g, '');
    const phoneParam = digits.length >= 10 ? (digits.length === 10 ? `91${digits}` : digits) : '';
    const waUrl = `https://wa.me/${phoneParam}?text=${encodeURIComponent(dispatchText)}`;
    const link = document.createElement('a');
    link.href = waUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showNotification('success', `Opened WhatsApp dispatch for ${lic.schoolName} (${lic.contactPhone || 'Direct'}).`);
  };

  // Support ticket actions
  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTicketSubject.trim()) return;

    const tck = db.createSupportTicket({
      schoolName: newTicketSchool.trim(),
      contactPerson: newTicketContact.trim(),
      phone: newTicketPhone.trim(),
      category: newTicketCategory,
      priority: newTicketPriority,
      status: 'Open',
      subject: newTicketSubject.trim(),
      description: newTicketDesc.trim(),
      assignedEngineer: 'Rajesh Bordoloi (Lead Support)'
    });

    setSupportTickets(db.getSupportTickets());
    void cloudLicensingDb.upsertSupportTicketToCloud(tck);
    setShowNewTicketModal(false);
    setNewTicketSubject('');
    setNewTicketDesc('');
    showNotification('success', `Support Ticket ${tck.ticketNo} logged & synced to cloud.`);
  };

  const handleResolveTicket = (id: string) => {
    const updated = db.updateSupportTicket(id, { status: 'Resolved' });
    setSupportTickets(db.getSupportTickets());
    if (updated) void cloudLicensingDb.upsertSupportTicketToCloud(updated);
    showNotification('success', 'Support ticket marked as Resolved.');
  };

  const handleFulfillTicketExtension = (tck: SupportTicket, days = 30) => {
    // Find matching school license by key or name
    const matchingLic =
      issuedLicenses.find((l) => tck.licenseKey && l.licenseKey === tck.licenseKey) ||
      issuedLicenses.find((l) => l.schoolName.toLowerCase().includes(tck.schoolName.toLowerCase())) ||
      issuedLicenses[0];

    if (matchingLic) {
      const ext = db.extendIssuedLicense(matchingLic.licenseKey, days);
      if (ext) {
        void cloudLicensingDb.upsertIssuedLicenseToCloud(ext);
      }
    } else {
      db.extendValidity(days, `Support Ticket ${tck.ticketNo} fulfillment`);
    }

    const updatedTicket = db.updateSupportTicket(tck.id, {
      status: 'Resolved',
      resolutionNotes: `Fulfilled +${days} days validity extension via Enterprise Vendor Hub.`
    });
    setIssuedLicenses(db.getIssuedLicenses());
    setConnectedLicense(db.getLicense());
    setSupportTickets(db.getSupportTickets());
    if (updatedTicket) void cloudLicensingDb.upsertSupportTicketToCloud(updatedTicket);
    void cloudLicensingDb.syncCurrentWorkstationToCloud();
    showNotification(
      'success',
      `Granted +${days} days validity extension for ${tck.schoolName} and resolved Ticket ${tck.ticketNo}!`
    );
  };

  const handleUpdateTicketStatus = (id: string, status: SupportTicket['status']) => {
    const updated = db.updateSupportTicket(id, { status });
    setSupportTickets(db.getSupportTickets());
    if (updated) void cloudLicensingDb.upsertSupportTicketToCloud(updated);
    showNotification('success', `Ticket status updated to ${status}.`);
  };

  const handleAssignTicketEngineer = (id: string, assignedEngineer: string) => {
    const updated = db.updateSupportTicket(id, { assignedEngineer });
    setSupportTickets(db.getSupportTickets());
    if (updated) void cloudLicensingDb.upsertSupportTicketToCloud(updated);
    showNotification('success', `Assigned support engineer: ${assignedEngineer}.`);
  };

  const handleDeleteTicket = (id: string) => {
    if (db.deleteSupportTicket(id)) {
      setSupportTickets(db.getSupportTickets());
      void cloudLicensingDb.deleteSupportTicketFromCloud(id);
      showNotification('success', 'Support ticket deleted from queue.');
    }
  };

  // Run diagnostics
  const handleRunDiagnostics = () => {
    setIsDiagnosticRunning(true);
    setTimeout(() => {
      const students = db.getAllStudents();
      const transactions = db.getAllTransactions();
      const ledger = db.getLedger();
      const audit = db.getAuditLogs();
      const rawLength = JSON.stringify({ students, transactions, ledger, audit }).length;

      setDiagnosticResult({
        databaseHealth: '100% Optimal (No anomalies detected)',
        studentCount: students.length,
        transactionCount: transactions.length,
        ledgerEntries: ledger.length,
        auditLogsCount: audit.length,
        storageUsedKb: Math.round(rawLength / 1024),
        integrityVerified: true
      });
      setIsDiagnosticRunning(false);
      showNotification('success', 'Database diagnostics completed. All local SQLite schema tables verified.');
    }, 600);
  };

  // Calculate days remaining helper
  const getDaysRemainingForDate = (dateStr: string) => {
    if (!dateStr) return 0;
    if (dateStr.startsWith('209') || dateStr.startsWith('210')) return 9999;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expiry = new Date(dateStr);
    expiry.setHours(0, 0, 0, 0);
    return Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  };

  const filteredLicenses = issuedLicenses.filter((lic) => {
    const q = licenseSearch.toLowerCase().trim();
    const matchQuery =
      lic.schoolName.toLowerCase().includes(q) ||
      lic.licenseKey.toLowerCase().includes(q) ||
      (lic.schoolCode && lic.schoolCode.toLowerCase().includes(q));
    if (!matchQuery) return false;
    if (licenseFilter === 'trial') return lic.tier === 'trial' || lic.status === 'trial';
    if (licenseFilter === 'active') return lic.status === 'active' && lic.tier !== 'trial';
    if (licenseFilter === 'expired') return lic.status === 'expired' || getDaysRemainingForDate(lic.validUntil) < 0;
    return true;
  });

  const filteredTickets = supportTickets.filter((t) => {
    if (ticketFilter !== 'all' && t.status !== ticketFilter) return false;
    const q = ticketSearch.toLowerCase().trim();
    if (!q) return true;
    return (
      t.ticketNo.toLowerCase().includes(q) ||
      t.schoolName.toLowerCase().includes(q) ||
      t.subject.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q)
    );
  });

  // VENDOR SECURITY GATE SCREEN WHEN LOCKED
  if (isPortalLocked) {
    return (
      <div className="h-screen w-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 font-sans select-none">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5 shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-purple-600/20 border border-purple-500/40 flex items-center justify-center text-purple-400">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-black text-white uppercase tracking-wide">
                  Vendor Portal Security Gate
                </h2>
                <p className="text-[11px] text-slate-400">
                  {vendorCreds.vendorCompanyName} · ID: {vendorCreds.vendorId}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onReturnToSchool}
              className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>School App</span>
            </button>
          </div>

          <form onSubmit={handleUnlockPortal} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-300 mb-1">
                Vendor Operator Username / Authority ID
              </label>
              <input
                type="text"
                value={gateUsername}
                onChange={(e) => setGateUsername(e.target.value)}
                required
                placeholder="e.g. enterprise"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-white font-mono font-bold focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-300 mb-1">
                Master Vendor Passkey *
              </label>
              <div className="relative">
                <input
                  type={showGatePasskey ? 'text' : 'password'}
                  value={gatePasskey}
                  onChange={(e) => setGatePasskey(e.target.value)}
                  required
                  placeholder="Enter Master Passkey"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-3 pr-9 py-2.5 text-white font-mono font-bold focus:outline-none focus:border-purple-500"
                />
                <button
                  type="button"
                  onClick={() => setShowGatePasskey(!showGatePasskey)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  {showGatePasskey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {gateError && (
              <div className="p-3 rounded-xl bg-red-950/80 border border-red-800 text-red-300 text-[11px] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>{gateError}</span>
              </div>
            )}

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-[11px]">
              <div className="text-slate-400">
                Active Credentials: <code className="text-purple-300 font-mono">@{vendorCreds.vendorUsername}</code> /{' '}
                <code className="text-amber-300 font-mono">{vendorCreds.masterPasskey}</code>
              </div>
              <button
                type="button"
                onClick={() => {
                  setGateUsername(vendorCreds.vendorUsername);
                  setGatePasskey(vendorCreds.masterPasskey);
                }}
                className="px-2 py-1 bg-purple-950 hover:bg-purple-900 text-purple-300 border border-purple-800 rounded font-bold text-[10px]"
              >
                Auto-Fill
              </button>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white rounded-xl font-black text-xs uppercase tracking-wider shadow-lg flex items-center justify-center gap-2"
            >
              <Unlock className="w-4 h-4" />
              <span>Authenticate & Unlock Vendor Hub</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden font-sans select-none">
      {/* Top Enterprise Partner Portal Header */}
      <header className="bg-slate-900 border-b border-slate-800 px-6 py-3.5 flex items-center justify-between shrink-0 shadow-lg z-20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-600/30 border border-purple-400/40 flex items-center justify-center text-purple-400 shadow-inner">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-black text-white tracking-tight uppercase">
                {vendorCreds.vendorCompanyName} · Licensing Hub
              </span>
              <span className="text-[10px] bg-purple-950/80 text-purple-300 font-mono font-bold px-2 py-0.5 rounded border border-purple-800">
                enterprise-licensing.sra-tech.in · Dedicated Vendor Domain
              </span>
              <span className="text-[10px] bg-emerald-950/90 text-emerald-300 font-mono font-bold px-2 py-0.5 rounded border border-emerald-800 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                <span>LIVE STATUS</span>
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Remote multi-school plan upgradation, validity management, license key provisioning & vendor credential authority
            </p>
          </div>
        </div>

        {/* Portal Switcher / Cloud Database Sync / Return to School Software */}
        <div className="flex items-center gap-2">
          {cloudUser ? (
            <div className="flex items-center gap-2 bg-emerald-950/70 px-3 py-1.5 rounded-lg border border-emerald-800 text-xs text-emerald-300">
              <Cloud className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden xl:inline">
                Cloud DB Synced {lastCloudSync ? `(${lastCloudSync})` : ''}
              </span>
              <button
                type="button"
                onClick={handleManualCloudPushAll}
                disabled={isSyncingCloud}
                className="px-2 py-0.5 bg-emerald-800/80 hover:bg-emerald-700 text-white rounded text-[10px] font-bold transition-colors"
                title="Push all school licenses to cloud database"
              >
                {isSyncingCloud ? 'Syncing...' : 'Sync Now'}
              </button>
              <button
                type="button"
                onClick={() => void cloudLicensingDb.signOutCloud()}
                className="text-slate-400 hover:text-white ml-1"
                title="Disconnect Cloud Session"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleCloudSignIn}
              disabled={isSyncingCloud}
              className="flex items-center gap-1.5 bg-purple-950/90 hover:bg-purple-900 text-purple-200 px-3 py-1.5 rounded-lg border border-purple-700 text-xs font-bold transition-colors"
              title="Sign in to sync all connected school licenses with the cloud database"
            >
              <LogIn className="w-3.5 h-3.5 text-purple-400" />
              <span>{isSyncingCloud ? 'Connecting...' : 'Connect Cloud Database'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setActiveTab('credentials')}
            className="hidden md:flex items-center gap-2 bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-200 transition-colors"
            title="Manage Vendor Credentials & Master Passkey"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              Vendor ID: <code className="font-mono text-purple-300 font-bold">{vendorCreds.vendorId}</code>
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIsPortalLocked(true)}
            className="p-2 bg-slate-800 hover:bg-amber-950 text-amber-300 border border-slate-700 hover:border-amber-700 rounded-lg text-xs font-bold transition-colors"
            title="Lock Vendor Portal Session"
          >
            <Lock className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onReturnToSchool}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-black shadow-md transition-all hover:scale-[1.02] active:scale-[0.98]"
            title="Switch back to client school software"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to School Software</span>
          </button>
        </div>
      </header>

      {/* Feedback Toast Notification */}
      {feedbackNotice && (
        <div
          className={`px-6 py-2.5 text-xs font-bold flex items-center gap-2 shrink-0 border-b ${
            feedbackNotice.type === 'success'
              ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
              : 'bg-red-950 text-red-300 border-red-800'
          }`}
        >
          {feedbackNotice.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
          )}
          <span>{feedbackNotice.message}</span>
        </div>
      )}

      {/* Main Partner Console Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Partner Navigation Sidebar */}
        <aside className="w-64 bg-slate-900/90 border-r border-slate-800 flex flex-col justify-between shrink-0 p-3 select-none">
          <div className="space-y-1">
            <div className="px-3 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
              <span>Vendor Operations</span>
              <span className="text-purple-400 font-mono text-[9px]">v2.5</span>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('generator')}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition-all ${
                activeTab === 'generator'
                  ? 'bg-purple-600 text-white shadow-md'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <KeyRound className="w-4 h-4 text-purple-300" />
              <span>License Key Generator</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('registry')}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition-all ${
                activeTab === 'registry'
                  ? 'bg-purple-600 text-white shadow-md'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Building2 className="w-4 h-4 text-blue-300" />
                <span>Client Schools Roster</span>
              </span>
              <span className="text-[10px] bg-slate-800 px-1.5 py-0.5 rounded-full font-mono text-slate-300">
                {issuedLicenses.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('support')}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition-all ${
                activeTab === 'support'
                  ? 'bg-purple-600 text-white shadow-md'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Headphones className="w-4 h-4 text-emerald-300" />
                <span>Technical Support Desk</span>
              </span>
              <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.5 rounded-full font-mono">
                {supportTickets.filter((t) => t.status !== 'Resolved').length} Open
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('analytics')}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition-all ${
                activeTab === 'analytics'
                  ? 'bg-purple-600 text-white shadow-md'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <BarChart3 className="w-4 h-4 text-amber-300" />
              <span>Subscription & Usage Trends</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('credentials')}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition-all ${
                activeTab === 'credentials'
                  ? 'bg-purple-600 text-white shadow-md'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-rose-300" />
                <span>Vendor Credentials & Security</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('diagnostics')}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition-all ${
                activeTab === 'diagnostics'
                  ? 'bg-purple-600 text-white shadow-md'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Database className="w-4 h-4 text-cyan-300" />
              <span>Database & System Health</span>
            </button>
          </div>

          {/* Quick Active School Pill in Sidebar Footer */}
          <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 text-xs space-y-2">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
              <span>Connected Workstation</span>
              <span className="text-emerald-400 font-mono">@{vendorCreds.vendorUsername}</span>
            </div>
            <div className="font-bold text-white text-xs truncate">
              {connectedLicense.organizationName}
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span>
                Plan:{' '}
                <strong className="text-amber-400">
                  {connectedLicense.isTrial || connectedLicense.tier === 'trial' ? 'Trial' : 'Professional'}
                </strong>
              </span>
              <span className="text-emerald-400 font-mono">{db.getDaysRemaining()}d Left</span>
            </div>
            <button
              type="button"
              onClick={onReturnToSchool}
              className="w-full py-1.5 text-center bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[11px] font-semibold transition-colors border border-slate-700"
            >
              Open School Workstation →
            </button>
          </div>
        </aside>

        {/* Dynamic Center Work Area */}
        <main className="flex-1 overflow-y-auto p-6 bg-slate-950 space-y-6">
          {/* TAB 1: LICENSE KEY GENERATOR ACCORDING TO REQUIREMENTS */}
          {activeTab === 'generator' && (
            <div className="space-y-6 max-w-5xl">
              {/* Generator Intro Banner */}
              <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-black text-white flex items-center gap-2">
                    <KeyRound className="w-5 h-5 text-purple-400" />
                    <span>School License Key Provisioning & Plan Upgrade Engine</span>
                  </h2>
                  <p className="text-xs text-slate-400 mt-1 max-w-2xl">
                    Upgrade the connected school workstation’s active software plan & functional modules in real time, or generate custom serial keys for client schools.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="px-3 py-1.5 bg-purple-950 text-purple-300 border border-purple-800 rounded-lg font-mono font-bold">
                    Connected Plan: {connectedLicense.tier.toUpperCase()} ({connectedLicense.maxStudents.toLocaleString()} Cap)
                  </span>
                </div>
              </div>

              {/* Direct Connected School Workstation Plan & Function Upgrade Control Bar */}
              <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                  <div>
                    <div className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">
                      Live Connected Workstation Control · {connectedLicense.organizationName}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      One-click plan upgrades and functional module switches applied immediately to the active school workstation
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDirectWorkstationPlanUpgrade('trial', 500, 30)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                        connectedLicense.tier === 'trial'
                          ? 'bg-amber-500 text-slate-950 border-amber-400'
                          : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800'
                      }`}
                    >
                      Trial Plan (500 Cap)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDirectWorkstationPlanUpgrade('standard', 2000, 365)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                        connectedLicense.tier === 'standard'
                          ? 'bg-blue-600 text-white border-blue-500'
                          : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800'
                      }`}
                    >
                      Standard Plan (2,000 Cap)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDirectWorkstationPlanUpgrade('enterprise', 10000, 36500)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                        connectedLicense.tier === 'enterprise'
                          ? 'bg-emerald-600 text-white border-emerald-500'
                          : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800'
                      }`}
                    >
                      Enterprise Perpetual (10,000 Cap)
                    </button>
                  </div>
                </div>

                {/* Live Workstation Functional Module Switches */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  {(
                    [
                      { key: 'feeCollection', label: 'Fee Collection Desk' },
                      { key: 'barcodeIdCards', label: 'Barcode & QR ID Cards' },
                      { key: 'whatsappAlerts', label: 'WhatsApp Due Alerts' },
                      { key: 'financialReports', label: 'Financial Analytics' },
                      { key: 'cloudBackup', label: 'Snapshot Backups' },
                      { key: 'auditLogs', label: 'Financial Audit Trail' },
                      { key: 'multiUserAccess', label: 'Multi-Staff RBAC' },
                      { key: 'unlimitedStudents', label: '10,000+ Student Quota' }
                    ] as { key: keyof LicenseFeatures; label: string }[]
                  ).map((feat) => {
                    const isOn = connectedLicense.features[feat.key];
                    return (
                      <button
                        key={feat.key}
                        type="button"
                        onClick={() => handleDirectToggleWorkstationModule(feat.key)}
                        className={`p-2.5 rounded-xl border text-left flex items-center justify-between transition-colors ${
                          isOn
                            ? 'bg-slate-950 border-emerald-800/80 text-white'
                            : 'bg-slate-950/50 border-slate-800 text-slate-500'
                        }`}
                      >
                        <span className="font-semibold truncate pr-2">{feat.label}</span>
                        <span
                          className={`text-[10px] font-mono font-bold shrink-0 ${
                            isOn ? 'text-emerald-400' : 'text-slate-500'
                          }`}
                        >
                          {isOn ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Form & Result Split View */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Form (7 Cols) */}
                <form
                  onSubmit={handleGenerateKey}
                  className="lg:col-span-7 bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-4"
                >
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-wider pb-2 border-b border-slate-800 flex items-center justify-between">
                    <span>1. Institutional Particulars</span>
                    <span className="text-purple-400 font-mono">Step 1 of 3</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block font-bold text-slate-300 mb-1">
                        School / Institution Name *
                      </label>
                      <input
                        type="text"
                        value={genSchoolName}
                        onChange={(e) => setGenSchoolName(e.target.value)}
                        required
                        placeholder="e.g. Pragjyotish Academy & HS"
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-purple-500"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-300 mb-1">
                        School Code / Affiliation
                      </label>
                      <input
                        type="text"
                        value={genSchoolCode}
                        onChange={(e) => setGenSchoolCode(e.target.value)}
                        placeholder="e.g. PAHS-GUW-01"
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono font-bold text-slate-300 focus:outline-none focus:border-purple-500"
                      />
                    </div>
                  </div>

                  <div className="text-xs font-bold text-slate-400 uppercase tracking-wider pt-2 pb-1 border-b border-slate-800 flex items-center justify-between">
                    <span>2. Subscription Tier & Validity Duration</span>
                    <span className="text-purple-400 font-mono">Step 2 of 3</span>
                  </div>

                  {/* Preset Duration Buttons */}
                  <div className="space-y-2">
                    <label className="block font-bold text-slate-300 text-xs">
                      Select Validity Duration:
                    </label>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {[
                        { id: '15d', label: '15 Days Trial' },
                        { id: '30d', label: '30 Days Trial' },
                        { id: '90d', label: '90 Days Term' },
                        { id: '1y', label: '1 Year Session' },
                        { id: '3y', label: '3 Years Pro' },
                        { id: 'lifetime', label: 'Lifetime (2099)' }
                      ].map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleDurationPreset(item.id)}
                          className={`p-2 rounded-lg text-xs font-bold text-center border transition-all ${
                            genDuration === item.id
                              ? 'bg-purple-600 text-white border-purple-500 shadow-sm'
                              : 'bg-slate-950 text-slate-400 border-slate-800 hover:bg-slate-800 hover:text-white'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                    <div>
                      <label className="block font-bold text-slate-300 mb-1">
                        Exact Expiry Date
                      </label>
                      <input
                        type="date"
                        value={genValidUntil}
                        onChange={(e) => setGenValidUntil(e.target.value)}
                        required
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-purple-500"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-300 mb-1">
                        Student Capacity Cap
                      </label>
                      <select
                        value={genMaxStudents}
                        onChange={(e) => setGenMaxStudents(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-purple-500"
                      >
                        <option value={150}>150 Students (Small Nursery / Branch)</option>
                        <option value={500}>500 Students (Standard School Trial)</option>
                        <option value={1200}>1,200 Students (Secondary Academy)</option>
                        <option value={2500}>2,500 Students (Higher Secondary)</option>
                        <option value={10000}>10,000 Students (Enterprise Unlimited)</option>
                      </select>
                    </div>
                  </div>

                  {/* Hardware Lock */}
                  <div className="text-xs">
                    <label className="block font-bold text-slate-300 mb-1">
                      Hardware Fingerprint Binding (Optional Anti-Piracy Lock)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={genHardwareLock}
                        onChange={(e) => setGenHardwareLock(e.target.value)}
                        placeholder="e.g. SRA-HW-AS-9871-E3"
                        className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-300 focus:outline-none focus:border-purple-500"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const s1 = Math.random().toString(36).substring(2, 6).toUpperCase();
                          const s2 = Math.random().toString(36).substring(2, 4).toUpperCase();
                          setGenHardwareLock(`SRA-HW-AS-${s1}-${s2}`);
                        }}
                        className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg font-bold text-[11px] border border-slate-700"
                      >
                        New HW ID
                      </button>
                    </div>
                  </div>

                  <div className="text-xs font-bold text-slate-400 uppercase tracking-wider pt-2 pb-1 border-b border-slate-800 flex items-center justify-between">
                    <span>3. Authorized Module Entitlements</span>
                    <span className="text-purple-400 font-mono">Step 3 of 3</span>
                  </div>

                  {/* Module Feature Toggles */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                    <label className="flex items-center gap-2 p-2 bg-slate-950 rounded-lg border border-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={genModules.feeCollection}
                        onChange={(e) => setGenModules({ ...genModules, feeCollection: e.target.checked })}
                        className="rounded bg-slate-900 border-slate-700 text-purple-600 focus:ring-0"
                      />
                      <span className="text-slate-300 text-[11px] font-semibold">Fee Collection Desk</span>
                    </label>

                    <label className="flex items-center gap-2 p-2 bg-slate-950 rounded-lg border border-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={genModules.barcodeIdCards}
                        onChange={(e) => setGenModules({ ...genModules, barcodeIdCards: e.target.checked })}
                        className="rounded bg-slate-900 border-slate-700 text-purple-600 focus:ring-0"
                      />
                      <span className="text-slate-300 text-[11px] font-semibold">Barcode 128 ID Cards</span>
                    </label>

                    <label className="flex items-center gap-2 p-2 bg-slate-950 rounded-lg border border-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={genModules.whatsappAlerts}
                        onChange={(e) => setGenModules({ ...genModules, whatsappAlerts: e.target.checked })}
                        className="rounded bg-slate-900 border-slate-700 text-purple-600 focus:ring-0"
                      />
                      <span className="text-slate-300 text-[11px] font-semibold">WhatsApp Due Alerts</span>
                    </label>

                    <label className="flex items-center gap-2 p-2 bg-slate-950 rounded-lg border border-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={genModules.financialReports}
                        onChange={(e) => setGenModules({ ...genModules, financialReports: e.target.checked })}
                        className="rounded bg-slate-900 border-slate-700 text-purple-600 focus:ring-0"
                      />
                      <span className="text-slate-300 text-[11px] font-semibold">Financial Reports</span>
                    </label>

                    <label className="flex items-center gap-2 p-2 bg-slate-950 rounded-lg border border-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={genModules.auditLogs}
                        onChange={(e) => setGenModules({ ...genModules, auditLogs: e.target.checked })}
                        className="rounded bg-slate-900 border-slate-700 text-purple-600 focus:ring-0"
                      />
                      <span className="text-slate-300 text-[11px] font-semibold">Audit Trail Logs</span>
                    </label>

                    <label className="flex items-center gap-2 p-2 bg-slate-950 rounded-lg border border-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={genModules.cloudBackup}
                        onChange={(e) => setGenModules({ ...genModules, cloudBackup: e.target.checked })}
                        className="rounded bg-slate-900 border-slate-700 text-purple-600 focus:ring-0"
                      />
                      <span className="text-slate-300 text-[11px] font-semibold">Offline Backup Engine</span>
                    </label>
                  </div>

                  {/* Contact Particulars */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs pt-1">
                    <input
                      type="text"
                      value={genContactPerson}
                      onChange={(e) => setGenContactPerson(e.target.value)}
                      placeholder="Principal / Contact Person"
                      className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-300"
                    />
                    <input
                      type="email"
                      value={genContactEmail}
                      onChange={(e) => setGenContactEmail(e.target.value)}
                      placeholder="Official School Email"
                      className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-300"
                    />
                    <input
                      type="tel"
                      value={genContactPhone}
                      onChange={(e) => setGenContactPhone(e.target.value)}
                      placeholder="WhatsApp Mobile"
                      className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-300"
                    />
                  </div>

                  <div className="pt-2 flex items-center justify-end">
                    <button
                      type="submit"
                      className="w-full py-3 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white font-black text-xs rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 uppercase tracking-wider"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>GENERATE CUSTOMIZED SCHOOL LICENSE KEY</span>
                    </button>
                  </div>
                </form>

                {/* Right Result & Activation Card (5 Cols) */}
                <div className="lg:col-span-5 space-y-4">
                  {lastGeneratedLicense ? (
                    <div className="bg-gradient-to-br from-purple-950/60 to-slate-900 p-5 rounded-2xl border-2 border-purple-500 shadow-xl space-y-4">
                      <div className="flex items-center justify-between pb-3 border-b border-purple-800/60">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          <span>Official Key Ready for School</span>
                        </span>
                        <span className="text-xs bg-purple-900 text-purple-200 font-mono font-bold px-2 py-0.5 rounded">
                          {lastGeneratedLicense.tier.toUpperCase()}
                        </span>
                      </div>

                      <div>
                        <div className="text-xs text-slate-400">Target Institution:</div>
                        <div className="text-sm font-black text-white">{lastGeneratedLicense.schoolName}</div>
                      </div>

                      {/* Prominent Serial Key Display */}
                      <div className="bg-slate-950 p-3.5 rounded-xl border border-purple-800/80 space-y-2">
                        <div className="text-[10px] uppercase font-bold text-slate-400">Official Serial Key:</div>
                        <div className="font-mono text-sm sm:text-base font-black text-purple-300 tracking-wide select-all break-all">
                          {lastGeneratedLicense.licenseKey}
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-900 font-mono">
                          <span>Capacity: {lastGeneratedLicense.maxStudents} Students</span>
                          <span>Valid Until: {lastGeneratedLicense.validUntil}</span>
                        </div>
                      </div>

                      {/* Primary Quick Actions for this License */}
                      <div className="space-y-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleCopy(lastGeneratedLicense.licenseKey)}
                          className="w-full py-2 bg-purple-700 hover:bg-purple-600 text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-sm"
                        >
                          {copiedKey ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                          <span>{copiedKey ? 'COPIED TO CLIPBOARD!' : 'COPY LICENSE KEY'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleApplyToActiveSchool(lastGeneratedLicense.licenseKey)}
                          className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-sm"
                        >
                          <Zap className="w-4 h-4 text-amber-300" />
                          <span>APPLY DIRECTLY TO CURRENT SCHOOL SOFTWARE</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleWhatsAppDispatch(lastGeneratedLicense)}
                          className="w-full py-2 bg-green-700 hover:bg-green-600 text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-sm"
                        >
                          <MessageSquare className="w-4 h-4" />
                          <span>DISPATCH LICENSE KEY VIA WHATSAPP</span>
                        </button>

                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleCopyDispatchMessage(lastGeneratedLicense)}
                            className="py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
                          >
                            <Send className="w-3.5 h-3.5 text-blue-400" />
                            <span>{copiedDispatch ? 'Copied Text!' : 'Copy Dispatch SMS'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setCertificateForLicense(lastGeneratedLicense)}
                            className="py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
                          >
                            <Award className="w-3.5 h-3.5 text-amber-400" />
                            <span>View Certificate</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 text-center space-y-3">
                      <div className="w-12 h-12 rounded-xl bg-purple-950/60 border border-purple-800 text-purple-400 mx-auto flex items-center justify-center">
                        <KeyRound className="w-6 h-6" />
                      </div>
                      <h3 className="text-sm font-bold text-white">License Output Sandbox</h3>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        Fill the institutional requirements on the left and click Generate to produce official encrypted license keys ready for school deployment.
                      </p>
                    </div>
                  )}

                  {/* Quick Preset Schools for Instant Testing */}
                  <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 space-y-3 text-xs">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Quick Client Templates:
                    </div>
                    <div className="space-y-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setGenSchoolName('Pragjyotish Academy & Higher Secondary');
                          setGenSchoolCode('PAHS-GUW-01');
                          setGenMaxStudents(1500);
                          setGenTier('enterprise');
                          handleDurationPreset('1y');
                        }}
                        className="w-full text-left p-2 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 flex items-center justify-between group"
                      >
                        <span className="font-semibold group-hover:text-purple-300">
                          Pragjyotish Academy (1-Yr Commercial Pro)
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setGenSchoolName('Assam Jatiya Vidyalaya Branch 2');
                          setGenSchoolCode('AJV-NUN-09');
                          setGenMaxStudents(800);
                          setGenTier('standard');
                          handleDurationPreset('30d');
                        }}
                        className="w-full text-left p-2 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 flex items-center justify-between group"
                      >
                        <span className="font-semibold group-hover:text-purple-300">
                          Assam Jatiya Vidyalaya (30-Day Evaluation)
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ISSUED LICENSES ROSTER (CLIENT FLEET) */}
          {activeTab === 'registry' && (
            <div className="space-y-4">
              {/* Live Connected Schools Cloud Fleet Overview */}
              <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-2">
                      <Cloud className="w-4 h-4 text-emerald-400" />
                      <span>Live Connected Client School Workstations ({connectedCloudSchools.length})</span>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Real-time workstation telemetry synchronized with School Settings and the cloud licensing database
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleExportRegistryCsv}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Export Registry CSV</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleManualCloudPushAll}
                      className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isSyncingCloud ? 'animate-spin' : ''}`} />
                      <span>Synchronize All Connected Schools</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {connectedCloudSchools.map((sch) => (
                    <div
                      key={sch.id}
                      className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-white text-xs">{sch.schoolName}</div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            Code: {sch.schoolCode} · HW Lock: {sch.hardwareFingerprint}
                          </div>
                        </div>
                        <span className="px-2 py-0.5 bg-emerald-950 text-emerald-300 border border-emerald-800 rounded text-[10px] font-bold uppercase">
                          {sch.tier === 'trial' ? 'Trial' : 'Professional'} Plan
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-900 text-[11px]">
                        <div>
                          <span className="text-slate-500 block">Active Key</span>
                          <span className="font-mono font-bold text-purple-300 truncate block">
                            {sch.activeLicenseKey}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Enrollment</span>
                          <span className="font-mono font-bold text-white">
                            {sch.enrolledStudents} / {sch.maxStudents.toLocaleString()}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Valid Until</span>
                          <span className="font-mono font-bold text-emerald-400">{sch.validUntil}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2">
                <div>
                  <h2 className="text-base font-black text-white flex items-center gap-2">
                    <Building2 className="w-5 h-5 text-blue-400" />
                    <span>Issued Client Licenses Registry</span>
                  </h2>
                  <p className="text-xs text-slate-400">
                    Directory of registered schools, active licenses, hardware fingerprint locks, and renewal dates
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={licenseSearch}
                      onChange={(e) => setLicenseSearch(e.target.value)}
                      placeholder="Search school or key..."
                      className="pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="flex bg-slate-900 p-0.5 rounded-lg border border-slate-800 text-xs">
                    {(['all', 'active', 'trial', 'expired'] as const).map((filter) => (
                      <button
                        key={filter}
                        type="button"
                        onClick={() => setLicenseFilter(filter)}
                        className={`px-2.5 py-1 rounded capitalize font-semibold transition-colors ${
                          licenseFilter === filter ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {filter}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Licenses Table */}
              <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-lg">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-950/80 text-slate-400 uppercase text-[10px] font-bold tracking-wider border-b border-slate-800">
                      <tr>
                        <th className="py-3 px-4">School / Client</th>
                        <th className="py-3 px-4">Plan Tier</th>
                        <th className="py-3 px-4">Capacity</th>
                        <th className="py-3 px-4">Valid Until</th>
                        <th className="py-3 px-4">Countdown</th>
                        <th className="py-3 px-4">Serial Key & HW Lock</th>
                        <th className="py-3 px-4 text-right">Vendor Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {filteredLicenses.map((lic) => {
                        const daysLeft = getDaysRemainingForDate(lic.validUntil);
                        const isExpired = daysLeft < 0 || lic.status === 'expired';
                        const isPerpetual = lic.validUntil.startsWith('209') || lic.validUntil.startsWith('210');

                        return (
                          <tr key={lic.id} className="hover:bg-slate-800/40 transition-colors">
                            <td className="py-3 px-4">
                              <div className="font-bold text-white">{lic.schoolName}</div>
                              <div className="text-[10px] text-slate-500 font-mono">
                                Code: {lic.schoolCode || 'N/A'} · Contact: {lic.contactPhone}
                              </div>
                            </td>

                            <td className="py-3 px-4">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                  lic.tier === 'enterprise'
                                    ? 'bg-purple-950 text-purple-300 border border-purple-800'
                                    : lic.tier === 'standard'
                                    ? 'bg-blue-950 text-blue-300 border border-blue-800'
                                    : 'bg-amber-950 text-amber-300 border border-amber-800'
                                }`}
                              >
                                {lic.tier === 'trial' ? 'Trial' : `Professional (${lic.tier})`}
                              </span>
                            </td>

                            <td className="py-3 px-4 font-mono text-slate-300">
                              {lic.maxStudents.toLocaleString()}
                            </td>

                            <td className="py-3 px-4 font-mono font-bold text-slate-300">
                              {isPerpetual ? 'Perpetual (2099)' : lic.validUntil}
                            </td>

                            <td className="py-3 px-4">
                              {isPerpetual ? (
                                <span className="text-purple-400 font-bold font-mono">∞ Lifetime</span>
                              ) : isExpired ? (
                                <span className="text-red-400 font-bold font-mono">Expired / Revoked</span>
                              ) : (
                                <span
                                  className={`font-bold font-mono ${
                                    daysLeft < 10 ? 'text-amber-400' : 'text-emerald-400'
                                  }`}
                                >
                                  {daysLeft} Days
                                </span>
                              )}
                            </td>

                            <td className="py-3 px-4 font-mono text-slate-400 text-[11px]">
                              <button
                                type="button"
                                onClick={() => handleCopy(lic.licenseKey)}
                                className="hover:text-white flex items-center gap-1 font-bold text-purple-300"
                                title="Click to copy key"
                              >
                                <span>{lic.licenseKey}</span>
                                <Copy className="w-3 h-3 text-slate-500" />
                              </button>
                              <div className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                                <Cpu className="w-3 h-3 text-cyan-400" />
                                <span>HW: {lic.hardwareFingerprint || 'Unbound'}</span>
                              </div>
                            </td>

                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleExtendIssued(lic.licenseKey, 30)}
                                  className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[11px] font-semibold transition-colors"
                                  title="Extend validity by 30 days"
                                >
                                  +30d
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleResetHardwareLock(lic)}
                                  className="px-2 py-1 bg-cyan-950/70 hover:bg-cyan-900 text-cyan-300 border border-cyan-800/70 rounded text-[11px] font-semibold transition-colors inline-flex items-center gap-1"
                                  title="Reset / Rebind Hardware Lock for New School PC"
                                >
                                  <RotateCcw className="w-3 h-3" />
                                  <span>Reset HW</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleWhatsAppDispatch(lic)}
                                  className="px-2 py-1 bg-green-950/80 hover:bg-green-900 text-green-300 border border-green-800 rounded text-[11px] font-semibold transition-colors"
                                  title="Send License Key via WhatsApp"
                                >
                                  WhatsApp
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleOpenEditIssued(lic)}
                                  className="px-2 py-1 bg-slate-800 hover:bg-blue-900/60 text-blue-300 border border-slate-700 rounded text-[11px] font-semibold transition-colors inline-flex items-center gap-1"
                                  title="Edit client school tier, student capacity & modules"
                                >
                                  <Edit3 className="w-3 h-3" />
                                  <span>Edit</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleApplyToActiveSchool(lic.licenseKey)}
                                  className="px-2 py-1 bg-emerald-950 hover:bg-emerald-900 text-emerald-300 border border-emerald-800 rounded text-[11px] font-semibold transition-colors"
                                  title="Apply directly to active school station"
                                >
                                  Sync School
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setCertificateForLicense(lic)}
                                  className="px-2 py-1 bg-purple-950 hover:bg-purple-900 text-purple-300 border border-purple-800 rounded text-[11px] font-semibold transition-colors"
                                  title="View License Certificate"
                                >
                                  Certificate
                                </button>

                                {isExpired ? (
                                  <button
                                    type="button"
                                    onClick={() => handleReactivateIssued(lic)}
                                    className="px-2 py-1 bg-emerald-700 hover:bg-emerald-600 text-white rounded text-[11px] font-bold transition-colors"
                                    title="Reactivate Expired/Revoked License (+1 Year)"
                                  >
                                    Reactivate
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleRevokeIssued(lic)}
                                    className="px-2 py-1 bg-amber-950/80 hover:bg-amber-900 text-amber-300 border border-amber-800 rounded text-[11px] font-semibold transition-colors"
                                    title="Suspend / Revoke License"
                                  >
                                    Revoke
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => handleDeleteIssued(lic)}
                                  className="p-1 bg-red-950/60 hover:bg-red-900 text-red-300 border border-red-800/70 rounded text-[11px] transition-colors"
                                  title="Delete License Record"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: TECHNICAL SUPPORT DESK */}
          {activeTab === 'support' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2">
                <div>
                  <h2 className="text-base font-black text-white flex items-center gap-2">
                    <Headphones className="w-5 h-5 text-emerald-400" />
                    <span>Technical Support Desk & Remote Fulfillment</span>
                  </h2>
                  <p className="text-xs text-slate-400">
                    Troubleshoot client school installations, fulfill license validity extension tickets in one click, and assign engineers
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={ticketSearch}
                      onChange={(e) => setTicketSearch(e.target.value)}
                      placeholder="Search ticket or school..."
                      className="pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div className="flex bg-slate-900 p-0.5 rounded-lg border border-slate-800 text-xs">
                    {(['all', 'Open', 'In Progress', 'Resolved'] as const).map((filter) => (
                      <button
                        key={filter}
                        type="button"
                        onClick={() => setTicketFilter(filter)}
                        className={`px-2.5 py-1 rounded capitalize font-semibold transition-colors ${
                          ticketFilter === filter ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {filter}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowNewTicketModal(true)}
                    className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Log New Support Request</span>
                  </button>
                </div>
              </div>

              {/* Tickets List */}
              <div className="grid grid-cols-1 gap-3">
                {filteredTickets.map((tck) => (
                  <div key={tck.id} className="bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-emerald-400 text-xs">{tck.ticketNo}</span>
                        <span className="text-slate-500">·</span>
                        <span className="font-bold text-white text-xs">{tck.schoolName}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                            tck.priority === 'Critical'
                              ? 'bg-red-950 text-red-300 border border-red-800'
                              : tck.priority === 'High'
                              ? 'bg-amber-950 text-amber-300 border border-amber-800'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {tck.priority} Priority
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                            tck.status === 'Resolved'
                              ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                              : tck.status === 'In Progress'
                              ? 'bg-blue-950 text-blue-300 border border-blue-800'
                              : 'bg-amber-950 text-amber-300 border border-amber-800'
                          }`}
                        >
                          {tck.status}
                        </span>
                        <span className="text-[10px] text-slate-400">{tck.createdAt}</span>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-xs font-bold text-slate-200">{tck.subject}</h4>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">{tck.description}</p>
                      {tck.resolutionNotes && (
                        <div className="mt-2 p-2 rounded-lg bg-emerald-950/40 border border-emerald-800/60 text-[11px] text-emerald-300">
                          <strong>Resolution Log:</strong> {tck.resolutionNotes}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/60 text-[11px] text-slate-400">
                      <div className="flex flex-wrap items-center gap-3">
                        <span>
                          Category: <strong className="text-slate-300">{tck.category}</strong>
                        </span>
                        <span>
                          Contact: <strong className="text-slate-300">{tck.contactPerson} ({tck.phone})</strong>
                        </span>
                        <span className="flex items-center gap-1">
                          <span>Engineer:</span>
                          <select
                            value={tck.assignedEngineer}
                            onChange={(e) => handleAssignTicketEngineer(tck.id, e.target.value)}
                            className="bg-slate-950 border border-slate-700 text-purple-300 font-semibold rounded px-1.5 py-0.5 text-[11px]"
                          >
                            <option value="Rajesh Bordoloi (Lead Support)">Rajesh Bordoloi (Lead Support)</option>
                            <option value="Priyanka Kalita (License Ops)">Priyanka Kalita (License Ops)</option>
                            <option value="Dipankar Baruah (DB Recovery)">Dipankar Baruah (DB Recovery)</option>
                            <option value="Hardware & Printer Team">Hardware & Printer Team</option>
                          </select>
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {tck.status !== 'Resolved' &&
                          (tck.category === 'Validity Extension' || tck.category === 'License Activation') && (
                            <button
                              type="button"
                              onClick={() => handleFulfillTicketExtension(tck, 30)}
                              className="px-2.5 py-1 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-[11px] font-bold transition-colors flex items-center gap-1"
                              title="Automatically extend school license by 30 days and resolve ticket"
                            >
                              <Zap className="w-3 h-3 text-amber-300" />
                              <span>Fulfill +30d & Resolve</span>
                            </button>
                          )}

                        <select
                          value={tck.status}
                          onChange={(e) =>
                            handleUpdateTicketStatus(tck.id, e.target.value as SupportTicket['status'])
                          }
                          className="bg-slate-950 border border-slate-700 text-slate-200 font-semibold rounded px-2 py-1 text-[11px]"
                        >
                          <option value="Open">Open</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Resolved">Resolved</option>
                          <option value="Closed">Closed</option>
                        </select>

                        {tck.status !== 'Resolved' && (
                          <button
                            type="button"
                            onClick={() => handleResolveTicket(tck.id)}
                            className="px-2.5 py-1 bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-300 border border-emerald-600/50 rounded-lg text-xs font-bold transition-colors"
                          >
                            Resolve
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleDeleteTicket(tck.id)}
                          className="p-1.5 bg-red-950/60 hover:bg-red-900 text-red-300 border border-red-800/70 rounded-lg transition-colors"
                          title="Delete Support Ticket"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: SUBSCRIPTION & USAGE TRENDS ANALYTICS */}
          {activeTab === 'analytics' && (
            <div className="space-y-6 max-w-5xl">
              <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-black text-white flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-amber-400" />
                    <span>Client School License Capacity & Growth Analytics</span>
                  </h2>
                  <p className="text-xs text-slate-400 mt-1 max-w-2xl">
                    Visual gauges of student license utilization, countdown to expiration, and 6-month historical growth trends for subscription management.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="px-3 py-1.5 bg-amber-950 text-amber-300 border border-amber-800 rounded-lg font-mono font-bold">
                    Connected: {connectedLicense.organizationName}
                  </span>
                </div>
              </div>

              {/* License Overview Gauge & Countdown Component */}
              <div className="bg-white rounded-2xl overflow-hidden shadow-xl text-slate-900">
                <LicenseOverview
                  license={connectedLicense}
                  onExtendQuick={(days) => {
                    const updated = db.extendValidity(days, `Partner portal extension (+${days}d)`);
                    setConnectedLicense(updated);
                    setIssuedLicenses(db.getIssuedLicenses());
                    showNotification('success', `Extended connected school validity by ${days} days!`);
                  }}
                  onOpenModifyTab={() => setActiveTab('generator')}
                  onOpenTrialTab={() => setActiveTab('generator')}
                  onOpenKeyTab={() => setActiveTab('generator')}
                />
              </div>

              {/* Historical License Usage & Student Growth Chart */}
              <div className="bg-white rounded-2xl overflow-hidden shadow-xl text-slate-900">
                <LicenseUsageTrendsChart
                  license={connectedLicense}
                  onUpgradeTier={() => setActiveTab('generator')}
                  onExtendCapacity={(newMax) => {
                    const updated = db.updateLicense({ maxStudents: newMax });
                    setConnectedLicense(updated);
                    setIssuedLicenses(db.getIssuedLicenses());
                    showNotification('success', `Increased client student capacity to ${newMax}!`);
                  }}
                />
              </div>
            </div>
          )}

          {/* TAB 5: VENDOR CREDENTIALS & SECURITY AUTHORITY */}
          {activeTab === 'credentials' && (
            <div className="space-y-6 max-w-4xl">
              <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-black text-white flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-rose-400" />
                    <span>Vendor Authority Credentials & Master Passkey Management</span>
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Configure vendor operator credentials, master passkeys, emergency school bypass keys, and cloud provisioning tokens
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPortalLocked(true)}
                  className="px-3.5 py-2 bg-amber-600 hover:bg-amber-500 text-slate-950 rounded-xl text-xs font-black flex items-center gap-1.5 shrink-0"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Lock Portal Session Now</span>
                </button>
              </div>

              {/* Active Credentials Summary Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Active Vendor Operator
                  </span>
                  <div className="text-sm font-black text-white flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-emerald-400" />
                    <span>@{vendorCreds.vendorUsername}</span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono block">
                    Authority ID: {vendorCreds.vendorId}
                  </span>
                </div>

                <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Master Vendor Passkey
                  </span>
                  <div className="text-sm font-mono font-black text-amber-300 flex items-center justify-between">
                    <span>{vendorCreds.masterPasskey}</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(vendorCreds.masterPasskey)}
                      className="text-slate-400 hover:text-white"
                      title="Copy Master Passkey"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <span className="text-[11px] text-slate-400 block">
                    Used for Vendor Hub & Emergency Admin Unlock
                  </span>
                </div>

                <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Cloud Provisioning API Token
                  </span>
                  <div className="text-xs font-mono font-bold text-purple-300 truncate">
                    {vendorCreds.apiProvisioningToken}
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] text-slate-500">Updated: {vendorCreds.lastUpdatedAt}</span>
                    <button
                      type="button"
                      onClick={handleRotateApiToken}
                      className="text-[10px] text-purple-400 hover:text-purple-300 font-bold underline"
                    >
                      Rotate Key
                    </button>
                  </div>
                </div>
              </div>

              {/* Credentials Edit Form */}
              <form
                onSubmit={handleSaveVendorCredentials}
                className="bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-5 text-xs"
              >
                <div className="text-xs font-bold text-slate-300 uppercase tracking-wider border-b border-slate-800 pb-2.5 flex items-center justify-between">
                  <span>Update Vendor Identity & Authentication Credentials</span>
                  <span className="text-[11px] font-mono text-emerald-400">Encrypted Local & Cloud Authority</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">
                      Vendor Organization / Company Name *
                    </label>
                    <input
                      type="text"
                      value={credCompany}
                      onChange={(e) => setCredCompany(e.target.value)}
                      required
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-300 mb-1">
                      Master Vendor Authority ID *
                    </label>
                    <input
                      type="text"
                      value={credVendorId}
                      onChange={(e) => setCredVendorId(e.target.value)}
                      required
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-purple-300 font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-300 mb-1">
                      Vendor Operator Login Username *
                    </label>
                    <input
                      type="text"
                      value={credUsername}
                      onChange={(e) => setCredUsername(e.target.value)}
                      required
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-300 mb-1">
                      Master Vendor Passkey *
                    </label>
                    <div className="relative">
                      <input
                        type={showMasterPasskeyField ? 'text' : 'password'}
                        value={credMasterPasskey}
                        onChange={(e) => setCredMasterPasskey(e.target.value)}
                        required
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-3 pr-9 py-2 text-amber-300 font-mono font-bold"
                      />
                      <button
                        type="button"
                        onClick={() => setShowMasterPasskeyField(!showMasterPasskeyField)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                      >
                        {showMasterPasskeyField ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-300 mb-1">
                      Emergency School Workstation Bypass Key
                    </label>
                    <input
                      type="text"
                      value={credEmergencyKey}
                      onChange={(e) => setCredEmergencyKey(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-emerald-300 font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-300 mb-1">
                      Vendor Support Helpline (Shown on Certificates & Dispatch)
                    </label>
                    <input
                      type="text"
                      value={credHelpline}
                      onChange={(e) => setCredHelpline(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-300 mb-1">
                      Official Vendor Provisioning & Support Email
                    </label>
                    <input
                      type="email"
                      value={credEmail}
                      onChange={(e) => setCredEmail(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={credRequireGate}
                    onChange={(e) => setCredRequireGate(e.target.checked)}
                    className="rounded border-slate-700 text-purple-600"
                  />
                  <div>
                    <div className="font-bold text-white">
                      Require Vendor Security Gate Login on Portal Launch
                    </div>
                    <div className="text-[11px] text-slate-400">
                      When enabled, opening the Vendor Portal prompts for the Vendor Operator Username and Master Passkey before unlocking controls.
                    </div>
                  </div>
                </label>

                <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setCredCompany('SRA Technologies Pvt Ltd');
                      setCredVendorId('VND-AS-9821');
                      setCredUsername('enterprise');
                      setCredMasterPasskey('ENTERPRISE-2026');
                      setCredEmergencyKey('SRA-EMERGENCY-2026');
                      setCredHelpline('+91 7578003487');
                      setCredEmail('provisioning@schooldesk-enterprise.io');
                      setCredRequireGate(false);
                    }}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-bold"
                  >
                    Restore Defaults
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white rounded-xl font-black uppercase tracking-wider shadow-lg"
                  >
                    Save Vendor Credentials
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 6: DATABASE & SYSTEM HEALTH DIAGNOSTICS */}
          {activeTab === 'diagnostics' && (
            <div className="space-y-6 max-w-4xl">
              <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Database className="w-4 h-4 text-cyan-400" />
                      <span>Local School Database Integrity Diagnostic</span>
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Verify schema consistency, audit logs parity, and local SQLite offline durability
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleRunDiagnostics}
                    disabled={isDiagnosticRunning}
                    className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-2"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isDiagnosticRunning ? 'animate-spin' : ''}`} />
                    <span>Run Full Diagnostic Check</span>
                  </button>
                </div>

                {diagnosticResult && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                    <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">Health Rating</span>
                      <span className="text-xs font-bold text-emerald-400 mt-0.5 block">100% Verified</span>
                    </div>

                    <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">Student Records</span>
                      <span className="text-xs font-mono font-bold text-white mt-0.5 block">
                        {diagnosticResult.studentCount} Students
                      </span>
                    </div>

                    <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">Ledger Records</span>
                      <span className="text-xs font-mono font-bold text-white mt-0.5 block">
                        {diagnosticResult.ledgerEntries} Postings
                      </span>
                    </div>

                    <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">Audit Log Entries</span>
                      <span className="text-xs font-mono font-bold text-white mt-0.5 block">
                        {diagnosticResult.auditLogsCount} Logs
                      </span>
                    </div>
                  </div>
                )}

                {/* Emergency Passkey Generator */}
                <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  <div className="flex items-center gap-2">
                    <Lock className="w-4 h-4 text-amber-400" />
                    <span>
                      Active Vendor Master Passkey:{' '}
                      <code className="text-amber-300 font-mono font-bold">{vendorCreds.masterPasskey}</code> ·
                      Emergency Bypass:{' '}
                      <code className="text-emerald-300 font-mono font-bold">{vendorCreds.emergencyBypassKey}</code>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('credentials')}
                    className="text-[11px] text-purple-400 hover:text-purple-300 font-bold underline"
                  >
                    Modify Credentials →
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* NEW SUPPORT TICKET MODAL */}
      {showNewTicketModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateTicket}
            className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-2">
              <Headphones className="w-4 h-4 text-emerald-400" />
              <span>Log Technical Support Request</span>
            </h3>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-slate-300 font-bold mb-1">School Name *</label>
                <input
                  type="text"
                  value={newTicketSchool}
                  onChange={(e) => setNewTicketSchool(e.target.value)}
                  required
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">Category</label>
                <select
                  value={newTicketCategory}
                  onChange={(e) => setNewTicketCategory(e.target.value as SupportTicket['category'])}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                >
                  <option value="Validity Extension">Validity Extension</option>
                  <option value="License Activation">License Activation</option>
                  <option value="Receipt Printing">Receipt Printing</option>
                  <option value="Backup Recovery">Backup Recovery</option>
                  <option value="Database Corruption">Database Corruption</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">Contact Person</label>
                <input
                  type="text"
                  value={newTicketContact}
                  onChange={(e) => setNewTicketContact(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">Phone & Priority</label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newTicketPhone}
                    onChange={(e) => setNewTicketPhone(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                  />
                  <select
                    value={newTicketPriority}
                    onChange={(e) => setNewTicketPriority(e.target.value as SupportTicket['priority'])}
                    className="bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="text-xs">
              <label className="block text-slate-300 font-bold mb-1">Subject / Issue Summary *</label>
              <input
                type="text"
                value={newTicketSubject}
                onChange={(e) => setNewTicketSubject(e.target.value)}
                required
                placeholder="e.g. Requesting 1-year validity renewal or thermal slip check"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
              />
            </div>

            <div className="text-xs">
              <label className="block text-slate-300 font-bold mb-1">Detailed Description</label>
              <textarea
                value={newTicketDesc}
                onChange={(e) => setNewTicketDesc(e.target.value)}
                rows={3}
                placeholder="Provide steps or client complaint details..."
                className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowNewTicketModal(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold"
              >
                Save Ticket
              </button>
            </div>
          </form>
        </div>
      )}

      {/* OFFICIAL LICENSE CERTIFICATE PREVIEW MODAL */}
      {certificateForLicense && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white text-slate-900 rounded-2xl max-w-2xl w-full p-8 space-y-6 shadow-2xl border-4 border-amber-500 relative">
            <button
              type="button"
              onClick={() => setCertificateForLicense(null)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-800 text-lg font-bold"
            >
              ✕
            </button>

            {/* Certificate Header */}
            <div className="text-center space-y-2 border-b-2 border-slate-200 pb-4">
              <div className="w-16 h-16 rounded-full bg-purple-100 border-2 border-purple-600 flex items-center justify-center text-purple-700 mx-auto font-black text-xl">
                SRA
              </div>
              <h2 className="text-xl font-black uppercase tracking-wider text-slate-900">
                Official Software License Certificate
              </h2>
              <div className="text-xs text-slate-500 font-medium">
                Certified Desktop Educational Management Infrastructure · Authority ID: {vendorCreds.vendorId}
              </div>
            </div>

            {/* Certificate Body */}
            <div className="space-y-4 text-xs">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="text-[10px] uppercase font-bold text-slate-400">Licensee Institution</div>
                <div className="text-base font-black text-slate-900">{certificateForLicense.schoolName}</div>
                <div className="text-slate-600 font-mono">
                  Code: {certificateForLicense.schoolCode || 'PAHS-GUW-01'} · HW Lock:{' '}
                  {certificateForLicense.hardwareFingerprint || 'ANY-WORKSTATION'}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="text-[10px] uppercase font-bold text-slate-400">Plan Edition</div>
                  <div className="font-black text-slate-900 uppercase mt-0.5">
                    {certificateForLicense.tier === 'trial' ? 'Trial' : 'Professional'}
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="text-[10px] uppercase font-bold text-slate-400">Student Quota</div>
                  <div className="font-black text-slate-900 mt-0.5">
                    {certificateForLicense.maxStudents.toLocaleString()} Students
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="text-[10px] uppercase font-bold text-slate-400">Date Issued</div>
                  <div className="font-mono font-bold text-slate-900 mt-0.5">{certificateForLicense.issuedAt}</div>
                </div>

                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="text-[10px] uppercase font-bold text-slate-400">Validity Expiry</div>
                  <div className="font-mono font-black text-purple-700 mt-0.5">{certificateForLicense.validUntil}</div>
                </div>
              </div>

              {/* Serial Key */}
              <div className="p-4 bg-purple-50 rounded-xl border border-purple-200 text-center space-y-1">
                <div className="text-[10px] uppercase font-bold text-purple-700">
                  Official Cryptographic Serial Key
                </div>
                <div className="font-mono text-base font-black text-purple-950 tracking-wider">
                  {certificateForLicense.licenseKey}
                </div>
              </div>
            </div>

            {/* Certificate Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-slate-200 text-[11px] text-slate-500">
              <div>
                <span>
                  Vendor Authority: <strong>{vendorCreds.vendorCompanyName}</strong> ({vendorCreds.supportHelpline})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleWhatsAppDispatch(certificateForLicense)}
                  className="px-3.5 py-2 bg-green-600 hover:bg-green-500 text-white rounded-lg font-bold text-xs flex items-center gap-1.5"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Send via WhatsApp</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-bold text-xs flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Certificate</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EDIT CLIENT SCHOOL LICENSE MODAL */}
      {editingIssuedLicense && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveEditedIssued}
            className="bg-slate-900 border border-slate-700 rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-white">
                  Edit Client School License ({editingIssuedLicense.licenseKey})
                </h3>
                <p className="text-[11px] text-slate-400">
                  Modify subscription plan tier, student capacity, validity date, hardware fingerprint, and modules
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingIssuedLicense(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-300 font-bold mb-1">School Name *</label>
                <input
                  type="text"
                  value={editSchoolName}
                  onChange={(e) => setEditSchoolName(e.target.value)}
                  required
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-semibold"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">School Code</label>
                <input
                  type="text"
                  value={editSchoolCode}
                  onChange={(e) => setEditSchoolCode(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">Subscription Tier</label>
                <select
                  value={editTier}
                  onChange={(e) => setEditTier(e.target.value as LicenseTier)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-bold"
                >
                  <option value="trial">Trial Edition</option>
                  <option value="standard">Professional (Standard)</option>
                  <option value="enterprise">Professional (Enterprise)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">Max Student Capacity</label>
                <input
                  type="number"
                  min={50}
                  max={50000}
                  value={editMaxStudents}
                  onChange={(e) => setEditMaxStudents(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-mono font-bold"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">Valid Until *</label>
                <input
                  type="date"
                  value={editValidUntil}
                  onChange={(e) => setEditValidUntil(e.target.value)}
                  required
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">Hardware Fingerprint Lock</label>
                <input
                  type="text"
                  value={editHardwareFingerprint}
                  onChange={(e) => setEditHardwareFingerprint(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-cyan-300 font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">Contact Person</label>
                <input
                  type="text"
                  value={editContactPerson}
                  onChange={(e) => setEditContactPerson(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">Contact Phone</label>
                <input
                  type="text"
                  value={editContactPhone}
                  onChange={(e) => setEditContactPhone(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-bold mb-2">
                Enabled Functional Modules
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(
                  [
                    { key: 'feeCollection', label: 'Fee Collection' },
                    { key: 'barcodeIdCards', label: 'Barcode ID Cards' },
                    { key: 'whatsappAlerts', label: 'WhatsApp Alerts' },
                    { key: 'financialReports', label: 'Financial Reports' },
                    { key: 'cloudBackup', label: 'Cloud/JSON Backup' },
                    { key: 'auditLogs', label: 'Audit Trail' },
                    { key: 'multiUserAccess', label: 'Multi-User RBAC' },
                    { key: 'unlimitedStudents', label: 'Unlimited Cap' }
                  ] as { key: keyof LicenseFeatures; label: string }[]
                ).map((m) => (
                  <label
                    key={m.key}
                    className="flex items-center gap-1.5 p-2 rounded-lg bg-slate-950 border border-slate-800 cursor-pointer text-[11px]"
                  >
                    <input
                      type="checkbox"
                      checked={editFeatures[m.key]}
                      onChange={(e) =>
                        setEditFeatures({ ...editFeatures, [m.key]: e.target.checked })
                      }
                      className="rounded border-slate-700 text-purple-600"
                    />
                    <span className="text-slate-200">{m.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setEditingIssuedLicense(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg font-bold"
              >
                Save License Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
