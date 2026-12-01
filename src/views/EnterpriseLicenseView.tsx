import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  KeyRound,
  Calendar,
  Clock,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  RefreshCw,
  Building2,
  Lock,
  Layers,
  FileCheck,
  Award,
  Users,
  HardDrive,
  ArrowUpRight,
  Sliders,
  Database,
  Download,
  Cpu
} from 'lucide-react';
import { db } from '../services/db';
import { EnterpriseLicense, LicenseTier, LicenseFeatures } from '../types';
import { LicenseOverview } from '../components/LicenseOverview';
import { LicenseUsageTrendsChart } from '../components/LicenseUsageTrendsChart';

interface EnterpriseLicenseViewProps {
  onOpenVendorPortal?: () => void;
  onNavigate?: (view: string) => void;
}

export const EnterpriseLicenseView: React.FC<EnterpriseLicenseViewProps> = ({
  onOpenVendorPortal,
  onNavigate
}) => {
  const [license, setLicense] = useState<EnterpriseLicense>(db.getLicense());
  const [activeTab, setActiveTab] = useState<
    'plans' | 'modules' | 'validity' | 'trial' | 'key' | 'maintenance'
  >('plans');

  // Validity modification states
  const [customDate, setCustomDate] = useState<string>(license.validUntil || '2026-12-31');
  const [modificationReason, setModificationReason] = useState<string>(
    'Enterprise Administrator plan extension'
  );

  // Trial configuration states
  const [trialDaysInput, setTrialDaysInput] = useState<number>(30);
  const [trialOrgName, setTrialOrgName] = useState<string>(license.organizationName);

  // Key activation states
  const [licenseKeyInput, setLicenseKeyInput] = useState<string>('');
  const [keyOrgName, setKeyOrgName] = useState<string>(license.organizationName);

  // Custom hardware lock & capacity states
  const [customCapacityInput, setCustomCapacityInput] = useState<number>(license.maxStudents);
  const [customHwInput, setCustomHwInput] = useState<string>(license.hardwareFingerprint);
  const [licensedEmailInput, setLicensedEmailInput] = useState<string>(license.licensedToEmail);

  // Feedback notices
  const [feedbackNotice, setFeedbackNotice] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState<boolean>(false);

  useEffect(() => {
    const refresh = () => {
      const fresh = db.getLicense();
      setLicense(fresh);
      setCustomDate(fresh.validUntil);
      setCustomCapacityInput(fresh.maxStudents);
      setCustomHwInput(fresh.hardwareFingerprint);
      setLicensedEmailInput(fresh.licensedToEmail);
    };
    window.addEventListener('schooldesk:user-changed', refresh);
    return () => window.removeEventListener('schooldesk:user-changed', refresh);
  }, []);

  const daysRemaining = db.getDaysRemaining();
  const isPerpetual =
    license.validUntil.startsWith('209') || license.validUntil.startsWith('210');
  const isExpired = daysRemaining < 0;
  const allStudents = db.getAllStudents();
  const allTransactions = db.getAllTransactions();

  const showNotification = (type: 'success' | 'error', message: string) => {
    setFeedbackNotice({ type, message });
    setTimeout(() => {
      setFeedbackNotice(null);
    }, 4500);
  };

  const handleExtendCapacity = (newMax: number) => {
    const updated = db.updateLicense({
      maxStudents: newMax,
      features: {
        ...license.features,
        unlimitedStudents: newMax >= 5000
      }
    });
    setLicense(updated);
    setCustomCapacityInput(newMax);
    showNotification(
      'success',
      `Student registration capacity updated to ${newMax.toLocaleString()} students.`
    );
  };

  const handleUpgradePlanTier = (
    tier: LicenseTier,
    maxStudents: number,
    daysToAdd: number,
    unlockAll: boolean
  ) => {
    const baseDate = new Date();
    baseDate.setDate(baseDate.getDate() + daysToAdd);
    const validUntil =
      daysToAdd > 3000 ? '2099-12-31' : baseDate.toISOString().split('T')[0];

    const nextFeatures: LicenseFeatures = unlockAll
      ? {
          feeCollection: true,
          barcodeIdCards: true,
          whatsappAlerts: true,
          financialReports: true,
          cloudBackup: true,
          auditLogs: true,
          multiUserAccess: true,
          unlimitedStudents: maxStudents >= 5000
        }
      : {
          ...license.features,
          multiUserAccess: tier !== 'trial',
          unlimitedStudents: maxStudents >= 5000
        };

    const updated = db.updateLicense({
      tier,
      isTrial: tier === 'trial',
      maxStudents,
      validUntil,
      features: nextFeatures,
      notes: `Upgraded to ${tier.toUpperCase()} Plan (${maxStudents.toLocaleString()} student capacity) by Enterprise Administrator.`
    });

    setLicense(updated);
    setCustomDate(updated.validUntil);
    setCustomCapacityInput(updated.maxStudents);
    showNotification(
      'success',
      `Software plan upgraded to ${tier.toUpperCase()} Edition (${maxStudents.toLocaleString()} Students · Valid until ${validUntil}).`
    );
  };

  const handleToggleFeatureModule = (featureKey: keyof LicenseFeatures) => {
    const updatedFeatures: LicenseFeatures = {
      ...license.features,
      [featureKey]: !license.features[featureKey]
    };
    const updated = db.updateLicense({
      features: updatedFeatures
    });
    setLicense(updated);
    showNotification(
      'success',
      `Function module "${featureKey}" ${
        updatedFeatures[featureKey] ? 'activated' : 'disabled'
      } on this workstation.`
    );
  };

  const handleEnableAllModules = () => {
    const allOn: LicenseFeatures = {
      feeCollection: true,
      barcodeIdCards: true,
      whatsappAlerts: true,
      financialReports: true,
      cloudBackup: true,
      auditLogs: true,
      multiUserAccess: true,
      unlimitedStudents: true
    };
    const updated = db.updateLicense({ features: allOn });
    setLicense(updated);
    showNotification('success', 'All 8 functional software modules have been unlocked.');
  };

  const handleCopyKey = () => {
    navigator.clipboard.writeText(license.licenseKey);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  const handleQuickExtend = (days: number) => {
    const updated = db.grantTrialDays(
      days,
      `Quick extension of +${days} days via Enterprise Admin Page`
    );
    setLicense(updated);
    setCustomDate(updated.validUntil);
    showNotification(
      'success',
      `Software validity extended by ${days} days (Valid until ${updated.validUntil}).`
    );
  };

  const handleSetPerpetual = () => {
    db.modifyValidity(
      '2099-12-31',
      'Granted Lifetime / Perpetual Enterprise License'
    );
    const updated = db.updateLicense({
      tier: 'enterprise',
      isTrial: false,
      maxStudents: 10000
    });
    setLicense(updated);
    setCustomDate(updated.validUntil);
    setCustomCapacityInput(updated.maxStudents);
    showNotification(
      'success',
      'Software validity set to Perpetual / Lifetime (Valid until 2099).'
    );
  };

  const handleApplyCustomDate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customDate) {
      showNotification('error', 'Please select a valid expiration date.');
      return;
    }
    const updated = db.modifyValidity(customDate, modificationReason);
    setLicense(updated);
    showNotification(
      'success',
      `Software validity expiration date updated to ${customDate}.`
    );
  };

  const handleResetOrStartTrial = (days: number) => {
    db.resetTrial(days);
    if (trialOrgName.trim()) {
      db.updateLicense({ organizationName: trialOrgName.trim() });
    }
    const fresh = db.getLicense();
    setLicense(fresh);
    setCustomDate(fresh.validUntil);
    showNotification(
      'success',
      `Evaluation trial initiated with ${days} days validity (Expiring ${fresh.validUntil}).`
    );
  };

  const handleGenerateSampleKey = () => {
    const yr = new Date().getFullYear();
    const seg1 = Math.random().toString(36).substring(2, 6).toUpperCase();
    const seg2 = Math.random().toString(36).substring(2, 6).toUpperCase();
    const seg3 = Math.random().toString(36).substring(2, 6).toUpperCase();
    const generated = `SRA-ENT-${yr}-${seg1}-${seg2}-${seg3}`;
    setLicenseKeyInput(generated);
  };

  const handleActivateKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!licenseKeyInput.trim()) {
      showNotification('error', 'Please provide a valid Enterprise License Key.');
      return;
    }
    const res = db.activateEnterpriseLicense(
      licenseKeyInput.trim(),
      keyOrgName.trim()
    );
    if (res.success) {
      const fresh = db.getLicense();
      setLicense(fresh);
      setCustomDate(fresh.validUntil);
      setCustomCapacityInput(fresh.maxStudents);
      showNotification(
        'success',
        'Enterprise Commercial License verified and activated.'
      );
      setLicenseKeyInput('');
    } else {
      showNotification('error', res.message);
    }
  };

  const handleRotateHardwareLock = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = db.rotateHardwareFingerprint(customHwInput);
    if (licensedEmailInput.trim()) {
      db.updateLicense({ licensedToEmail: licensedEmailInput.trim() });
    }
    const fresh = db.getLicense();
    setLicense(fresh);
    setCustomHwInput(fresh.hardwareFingerprint);
    showNotification(
      'success',
      `Workstation Hardware Fingerprint bound to ${fresh.hardwareFingerprint}.`
    );
  };

  const handleRunLedgerParityCheck = () => {
    const res = db.rebuildLedgerParity();
    showNotification(
      'success',
      `Database parity verified: ${res.studentsChecked} student profiles, ${res.receiptsVerified} receipts, and ${res.ledgerEntries} ledger entries synchronized.`
    );
  };

  const handleTriggerEmergencyBackup = () => {
    const backup = db.createBackupNow();
    showNotification(
      'success',
      `Master JSON Snapshot created (${backup.filename}, ${backup.sizeKb} KB).`
    );
  };

  return (
    <div className="flex-1 overflow-y-auto p-5 bg-slate-100 space-y-5">
      {/* Top Banner */}
      <div className="bg-slate-900 rounded-xl p-5 text-white border border-slate-800 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-amber-400 font-semibold">
              <KeyRound className="w-4 h-4" />
              <span>ENTERPRISE ADMINISTRATOR COMMAND CENTER (VENDOR ONLY)</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-300 font-mono">Account: @enterprise</span>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white">
              Software Plan Upgrade, Function Provisioning & License Engineering
            </h1>
            <p className="text-xs text-slate-300 max-w-3xl">
              Exclusive console for the software provider to upgrade school subscription tiers, enable or restrict functional modules, expand student capacity, rebind workstation hardware locks, and manage multi-school licensing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onOpenVendorPortal && (
              <button
                type="button"
                onClick={onOpenVendorPortal}
                className="px-4 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <span>Launch Multi-School Vendor Hub</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            )}

            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('users')}
                className="px-3.5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 font-semibold text-xs transition-colors whitespace-nowrap shrink-0"
              >
                <span>View Staff & Roles</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Feedback Toast */}
      {feedbackNotice && (
        <div
          className={`p-3 rounded-lg text-xs font-semibold flex items-center gap-2 border ${
            feedbackNotice.type === 'success'
              ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
              : 'bg-red-50 text-red-900 border-red-200'
          }`}
        >
          {feedbackNotice.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
          )}
          <span>{feedbackNotice.message}</span>
        </div>
      )}

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="text-xs font-semibold text-slate-600">Licensed Institution</div>
          <div
            className="text-sm font-bold text-slate-900 mt-1 truncate"
            title={license.organizationName}
          >
            {license.organizationName}
          </div>
          <div className="text-xs text-slate-500 font-mono mt-1">
            HW ID: {license.hardwareFingerprint}
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="text-xs font-semibold text-slate-600">Active Software Plan</div>
          <div className="text-sm font-bold text-slate-900 mt-1 uppercase font-mono">
            {license.tier} Edition
          </div>
          <div className="text-xs text-slate-500 font-mono tabular-nums mt-1">
            Capacity: {allStudents.length} / {license.maxStudents.toLocaleString()} students
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="text-xs font-semibold text-slate-600">Validity Expiration</div>
          <div className="text-sm font-bold text-slate-900 font-mono tabular-nums mt-1">
            {isPerpetual ? 'Perpetual (Lifetime)' : license.validUntil}
          </div>
          <div
            className={`text-xs font-semibold mt-1 ${
              isExpired
                ? 'text-red-600'
                : daysRemaining < 7
                ? 'text-amber-600'
                : 'text-emerald-700'
            }`}
          >
            {isPerpetual
              ? 'Never expires'
              : isExpired
              ? 'Expired'
              : `${daysRemaining} calendar days remaining`}
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="text-xs font-semibold text-slate-600">Enterprise Serial Key</div>
          <div className="text-xs font-mono font-bold text-slate-900 mt-1 flex items-center justify-between gap-2">
            <span className="truncate" title={license.licenseKey}>
              {license.licenseKey}
            </span>
            <button
              type="button"
              onClick={handleCopyKey}
              className="text-slate-400 hover:text-blue-600 p-0.5 shrink-0"
              title="Copy License Key"
            >
              {copiedKey ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Enabled Modules: {Object.values(license.features).filter(Boolean).length} / 8
          </div>
        </div>
      </div>

      {/* Main Functional Tabs */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="flex flex-wrap border-b border-slate-200 bg-slate-50 px-4 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('plans')}
            className={`py-3 px-4 border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
              activeTab === 'plans'
                ? 'border-blue-700 text-blue-800 font-bold bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Award className="w-4 h-4 text-blue-700" />
            <span>1. Plan & Capacity Upgrade</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('modules')}
            className={`py-3 px-4 border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
              activeTab === 'modules'
                ? 'border-blue-700 text-blue-800 font-bold bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sliders className="w-4 h-4 text-emerald-600" />
            <span>2. Function & Module Upgrades</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('validity')}
            className={`py-3 px-4 border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
              activeTab === 'validity'
                ? 'border-blue-700 text-blue-800 font-bold bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Calendar className="w-4 h-4 text-blue-600" />
            <span>3. Validity & Expiry Control</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('trial')}
            className={`py-3 px-4 border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
              activeTab === 'trial'
                ? 'border-blue-700 text-blue-800 font-bold bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Clock className="w-4 h-4 text-amber-600" />
            <span>4. Trial Provisioning</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('key')}
            className={`py-3 px-4 border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
              activeTab === 'key'
                ? 'border-blue-700 text-blue-800 font-bold bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <KeyRound className="w-4 h-4 text-purple-600" />
            <span>5. Serial Key Activation</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('maintenance')}
            className={`py-3 px-4 border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
              activeTab === 'maintenance'
                ? 'border-blue-700 text-blue-800 font-bold bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Cpu className="w-4 h-4 text-slate-700" />
            <span>6. Hardware Lock & Maintenance</span>
          </button>
        </div>

        <div className="p-5">
          {/* TAB 1: PLAN & CAPACITY UPGRADE */}
          {activeTab === 'plans' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Trial Tier */}
                <div
                  className={`p-5 rounded-xl border flex flex-col justify-between space-y-4 ${
                    license.tier === 'trial'
                      ? 'border-blue-600 bg-blue-50/20'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-500">For Onboarding & Pilots</span>
                      {license.tier === 'trial' && (
                        <span className="font-bold text-blue-700">Active Plan</span>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      Evaluation Trial Plan
                    </h3>
                    <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                      500 Students · 30 Days
                    </div>
                    <p className="text-xs text-slate-600">
                      Initial school evaluation tier with core fee collection, student admission, and receipt printing.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUpgradePlanTier('trial', 500, 30, false)}
                    className="w-full py-2 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
                  >
                    Set Evaluation Trial Plan
                  </button>
                </div>

                {/* Standard Tier */}
                <div
                  className={`p-5 rounded-xl border flex flex-col justify-between space-y-4 ${
                    license.tier === 'standard'
                      ? 'border-blue-600 bg-blue-50/20'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-blue-700">For Growing Schools</span>
                      {license.tier === 'standard' && (
                        <span className="font-bold text-blue-700">Active Plan</span>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      Standard Academic Plan
                    </h3>
                    <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                      2,000 Students · 1 Year
                    </div>
                    <p className="text-xs text-slate-600">
                      Annual commercial plan with multi-staff RBAC accounts, bulk CR80 ID cards, and daily cashier registers.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUpgradePlanTier('standard', 2000, 365, true)}
                    className="w-full py-2 px-3 rounded-lg bg-blue-700 hover:bg-blue-600 text-white text-xs font-semibold transition-colors"
                  >
                    Upgrade to Standard Academic Plan
                  </button>
                </div>

                {/* Enterprise Tier */}
                <div
                  className={`p-5 rounded-xl border flex flex-col justify-between space-y-4 ${
                    license.tier === 'enterprise'
                      ? 'border-emerald-600 bg-emerald-50/20'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-emerald-700">
                        For High-Volume Institutions
                      </span>
                      {license.tier === 'enterprise' && (
                        <span className="font-bold text-emerald-700">Active Plan</span>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      Enterprise Perpetual Plan
                    </h3>
                    <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                      10,000 Students · Lifetime
                    </div>
                    <p className="text-xs text-slate-600">
                      Lifetime commercial deployment (valid until 2099) with all 8 modules unlocked and full student capacity.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUpgradePlanTier('enterprise', 10000, 36500, true)}
                    className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
                  >
                    Upgrade to Enterprise Perpetual Plan
                  </button>
                </div>
              </div>

              {/* Custom Student Quota Scaler */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">
                    Custom Student Registration Quota Override
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Currently enrolled: <strong>{allStudents.length}</strong> students · Active cap:{' '}
                    <strong className="font-mono">{license.maxStudents.toLocaleString()}</strong> students
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {[250, 500, 1000, 2500, 5000, 10000].map((cap) => (
                    <button
                      key={cap}
                      type="button"
                      onClick={() => handleExtendCapacity(cap)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border transition-colors ${
                        license.maxStudents === cap
                          ? 'bg-blue-700 text-white border-blue-700'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {cap.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: FUNCTION & MODULE UPGRADES */}
          {activeTab === 'modules' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Workstation Functional Module Provisioning
                  </h3>
                  <p className="text-xs text-slate-500">
                    Toggle individual software features according to the school’s commercial agreement
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleEnableAllModules}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg transition-colors"
                >
                  Unlock All 8 Modules
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {(
                  [
                    {
                      key: 'feeCollection',
                      title: 'Counter Fee Collection',
                      desc: 'Real-time student fee ledger, UPI QR & dual receipt printing'
                    },
                    {
                      key: 'barcodeIdCards',
                      title: 'Barcode & QR ID Cards',
                      desc: 'CR80 landscape student ID card PDF & HTML export engine'
                    },
                    {
                      key: 'whatsappAlerts',
                      title: 'WhatsApp Due Reminders',
                      desc: 'Direct parent fee due notice dispatch & templates'
                    },
                    {
                      key: 'financialReports',
                      title: 'Financial & Audit Reports',
                      desc: 'Daily cashier collection register & head-wise summaries'
                    },
                    {
                      key: 'cloudBackup',
                      title: 'Snapshot Backup & Restore',
                      desc: 'Full database JSON snapshot export & recovery'
                    },
                    {
                      key: 'auditLogs',
                      title: 'Tamper-Evident Audit Log',
                      desc: 'Chronological financial & staff activity tracking'
                    },
                    {
                      key: 'multiUserAccess',
                      title: 'Multi-Staff RBAC Access',
                      desc: 'Role-based workstations for Admin, Accountant & Viewer'
                    },
                    {
                      key: 'unlimitedStudents',
                      title: 'High-Volume Student Cap',
                      desc: 'Support 5,000 to 10,000+ active student profiles'
                    }
                  ] as { key: keyof LicenseFeatures; title: string; desc: string }[]
                ).map((item) => {
                  const enabled = license.features[item.key];
                  return (
                    <div
                      key={item.key}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900">{item.title}</span>
                          <span
                            className={`text-[11px] font-semibold ${
                              enabled ? 'text-emerald-700' : 'text-slate-400'
                            }`}
                          >
                            {enabled ? 'Enabled' : 'Disabled'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1">{item.desc}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleFeatureModule(item.key)}
                        className={`w-full py-1.5 px-3 rounded-lg text-xs font-semibold border transition-colors ${
                          enabled
                            ? 'bg-white hover:bg-red-50 text-slate-700 hover:text-red-700 border-slate-300'
                            : 'bg-blue-700 hover:bg-blue-600 text-white border-blue-700'
                        }`}
                      >
                        {enabled ? 'Disable Function' : 'Activate Function'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: MODIFY VALIDITY */}
          {activeTab === 'validity' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-1">
                  Quick Incremental Validity Grants
                </h3>
                <p className="text-xs text-slate-500 mb-4">
                  Add operating duration to the local installation immediately with automatic audit logging:
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {[
                    { days: 7, label: '+7 Days', sub: 'Quick Grace' },
                    { days: 15, label: '+15 Days', sub: 'Half Month' },
                    { days: 30, label: '+30 Days', sub: 'Full Month' },
                    { days: 90, label: '+90 Days', sub: 'Quarter Term' },
                    { days: 365, label: '+1 Year', sub: 'Academic Session' }
                  ].map((btn) => (
                    <button
                      key={btn.days}
                      type="button"
                      onClick={() => handleQuickExtend(btn.days)}
                      className="p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 text-slate-800 text-center transition-colors flex flex-col items-center"
                    >
                      <span className="text-sm font-bold text-blue-700">{btn.label}</span>
                      <span className="text-[11px] text-slate-500 mt-0.5">{btn.sub}</span>
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={handleSetPerpetual}
                    className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/60 hover:bg-emerald-100 text-emerald-900 text-center transition-colors flex flex-col items-center"
                  >
                    <span className="text-sm font-bold text-emerald-800">Lifetime</span>
                    <span className="text-[11px] text-emerald-700 mt-0.5">Perpetual (2099)</span>
                  </button>
                </div>
              </div>

              <form
                onSubmit={handleApplyCustomDate}
                className="bg-slate-50 p-5 rounded-xl border border-slate-200 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-900">
                    Set Custom Expiration Date
                  </h3>
                  <span className="text-xs text-slate-500">
                    Active Expiry:{' '}
                    <strong className="text-slate-800 font-mono">{license.validUntil}</strong>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      New Software Expiry Date *
                    </label>
                    <input
                      type="date"
                      value={customDate}
                      onChange={(e) => setCustomDate(e.target.value)}
                      required
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold focus:outline-none focus:border-blue-600 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Administrative Note / Audit Reason
                    </label>
                    <input
                      type="text"
                      value={modificationReason}
                      onChange={(e) => setModificationReason(e.target.value)}
                      placeholder="e.g. Annual renewal approved"
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-blue-600 bg-white"
                    />
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end border-t border-slate-200">
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-blue-700 hover:bg-blue-600 text-white font-semibold text-xs rounded-lg transition-colors"
                  >
                    Apply Modified Validity Date
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 4: TRIAL PROVISIONING */}
          {activeTab === 'trial' && (
            <div className="space-y-5">
              <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 space-y-4">
                <h3 className="text-sm font-bold text-slate-900">
                  Trial Software Provisioning Engine
                </h3>
                <p className="text-xs text-slate-600">
                  Initiate or reset evaluation periods for prospective schools, auditor inspections, or branch testing.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      School / Client Organization Name
                    </label>
                    <input
                      type="text"
                      value={trialOrgName}
                      onChange={(e) => setTrialOrgName(e.target.value)}
                      placeholder="School Name for Trial"
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold focus:outline-none focus:border-blue-600 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Trial Duration (Days)
                    </label>
                    <div className="flex gap-2">
                      {[15, 30, 45, 60].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setTrialDaysInput(d)}
                          className={`flex-1 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                            trialDaysInput === d
                              ? 'bg-blue-700 text-white border-blue-700'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          {d} Days
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => handleResetOrStartTrial(trialDaysInput)}
                    className="px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs rounded-lg transition-colors"
                  >
                    Start / Reset {trialDaysInput}-Day Evaluation Trial
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: COMMERCIAL KEY ACTIVATION */}
          {activeTab === 'key' && (
            <form
              onSubmit={handleActivateKey}
              className="bg-slate-50 p-5 rounded-xl border border-slate-200 space-y-4"
            >
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Enterprise License Serial Key *
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateSampleKey}
                    className="text-xs font-semibold text-blue-700 hover:underline"
                  >
                    Generate Sample Commercial Key
                  </button>
                </div>
                <input
                  type="text"
                  value={licenseKeyInput}
                  onChange={(e) => setLicenseKeyInput(e.target.value.toUpperCase())}
                  placeholder="e.g. SRA-ENT-2026-9842-8810"
                  required
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono font-bold uppercase focus:outline-none focus:border-blue-600 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Licensed Institution / Organization Name
                </label>
                <input
                  type="text"
                  value={keyOrgName}
                  onChange={(e) => setKeyOrgName(e.target.value)}
                  placeholder="Enter Institution Name"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold focus:outline-none focus:border-blue-600 bg-white"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end">
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-blue-700 hover:bg-blue-600 text-white font-semibold text-xs rounded-lg transition-colors"
                >
                  Verify & Activate Enterprise License
                </button>
              </div>
            </form>
          )}

          {/* TAB 6: HARDWARE LOCK & DATABASE MAINTENANCE */}
          {activeTab === 'maintenance' && (
            <div className="space-y-5">
              <form
                onSubmit={handleRotateHardwareLock}
                className="bg-slate-50 p-5 rounded-xl border border-slate-200 space-y-4"
              >
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Workstation Hardware Fingerprint & Anti-Piracy Binding
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Rebind the commercial license when migrating the school database to a new desktop computer
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Bound Hardware Fingerprint ID
                    </label>
                    <input
                      type="text"
                      value={customHwInput}
                      onChange={(e) => setCustomHwInput(e.target.value.toUpperCase())}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono font-bold bg-white focus:outline-none focus:border-blue-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Registered Licensee Email
                    </label>
                    <input
                      type="email"
                      value={licensedEmailInput}
                      onChange={(e) => setLicensedEmailInput(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => {
                      const fresh = db.rotateHardwareFingerprint();
                      setLicense(fresh);
                      setCustomHwInput(fresh.hardwareFingerprint);
                      showNotification(
                        'success',
                        `Generated and bound new Hardware ID: ${fresh.hardwareFingerprint}`
                      );
                    }}
                    className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold"
                  >
                    Auto-Detect New Workstation ID
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-600 text-white text-xs font-semibold"
                  >
                    Save Hardware Binding
                  </button>
                </div>
              </form>

              {/* Master Database Maintenance Tools */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-slate-200 bg-white flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      Verify Ledger & Receipt Index Parity
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Audit all {allStudents.length} students and {allTransactions.length} payment receipts for zero balance drift
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleRunLedgerParityCheck}
                    className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
                  >
                    Verify Parity
                  </button>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 bg-white flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      Create Vendor Snapshot Backup
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Generate an immediate recovery checkpoint before upgrading plan or schema
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleTriggerEmergencyBackup}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
                  >
                    Create Snapshot
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* License Overview & 6-Month Usage Trends */}
      <LicenseOverview
        license={license}
        onExtendQuick={handleQuickExtend}
        onOpenModifyTab={() => setActiveTab('validity')}
        onOpenTrialTab={() => setActiveTab('trial')}
        onOpenKeyTab={() => setActiveTab('key')}
      />

      <LicenseUsageTrendsChart
        license={license}
        onUpgradeTier={() => setActiveTab('plans')}
        onExtendCapacity={handleExtendCapacity}
      />
    </div>
  );
};
