import React, { useState, useEffect } from 'react';
import {
  Shield,
  UserPlus,
  CheckCircle2,
  AlertCircle,
  Edit3,
  Trash2,
  Search,
  UserCheck,
  UserX,
  Sliders,
  X,
  History
} from 'lucide-react';
import { db } from '../services/db';
import { User, Role } from '../types';

interface UserManagementViewProps {
  onOpenVendorPortal?: () => void;
  onOpenLicenseModal?: () => void;
}

type StaffTab = 'accounts' | 'permissions';

export const UserManagementView: React.FC<UserManagementViewProps> = () => {
  const [users, setUsers] = useState<User[]>(db.getUsers());
  const [activeUser, setActiveUser] = useState<User>(db.getActiveUser());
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

  useEffect(() => {
    const refreshState = () => {
      const currUsers = db.getUsers();
      const currActive = db.getActiveUser();
      setUsers(currUsers);
      setActiveUser(currActive);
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

  // Count audit actions per user
  const auditLogs = db.getAuditLogs();
  const getUserActionCount = (u: User) => {
    return auditLogs.filter(
      (l) =>
        l.user.toLowerCase().includes(u.fullName.toLowerCase()) ||
        l.user.toLowerCase().includes(u.username.toLowerCase())
    ).length;
  };

  const totalStaffAuditEvents = schoolStaffUsers.reduce(
    (sum, u) => sum + getUserActionCount(u),
    0
  );

  return (
    <div className="flex-1 overflow-y-auto p-5 bg-slate-100 space-y-5">
      {/* Page Title & Actions */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Staff & Roles Management
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Manage school workstation accounts, staff permissions, and role-based financial operational limits
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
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

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-600 font-semibold">
            <span>Staff Activity & Guardrails</span>
            <History className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-emerald-700 font-mono tabular-nums mt-1">
            {totalStaffAuditEvents}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Logged workstation actions across school staff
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
          <span>School Staff Accounts ({schoolStaffUsers.length})</span>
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

      {/* TAB 1: SCHOOL STAFF ACCOUNTS */}
      {activeTab === 'accounts' && (
        <div className="space-y-5">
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

      {/* TAB 2: ROLE SECURITY & FINANCIAL LIMITS MATRIX */}
      {activeTab === 'permissions' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-200">
            <h2 className="text-sm font-bold text-slate-900">
              Role-Based Access Control (RBAC) & Financial Authority Matrix
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Operational permissions and financial guardrails across school staff roles
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">System Capability / Operation</th>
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
                    capability: 'Fee Collection Counter, Barcode Scan & Receipt Printing',
                    admin: 'Full Access',
                    acc: 'Full Access',
                    view: 'Read-Only'
                  },
                  {
                    capability: 'Default Maximum Fee Concession / Discount Approval',
                    admin: 'Up to ₹25,000 (Configurable)',
                    acc: 'Up to ₹2,500 (Configurable)',
                    view: '₹0 (No Concession Rights)'
                  },
                  {
                    capability: 'Receipt Cancellation & Ledger Reversal',
                    admin: 'Permitted',
                    acc: 'Configurable per Cashier',
                    view: 'Restricted'
                  },
                  {
                    capability: 'Class-wise Fee Structure & Billing Policy Setup',
                    admin: 'Full Access',
                    acc: 'View Only',
                    view: 'Hidden'
                  },
                  {
                    capability: 'Add, Edit, Suspend or Delete School Staff Accounts',
                    admin: 'Full School Staff Control',
                    acc: 'Hidden',
                    view: 'Hidden'
                  },
                  {
                    capability: 'Financial Audit Log & Database Backup / Restore',
                    admin: 'Full Access',
                    acc: 'Hidden',
                    view: 'Reports View Only'
                  }
                ].map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-semibold text-slate-900">{row.capability}</td>
                    <td className="py-3 px-4 text-slate-700 font-medium">{row.admin}</td>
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
