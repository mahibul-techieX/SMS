import React, { useState } from 'react';
import {
  Trash2,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Search
} from 'lucide-react';
import { db } from '../services/db';
import { Student } from '../types';

export const RecycleBinView: React.FC = () => {
  const [items, setItems] = useState<Student[]>(db.getRecycleBinStudents());
  const [searchQuery, setSearchQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [confirmEmpty, setConfirmEmpty] = useState(false);

  const refresh = () => {
    setItems(db.getRecycleBinStudents());
    window.dispatchEvent(new Event('schooldesk:user-changed'));
  };

  const handleRestore = (student: Student) => {
    db.restoreStudentFromRecycleBin(student.id);
    refresh();
    setNotice(`Restored ${student.name} (${student.id}) back to the active student directory.`);
    setTimeout(() => setNotice(''), 4000);
  };

  const handlePermanentDelete = (student: Student) => {
    db.permanentlyDeleteStudent(student.id);
    refresh();
    setNotice(`Permanently removed ${student.name} (${student.id}) from Recycle Bin.`);
    setTimeout(() => setNotice(''), 4000);
  };

  const handleEmptyBin = () => {
    db.emptyRecycleBin();
    refresh();
    setConfirmEmpty(false);
    setNotice('Recycle Bin emptied.');
    setTimeout(() => setNotice(''), 4000);
  };

  const filtered = items.filter((s) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      s.name.toLowerCase().includes(q) ||
      s.id.toLowerCase().includes(q) ||
      s.mobile.includes(q)
    );
  });

  return (
    <div className="flex-1 overflow-y-auto p-5 lg:p-6 bg-slate-100 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Recycle Bin</h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Recover accidentally removed student records or permanently purge obsolete entries
          </p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmEmpty(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            <span>Empty Recycle Bin ({items.length})</span>
          </button>
        )}
      </div>

      {notice && (
        <div className="px-4 py-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search deleted student name, ID, or mobile..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-900"
          />
        </div>
        <div className="text-xs text-slate-500 font-mono tabular-nums">
          {filtered.length} recycled record{filtered.length === 1 ? '' : 's'}
        </div>
      </div>

      {/* Recycled Records Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Student ID</th>
                <th className="py-3 px-4">Student Name</th>
                <th className="py-3 px-4">Class & Sec</th>
                <th className="py-3 px-4">Guardian Mobile</th>
                <th className="py-3 px-4">Deleted On</th>
                <th className="py-3 px-4 text-right">Recovery Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-slate-500">
                    <Trash2 className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <div className="text-sm font-semibold text-slate-700">
                      Recycle Bin is empty
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Student records deleted from the Students directory will appear here for safe recovery.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((student) => (
                  <tr key={student.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-mono font-semibold text-blue-700">
                      {student.id}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{student.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {student.guardianName || student.fatherName}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-medium">
                      Class {student.classNum}-{student.section}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600 tabular-nums">
                      {student.mobile}
                    </td>
                    <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                      {student.deletedAt
                        ? new Date(student.deletedAt).toLocaleString('en-IN')
                        : '—'}
                      {student.deletedBy && (
                        <div className="text-[10px] text-slate-400 font-sans">
                          by {student.deletedBy}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleRestore(student)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Restore</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePermanentDelete(student)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-red-50 text-red-700 border border-slate-300 hover:border-red-300 text-xs font-semibold transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete Permanently</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirm Empty Modal */}
      {confirmEmpty && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[1px] flex items-center justify-center p-4 modal-backdrop">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-5 space-y-4">
            <div className="flex items-center gap-2.5 text-red-700 font-bold text-sm">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span>Empty Recycle Bin?</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              This will permanently remove all <strong>{items.length}</strong> recycled student
              records. This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setConfirmEmpty(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleEmptyBin}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
              >
                Permanently Delete All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
