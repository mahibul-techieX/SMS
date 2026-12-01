import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  QrCode,
  CreditCard,
  Layers,
  Receipt,
  AlertTriangle,
  BarChart3,
  Shield,
  Save,
  Settings,
  History,
  Trash2,
  CalendarCheck,
  Database,
  X
} from 'lucide-react';
import { db } from '../services/db';

interface SidebarProps {
  activeView: string;
  onNavigate: (view: string) => void;
  onOpenErrorModal: () => void;
  onOpenEnterprisePortal?: () => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onNavigate,
  isOpenMobile,
  onCloseMobile
}) => {
  const [, setRefreshTick] = useState(0);

  useEffect(() => {
    const onUserChanged = () => setRefreshTick((t) => t + 1);
    window.addEventListener('schooldesk:user-changed', onUserChanged);
    return () => window.removeEventListener('schooldesk:user-changed', onUserChanged);
  }, []);

  const activeUser = db.getActiveUser();
  const isAdmin = activeUser.role === 'Administrator' || activeUser.role === 'Enterprise Admin';
  const isAccountant = activeUser.role === 'Accountant' || isAdmin;
  const recycleCount = db.getRecycleBinStudents().length;
  const totalStudents = db.getAllStudents().length;
  const totalTransactions = db.getAllTransactions().length;

  const navItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      allowed: true
    },
    {
      id: 'scan',
      label: 'Scan Student',
      icon: QrCode,
      allowed: true
    },
    {
      id: 'collect',
      label: 'Fee Collection',
      icon: CreditCard,
      allowed: isAccountant
    },
    {
      id: 'students',
      label: 'Students',
      icon: Users,
      allowed: true
    },
    {
      id: 'attendance',
      label: 'Attendance',
      icon: CalendarCheck,
      allowed: true
    },
    {
      id: 'dues',
      label: 'Due Management',
      icon: AlertTriangle,
      allowed: true
    },
    {
      id: 'transactions',
      label: 'Transactions',
      icon: Receipt,
      allowed: true
    },
    {
      id: 'structure',
      label: 'Fee Structure',
      icon: Layers,
      allowed: isAdmin
    },
    {
      id: 'reports',
      label: 'Reports',
      icon: BarChart3,
      allowed: true
    },
    {
      id: 'users',
      label: 'Staff & Roles',
      icon: Shield,
      allowed: isAdmin
    },
    {
      id: 'audit',
      label: 'Audit Log',
      icon: History,
      allowed: isAdmin
    },
    {
      id: 'recycle-bin',
      label: 'Recycle Bin',
      icon: Trash2,
      count: recycleCount > 0 ? recycleCount : undefined,
      allowed: isAdmin
    },
    {
      id: 'backup',
      label: 'Backup & Restore',
      icon: Save,
      allowed: isAdmin
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: Settings,
      allowed: isAdmin
    },
    {
      id: 'enterprise',
      label: 'Enterprise Admin',
      icon: Shield,
      allowed: activeUser.role === 'Enterprise Admin'
    }
  ];

  const handleSelect = (id: string) => {
    onNavigate(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <aside className="w-56 h-full bg-white border-r border-slate-200 flex flex-col justify-between shrink-0 select-none overflow-y-auto no-print">
      <div className="p-3">
        <div className="px-3 pb-2.5 pt-1 flex items-center justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            SCHOOL WORKSPACE
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="space-y-1">
          {navItems
            .filter((item) => item.allowed)
            .map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => handleSelect(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold border transition-colors ${
                    isActive
                      ? 'bg-blue-50 text-blue-800 border-blue-200'
                      : 'bg-white text-slate-600 border-transparent hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon
                      className={`w-[17px] h-[17px] shrink-0 ${
                        isActive ? 'text-blue-700' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.count !== undefined && (
                    <span className="text-[11px] font-mono tabular-nums text-slate-500">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
        </nav>
      </div>

      {/* Footer: Small Database Information Card */}
      <div className="p-3 border-t border-slate-200">
        <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs space-y-1.5">
          <div className="flex items-center justify-between text-slate-800 font-semibold">
            <span className="flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Local Database</span>
            </span>
            <span className="text-[11px] font-semibold text-emerald-700">Ready</span>
          </div>
          <div className="text-[11px] text-slate-500 flex items-center justify-between font-mono tabular-nums">
            <span>{totalStudents} students</span>
            <span>·</span>
            <span>{totalTransactions} receipts</span>
          </div>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent sidebar (from 1024px / lg) */}
      <div className="hidden lg:flex h-full shrink-0">{sidebarContent}</div>

      {/* Mobile / Tablet slide-over drawer (< 1024px) */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-50 h-full shadow-xl">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
