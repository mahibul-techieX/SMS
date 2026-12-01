import React, { useState, useEffect, useMemo } from 'react';
import {
  Printer,
  X,
  CreditCard,
  Download,
  FileDown,
  Loader2,
  CheckSquare,
  Square
} from 'lucide-react';
import { Student, SchoolSettings, ALL_CLASSES, composeStudentAddress } from '../types';
import { db } from '../services/db';
import { SchoolCrest } from './SchoolGraphics';
import { generateBarcodeSvg, generateQrDataUrl } from '../utils/barcode';
import { exportElementToPdf, exportBulkIdCardsToPdf } from '../utils/pdfExport';

interface StudentIDCardModalProps {
  initialStudent?: Student;
  onClose: () => void;
}

export const StudentIDCardModal: React.FC<StudentIDCardModalProps> = ({
  initialStudent,
  onClose
}) => {
  const [mode, setMode] = useState<'single' | 'bulk'>(initialStudent ? 'single' : 'bulk');
  const [selectedStudent, setSelectedStudent] = useState<Student | undefined>(
    initialStudent || db.getAllStudents()[0]
  );
  const [selectedClass, setSelectedClass] = useState<string>(
    initialStudent ? String(initialStudent.classNum) : 'All'
  );
  const [selectedSection, setSelectedSection] = useState<string>('All');
  const [selectedBulkIds, setSelectedBulkIds] = useState<Set<string>>(new Set());
  const [qrCodeUrls, setQrCodeUrls] = useState<Record<string, string>>({});
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  const settings: SchoolSettings = db.getSettings();
  const allStudents = useMemo(() => db.getAllStudents(), []);

  const filteredBulkStudents = useMemo(() => {
    return allStudents.filter((s) => {
      if (selectedClass !== 'All' && String(s.classNum) !== selectedClass) return false;
      if (selectedSection !== 'All' && s.section !== selectedSection) return false;
      return true;
    });
  }, [allStudents, selectedClass, selectedSection]);

  // Auto-select all filtered students when class/section filter changes
  useEffect(() => {
    setSelectedBulkIds(new Set(filteredBulkStudents.map((s) => s.id)));
  }, [filteredBulkStudents]);

  const studentsToRender = useMemo(() => {
    if (mode === 'single') {
      return selectedStudent ? [selectedStudent] : [];
    }
    return filteredBulkStudents.filter((s) => selectedBulkIds.has(s.id));
  }, [mode, selectedStudent, filteredBulkStudents, selectedBulkIds]);

  const renderKey = studentsToRender.map((s) => s.id).join(',');

  useEffect(() => {
    let isMounted = true;
    const generateCodes = async () => {
      const urls: Record<string, string> = {};
      for (const s of studentsToRender) {
        const qrUrl = await generateQrDataUrl(
          `ID:${s.id}|ADM:${s.admissionNo}|NAME:${s.name}|CLASS:${s.classNum}-${s.section}`,
          96
        );
        urls[s.id] = qrUrl;
      }
      if (isMounted) {
        setQrCodeUrls(urls);
      }
    };
    generateCodes();
    return () => {
      isMounted = false;
    };
  }, [renderKey]);

  const toggleBulkStudent = (id: string) => {
    setSelectedBulkIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllBulk = () => {
    if (selectedBulkIds.size === filteredBulkStudents.length) {
      setSelectedBulkIds(new Set());
    } else {
      setSelectedBulkIds(new Set(filteredBulkStudents.map((s) => s.id)));
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadIDCardsPdf = async () => {
    if (studentsToRender.length === 0) return;
    setIsGeneratingPdf(true);
    try {
      if (mode === 'single' && selectedStudent) {
        const singleCardEl = document.getElementById(`student-card-${selectedStudent.id}`);
        if (singleCardEl) {
          await exportElementToPdf(singleCardEl, {
            filename: `ID_Card_${selectedStudent.id}_${selectedStudent.name.replace(/\s+/g, '_')}.pdf`,
            format: 'id-card',
            orientation: 'landscape',
            scale: 3
          });
        }
      } else {
        const cardEls = studentsToRender
          .map((s) => document.getElementById(`student-card-${s.id}`))
          .filter((el): el is HTMLElement => Boolean(el));
        await exportBulkIdCardsToPdf(
          cardEls,
          `Student_ID_Cards_Class_${selectedClass}_${settings.academicYear}.pdf`
        );
      }
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleDownloadIDCardsHtml = () => {
    const el = document.getElementById('printable-receipt-area');
    if (!el) return;
    const isSingle = mode === 'single';
    const cardsHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Student ID Cards - ${settings.schoolName}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: Arial, Helvetica, sans-serif;
      background: #f1f5f9;
      margin: 0;
      padding: 16px;
      color: #0f172a;
    }
    .print-bar {
      margin-bottom: 16px;
      display: flex;
      justify-content: flex-end;
    }
    .btn {
      background: #1d4ed8;
      color: #ffffff;
      border: none;
      padding: 8px 16px;
      border-radius: 8px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .cards-grid {
      display: grid;
      grid-template-columns: ${isSingle ? '85.6mm' : 'repeat(3, 85.6mm)'};
      gap: 6mm;
      justify-content: center;
    }
    @media print {
      body { background: #ffffff; padding: 0; }
      .print-bar { display: none !important; }
      @page {
        size: ${isSingle ? '85.6mm 54mm' : 'A4 landscape'};
        margin: ${isSingle ? '0mm' : '8mm'};
      }
    }
  </style>
</head>
<body>
  <div class="print-bar">
    <button class="btn" onclick="window.print()">Print ID Cards</button>
  </div>
  <div class="cards-grid">
    ${studentsToRender
      .map((s) => document.getElementById(`student-card-${s.id}`)?.outerHTML || '')
      .join('')}
  </div>
</body>
</html>`;

    const blob = new Blob([cardsHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Student_ID_Cards_${
      isSingle ? selectedStudent?.id || 'Single' : `Class_${selectedClass}`
    }.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-[1px] flex items-center justify-center p-3 overflow-y-auto modal-backdrop">
      {/* Max width ~1152px (max-w-6xl) */}
      <div className="bg-slate-100 rounded-xl shadow-2xl max-w-6xl w-full flex flex-col max-h-[95vh] overflow-hidden border border-slate-200">
        {/* Top Control Bar */}
        <div className="bg-slate-900 text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0 no-print">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0">
              <CreditCard className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h2 className="text-sm font-bold leading-tight">Student ID Card Preview & Export</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                CR80 Landscape (85.6 × 54mm) · Bulk A4 Landscape 3 × 3 (9 cards/page)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Single / Bulk Switcher */}
            <div className="inline-flex items-center bg-slate-800 p-1 rounded-lg border border-slate-700 text-xs">
              <button
                type="button"
                onClick={() => setMode('single')}
                className={`px-3 py-1.5 font-semibold rounded-md transition-colors ${
                  mode === 'single'
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Single Card
              </button>
              <button
                type="button"
                onClick={() => setMode('bulk')}
                className={`px-3 py-1.5 font-semibold rounded-md transition-colors ${
                  mode === 'bulk'
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Bulk Sheet
              </button>
            </div>

            <button
              type="button"
              onClick={handleDownloadIDCardsPdf}
              disabled={isGeneratingPdf || studentsToRender.length === 0}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors disabled:opacity-50"
            >
              {isGeneratingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>
                {isGeneratingPdf
                  ? 'Exporting PDF...'
                  : mode === 'single'
                  ? 'Export PDF (85.6×54mm)'
                  : `Export Bulk PDF (${studentsToRender.length})`}
              </span>
            </button>

            <button
              type="button"
              onClick={handleDownloadIDCardsHtml}
              disabled={studentsToRender.length === 0}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold border border-slate-700 transition-colors disabled:opacity-50"
            >
              <FileDown className="w-4 h-4 text-slate-300" />
              <span>HTML</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              disabled={studentsToRender.length === 0}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-700 hover:bg-blue-600 text-white text-xs font-semibold transition-colors disabled:opacity-50"
            >
              <Printer className="w-4 h-4" />
              <span>Print</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close ID card preview"
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filter & Selection Strip */}
        <div className="bg-white border-b border-slate-200 px-5 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0 no-print">
          {mode === 'single' ? (
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <label className="text-xs font-semibold text-slate-700">Select Student:</label>
              <select
                value={selectedStudent?.id || ''}
                onChange={(e) => {
                  const found = allStudents.find((st) => st.id === e.target.value);
                  setSelectedStudent(found);
                }}
                className="bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-900 min-w-[260px]"
              >
                {allStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id} — {s.name} (Class {s.classNum}-{s.section})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-slate-600">Class:</label>
                <select
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className="bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-900"
                >
                  <option value="All">All Classes</option>
                  {ALL_CLASSES.map((c) => (
                    <option key={String(c)} value={String(c)}>
                      Class {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-slate-600">Section:</label>
                <select
                  value={selectedSection}
                  onChange={(e) => setSelectedSection(e.target.value)}
                  className="bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-900"
                >
                  <option value="All">All Sections</option>
                  <option value="A">Sec A</option>
                  <option value="B">Sec B</option>
                  <option value="C">Sec C</option>
                </select>
              </div>

              <button
                type="button"
                onClick={toggleSelectAllBulk}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition-colors"
              >
                {selectedBulkIds.size === filteredBulkStudents.length && filteredBulkStudents.length > 0 ? (
                  <CheckSquare className="w-3.5 h-3.5 text-blue-700" />
                ) : (
                  <Square className="w-3.5 h-3.5 text-slate-400" />
                )}
                <span>
                  {selectedBulkIds.size === filteredBulkStudents.length
                    ? 'Deselect All'
                    : 'Select All'}
                </span>
              </button>
            </div>
          )}

          <div className="text-xs text-slate-500 font-mono tabular-nums">
            Showing <strong className="text-slate-900">{studentsToRender.length}</strong> card
            {studentsToRender.length === 1 ? '' : 's'}
            {mode === 'bulk' && studentsToRender.length > 0 && (
              <span> · {Math.ceil(studentsToRender.length / 9)} A4 landscape page(s)</span>
            )}
          </div>
        </div>

        {/* Main Content Area: Optional Bulk Picker + Live CR80 Card Preview */}
        <div className="flex-1 overflow-hidden flex flex-col lg:flex-row">
          {mode === 'bulk' && (
            <div className="w-full lg:w-64 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 overflow-y-auto max-h-44 lg:max-h-none p-3 shrink-0 no-print">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2 pb-2">
                Select Students ({selectedBulkIds.size}/{filteredBulkStudents.length})
              </div>
              <div className="space-y-1">
                {filteredBulkStudents.map((s) => {
                  const checked = selectedBulkIds.has(s.id);
                  return (
                    <button
                      type="button"
                      key={s.id}
                      onClick={() => toggleBulkStudent(s.id)}
                      className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center gap-2 transition-colors border ${
                        checked
                          ? 'bg-blue-50 border-blue-200 text-blue-900 font-semibold'
                          : 'bg-white border-transparent text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {checked ? (
                        <CheckSquare className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                      ) : (
                        <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="truncate">{s.name}</div>
                        <div className="text-[10px] font-mono text-slate-500">
                          {s.id} · C{s.classNum}-{s.section}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Printable Preview Canvas */}
          <div className="flex-1 overflow-y-auto p-6 bg-slate-200/80 flex justify-center">
            <div
              id="printable-receipt-area"
              className="w-full bg-white p-6 rounded-xl border border-slate-300 shadow-xs h-fit"
            >
              {studentsToRender.length === 0 ? (
                <div className="py-16 text-center text-sm text-slate-500">
                  Select at least one student to preview and export ID cards.
                </div>
              ) : (
                <div
                  className={`id-card-print-grid ${
                    mode === 'single'
                      ? 'flex justify-center'
                      : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 justify-items-center'
                  }`}
                >
                  {studentsToRender.map((student) => {
                    const barcodeSvgString = generateBarcodeSvg(student.id, {
                      width: 120,
                      height: 22,
                      displayValue: false
                    });
                    const fullAddr = composeStudentAddress({
                      villageTown: student.villageTown,
                      postOffice: student.postOffice,
                      district: student.district,
                      state: student.state,
                      pinCode: student.pinCode,
                      fallback: student.address
                    });

                    return (
                      /* Exact CR80 Landscape 85.6 x 54mm Card in Arial with 3mm internal padding */
                      <div
                        key={student.id}
                        id={`student-card-${student.id}`}
                        className="font-idcard bg-white text-slate-900 page-break-inside-avoid flex flex-col justify-between overflow-hidden shrink-0"
                        style={{
                          width: '85.6mm',
                          height: '54mm',
                          padding: '3mm',
                          border: '1px solid #cbd5e1',
                          borderRadius: '2mm',
                          fontFamily: 'Arial, Helvetica, sans-serif'
                        }}
                      >
                        {/* Header: Logo, School Name & Address + Blue Divider */}
                        <div
                          style={{
                            borderBottom: '1.5px solid #1d4ed8',
                            paddingBottom: '1.5mm',
                            marginBottom: '1.8mm',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '2mm'
                          }}
                        >
                          <div
                            style={{
                              width: '7.5mm',
                              height: '7.5mm',
                              borderRadius: '50%',
                              overflow: 'hidden',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                              border: '0.5px solid #e2e8f0'
                            }}
                          >
                            {settings.logoUrl ? (
                              <img
                                src={settings.logoUrl}
                                alt={settings.schoolName}
                                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                              />
                            ) : (
                              <SchoolCrest size={26} />
                            )}
                          </div>
                          <div style={{ minWidth: 0, flex: 1, lineHeight: 1.15 }}>
                            <div
                              style={{
                                fontSize: '8pt',
                                fontWeight: 700,
                                color: '#0f172a',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis'
                              }}
                            >
                              {settings.schoolName}
                            </div>
                            <div
                              style={{
                                fontSize: '5.5pt',
                                color: '#475569',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                marginTop: '0.4mm'
                              }}
                            >
                              {settings.address}
                            </div>
                          </div>
                        </div>

                        {/* Middle Body: Photo (17x19mm) + Details + QR (16x16mm) */}
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '2.2mm',
                            flex: 1,
                            minHeight: 0
                          }}
                        >
                          {/* Student Photo: 17 x 19mm */}
                          <div
                            style={{
                              width: '17mm',
                              height: '19mm',
                              border: '0.6px solid #94a3b8',
                              backgroundColor: '#f8fafc',
                              overflow: 'hidden',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0
                            }}
                          >
                            {student.photoUrl || student.avatarUrl ? (
                              <img
                                src={student.photoUrl || student.avatarUrl}
                                alt={student.name}
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              />
                            ) : (
                              <span
                                style={{
                                  fontSize: '12pt',
                                  fontWeight: 700,
                                  color: '#1e40af'
                                }}
                              >
                                {student.name.charAt(0)}
                              </span>
                            )}
                          </div>

                          {/* Student Name (8.5pt) & Supporting Details (6.2pt) */}
                          <div style={{ flex: 1, minWidth: 0, lineHeight: 1.25 }}>
                            <div
                              style={{
                                fontSize: '8.5pt',
                                fontWeight: 700,
                                color: '#0f172a',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                marginBottom: '0.8mm'
                              }}
                            >
                              {student.name}
                            </div>
                            <div style={{ fontSize: '6.2pt', color: '#334155' }}>
                              <div>
                                <strong>ID:</strong>{' '}
                                <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#1d4ed8' }}>
                                  {student.id}
                                </span>{' '}
                                | <strong>Class:</strong> {student.classNum}-{student.section}
                              </div>
                              <div>
                                <strong>Roll:</strong> {student.rollNo} | <strong>DOB:</strong> {student.dob}
                              </div>
                              <div
                                style={{
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis'
                                }}
                              >
                                <strong>Guardian:</strong> {student.guardianName || student.fatherName}
                              </div>
                              <div>
                                <strong>Phone:</strong> {student.mobile}
                              </div>
                              <div
                                style={{
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis'
                                }}
                              >
                                <strong>Addr:</strong> {fullAddr}
                              </div>
                            </div>
                          </div>

                          {/* QR Code: 16 x 16mm */}
                          <div
                            style={{
                              width: '16mm',
                              height: '16mm',
                              flexShrink: 0,
                              border: '0.4px solid #e2e8f0',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              backgroundColor: '#ffffff'
                            }}
                          >
                            {qrCodeUrls[student.id] && (
                              <img
                                src={qrCodeUrls[student.id]}
                                alt={`QR ${student.id}`}
                                style={{ width: '15.2mm', height: '15.2mm', display: 'block' }}
                              />
                            )}
                          </div>
                        </div>

                        {/* Barcode Row (Code 128) */}
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            marginTop: '1mm',
                            gap: '2mm'
                          }}
                        >
                          <div
                            dangerouslySetInnerHTML={{ __html: barcodeSvgString }}
                            style={{ height: '6.2mm', overflow: 'hidden', display: 'flex', alignItems: 'center' }}
                          />
                          <div
                            style={{
                              fontSize: '5.8pt',
                              fontWeight: 700,
                              color: '#1e293b',
                              fontFamily: 'monospace'
                            }}
                          >
                            {student.id}
                          </div>
                        </div>

                        {/* Footer: Small Text with Thin Divider */}
                        <div
                          style={{
                            borderTop: '0.5px solid #cbd5e1',
                            paddingTop: '1mm',
                            marginTop: '1mm',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            fontSize: '5.5pt',
                            color: '#475569'
                          }}
                        >
                          <span>Session: {student.academicYear}</span>
                          <span>Principal / Authorized Signatory</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
