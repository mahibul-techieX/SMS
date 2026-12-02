import React, { useState, useEffect } from 'react';
import { db } from './services/db';
import { Student, PaymentTransaction } from './types';
import { TopBar } from './components/TopBar';
import { Sidebar } from './components/Sidebar';
import { LoginModal } from './components/LoginModal';
import { ReceiptPrintModal } from './components/ReceiptPrintModal';
import { StudentIDCardModal } from './components/StudentIDCardModal';
import { AddEditStudentModal } from './components/AddEditStudentModal';
import { DashboardView } from './views/DashboardView';
import { ScanStudentView } from './views/ScanStudentView';
import { FeeCollectionFastView } from './views/FeeCollectionFastView';
import { StudentFeeProfileView } from './views/StudentFeeProfileView';
import { StudentsListView } from './views/StudentsListView';
import { DueManagementView } from './views/DueManagementView';
import { TransactionsListView } from './views/TransactionsListView';
import { StudentLedgerView } from './views/StudentLedgerView';
import { FeeStructureView } from './views/FeeStructureView';
import { ReportsView } from './views/ReportsView';
import { UserManagementView } from './views/UserManagementView';
import { AuditLogView } from './views/AuditLogView';
import { BackupRestoreView } from './views/BackupRestoreView';
import { SettingsView } from './views/SettingsView';
import { AttendanceView } from './views/AttendanceView';
import { RecycleBinView } from './views/RecycleBinView';
import { ErrorDemoModal } from './views/ErrorDemoModal';
import { EnterprisePartnerPortal } from './views/EnterprisePartnerPortal';
import { SchoolLicenseActivationModal } from './components/SchoolLicenseActivationModal';

export default function App() {
  // Separate Vendor Portal Software Mode (Only accessible on vendor's PC via URL ?vendor=1 / #vendor or Ctrl+Shift+Alt+V)
  const [portalMode, setPortalMode] = useState<'school' | 'enterprise_partner'>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (
        params.get('vendor') === '1' ||
        params.get('portal') === 'vendor' ||
        window.location.hash === '#vendor' ||
        localStorage.getItem('sra_vendor_pc_mode_v1') === 'true'
      ) {
        return 'enterprise_partner';
      }
    } catch {
      // default to school workstation
    }
    return 'school';
  });
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(true);
  const [activeView, setActiveView] = useState<string>('dashboard');
  const [selectedStudentId, setSelectedStudentId] = useState<string>('SRA26-001');

  // Modals
  const [showAddStudentModal, setShowAddStudentModal] = useState<boolean>(false);
  const [studentToEdit, setStudentToEdit] = useState<Student | undefined>(undefined);
  const [activeTransaction, setActiveTransaction] = useState<PaymentTransaction | null>(null);
  const [showReceiptModal, setShowReceiptModal] = useState<boolean>(false);
  const [studentForIDCard, setStudentForIDCard] = useState<Student | undefined>(undefined);
  const [showIDCardModal, setShowIDCardModal] = useState<boolean>(false);
  const [showErrorModal, setShowErrorModal] = useState<boolean>(false);
  const [showLicenseModal, setShowLicenseModal] = useState<boolean>(false);
  const [isSidebarOpenMobile, setIsSidebarOpenMobile] = useState<boolean>(false);

  // Check URL parameters for receipt verification on load
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const verifyReceiptNo = params.get('verify') || params.get('receipt');
      if (verifyReceiptNo) {
        let tx = db.getTransactionByReceipt(verifyReceiptNo);
        if (!tx) {
          tx = db.getAllTransactions().find(
            (t) => t.receiptNo.toLowerCase() === verifyReceiptNo.toLowerCase()
          );
        }
        if (!tx && params.get('student') && params.get('amount')) {
          const studentId = params.get('student')!;
          const student = db.getStudentById(studentId);
          tx = {
            receiptNo: verifyReceiptNo,
            date: params.get('date') || new Date().toISOString(),
            studentId: studentId,
            studentName: student?.name || 'Verified Student',
            classNum: student?.classNum || 5,
            section: student?.section || 'A',
            academicYear: student?.academicYear || '2026-2027',
            items: [
              {
                feeCategory: 'Tuition Fee',
                assignedAmount: Number(params.get('amount')),
                amountPaid: Number(params.get('amount')),
                remainingDue: 0
              }
            ],
            grossAmount: Number(params.get('amount')),
            discountAmount: 0,
            discountType: 'fixed',
            netAmountPaid: Number(params.get('amount')),
            paymentMethod: 'UPI',
            receivedBy: 'Chief Accounts Officer',
            previousOutstanding: 0,
            remainingOutstanding: 0,
            status: 'Completed'
          };
        }
        if (tx) {
          setActiveTransaction(tx);
          setShowReceiptModal(true);
        }
      }
    } catch (err) {
      console.error('Error reading verification param', err);
    }
  }, []);

  // Global Keyboard Shortcuts (F1 - F9, ESC, plus secret Vendor PC shortcut Ctrl+Shift+Alt+V)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.altKey && (e.key === 'V' || e.key === 'v')) {
        e.preventDefault();
        setPortalMode((prev) => {
          const next = prev === 'enterprise_partner' ? 'school' : 'enterprise_partner';
          if (next === 'enterprise_partner') {
            localStorage.setItem('sra_vendor_pc_mode_v1', 'true');
          } else {
            localStorage.removeItem('sra_vendor_pc_mode_v1');
          }
          return next;
        });
        return;
      }

      switch (e.key) {
        case 'F1':
          e.preventDefault();
          setActiveView('dashboard');
          break;
        case 'F2':
          e.preventDefault();
          setActiveView('scan');
          break;
        case 'F3':
          e.preventDefault();
          setActiveView('collect');
          break;
        case 'F5':
          e.preventDefault();
          setActiveView('students');
          break;
        case 'F6':
          e.preventDefault();
          setActiveView('reports');
          break;
        case 'F7':
          e.preventDefault();
          setActiveView('transactions');
          break;
        case 'F8':
          e.preventDefault();
          setActiveView('dues');
          break;
        case 'F9':
          e.preventDefault();
          window.print();
          break;
        case 'Escape':
          if (showReceiptModal) setShowReceiptModal(false);
          else if (showAddStudentModal) setShowAddStudentModal(false);
          else if (showIDCardModal) setShowIDCardModal(false);
          else if (showErrorModal) setShowErrorModal(false);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showReceiptModal, showAddStudentModal, showIDCardModal, showErrorModal]);

  const handleNavigate = (view: string, studentId?: string) => {
    if (studentId) {
      setSelectedStudentId(studentId);
    }
    setActiveView(view);
  };

  const handleStudentFoundFromScan = (studentId: string) => {
    setSelectedStudentId(studentId);
    setActiveView('collect');
  };

  const handlePaymentSuccess = (transaction: PaymentTransaction) => {
    setActiveTransaction(transaction);
    setShowReceiptModal(true);
  };

  const handleOpenAddStudent = () => {
    setStudentToEdit(undefined);
    setShowAddStudentModal(true);
  };

  const handleEditStudent = (student: Student) => {
    setStudentToEdit(student);
    setShowAddStudentModal(true);
  };

  const handleStudentSaved = (student: Student, shouldPrintID?: boolean) => {
    setShowAddStudentModal(false);
    setSelectedStudentId(student.id);
    if (shouldPrintID) {
      setStudentForIDCard(student);
      setShowIDCardModal(true);
    } else {
      setActiveView('profile');
    }
  };

  const handleViewReceipt = (tx: PaymentTransaction) => {
    setActiveTransaction(tx);
    setShowReceiptModal(true);
  };

  const handlePrintIDCard = (student: Student) => {
    setStudentForIDCard(student);
    setShowIDCardModal(true);
  };

  const handleOpenBulkIDCards = () => {
    setStudentForIDCard(undefined);
    setShowIDCardModal(true);
  };

  // Separate Independent Enterprise Partner & Support Portal (Dedicated Vendor PC Software)
  if (portalMode === 'enterprise_partner') {
    return (
      <EnterprisePartnerPortal
        onReturnToSchool={() => {
          localStorage.removeItem('sra_vendor_pc_mode_v1');
          setPortalMode('school');
        }}
      />
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-100 overflow-hidden font-sans select-none">
      {/* Top Application Bar + Status Strip */}
      <TopBar
        activeView={activeView}
        onNavigate={handleNavigate}
        onOpenAddStudent={handleOpenAddStudent}
        onOpenDueReport={() => setActiveView('dues')}
        onLogout={() => setIsLoggedIn(false)}
        onOpenLicenseModal={() => setShowLicenseModal(true)}
        onToggleSidebar={() => setIsSidebarOpenMobile((prev) => !prev)}
      />

      {/* Main Desktop Viewport with Independently Scrollable Left Sidebar */}
      <div className="flex-1 flex overflow-hidden">
        <Sidebar
          activeView={activeView}
          onNavigate={handleNavigate}
          onOpenErrorModal={() => setShowErrorModal(true)}
          isOpenMobile={isSidebarOpenMobile}
          onCloseMobile={() => setIsSidebarOpenMobile(false)}
        />

        {/* Dynamic View Canvas */}
        <main className="flex-1 flex flex-col overflow-hidden bg-slate-100 relative">
          {activeView === 'dashboard' && (
            <DashboardView
              onNavigate={handleNavigate}
              onOpenAddStudent={handleOpenAddStudent}
              onViewReceipt={handleViewReceipt}
            />
          )}

          {activeView === 'scan' && (
            <ScanStudentView
              onStudentFound={handleStudentFoundFromScan}
              onOpenAddStudent={handleOpenAddStudent}
              onOpenSearch={() => setActiveView('students')}
            />
          )}

          {activeView === 'collect' && (
            <FeeCollectionFastView
              initialStudentId={selectedStudentId}
              onPaymentSuccess={handlePaymentSuccess}
              onCancel={() => setActiveView('dashboard')}
              onSelectAnotherStudent={() => setActiveView('scan')}
            />
          )}

          {activeView === 'profile' && (
            <StudentFeeProfileView
              studentId={selectedStudentId}
              onBack={() => setActiveView('students')}
              onCollectFee={(id) => {
                setSelectedStudentId(id);
                setActiveView('collect');
              }}
              onViewLedger={(id) => {
                setSelectedStudentId(id);
                setActiveView('ledger');
              }}
              onEditStudent={handleEditStudent}
              onViewReceipt={handleViewReceipt}
            />
          )}

          {activeView === 'students' && (
            <StudentsListView
              onViewProfile={(id) => {
                setSelectedStudentId(id);
                setActiveView('profile');
              }}
              onCollectFee={(id) => {
                setSelectedStudentId(id);
                setActiveView('collect');
              }}
              onViewLedger={(id) => {
                setSelectedStudentId(id);
                setActiveView('ledger');
              }}
              onEditStudent={handleEditStudent}
              onPrintIDCard={handlePrintIDCard}
              onOpenAddStudent={handleOpenAddStudent}
              onOpenBulkIDCards={handleOpenBulkIDCards}
            />
          )}

          {activeView === 'dues' && (
            <DueManagementView
              onViewProfile={(id) => {
                setSelectedStudentId(id);
                setActiveView('profile');
              }}
              onCollectFee={(id) => {
                setSelectedStudentId(id);
                setActiveView('collect');
              }}
            />
          )}

          {activeView === 'attendance' && <AttendanceView />}

          {activeView === 'recycle-bin' && <RecycleBinView />}

          {activeView === 'transactions' && (
            <TransactionsListView onViewReceipt={handleViewReceipt} />
          )}

          {activeView === 'ledger' && (
            <StudentLedgerView
              studentId={selectedStudentId}
              onBack={() => setActiveView('profile')}
              onCollectFee={(id) => {
                setSelectedStudentId(id);
                setActiveView('collect');
              }}
            />
          )}

          {activeView === 'structure' && <FeeStructureView />}

          {activeView === 'reports' && <ReportsView />}

          {activeView === 'users' && (
            <UserManagementView
              onOpenLicenseModal={() => setShowLicenseModal(true)}
            />
          )}

          {activeView === 'audit' && <AuditLogView />}

          {activeView === 'backup' && <BackupRestoreView />}

          {activeView === 'settings' && <SettingsView />}
        </main>
      </div>

      {/* Login Screen Modal if user logged out */}
      {!isLoggedIn && (
        <LoginModal
          onSuccess={() => setIsLoggedIn(true)}
        />
      )}

      {/* Official Receipt Print Preview Modal */}
      {showReceiptModal && activeTransaction && (
        <ReceiptPrintModal
          transaction={activeTransaction}
          onClose={() => setShowReceiptModal(false)}
          onScanNext={() => {
            setShowReceiptModal(false);
            setActiveView('scan');
          }}
        />
      )}

      {/* Student ID Card Print Modal */}
      {showIDCardModal && (
        <StudentIDCardModal
          initialStudent={studentForIDCard}
          onClose={() => setShowIDCardModal(false)}
        />
      )}

      {/* Add / Edit Student Registration Modal */}
      {showAddStudentModal && (
        <AddEditStudentModal
          studentToEdit={studentToEdit}
          onClose={() => setShowAddStudentModal(false)}
          onSaved={handleStudentSaved}
        />
      )}

      {/* School License & Key Activation Modal */}
      {showLicenseModal && (
        <SchoolLicenseActivationModal
          onClose={() => setShowLicenseModal(false)}
          onLicenseUpdated={() => {
            // Refreshes license
          }}
        />
      )}

      {/* Error & Edge States Simulator Modal */}
      {showErrorModal && <ErrorDemoModal onClose={() => setShowErrorModal(false)} />}
    </div>
  );
}
