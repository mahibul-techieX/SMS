import React, { useState, useEffect } from 'react';
import {
  Shield,
  UserPlus,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  Lock,
  Edit3,
  Trash2,
  Search,
  UserCheck,
  UserX,
  RefreshCw,
  Sliders,
  Layers,
  Award,
  Check,
  X,
  ArrowUpRight,
  HardDrive,
  History
} from 'lucide-react';
import { db } from '../services/db';
import { User, Role, EnterpriseLicense, LicenseFeatures } from '../types';

interface UserManagementViewProps {
  onOpenVendorPortal?: () => void;
  onOpenLicenseModal?: () => void;
}

type StaffTab = 'accounts' | 'enterprise' | 'permissions';

export const UserManagementView: React.FC<UserManagementViewProps> = ({
  onOpenVendorPortal,
  onOpenLicenseModal
}) => {
  const [users, setUsers] = useState<User[]>(db.getUsers());
  const [activeUser, setActiveUser] = useState<User>(db.getActiveUser());
  const [license, setLicense] = useState<EnterpriseLicense>(db.getLicense());
  const [activeTab, setActiveTab] = useState<StaffTab>('accounts');

  // Search & filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'Administrator' | 'Accountant' | 'Viewer'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'SUSPENDED'>('ALL');

  // Notifications
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Add / Edit Staff Modal
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [formFullName, setFormFullName] = useState('');
  const [formUsername, setFormUsername] = useState('');
  const [formRole, setFormRole] = useState<Role>('Accountant');
  const [formDesignation, setFormDesignation] = useState('');
  const [formDepartment, setFormDepartment] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formMaxDiscount, setFormMaxDiscount] = useState<number>(2500);
  const [formCanCancelReceipts, setFormCanCancelReceipts] = useState<boolean>(false);
  const [formCanExportReports, setFormCanExportReports] = useState<boolean>(true);
  const [formActive, setFormActive] = useState<boolean>(true);

  // Delete Confirmation Modal
  const [userToDelete, setUserToDelete] = useState<User | null>(null);

  // Reset Password Modal
  const [userToResetPassword, setUserToResetPassword] = useState<User | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');

  // Enterprise Admin Passkey Unlock for Plan & Function Upgrade
  const [isVendorUnlocked, setIsVendorUnlocked] = useState<boolean>(
    activeUser.role === 'Enterprise Admin'
  );
  const [vendorPasskeyInput, setVendorPasskeyInput] = useState('ENTERPRISE-2026');

  useEffect(() => {
    const refreshState = () => {
      const currUsers = db.getUsers();
      const currActive = db.getActiveUser();
      setUsers(currUsers);
      setActiveUser(currActive);
      setLicense(db.getLicense());
      if (currActive.role === 'Enterprise Admin') {
        setIsVendorUnlocked(true);
      }
    };
    window.addEventListener('schooldesk:user-changed', refreshState);
    return () => window.removeEventListener('schooldesk:user-changed', refreshState);
  }, []);

  const showToast = (type: 'success' | 'error', message: string) => {
    setNotice({ type, message });
    setTimeout(() => {
      setNotice(null);
    }, 4500);
  };

  const enterpriseAccount = users.find((u) => db.isEnterpriseAdminAccount(u)) || users[0];
  const schoolStaffUsers = users.filter((u) => !db.isEnterpriseAdminAccount(u));

  const filteredStaff = schoolStaffUsers.filter((u) => {
    if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
    if (statusFilter === 'ACTIVE' && !u.active) return false;
    if (statusFilter === 'SUSPENDED' && u.active) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchName = u.fullName.toLowerCase().includes(q);
      const matchUsername = u.username.toLowerCase().includes(q);
      const matchId = u.id.toLowerCase().includes(q);
      const matchDesig = (u.designation || '').toLowerCase().includes(q);
      const matchDept = (u.department || '').toLowerCase().includes(q);
      if (!matchName && !matchUsername && !matchId && !matchDesig && !matchDept) return false;
    }
    return true;
  });

  const applyRoleDefaults = (selectedRole: Role) => {
    setFormRole(selectedRole);
    if (selectedRole === 'Administrator') {
      setFormMaxDiscount(25000);
      setFormCanCancelReceipts(true);
      setFormCanExportReports(true);
      if (!formDesignation) setFormDesignation('School Administrator');
      if (!formDepartment) setFormDepartment('School Administration');
    } else if (selectedRole === 'Accountant') {
      setFormMaxDiscount(2500);
      setFormCanCancelReceipts(false);
      setFormCanExportReports(true);
      if (!formDesignation) setFormDesignation('Fee Cashier & Accountant');
      if (!formDepartment) setFormDepartment('Finance & Accounts Office');
    } else {
      setFormMaxDiscount(0);
      setFormCanCancelReceipts(false);
      setFormCanExportReports(true);
      if (!formDesignation) setFormDesignation('Audit & Verification Clerk');
      if (!formDepartment) setFormDepartment('Academic & Audit Cell');
    }
  };

  const handleOpenAddModal = () => {
    setEditingUser(null);
    setFormFullName('');
    setFormUsername('');
    setFormRole('Accountant');
    setFormDesignation('Fee Cashier & Accountant');
    setFormDepartment('Finance & Accounts Office');
    setFormEmail('');
    setFormPhone('');
    setFormMaxDiscount(2500);
    setFormCanCancelReceipts(false);
    setFormCanExportReports(true);
    setFormActive(true);
    setIsStaffModalOpen(true);
  };

  const handleOpenEditModal = (user: User) => {
    if (db.isEnterpriseAdminAccount(user)) {
      showToast(
        'error',
        'Enterprise Administrator is a locked vendor account and cannot be modified by school staff.'
      );
      return;
    }
    setEditingUser(user);
    setFormFullName(user.fullName);
    setFormUsername(user.username);
    setFormRole(user.role);
    setFormDesignation(user.designation || '');
    setFormDepartment(user.department || '');
    setFormEmail(user.email || '');
    setFormPhone(user.phone || '');
    setFormMaxDiscount(
      user.maxDiscountLimit !== undefined
        ? user.maxDiscountLimit
        : user.role === 'Administrator'
        ? 25000
        : user.role === 'Accountant'
        ? 2500
        : 0
    );
    setFormCanCancelReceipts(
      user.canCancelReceipts !== undefined ? user.canCancelReceipts : user.role === 'Administrator'
    );
    setFormCanExportReports(user.canExportReports !== undefined ? user.canExportReports : true);
    setFormActive(user.active);
    setIsStaffModalOpen(true);
  };

  const handleSaveStaffForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formFullName.trim() || !formUsername.trim()) {
      showToast('error', 'Full Name and Username are required.');
      return;
    }

    try {
      if (editingUser) {
        const updated = db.updateUser(editingUser.id, {
          fullName: formFullName.trim(),
          username: formUsername.toLowerCase().trim(),
          role: formRole,
          designation: formDesignation.trim(),
          department: formDepartment.trim(),
          email: formEmail.trim(),
          phone: formPhone.trim(),
          maxDiscountLimit: Number(formMaxDiscount) || 0,
          canCancelReceipts: formCanCancelReceipts,
          canExportReports: formCanExportReports,
          active: formActive
        });
        setUsers(db.getUsers());
        setIsStaffModalOpen(false);
        showToast('success', `Staff account for ${updated.fullName} (@${updated.username}) updated.`);
      } else {
        const created = db.addUser({
          fullName: formFullName.trim(),
          username: formUsername.toLowerCase().trim(),
          role: formRole,
          designation: formDesignation.trim(),
          department: formDepartment.trim(),
          email: formEmail.trim(),
          phone: formPhone.trim(),
          maxDiscountLimit: Number(formMaxDiscount) || 0,
          canCancelReceipts: formCanCancelReceipts,
          canExportReports: formCanExportReports,
          active: formActive,
          lastLogin: 'Never'
        });
        setUsers(db.getUsers());
        setIsStaffModalOpen(false);
        showToast('success', `New school staff account ${created.fullName} (@${created.username}) created.`);
      }
    } catch (err: any) {
      showToast('error', err.message || 'Unable to save staff account.');
    }
  };

  const handleQuickRoleChange = (user: User, newRole: Role) => {
    if (db.isEnterpriseAdminAccount(user)) {
      showToast('error', 'Enterprise Administrator role is immutable.');
      return;
    }
    try {
      const defaultMaxDiscount =
        newRole === 'Administrator' ? 25000 : newRole === 'Accountant' ? 2500 : 0;
      const defaultCanCancel = newRole === 'Administrator';
      db.updateUser(user.id, {
        role: newRole,
        maxDiscountLimit: defaultMaxDiscount,
        canCancelReceipts: defaultCanCancel
      });
      setUsers(db.getUsers());
      showToast('success', `Updated ${user.fullName}'s role to ${newRole}.`);
    } catch (err: any) {
      showToast('error', err.message || 'Failed to update role.');
    }
  };

  const handleToggleActive = (user: User) => {
    if (db.isEnterpriseAdminAccount(user)) {
      showToast('error', 'Enterprise Administrator account cannot be suspended.');
      return;
    }
    try {
      const updated = db.toggleUserActive(user.id);
      setUsers(db.getUsers());
      showToast(
        'success',
        `${updated.fullName} (@${updated.username}) is now ${updated.active ? 'Active' : 'Suspended'}.`
      );
    } catch (err: any) {
      showToast('error', err.message || 'Failed to change account status.');
    }
  };

  const handleConfirmDelete = () => {
    if (!userToDelete) return;
    try {
      const targetName = userToDelete.fullName;
      db.deleteUser(userToDelete.id);
      setUsers(db.getUsers());
      setUserToDelete(null);
      showToast('success', `Staff account "${targetName}" has been permanently deleted.`);
    } catch (err: any) {
      showToast('error', err.message || 'Cannot delete this staff account.');
      setUserToDelete(null);
    }
  };

  const handleConfirmPasswordReset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userToResetPassword) return;
    if (!newPasswordInput.trim() || newPasswordInput.trim().length < 4) {
      showToast('error', 'Please enter a new workstation password (minimum 4 characters).');
      return;
    }
    try {
      db.resetUserPassword(
        userToResetPassword.id,
        `Updated on ${new Date().toISOString().split('T')[0]}`
      );
      setUsers(db.getUsers());
      showToast(
        'success',
        `Workstation credentials reset for ${userToResetPassword.fullName} (@${userToResetPassword.username}).`
      );
      setUserToResetPassword(null);
      setNewPasswordInput('');
    } catch (err: any) {
      showToast('error', err.message || 'Failed to reset credentials.');
    }
  };

  const handleUnlockVendorAuthority = (e: React.FormEvent) => {
    e.preventDefault();
    if (db.validateEnterprisePasskey(vendorPasskeyInput)) {
      setIsVendorUnlocked(true);
      showToast(
        'success',
        'Enterprise Administrator authority verified. Software plan & function upgrades unlocked.'
      );
    } else {
      showToast('error', 'Invalid Enterprise Master Passkey. Default vendor key: ENTERPRISE-2026');
    }
  };

  const handleUpgradeSoftwarePlan = (
    tier: 'trial' | 'standard' | 'enterprise',
    maxStudents: number,
    daysToAdd: number
  ) => {
    const baseDate = new Date();
    baseDate.setDate(baseDate.getDate() + daysToAdd);
    const validUntil = daysToAdd > 3000 ? '2099-12-31' : baseDate.toISOString().split('T')[0];

    const updated = db.updateLicense({
      tier,
      isTrial: tier === 'trial',
      maxStudents,
      validUntil,
      features: {
        ...license.features,
        unlimitedStudents: maxStudents >= 5000,
        multiUserAccess: tier !== 'trial' || license.features.multiUserAccess
      }
    });
    setLicense(updated);
    showToast(
      'success',
      `Enterprise Admin upgraded software plan to ${tier.toUpperCase()} (${maxStudents.toLocaleString()} student capacity, valid until ${validUntil}).`
    );
  };

  const handleToggleSoftwareFeature = (featureKey: keyof LicenseFeatures) => {
    const updatedFeatures: LicenseFeatures = {
      ...license.features,
      [featureKey]: !license.features[featureKey]
    };
    const updated = db.updateLicense({
      features: updatedFeatures
    });
    setLicense(updated);
    showToast(
      'success',
      `Enterprise Admin ${updatedFeatures[featureKey] ? 'enabled' : 'disabled'} module: ${featureKey}.`
    );
  };

  // Count audit actions per user
  const auditLogs = db.getAuditLogs();
  const getUserActionCount = (u: User) => {
    return auditLogs.filter(
      (l) =>
        l.user.toLowerCase().includes(u.fullName.toLowerCase()) ||
        l.user.toLowerCase().includes(u.username.toLowerCase())
    ).length;
  };

  const daysRemaining = db.getDaysRemaining();

  return (
    <div className="flex-1 overflow-y-auto p-5 bg-slate-100 space-y-5">
      {/* Page Title & Actions */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Staff & Roles Management
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Manage school workstation accounts, role-based access control, and vendor-protected software plan upgrades
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('enterprise')}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <KeyRound className="w-3.5 h-3.5 text-amber-400" />
            <span>Enterprise Plan & Function Upgrades</span>
          </button>

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-700 hover:bg-blue-600 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add School Staff Account</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {notice && (
        <div
          className={`p-3 rounded-lg border text-xs font-medium flex items-center justify-between gap-2 ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {notice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            )}
            <span>{notice.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-slate-400 hover:text-slate-700"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="text-xs font-semibold text-slate-600">School Staff Accounts</div>
          <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1">
            {schoolStaffUsers.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            <span>{schoolStaffUsers.filter((u) => u.active).length} active</span>
            <span aria-hidden="true"> · </span>
            <span>{schoolStaffUsers.filter((u) => !u.active).length} suspended</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="text-xs font-semibold text-slate-600">Role Distribution</div>
          <div className="text-2xl font-bold text-blue-700 font-mono tabular-nums mt-1">
            {schoolStaffUsers.filter((u) => u.role === 'Administrator').length} Admin ·{' '}
            {schoolStaffUsers.filter((u) => u.role === 'Accountant').length} Cashier
          </div>
          <div className="text-xs text-slate-500 mt-1">
            <span>{schoolStaffUsers.filter((u) => u.role === 'Viewer').length} read-only audit viewers</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="text-xs font-semibold text-slate-600">Current Workstation Operator</div>
          <div className="text-base font-bold text-slate-900 mt-1 truncate">
            {activeUser.fullName}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            <span>{activeUser.role}</span>
            <span aria-hidden="true"> · </span>
            <span className="font-mono">@{activeUser.username}</span>
          </div>
        </div>

        <div className="bg-slate-900 text-white p-4 rounded-xl border border-slate-800 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold">
            <span>Vendor Authority Account</span>
            <Lock className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="text-base font-bold text-white mt-1 flex items-center gap-1.5">
            <span>Enterprise Administrator</span>
          </div>
          <div className="text-[11px] text-slate-300 mt-1">
            Immutable · Reserved for software plan & module upgrades
          </div>
        </div>
      </div>

      {/* Section Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1 bg-slate-200/80 p-1 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('accounts')}
          className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
            activeTab === 'accounts'
              ? 'bg-white text-slate-900 shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Shield className="w-3.5 h-3.5 text-blue-700" />
          <span>School Staff & System Accounts ({users.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('enterprise')}
          className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
            activeTab === 'enterprise'
              ? 'bg-white text-slate-900 shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <KeyRound className="w-3.5 h-3.5 text-amber-600" />
          <span>Enterprise Admin: Software Plan & Function Upgrade</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('permissions')}
          className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
            activeTab === 'permissions'
              ? 'bg-white text-slate-900 shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Sliders className="w-3.5 h-3.5 text-emerald-600" />
          <span>Role Security & Financial Limits Matrix</span>
        </button>
      </div>

      {/* TAB 1: SCHOOL STAFF & SYSTEM ACCOUNTS */}
      {activeTab === 'accounts' && (
        <div className="space-y-5">
          {/* Protected Vendor Enterprise Administrator Card (Non-Editable, Non-Deletable) */}
          <div className="bg-slate-900 text-white rounded-xl border border-slate-800 p-5 shadow-xs">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-amber-400 font-semibold">
                  <Lock className="w-3.5 h-3.5" />
                  <span>SYSTEM-LOCKED VENDOR PROVISIONING ACCOUNT</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-slate-300">ID: {enterpriseAccount.id}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-400">Protected & Non-Deletable</span>
                </div>

                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <span>{enterpriseAccount.fullName}</span>
                  <span className="text-xs font-mono text-slate-400 font-normal">
                    (@{enterpriseAccount.username})
                  </span>
                </h2>

                <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
                  This account is strictly reserved for the software provider and engineering team—not for school principals, administrators, or school staff. It governs commercial software plan upgrades, student capacity limits, module activation, and database recovery. School administrators cannot edit, suspend, downgrade, or delete this account.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <div className="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs">
                  <div className="text-[10px] text-slate-400">Active Software Plan</div>
                  <div className="font-bold text-white uppercase font-mono">
                    {license.tier} · {license.maxStudents.toLocaleString()} Students
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('enterprise')}
                  className="px-3.5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Open Software Upgrade Console</span>
                </button>
              </div>
            </div>
          </div>

          {/* School Staff Accounts Table & Filters */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Authorized School Staff Accounts
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Create, edit, suspend, reset credentials, or remove school personnel accounts (Administrator, Accountant, Viewer)
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <div className="relative min-w-[220px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, @username, designation..."
                    className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-blue-600"
                  />
                </div>

                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value as any)}
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white font-semibold text-slate-700 focus:outline-none focus:border-blue-600"
                >
                  <option value="ALL">All School Roles</option>
                  <option value="Administrator">Administrator</option>
                  <option value="Accountant">Accountant</option>
                  <option value="Viewer">Viewer</option>
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as any)}
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white font-semibold text-slate-700 focus:outline-none focus:border-blue-600"
                >
                  <option value="ALL">All Status</option>
                  <option value="ACTIVE">Active Only</option>
                  <option value="SUSPENDED">Suspended Only</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Staff ID</th>
                    <th className="py-3 px-4">Staff Member & Designation</th>
                    <th className="py-3 px-4">Login Username</th>
                    <th className="py-3 px-4">Assigned Role</th>
                    <th className="py-3 px-4">Operational Limits</th>
                    <th className="py-3 px-4">Last Activity</th>
                    <th className="py-3 px-4">Account Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {/* Row 0: Always show Locked Enterprise Administrator in table for full transparency */}
                  <tr className="bg-slate-50/90">
                    <td className="py-3 px-4 font-mono font-bold text-slate-700 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>{enterpriseAccount.id}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900 flex items-center gap-1.5">
                        <span>{enterpriseAccount.fullName}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {enterpriseAccount.designation || 'Software Vendor & Provisioning Authority'} ·{' '}
                        {enterpriseAccount.department || 'Vendor Engineering'}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">
                      @{enterpriseAccount.username}
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-xs font-bold text-slate-900">
                        Enterprise Admin (Vendor Only)
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Software Plan & Function Upgrade
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[11px] text-slate-600">
                      <div>Plan, Capacity & Feature Control</div>
                      <div className="text-slate-400">Not for school staff use</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
                      {enterpriseAccount.lastLogin}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="text-xs font-semibold text-slate-700">
                        System Protected
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <span
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 select-none"
                        title="Enterprise Administrator account cannot be modified or deleted"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>Locked (No Edit / Delete)</span>
                      </span>
                    </td>
                  </tr>

                  {filteredStaff.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 px-4 text-center text-slate-500">
                        No school staff accounts match the current search or filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredStaff.map((u) => {
                      const isCurrentSession = activeUser.id === u.id;
                      const actionCount = getUserActionCount(u);
                      const maxDiscount =
                        u.maxDiscountLimit !== undefined
                          ? u.maxDiscountLimit
                          : u.role === 'Administrator'
                          ? 25000
                          : u.role === 'Accountant'
                          ? 2500
                          : 0;
                      const canCancel =
                        u.canCancelReceipts !== undefined
                          ? u.canCancelReceipts
                          : u.role === 'Administrator';

                      return (
                        <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-blue-800 whitespace-nowrap">
                            {u.id}
                          </td>

                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              <span>{u.fullName}</span>
                              {isCurrentSession && (
                                <span className="text-[11px] font-semibold text-blue-700">
                                  · Current Session
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              <span>{u.designation || u.role}</span>
                              {u.department && (
                                <>
                                  <span aria-hidden="true"> · </span>
                                  <span>{u.department}</span>
                                </>
                              )}
                              {u.phone && (
                                <>
                                  <span aria-hidden="true"> · </span>
                                  <span className="font-mono">{u.phone}</span>
                                </>
                              )}
                            </div>
                          </td>

                          <td className="py-3 px-4 font-mono text-slate-700 whitespace-nowrap">
                            @{u.username}
                          </td>

                          <td className="py-3 px-4 whitespace-nowrap">
                            <select
                              value={u.role}
                              onChange={(e) => handleQuickRoleChange(u, e.target.value as Role)}
                              className="border border-slate-300 rounded-md px-2 py-1 text-xs bg-white font-semibold text-slate-800 focus:outline-none focus:border-blue-600"
                            >
                              <option value="Administrator">Administrator</option>
                              <option value="Accountant">Accountant</option>
                              <option value="Viewer">Viewer</option>
                            </select>
                          </td>

                          <td className="py-3 px-4 text-[11px] text-slate-600 whitespace-nowrap">
                            <div className="font-mono tabular-nums">
                              Max Concession: ₹{maxDiscount.toLocaleString('en-IN')}
                            </div>
                            <div className="text-slate-500">
                              Receipt Reversal: {canCancel ? 'Permitted' : 'Restricted'}
                            </div>
                          </td>

                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="font-mono text-[11px] text-slate-600 tabular-nums">
                              {u.lastLogin}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                              {actionCount} logged events
                            </div>
                          </td>

                          <td className="py-3 px-4 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleToggleActive(u)}
                              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                                u.active
                                  ? 'text-emerald-700 hover:text-emerald-800'
                                  : 'text-red-600 hover:text-red-700'
                              }`}
                              title="Click to toggle Active / Suspended workstation login status"
                            >
                              {u.active ? (
                                <>
                                  <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>Active</span>
                                </>
                              ) : (
                                <>
                                  <UserX className="w-3.5 h-3.5 text-red-600" />
                                  <span>Suspended</span>
                                </>
                              )}
                            </button>
                          </td>

                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              {u.active && !isCurrentSession && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    db.setActiveUser(u);
                                    showToast(
                                      'success',
                                      `Switched active workstation operator to ${u.fullName} (${u.role}).`
                                    );
                                  }}
                                  className="px-2 py-1 bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 rounded border border-slate-300 font-semibold text-[11px] transition-colors"
                                  title="Switch workstation session to this staff member"
                                >
                                  Switch To
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => handleOpenEditModal(u)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 rounded border border-slate-300 font-semibold text-[11px] transition-colors"
                                title="Edit staff profile, role, and financial limits"
                              >
                                <Edit3 className="w-3 h-3 text-blue-600" />
                                <span>Edit</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setUserToResetPassword(u);
                                  setNewPasswordInput('');
                                }}
                                className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 rounded border border-slate-300 font-semibold text-[11px] transition-colors"
                                title="Reset staff workstation password"
                              >
                                Password
                              </button>

                              <button
                                type="button"
                                onClick={() => setUserToDelete(u)}
                                disabled={isCurrentSession}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border font-semibold text-[11px] transition-colors ${
                                  isCurrentSession
                                    ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                                    : 'bg-white hover:bg-red-50 text-red-600 border-red-200 hover:border-red-300'
                                }`}
                                title={
                                  isCurrentSession
                                    ? 'Cannot delete the account currently logged in'
                                    : 'Delete staff account'
                                }
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ENTERPRISE ADMIN SOFTWARE PLAN & FUNCTION UPGRADE CONSOLE */}
      {activeTab === 'enterprise' && (
        <div className="space-y-5">
          {/* Authority Separation Explanation Header */}
          <div className="bg-slate-900 text-white rounded-xl p-5 border border-slate-800 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-amber-400 font-semibold">
                  <KeyRound className="w-4 h-4" />
                  <span>VENDOR-ONLY ENTERPRISE ADMINISTRATOR CONSOLE</span>
                </div>
                <h2 className="text-lg font-bold text-white">
                  Software Plan Upgrade, Capacity Scaling & Function Activation
                </h2>
                <p className="text-xs text-slate-300 max-w-3xl">
                  The Enterprise Administrator account (<span className="font-mono">@enterprise</span>) is not for school principals or school staff. It is used exclusively by the software provider to upgrade the school’s subscription plan, unlock functional modules, expand student database capacity, and extend commercial validity.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {onOpenVendorPortal && (
                  <button
                    type="button"
                    onClick={onOpenVendorPortal}
                    className="px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <span>Launch Full Vendor Provisioning Hub</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
                {onOpenLicenseModal && (
                  <button
                    type="button"
                    onClick={onOpenLicenseModal}
                    className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Enter Commercial Key</span>
                  </button>
                )}
              </div>
            </div>

            {!isVendorUnlocked ? (
              <form
                onSubmit={handleUnlockVendorAuthority}
                className="bg-slate-800/90 border border-slate-700 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                    <span>Enterprise Master Passkey Required to Modify Software Plan & Functions</span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    School staff accounts view this console in read-only mode. Enter the vendor master passkey (Default: <span className="font-mono text-amber-300">ENTERPRISE-2026</span>) to authorize upgrades.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <input
                    type="text"
                    value={vendorPasskeyInput}
                    onChange={(e) => setVendorPasskeyInput(e.target.value)}
                    placeholder="Enter Vendor Passkey"
                    className="bg-slate-900 text-white font-mono text-xs px-3 py-2 rounded-lg border border-slate-600 focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    Unlock Upgrades
                  </button>
                </div>
              </form>
            ) : (
              <div className="bg-emerald-950/60 border border-emerald-700/80 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-200">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>
                    <strong>Enterprise Administrator Authority Active:</strong> You can now upgrade the software plan, toggle functional modules, and scale student capacity below.
                  </span>
                </div>
                {activeUser.role !== 'Enterprise Admin' && (
                  <button
                    type="button"
                    onClick={() => setIsVendorUnlocked(false)}
                    className="text-[11px] text-emerald-300 hover:text-white underline"
                  >
                    Lock Vendor Console
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Software Plan Tier Upgrade Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Plan 1: Evaluation Trial */}
            <div
              className={`bg-white rounded-xl p-5 border flex flex-col justify-between space-y-4 ${
                license.tier === 'trial' ? 'border-blue-600 shadow-sm' : 'border-slate-200'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">For Initial School Testing</span>
                  {license.tier === 'trial' && (
                    <span className="text-xs font-bold text-blue-700">Current Plan</span>
                  )}
                </div>
                <h3 className="text-base font-bold text-slate-900">Evaluation Trial Edition</h3>
                <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                  30 Days · 500 Students
                </div>
                <p className="text-xs text-slate-600">
                  Temporary evaluation environment for school onboarding, fee structure setup, and cashier training.
                </p>
                <div className="pt-2 space-y-1.5 text-xs text-slate-700 border-t border-slate-100">
                  <div>· Maximum 500 Student Profiles</div>
                  <div>· Standard Counter Fee Collection</div>
                  <div>· Barcode Student ID Card Preview</div>
                  <div>· Local JSON Snapshot Backups</div>
                </div>
              </div>

              <button
                type="button"
                disabled={!isVendorUnlocked}
                onClick={() => handleUpgradeSoftwarePlan('trial', 500, 30)}
                className={`w-full py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                  !isVendorUnlocked
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    : license.tier === 'trial'
                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                    : 'bg-slate-900 hover:bg-slate-800 text-white'
                }`}
              >
                {license.tier === 'trial' ? 'Reset 30-Day Trial Plan' : 'Switch to Trial Plan'}
              </button>
            </div>

            {/* Plan 2: Standard Academic Edition */}
            <div
              className={`bg-white rounded-xl p-5 border flex flex-col justify-between space-y-4 ${
                license.tier === 'standard' ? 'border-blue-600 shadow-sm' : 'border-slate-200'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-700">For Medium High Schools</span>
                  {license.tier === 'standard' && (
                    <span className="text-xs font-bold text-blue-700">Current Plan</span>
                  )}
                </div>
                <h3 className="text-base font-bold text-slate-900">Standard Academic Plan</h3>
                <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                  1 Year · 2,000 Students
                </div>
                <p className="text-xs text-slate-600">
                  Annual commercial license for established schools requiring multi-staff accounts and daily audit registers.
                </p>
                <div className="pt-2 space-y-1.5 text-xs text-slate-700 border-t border-slate-100">
                  <div>· Up to 2,000 Active Student Ledgers</div>
                  <div>· Multi-User RBAC (Admin, Cashier, Viewer)</div>
                  <div>· Bulk A4 Landscape ID Card PDF Export</div>
                  <div>· WhatsApp Due Notice Integration</div>
                </div>
              </div>

              <button
                type="button"
                disabled={!isVendorUnlocked}
                onClick={() => handleUpgradeSoftwarePlan('standard', 2000, 365)}
                className={`w-full py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                  !isVendorUnlocked
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    : 'bg-blue-700 hover:bg-blue-600 text-white'
                }`}
              >
                {license.tier === 'standard'
                  ? 'Renew Standard Plan (+1 Year)'
                  : 'Upgrade to Standard Plan'}
              </button>
            </div>

            {/* Plan 3: Enterprise Perpetual Edition */}
            <div
              className={`bg-white rounded-xl p-5 border flex flex-col justify-between space-y-4 ${
                license.tier === 'enterprise' ? 'border-emerald-600 shadow-sm' : 'border-slate-200'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-700">
                    For Large Institutions & Academies
                  </span>
                  {license.tier === 'enterprise' && (
                    <span className="text-xs font-bold text-emerald-700">Current Plan</span>
                  )}
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  Enterprise Perpetual Plan
                </h3>
                <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                  Lifetime · 10,000 Students
                </div>
                <p className="text-xs text-slate-600">
                  Unrestricted commercial deployment with lifetime validity, all functional modules enabled, and full capacity.
                </p>
                <div className="pt-2 space-y-1.5 text-xs text-slate-700 border-t border-slate-100">
                  <div>· 10,000+ Student Registration Capacity</div>
                  <div>· Lifetime Validity (Valid until 2099)</div>
                  <div>· All 8 Functional Modules Unlocked</div>
                  <div>· Priority Cryptographic Backup Recovery</div>
                </div>
              </div>

              <button
                type="button"
                disabled={!isVendorUnlocked}
                onClick={() => handleUpgradeSoftwarePlan('enterprise', 10000, 36500)}
                className={`w-full py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                  !isVendorUnlocked
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                }`}
              >
                {license.tier === 'enterprise'
                  ? 'Re-Verify Enterprise Perpetual Plan'
                  : 'Upgrade to Enterprise Perpetual'}
              </button>
            </div>
          </div>

          {/* Function & Module Upgrade Switches (Controlled by Enterprise Admin) */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Software Function & Module Upgrade Switches
                </h3>
                <p className="text-xs text-slate-500">
                  Enable or restrict core functional capabilities on this school workstation (Requires Enterprise Administrator authorization)
                </p>
              </div>
              <div className="text-xs font-mono text-slate-600">
                License Key: <strong className="text-slate-900">{license.licenseKey}</strong> ·{' '}
                <span>{daysRemaining > 3000 ? 'Perpetual' : `${daysRemaining} days left`}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {(
                [
                  {
                    key: 'feeCollection',
                    title: 'Counter Fee Collection & Receipts',
                    desc: 'Fast barcode cashier desk & dual thermal/A4 receipts'
                  },
                  {
                    key: 'barcodeIdCards',
                    title: 'Code-128 Barcode & QR ID Cards',
                    desc: 'CR80 landscape student ID card PDF & HTML generator'
                  },
                  {
                    key: 'whatsappAlerts',
                    title: 'WhatsApp Payment Due Reminders',
                    desc: 'Automated one-click parent due notice dispatch'
                  },
                  {
                    key: 'financialReports',
                    title: 'Financial & Collection Analytics',
                    desc: 'Daily cashier register, head-wise & class-wise reports'
                  },
                  {
                    key: 'cloudBackup',
                    title: 'Database Snapshot & Recovery',
                    desc: 'Encrypted JSON database export & point-in-time restore'
                  },
                  {
                    key: 'auditLogs',
                    title: 'Tamper-Evident Audit Trail',
                    desc: 'Chronological financial & security event tracking'
                  },
                  {
                    key: 'multiUserAccess',
                    title: 'Multi-Staff RBAC Workstations',
                    desc: 'Separate Administrator, Accountant, and Viewer logins'
                  },
                  {
                    key: 'unlimitedStudents',
                    title: 'High-Volume Student Capacity',
                    desc: 'Expand beyond standard 500-student institution cap'
                  }
                ] as { key: keyof LicenseFeatures; title: string; desc: string }[]
              ).map((mod) => {
                const isEnabled = license.features[mod.key];
                return (
                  <div
                    key={mod.key}
                    className={`p-3.5 rounded-lg border flex flex-col justify-between gap-3 ${
                      isEnabled ? 'bg-white border-slate-200' : 'bg-slate-50 border-slate-200 opacity-75'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900">{mod.title}</span>
                        <span
                          className={`text-[11px] font-semibold ${
                            isEnabled ? 'text-emerald-700' : 'text-slate-400'
                          }`}
                        >
                          {isEnabled ? 'Enabled' : 'Disabled'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">{mod.desc}</p>
                    </div>

                    <button
                      type="button"
                      disabled={!isVendorUnlocked}
                      onClick={() => handleToggleSoftwareFeature(mod.key)}
                      className={`w-full py-1.5 px-2.5 rounded text-xs font-semibold border transition-colors ${
                        !isVendorUnlocked
                          ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                          : isEnabled
                          ? 'bg-slate-100 hover:bg-red-50 text-slate-700 hover:text-red-700 border-slate-300'
                          : 'bg-blue-700 hover:bg-blue-600 text-white border-blue-700'
                      }`}
                    >
                      {isEnabled ? 'Disable Function' : 'Activate Function'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ROLE SECURITY & FINANCIAL LIMITS MATRIX */}
      {activeTab === 'permissions' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-200">
            <h2 className="text-sm font-bold text-slate-900">
              Role-Based Access Control (RBAC) & Financial Authority Matrix
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Clear separation between the vendor’s immutable Enterprise Administrator account and school operational roles
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">System Capability / Operation</th>
                  <th className="py-3 px-4">
                    <div className="text-slate-900 font-bold">Enterprise Admin</div>
                    <div className="text-[10px] text-amber-700 font-normal">
                      Software Vendor Only (Locked)
                    </div>
                  </th>
                  <th className="py-3 px-4">
                    <div className="text-blue-900 font-bold">School Administrator</div>
                    <div className="text-[10px] text-slate-500 font-normal">
                      Principal / Head Admin
                    </div>
                  </th>
                  <th className="py-3 px-4">
                    <div className="text-emerald-900 font-bold">Accountant</div>
                    <div className="text-[10px] text-slate-500 font-normal">
                      Fee Cashier / Accounts
                    </div>
                  </th>
                  <th className="py-3 px-4">
                    <div className="text-slate-900 font-bold">Viewer</div>
                    <div className="text-[10px] text-slate-500 font-normal">
                      Internal Auditor / Clerk
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {[
                  {
                    capability: 'Software Plan Upgrade, License Validity & Module Provisioning',
                    ent: 'Full Authority',
                    admin: 'Restricted (Vendor Only)',
                    acc: 'Restricted',
                    view: 'Restricted'
                  },
                  {
                    capability: 'Account Deletability & Profile Modification',
                    ent: 'Immutable (Locked)',
                    admin: 'Editable & Deletable',
                    acc: 'Editable & Deletable',
                    view: 'Editable & Deletable'
                  },
                  {
                    capability: 'Fee Collection Counter, Barcode Scan & Receipt Printing',
                    ent: 'Permitted',
                    admin: 'Full Access',
                    acc: 'Full Access',
                    view: 'Read-Only'
                  },
                  {
                    capability: 'Default Maximum Fee Concession / Discount Approval',
                    ent: 'Unlimited',
                    admin: 'Up to ₹25,000 (Configurable)',
                    acc: 'Up to ₹2,500 (Configurable)',
                    view: '₹0 (No Concession Rights)'
                  },
                  {
                    capability: 'Receipt Cancellation & Ledger Reversal',
                    ent: 'Permitted',
                    admin: 'Permitted',
                    acc: 'Configurable per Cashier',
                    view: 'Restricted'
                  },
                  {
                    capability: 'Class-wise Fee Structure & Billing Policy Setup',
                    ent: 'Permitted',
                    admin: 'Full Access',
                    acc: 'View Only',
                    view: 'Hidden'
                  },
                  {
                    capability: 'Add, Edit, Suspend or Delete School Staff Accounts',
                    ent: 'Permitted',
                    admin: 'Full School Staff Control',
                    acc: 'Hidden',
                    view: 'Hidden'
                  },
                  {
                    capability: 'Financial Audit Log & Database Backup / Restore',
                    ent: 'Full Access',
                    admin: 'Full Access',
                    acc: 'Hidden',
                    view: 'Reports View Only'
                  }
                ].map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-semibold text-slate-900">{row.capability}</td>
                    <td className="py-3 px-4 font-semibold text-slate-800">{row.ent}</td>
                    <td className="py-3 px-4 text-slate-700">{row.admin}</td>
                    <td className="py-3 px-4 text-slate-700">{row.acc}</td>
                    <td className="py-3 px-4 text-slate-500">{row.view}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADD / EDIT SCHOOL STAFF MODAL */}
      {isStaffModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-xl w-full border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold">
                  {editingUser ? `Edit School Staff Account (${editingUser.id})` : 'Add School Staff Account'}
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Configure workstation credentials, role assignment, and financial operational limits
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsStaffModalOpen(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveStaffForm} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. Ranjit Goswami"
                    value={formFullName}
                    onChange={(e) => setFormFullName(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-600"
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Workstation Username *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. ranjit_cashier"
                    value={formUsername}
                    onChange={(e) => setFormUsername(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono focus:outline-none focus:border-blue-600"
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    School Role Permission *
                  </label>
                  <select
                    value={formRole}
                    onChange={(e) => applyRoleDefaults(e.target.value as Role)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white font-semibold text-slate-800 focus:outline-none focus:border-blue-600"
                  >
                    <option value="Administrator">Administrator (School Admin)</option>
                    <option value="Accountant">Accountant (Fee Collection & Receipts)</option>
                    <option value="Viewer">Viewer (Read-Only Auditor)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Job Designation
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Senior Fee Cashier"
                    value={formDesignation}
                    onChange={(e) => setFormDesignation(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Department / Office
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Finance & Accounts Office"
                    value={formDepartment}
                    onChange={(e) => setFormDepartment(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Mobile Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. +91 98640 12345"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Official Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="e.g. staff@school.edu.in"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Max Fee Discount Approval Limit (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100000}
                    value={formMaxDiscount}
                    onChange={(e) => setFormMaxDiscount(Number(e.target.value))}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono tabular-nums focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              {/* Granular Operational Guardrails */}
              <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 space-y-2.5">
                <div className="font-bold text-slate-800">
                  Workstation Security & Financial Guardrails
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                    <input
                      type="checkbox"
                      checked={formCanCancelReceipts}
                      onChange={(e) => setFormCanCancelReceipts(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600"
                    />
                    <span>Allow Receipt Cancellation</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                    <input
                      type="checkbox"
                      checked={formCanExportReports}
                      onChange={(e) => setFormCanExportReports(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600"
                    />
                    <span>Allow CSV / PDF Exports</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                    <input
                      type="checkbox"
                      checked={formActive}
                      onChange={(e) => setFormActive(e.target.checked)}
                      className="rounded border-slate-300 text-emerald-600"
                    />
                    <span>Account Active for Login</span>
                  </label>
                </div>
              </div>

              <div className="text-[11px] text-slate-500">
                Note: The <strong>Enterprise Administrator</strong> role is reserved strictly for software plan and feature provisioning and cannot be assigned to school personnel.
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsStaffModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-600 text-white font-semibold"
                >
                  {editingUser ? 'Save Staff Changes' : 'Create Staff Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PASSWORD RESET MODAL */}
      {userToResetPassword && (
        <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Reset Workstation Password
              </h3>
              <button
                type="button"
                onClick={() => setUserToResetPassword(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Assign new offline workstation login credentials for{' '}
              <strong>{userToResetPassword.fullName}</strong> (
              <span className="font-mono">@{userToResetPassword.username}</span>).
            </p>

            <form onSubmit={handleConfirmPasswordReset} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  New Workstation Password *
                </label>
                <input
                  type="password"
                  value={newPasswordInput}
                  onChange={(e) => setNewPasswordInput(e.target.value)}
                  placeholder="Enter new password (min 4 chars)"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono focus:outline-none focus:border-blue-600"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setUserToResetPassword(null)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-600 text-white font-semibold"
                >
                  Update Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE STAFF CONFIRMATION MODAL */}
      {userToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full border border-slate-200 p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 text-red-600 font-bold text-sm">
                <Trash2 className="w-4 h-4 shrink-0" />
                <span>Delete School Staff Account?</span>
              </div>
              <button
                type="button"
                onClick={() => setUserToDelete(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to permanently delete the staff account for{' '}
              <strong className="text-slate-900">{userToDelete.fullName}</strong> (
              <span className="font-mono">@{userToDelete.username}</span> · {userToDelete.role})? Historical receipts and audit log entries recorded by this user will remain intact.
            </p>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 text-xs">
              <button
                type="button"
                onClick={() => setUserToDelete(null)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white font-semibold"
              >
                Confirm Delete Account
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
