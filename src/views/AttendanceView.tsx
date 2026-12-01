import React, { useState, useMemo, useEffect } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  UserCheck,
  UserX,
  Clock,
  Save
} from 'lucide-react';
import { db } from '../services/db';
import { ALL_CLASSES, DailyAttendanceRecord, SchoolClass } from '../types';

export const AttendanceView: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );
  const [selectedClass, setSelectedClass] = useState<SchoolClass>(5);
  const [selectedSection, setSelectedSection] = useState<'A' | 'B' | 'C'>('A');
  const [records, setRecords] = useState<DailyAttendanceRecord[]>([]);
  const [savedNotice, setSavedNotice] = useState<string>('');

  const allStudents = useMemo(() => db.getAllStudents(), []);

  const classStudents = useMemo(() => {
    return allStudents
      .filter(
        (s) =>
          String(s.classNum) === String(selectedClass) &&
          s.section.toUpperCase() === selectedSection.toUpperCase() &&
          s.status === 'Active'
      )
      .sort((a, b) => a.rollNo - b.rollNo);
  }, [allStudents, selectedClass, selectedSection]);

  useEffect(() => {
    const loaded = db.getAttendanceForDate(selectedDate, selectedClass, selectedSection);
    setRecords(loaded);
  }, [selectedDate, selectedClass, selectedSection]);

  const handleStatusChange = (
    studentId: string,
    status: DailyAttendanceRecord['status']
  ) => {
    setRecords((prev) =>
      prev.map((r) => (r.studentId === studentId ? { ...r, status } : r))
    );
  };

  const handleRemarksChange = (studentId: string, remarks: string) => {
    setRecords((prev) =>
      prev.map((r) => (r.studentId === studentId ? { ...r, remarks } : r))
    );
  };

  const handleMarkAllPresent = () => {
    setRecords((prev) => prev.map((r) => ({ ...r, status: 'Present' })));
  };

  const handleSaveAttendance = () => {
    db.saveAttendanceRecords(records);
    setSavedNotice(
      `Attendance saved for Class ${selectedClass}-${selectedSection} (${selectedDate}).`
    );
    setTimeout(() => setSavedNotice(''), 3500);
  };

  const presentCount = records.filter((r) => r.status === 'Present').length;
  const absentCount = records.filter((r) => r.status === 'Absent').length;
  const lateCount = records.filter((r) => r.status === 'Late').length;
  const attendancePct =
    records.length > 0 ? Math.round(((presentCount + lateCount) / records.length) * 100) : 0;

  return (
    <div className="flex-1 overflow-y-auto p-5 lg:p-6 bg-slate-100 space-y-5">
      {/* Page Header & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Daily Student Attendance
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Record daily class roll call and maintain local attendance registers
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleMarkAllPresent}
            disabled={records.length === 0}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold transition-colors disabled:opacity-50"
          >
            <UserCheck className="w-4 h-4 text-emerald-600" />
            <span>Mark All Present</span>
          </button>

          <button
            type="button"
            onClick={handleSaveAttendance}
            disabled={records.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>Save Attendance</span>
          </button>
        </div>
      </div>

      {savedNotice && (
        <div className="px-4 py-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* Filter Bar & Summary Strip */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-6 bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[140px]">
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Date</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900"
            />
          </div>

          <div className="flex-1 min-w-[130px]">
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Class</label>
            <select
              value={String(selectedClass)}
              onChange={(e) => {
                const v = e.target.value;
                setSelectedClass(v === 'ANKUR' || v === 'MUKUL' ? v : Number(v));
              }}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-slate-900"
            >
              {ALL_CLASSES.map((c) => (
                <option key={String(c)} value={String(c)}>
                  Class {c}
                </option>
              ))}
            </select>
          </div>

          <div className="w-28">
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Section</label>
            <select
              value={selectedSection}
              onChange={(e) => setSelectedSection(e.target.value as 'A' | 'B' | 'C')}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-slate-900"
            >
              <option value="A">Sec A</option>
              <option value="B">Sec B</option>
              <option value="C">Sec C</option>
            </select>
          </div>
        </div>

        <div className="xl:col-span-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500 font-medium">Total Active</div>
            <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1">
              {records.length}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-emerald-700 font-medium">Present</div>
            <div className="text-2xl font-bold text-emerald-700 font-mono tabular-nums mt-1">
              {presentCount}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-red-700 font-medium">Absent</div>
            <div className="text-2xl font-bold text-red-600 font-mono tabular-nums mt-1">
              {absentCount}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500 font-medium">Attendance Rate</div>
            <div className="text-2xl font-bold text-blue-700 font-mono tabular-nums mt-1">
              {attendancePct}%
            </div>
          </div>
        </div>
      </div>

      {/* Attendance Roll-Call Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <CalendarCheck className="w-4 h-4 text-blue-700" />
            <span>
              Class {selectedClass}-{selectedSection} Roll Call · {selectedDate}
            </span>
          </div>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {lateCount > 0 ? `${lateCount} Late · ` : ''}
            {records.length} students
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 w-16">Roll</th>
                <th className="py-3 px-4">Student ID</th>
                <th className="py-3 px-4">Student Name</th>
                <th className="py-3 px-4">Guardian Mobile</th>
                <th className="py-3 px-4 text-center">Attendance Status</th>
                <th className="py-3 px-4">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {classStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-sm text-slate-500">
                    No active students enrolled in Class {selectedClass}-{selectedSection}.
                  </td>
                </tr>
              ) : (
                classStudents.map((st) => {
                  const rec = records.find((r) => r.studentId === st.id);
                  const status = rec?.status || 'Present';
                  return (
                    <tr key={st.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-slate-700 tabular-nums">
                        {st.rollNo}
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-blue-700">
                        {st.id}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{st.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {st.guardianName || st.fatherName}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600 tabular-nums">
                        {st.mobile}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleStatusChange(st.id, 'Present')}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                              status === 'Present'
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>Present</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleStatusChange(st.id, 'Absent')}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                              status === 'Absent'
                                ? 'bg-red-600 text-white border-red-600'
                                : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            <UserX className="w-3.5 h-3.5" />
                            <span>Absent</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleStatusChange(st.id, 'Late')}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                              status === 'Late'
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>Late</span>
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="text"
                          placeholder="Optional note..."
                          value={rec?.remarks || ''}
                          onChange={(e) => handleRemarksChange(st.id, e.target.value)}
                          className="w-full min-w-[150px] bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-800"
                        />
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
  );
};
