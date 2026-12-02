import React, { useState } from 'react';
import {
  Lock,
  User as UserIcon,
  HardDrive,
  ShieldCheck,
  LogIn,
  Eye,
  EyeOff,
  Clock,
  ShieldAlert,
  Award,
  Phone,
  MessageSquare
} from 'lucide-react';
import { SchoolCrest } from './SchoolGraphics';
import { db } from '../services/db';
import { User, EnterpriseLicense } from '../types';
import { SchoolLicenseActivationModal } from './SchoolLicenseActivationModal';

interface LoginModalProps {
  onSuccess: () => void;
}

const CUSTOMER_CARE_NUMBER_DISPLAY = '+91 7578003487';
const CUSTOMER_CARE_WHATSAPP_RAW = '917578003487';

export const LoginModal: React.FC<LoginModalProps> = ({ onSuccess }) => {
  const settings = db.getSettings();
  const users = db.getUsers().filter((u) => !db.isEnterpriseAdminAccount(u));
  const [license, setLicense] = useState<EnterpriseLicense>(db.getLicense());
  const [showLicenseModal, setShowLicenseModal] = useState<boolean>(false);

  // Staff login states
  const [username, setUsername] = useState('accountant');
  const [password, setPassword] = useState('••••••••');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const daysRemaining = db.getDaysRemaining();
  const isExpired = daysRemaining < 0;
  const isPerpetual = license.validUntil.startsWith('209') || license.validUntil.startsWith('210');

  const handleStaffLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const user = users.find((u) => u.username.toLowerCase() === username.toLowerCase().trim());
    if (user && user.active) {
      db.setActiveUser(user);
      onSuccess();
    } else {
      setErrorMsg('Invalid school staff credentials or user account deactivated.');
    }
  };

  const handleQuickLogin = (u: User) => {
    db.setActiveUser(u);
    onSuccess();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950 flex items-center justify-center p-4">
      {/* Background Subtle Geometric Pattern */}
      <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:16px_16px]"></div>

      <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200 z-10 flex flex-col">
        {/* Header */}
        <div className="bg-slate-900 text-white p-5 text-center border-b-4 border-amber-500 relative">
          <div className="flex justify-center mb-2">
            <SchoolCrest size={56} customUrl={settings.logoUrl} />
          </div>
          <h1 className="text-base font-extrabold tracking-tight uppercase leading-tight">
            {settings.schoolName}
          </h1>
          <div className="text-xs font-assamese text-amber-300 font-medium mt-0.5">
            {settings.schoolNameAssamese}
          </div>

          {/* Software License Validity Status Banner */}
          <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-800/90 border border-slate-700 text-xs shadow-xs">
            {isExpired ? (
              <span className="flex items-center gap-1.5 text-red-400 font-bold">
                <ShieldAlert className="w-3.5 h-3.5 text-red-400" />
                <span>Validity Expired</span>
              </span>
            ) : isPerpetual ? (
              <span className="flex items-center gap-1.5 text-purple-300 font-semibold">
                <Award className="w-3.5 h-3.5 text-purple-400" />
                <span>Professional Perpetual License</span>
              </span>
            ) : license.isTrial ? (
              <span className="flex items-center gap-1.5 text-amber-300 font-semibold">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                <span>Trial Mode: {daysRemaining} days left</span>
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-emerald-300 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Professional Plan: Valid till {license.validUntil}</span>
              </span>
            )}

            <button
              type="button"
              onClick={() => setShowLicenseModal(true)}
              className="ml-1 text-[11px] bg-blue-600 hover:bg-blue-500 text-white font-bold px-2 py-0.5 rounded transition-colors"
            >
              School License
            </button>
          </div>
        </div>

        {/* STAFF LOGIN VIEW */}
        <form onSubmit={handleStaffLogin} className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              School Staff Username
            </label>
            <div className="relative">
              <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 font-semibold"
                placeholder="Enter accountant / admin username"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full pl-9 pr-9 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 font-mono"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs">
            <label className="flex items-center gap-2 cursor-pointer text-slate-600">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Remember this school workstation</span>
            </label>
            <span className="text-slate-400 text-[11px] font-mono">AY {settings.academicYear}</span>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 bg-blue-700 hover:bg-blue-600 text-white font-bold text-xs rounded-lg shadow-md transition-colors flex items-center justify-center gap-2"
          >
            <LogIn className="w-4 h-4" />
            <span>LOGIN TO SCHOOL WORKSTATION</span>
          </button>

          {/* Quick Staff Role Switcher */}
          <div className="pt-2 border-t border-slate-100">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 text-center">
              Quick School Staff Logins
            </div>
            <div className="grid grid-cols-3 gap-2">
              {users.slice(0, 3).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => handleQuickLogin(u)}
                  className="py-1.5 px-2 bg-slate-100 hover:bg-blue-50 hover:border-blue-300 text-slate-700 hover:text-blue-700 rounded border border-slate-200 text-center transition-colors"
                >
                  <div className="font-bold text-[11px]">{u.role}</div>
                  <div className="text-[9px] text-slate-500 font-mono">@{u.username}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Customer Care Support Strip */}
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-[11px] flex flex-wrap items-center justify-between gap-2 text-emerald-950">
            <span className="font-semibold">
              Customer Care / WhatsApp: <strong className="font-mono">{CUSTOMER_CARE_NUMBER_DISPLAY}</strong>
            </span>
            <div className="flex items-center gap-2">
              <a
                href="tel:+917578003487"
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-900 text-white font-bold text-[10px]"
              >
                <Phone className="w-3 h-3 text-amber-400" />
                <span>Call</span>
              </a>
              <a
                href={`https://wa.me/${CUSTOMER_CARE_WHATSAPP_RAW}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-600 text-white font-bold text-[10px]"
              >
                <MessageSquare className="w-3 h-3" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </form>

        {/* Offline Status Footer */}
        <div className="bg-slate-50 border-t border-slate-200 px-6 py-3 flex items-center justify-between text-[11px] text-slate-600">
          <div className="flex items-center gap-1.5 text-emerald-700 font-semibold">
            <HardDrive className="w-3.5 h-3.5 text-emerald-600" />
            <span>Local School Database: Ready</span>
          </div>
          <div className="text-slate-500 font-mono text-[10px]">
            Plan:{' '}
            <span className="text-slate-800 font-bold">
              {license.isTrial || license.tier === 'trial' ? 'TRIAL' : 'PROFESSIONAL'}
            </span>{' '}
            ({license.validUntil})
          </div>
        </div>
      </div>

      {/* School License & Key Activation Modal */}
      {showLicenseModal && (
        <SchoolLicenseActivationModal
          onClose={() => setShowLicenseModal(false)}
          onLicenseUpdated={(updated) => {
            setLicense(updated);
          }}
        />
      )}
    </div>
  );
};
