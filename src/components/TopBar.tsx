import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  LogOut,
  ChevronDown,
  Plus,
  Menu,
  Database,
  AlertTriangle,
  CheckCircle2,
  HardDrive,
  XCircle,
  CloudOff,
  Cloud,
  KeyRound,
  ShieldCheck,
  Clock
} from 'lucide-react';
import { db } from '../services/db';
import { User, Student, EnterpriseLicense } from '../types';
import { SchoolCrest } from './SchoolGraphics';
import { useBackupReminder } from '../services/backupReminderService';
import { isGoogleDriveConnected, subscribeDriveAuth } from '../services/googleDriveService';

interface TopBarProps {
  activeView: string;
  onNavigate: (view: string, studentId?: string) => void;
  onOpenAddStudent: () => void;
  onOpenDueReport: () => void;
  onLogout: () => void;
  onOpenLicenseModal?: () => void;
  onToggleSidebar: () => void;
  dbError?: string | null;
  onClearDbError?: () => void;
}

function formatCountdownText(validUntil: string): string {
  if (validUntil.startsWith('209') || validUntil.startsWith('210')) {
    return 'Lifetime';
  }
  const target = new Date(`${validUntil}T23:59:59`).getTime();
  const diff = target - Date.now();
  if (Number.isNaN(target) || diff <= 0) {
    return '00d 00h 00m 00s (Expired)';
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return `${String(days).padStart(2, '0')}d ${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;
}

export const TopBar: React.FC<TopBarProps> = ({
  onNavigate,
  onOpenAddStudent,
  onLogout,
  onOpenLicenseModal,
  onToggleSidebar,
  dbError,
  onClearDbError
}) => {
  const [settings, setSettings] = useState(db.getSettings());
  const [activeUser, setActiveUser] = useState<User>(db.getActiveUser());
  const [users, setUsers] = useState<User[]>(db.getUsers());
  const [license, setLicense] = useState<EnterpriseLicense>(db.getLicense());
  const [countdownText, setCountdownText] = useState<string>(() =>
    formatCountdownText(db.getLicense().validUntil)
  );
  const [driveConnected, setDriveConnected] = useState<boolean>(() => isGoogleDriveConnected());
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<Student[]>([]);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState<boolean>(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const { isOverdue, formattedDate } = useBackupReminder();
  const isAdmin = activeUser.role === 'Administrator' || activeUser.role === 'Enterprise Admin';
  const planDisplayName = license.isTrial || license.tier === 'trial' ? 'Trial' : 'Professional';

  useEffect(() => {
    const syncState = () => {
      const currLic = db.getLicense();
      setUsers(db.getUsers());
      setActiveUser(db.getActiveUser());
      setSettings(db.getSettings());
      setLicense(currLic);
      setCountdownText(formatCountdownText(currLic.validUntil));
      setDriveConnected(isGoogleDriveConnected());
    };
    window.addEventListener('schooldesk:user-changed', syncState);
    window.addEventListener('schooldesk:license-updated', syncState);
    window.addEventListener('storage', syncState);
    const unsubDrive = subscribeDriveAuth(() => {
      setDriveConnected(isGoogleDriveConnected());
    });
    const interval = setInterval(syncState, 1000);
    return () => {
      window.removeEventListener('schooldesk:user-changed', syncState);
      window.removeEventListener('schooldesk:license-updated', syncState);
      window.removeEventListener('storage', syncState);
      unsubDrive();
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    if (!query.trim()) {
      setSearchResults([]);
      setIsSearchOpen(false);
      return;
    }
    const q = query.toLowerCase().trim();
    const matches = db.getAllStudents().filter(
      (s) =>
        s.id.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        (s.nameAssamese && s.nameAssamese.toLowerCase().includes(q)) ||
        s.mobile.includes(q) ||
        s.admissionNo.toLowerCase().includes(q) ||
        String(s.rollNo) === q
    );
    setSearchResults(matches.slice(0, 6));
    setIsSearchOpen(true);
  };

  const handleSelectSearchResult = (studentId: string) => {
    setSearchQuery('');
    setIsSearchOpen(false);
    onNavigate('profile', studentId);
  };

  const handleSwitchUser = (user: User) => {
    if (!user.active) return;
    db.setActiveUser(user);
    setActiveUser(db.getActiveUser());
    setUsers(db.getUsers());
    setIsUserMenuOpen(false);
  };

  return (
    <header className="shrink-0 z-30 select-none no-print">
      {/* Main Dark Navy Header (slate-900, 16px vertical padding, 16-24px horizontal, ~76-80px height) */}
      <div className="bg-slate-900 text-white py-4 px-4 lg:px-6 min-h-[76px] flex items-center justify-between gap-4 border-b border-slate-800">
        {/* Left: Mobile Hamburger + School Branding */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label="Toggle sidebar navigation"
            className="lg:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-3 min-w-0 text-left rounded-lg hover:opacity-95 transition-opacity"
          >
            <div className="w-9 h-9 rounded-full bg-white/10 border border-slate-700 overflow-hidden flex items-center justify-center shrink-0 p-0.5">
              {settings.logoUrl ? (
                <img
                  src={settings.logoUrl}
                  alt={settings.schoolName}
                  className="w-full h-full object-contain rounded-full"
                />
              ) : (
                <SchoolCrest size={32} />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-base font-bold text-white leading-tight truncate max-w-[180px] sm:max-w-[260px] lg:max-w-[320px]">
                {settings.schoolName}
              </div>
              <div className="text-xs text-slate-400 leading-tight mt-0.5 truncate">
                SchoolDesk · {settings.academicYear}
              </div>
            </div>
          </button>
        </div>

        {/* Center: Search Field (visible from 768px / md) */}
        <div ref={searchRef} className="relative hidden md:block flex-1 max-w-md mx-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search student ID, name, roll no, mobile..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              onFocus={() => searchQuery.trim() && setIsSearchOpen(true)}
              className="w-full bg-slate-800 text-white placeholder-slate-400 text-sm rounded-lg pl-9 pr-3 py-2 border border-slate-700 focus:border-blue-500"
            />
          </div>

          {/* Floating Search Results Panel (320px wide, white, shadow, 8px radius) */}
          {isSearchOpen && (
            <div className="absolute left-0 mt-1.5 w-80 bg-white text-slate-900 rounded-lg shadow-xl border border-slate-200 overflow-hidden z-50">
              <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 flex items-center justify-between">
                <span className="truncate">Matches for "{searchQuery}"</span>
                <span className="text-slate-400 font-mono shrink-0 ml-2">{searchResults.length}</span>
              </div>
              {searchResults.length === 0 ? (
                <div className="px-3 py-4 text-xs text-slate-500 text-center">
                  No matching student records found.
                </div>
              ) : (
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                  {searchResults.map((s) => {
                    const due = db.calculateStudentDueSync(s.id);
                    return (
                      <button
                        type="button"
                        key={s.id}
                        onClick={() => handleSelectSearchResult(s.id)}
                        className="w-full text-left px-3 py-2.5 hover:bg-slate-50 flex items-center justify-between gap-2 transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            {s.name}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                            <span className="font-mono text-blue-700 font-semibold">{s.id}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              Class {s.classNum}-{s.section}
                            </span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div
                            className={`text-xs font-mono font-bold tabular-nums ${
                              due > 0 ? 'text-red-600' : 'text-emerald-600'
                            }`}
                          >
                            ₹{due.toLocaleString('en-IN')}
                          </div>
                          <div className="text-[10px] text-slate-400">Due</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: License Key Info, New Admission (Admin only), User Info (xl+), Sign Out */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* License Key Info Badge in Header */}
          <button
            type="button"
            onClick={() => {
              if (onOpenLicenseModal) {
                onOpenLicenseModal();
              } else {
                onNavigate('settings');
              }
            }}
            title={`Active License Key: ${license.licenseKey} · Plan: ${planDisplayName} · Valid till ${license.validUntil} · Countdown: ${countdownText}`}
            className="hidden lg:flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-800 border border-slate-700 hover:border-amber-400/60 transition-colors text-left"
          >
            <div className="w-7 h-7 rounded-md bg-amber-400/15 border border-amber-400/30 flex items-center justify-center shrink-0">
              <KeyRound className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <span
                  className={`text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.2 rounded ${
                    planDisplayName === 'Professional'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-amber-400/20 text-amber-300 border border-amber-400/30'
                  }`}
                >
                  {planDisplayName}
                </span>
                <span className="text-[11px] font-mono text-slate-200 font-semibold">
                  {license.licenseKey}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-400 mt-0.5">
                <span>Valid till {license.validUntil}</span>
                <span aria-hidden="true">·</span>
                <span className="text-amber-300 font-bold tabular-nums flex items-center gap-1">
                  <Clock className="w-2.5 h-2.5" />
                  <span>{countdownText}</span>
                </span>
              </div>
            </div>
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAddStudent}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>New Admission</span>
            </button>
          )}

          {/* User Profile & Role Switcher */}
          <div ref={userMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
              className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-800 border border-transparent hover:border-slate-700 transition-colors text-left"
              title={`${activeUser.fullName} (${activeUser.role})`}
            >
              <div className="w-8 h-8 rounded-full bg-blue-700 text-white flex items-center justify-center text-xs font-bold shrink-0">
                {activeUser.fullName.charAt(0)}
              </div>
              <div className="hidden xl:block leading-tight">
                <div className="text-xs font-semibold text-white whitespace-nowrap">
                  {activeUser.fullName}
                </div>
                <div className="text-[11px] text-slate-400 whitespace-nowrap">
                  {activeUser.role}
                </div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block shrink-0" />
            </button>

            {isUserMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-60 bg-white text-slate-900 rounded-lg shadow-xl border border-slate-200 p-1.5 z-50 text-xs">
                <div className="px-2.5 py-2 border-b border-slate-100">
                  <div className="font-semibold text-slate-900">{activeUser.fullName}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {activeUser.role} · <span className="font-mono">@{activeUser.username}</span>
                  </div>
                </div>

                <div className="py-1">
                  <div className="px-2.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Switch School Staff Account
                  </div>
                  {users
                    .filter((u) => !db.isEnterpriseAdminAccount(u) && u.active)
                    .map((u) => (
                      <button
                        type="button"
                        key={u.id}
                        onClick={() => handleSwitchUser(u)}
                        className={`w-full text-left px-2.5 py-2 rounded-md flex items-center justify-between transition-colors ${
                          activeUser.id === u.id
                            ? 'bg-blue-50 text-blue-800 font-semibold'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="truncate">{u.fullName}</div>
                          <div className="text-[10px] text-slate-400">
                            {u.role} · @{u.username}
                          </div>
                        </div>
                        {activeUser.id === u.id && (
                          <span className="text-blue-700 font-bold shrink-0 ml-2">✓</span>
                        )}
                      </button>
                    ))}
                </div>

                {onOpenLicenseModal && (
                  <div className="border-t border-slate-100 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        onOpenLicenseModal();
                      }}
                      className="w-full text-left px-2.5 py-2 rounded-md text-slate-700 hover:bg-slate-50 font-medium"
                    >
                      Workstation License Info
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sign Out Button */}
          <button
            type="button"
            onClick={onLogout}
            title="Sign out"
            aria-label="Sign out"
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-700/70 transition-colors shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Connection & Recovery Status Strip */}
      {dbError ? (
        <div className="bg-red-50 border-b border-red-200 px-4 lg:px-6 py-1.5 flex items-center justify-between gap-3 text-xs text-red-800">
          <div className="flex items-center gap-2 min-w-0">
            <XCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
            <span className="font-semibold truncate">{dbError}</span>
          </div>
          {onClearDbError && (
            <button
              type="button"
              onClick={onClearDbError}
              className="text-xs font-semibold text-red-700 hover:text-red-900 underline shrink-0"
            >
              Dismiss
            </button>
          )}
        </div>
      ) : (
        <div
          className={`px-4 lg:px-6 py-1.5 border-b flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs ${
            isOverdue
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-emerald-50/70 border-emerald-200/80 text-emerald-900'
          }`}
        >
          {/* Left: Database Connection Status & License Key Summary */}
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            {isOverdue ? (
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            )}
            <span className="font-medium truncate">
              {isOverdue
                ? 'School database connected · Backup attention required'
                : 'Connected to local school database'}
            </span>
            <span className="hidden sm:inline text-slate-400" aria-hidden="true">
              ·
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 text-slate-600 font-mono text-[11px] tabular-nums">
              <Database className="w-3 h-3 text-slate-500" />
              {db.getAllStudents().length}/{license.maxStudents.toLocaleString('en-IN')} students
            </span>
            <span className="hidden md:inline text-slate-400" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={() => {
                if (onOpenLicenseModal) {
                  onOpenLicenseModal();
                } else {
                  onNavigate('settings');
                }
              }}
              className="hidden md:inline-flex items-center gap-1.5 text-[11px] font-semibold text-blue-800 hover:text-blue-950 transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-blue-700" />
              <span>Key:</span>
              <span className="font-mono font-bold">{license.licenseKey}</span>
              <span>·</span>
              <span className="font-bold text-slate-900">{planDisplayName}</span>
              <span>·</span>
              <span className="text-slate-700">Valid till {license.validUntil}</span>
              <span>·</span>
              <span className="font-mono font-bold text-emerald-800 tabular-nums">
                {countdownText}
              </span>
            </button>
          </div>

          {/* Right: Backup Status & Google Drive Live Connection Notice */}
          <div className="flex items-center gap-3 text-[11px] text-slate-600">
            <button
              type="button"
              onClick={() => onNavigate('backup')}
              className="inline-flex items-center gap-1.5 hover:text-blue-700 font-medium transition-colors"
            >
              <HardDrive className="w-3.5 h-3.5 text-slate-500" />
              <span>
                Last backup: <strong className="font-mono">{formattedDate}</strong>
              </span>
            </button>
            <span className="hidden md:inline text-slate-300" aria-hidden="true">
              |
            </span>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="hidden md:inline-flex items-center gap-1 hover:text-blue-700 transition-colors"
              title="Click to manage Google Drive backup connection in School Settings"
            >
              {driveConnected ? (
                <>
                  <Cloud className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-800 font-semibold">Google Drive sync: Connected</span>
                </>
              ) : (
                <>
                  <CloudOff className="w-3.5 h-3.5 text-slate-400" />
                  <span>Google Drive sync: Connect in Settings</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
