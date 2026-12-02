import React, { useState, useRef } from 'react';
import {
  UserPlus,
  X,
  Save,
  Printer,
  PlusCircle,
  AlertCircle,
  Camera,
  Upload,
  Trash2
} from 'lucide-react';
import {
  Student,
  SchoolSettings,
  ALL_CLASSES,
  composeStudentAddress
} from '../types';
import { db } from '../services/db';
import { resizeImageFile } from '../utils/imageUpload';

interface AddEditStudentModalProps {
  studentToEdit?: Student;
  onClose: () => void;
  onSaved: (student: Student, shouldPrintID?: boolean, saveAndNew?: boolean) => void;
}

const INPUT_CLASS =
  'w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 placeholder-slate-400 disabled:bg-slate-50 disabled:text-slate-500';
const LABEL_CLASS = 'block text-xs font-semibold text-slate-700 mb-1.5';

export const AddEditStudentModal: React.FC<AddEditStudentModalProps> = ({
  studentToEdit,
  onClose,
  onSaved
}) => {
  const settings: SchoolSettings = db.getSettings();
  const allStudents = db.getAllStudents();
  const nextRoll = allStudents.length + 1;
  const autoId = db.generateNextStudentId();
  const autoAdm = `ADM/${settings.academicYear.slice(0, 4)}/${String(40 + nextRoll).padStart(3, '0')}`;

  const [id, setId] = useState<string>(studentToEdit?.id || autoId);
  const [admissionNo, setAdmissionNo] = useState<string>(studentToEdit?.admissionNo || autoAdm);
  const [name, setName] = useState<string>(studentToEdit?.name || '');
  const [nameAssamese, setNameAssamese] = useState<string>(studentToEdit?.nameAssamese || '');
  const [gender, setGender] = useState<Student['gender']>(studentToEdit?.gender || 'Male');
  const [dob, setDob] = useState<string>(studentToEdit?.dob || '2016-01-01');
  const [classNum, setClassNum] = useState<number | string>(studentToEdit?.classNum || 'ANKUR');
  const [section, setSection] = useState<Student['section']>(studentToEdit?.section || 'A');
  const [rollNo, setRollNo] = useState<number>(studentToEdit?.rollNo || nextRoll);
  const [fatherName, setFatherName] = useState<string>(studentToEdit?.fatherName || '');
  const [motherName, setMotherName] = useState<string>(studentToEdit?.motherName || '');
  const [guardianName, setGuardianName] = useState<string>(studentToEdit?.guardianName || '');
  const [mobile, setMobile] = useState<string>(studentToEdit?.mobile || '');

  // Structured address fields per SchoolDesk specification
  const [villageTown, setVillageTown] = useState<string>(
    studentToEdit?.villageTown || (studentToEdit ? studentToEdit.address : '')
  );
  const [postOffice, setPostOffice] = useState<string>(studentToEdit?.postOffice || '');
  const [district, setDistrict] = useState<string>(studentToEdit?.district || '');
  const [stateName, setStateName] = useState<string>(studentToEdit?.state || 'Assam');
  const [pinCode, setPinCode] = useState<string>(studentToEdit?.pinCode || '');

  const [admissionDate, setAdmissionDate] = useState<string>(
    studentToEdit?.admissionDate || new Date().toISOString().slice(0, 10)
  );
  const [academicYear] = useState<string>(
    studentToEdit?.academicYear || settings.academicYear
  );
  const [concessionType, setConcessionType] = useState<string>(
    studentToEdit?.concessionType || 'None'
  );
  const [nextPaymentDueDate, setNextPaymentDueDate] = useState<string>(
    studentToEdit?.nextPaymentDueDate || ''
  );
  const [photoUrl, setPhotoUrl] = useState<string>(
    studentToEdit?.photoUrl || studentToEdit?.avatarUrl || ''
  );

  const [errorMsg, setErrorMsg] = useState<string>('');
  const photoInputRef = useRef<HTMLInputElement>(null);

  const handlePhotoUpload = async (file: File | undefined) => {
    if (!file) return;
    try {
      setErrorMsg('');
      const base64 = await resizeImageFile(file, 240, 300, 0.88);
      setPhotoUrl(base64);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to process student photo.');
    }
  };

  const validate = () => {
    if (!name.trim()) {
      setErrorMsg('Student full name is required.');
      return false;
    }
    if (!id.trim()) {
      setErrorMsg('Student ID is required.');
      return false;
    }
    if (!mobile.trim() || mobile.length < 10) {
      setErrorMsg('Valid 10-digit mobile number is required.');
      return false;
    }
    if (pinCode.trim() && pinCode.trim().length !== 6) {
      setErrorMsg('PIN code must be 6 digits.');
      return false;
    }
    setErrorMsg('');
    return true;
  };

  const handleSave = (shouldPrintID = false, saveAndNew = false) => {
    if (!validate()) return;

    const fullAddress = composeStudentAddress({
      villageTown,
      postOffice,
      district,
      state: stateName,
      pinCode,
      fallback: studentToEdit?.address || 'Guwahati, Assam'
    });

    try {
      let savedStudent: Student;
      if (studentToEdit) {
        // Existing Student ID is always preserved
        savedStudent = db.updateStudent(studentToEdit.id, {
          admissionNo: admissionNo.trim(),
          name: name.trim(),
          nameAssamese: nameAssamese.trim() || undefined,
          gender,
          dob,
          classNum,
          section,
          rollNo,
          fatherName: fatherName.trim(),
          motherName: motherName.trim(),
          guardianName: guardianName.trim() || fatherName.trim(),
          mobile: mobile.trim(),
          address: fullAddress,
          villageTown: villageTown.trim() || undefined,
          postOffice: postOffice.trim() || undefined,
          district: district.trim() || undefined,
          state: stateName.trim() || undefined,
          pinCode: pinCode.trim() || undefined,
          admissionDate,
          academicYear,
          photoUrl: photoUrl || undefined,
          avatarUrl: photoUrl || undefined,
          concessionType: concessionType === 'None' ? undefined : concessionType,
          nextPaymentDueDate: nextPaymentDueDate || undefined
        });
      } else {
        savedStudent = db.addStudent({
          id: id.trim().toUpperCase(),
          admissionNo: admissionNo.trim(),
          name: name.trim(),
          nameAssamese: nameAssamese.trim() || undefined,
          gender,
          dob,
          classNum,
          section,
          rollNo,
          fatherName: fatherName.trim(),
          motherName: motherName.trim(),
          guardianName: guardianName.trim() || fatherName.trim(),
          mobile: mobile.trim(),
          address: fullAddress,
          villageTown: villageTown.trim() || undefined,
          postOffice: postOffice.trim() || undefined,
          district: district.trim() || undefined,
          state: stateName.trim() || undefined,
          pinCode: pinCode.trim() || undefined,
          admissionDate,
          academicYear,
          status: 'Active',
          photoUrl: photoUrl || undefined,
          avatarUrl: photoUrl || undefined,
          concessionType: concessionType === 'None' ? undefined : concessionType,
          nextPaymentDueDate: nextPaymentDueDate || undefined
        });
      }

      onSaved(savedStudent, shouldPrintID, saveAndNew);

      if (saveAndNew) {
        const updatedTotal = db.getAllStudents().length + 1;
        setId(db.generateNextStudentId());
        setAdmissionNo(
          `ADM/${settings.academicYear.slice(0, 4)}/${String(40 + updatedTotal).padStart(3, '0')}`
        );
        setName('');
        setNameAssamese('');
        setRollNo(updatedTotal);
        setFatherName('');
        setMotherName('');
        setGuardianName('');
        setMobile('');
        setVillageTown('');
        setPostOffice('');
        setDistrict('');
        setPinCode('');
        setPhotoUrl('');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save student.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto modal-backdrop">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full flex flex-col max-h-[95vh] overflow-hidden border border-slate-200">
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold leading-tight">
                {studentToEdit ? 'Edit Student Profile' : 'New Student Admission'}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Academic Session {academicYear} · Automatic ledger setup & barcode ID assignment
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-slate-400 hover:text-white hover:bg-slate-800 p-2 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6 bg-slate-50/40">
          {errorMsg && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-2 text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Section 1: Student Details */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-semibold text-slate-900">1. Student Details</h3>
              <span className="text-xs text-slate-500 font-mono">Session {academicYear}</span>
            </div>

            {/* Student Photo Upload */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 flex flex-wrap sm:flex-nowrap items-center gap-4">
              <div className="w-16 h-20 bg-white rounded-lg border border-slate-300 flex flex-col items-center justify-center overflow-hidden shrink-0">
                {photoUrl ? (
                  <img src={photoUrl} alt="Student portrait" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center p-1.5 text-slate-400">
                    <Camera className="w-5 h-5 mx-auto mb-1" />
                    <span className="text-[10px] font-medium block">Photo</span>
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="text-xs font-semibold text-slate-800">
                  Student Passport Photograph (Printed on 85.6 × 54mm ID Card)
                </div>
                <p className="text-xs text-slate-500">
                  Upload a clear portrait photo in JPG or PNG format.
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="file"
                    ref={photoInputRef}
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
                  />
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-3 py-2 bg-blue-700 hover:bg-blue-600 text-white rounded-lg text-xs font-semibold transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{photoUrl ? 'Change Photo' : 'Upload Photo'}</span>
                  </button>

                  {photoUrl && (
                    <button
                      type="button"
                      onClick={() => setPhotoUrl('')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-300 text-slate-700 hover:bg-red-50 hover:text-red-700 hover:border-red-200 rounded-lg text-xs font-semibold transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className={LABEL_CLASS}>Student ID *</label>
                <input
                  type="text"
                  value={id}
                  onChange={(e) => setId(e.target.value.toUpperCase())}
                  disabled={!!studentToEdit}
                  className={`${INPUT_CLASS} font-mono font-semibold text-blue-900`}
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  {studentToEdit
                    ? 'Existing ID is preserved'
                    : 'School initials + 2-digit year + 4-digit serial'}
                </p>
              </div>

              <div>
                <label className={LABEL_CLASS}>Admission No *</label>
                <input
                  type="text"
                  value={admissionNo}
                  onChange={(e) => setAdmissionNo(e.target.value)}
                  className={`${INPUT_CLASS} font-mono`}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Class *</label>
                <select
                  value={classNum}
                  onChange={(e) =>
                    setClassNum(isNaN(Number(e.target.value)) ? e.target.value : Number(e.target.value))
                  }
                  className={`${INPUT_CLASS} font-semibold`}
                >
                  {ALL_CLASSES.map((c) => (
                    <option key={String(c)} value={c}>
                      Class {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={LABEL_CLASS}>Section *</label>
                  <select
                    value={section}
                    onChange={(e) => setSection(e.target.value as Student['section'])}
                    className={`${INPUT_CLASS} font-semibold`}
                  >
                    <option value="A">Sec A</option>
                    <option value="B">Sec B</option>
                    <option value="C">Sec C</option>
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLASS}>Roll No *</label>
                  <input
                    type="number"
                    min={1}
                    value={rollNo}
                    onChange={(e) => setRollNo(Number(e.target.value))}
                    className={`${INPUT_CLASS} font-mono font-semibold`}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={LABEL_CLASS}>Full Name (English) *</label>
                <input
                  type="text"
                  placeholder="e.g. Anurag Saikia"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Local Language Name (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. অনুৰাগ শইকীয়া"
                  value={nameAssamese}
                  onChange={(e) => setNameAssamese(e.target.value)}
                  className={`${INPUT_CLASS} font-assamese`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className={LABEL_CLASS}>Gender *</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as Student['gender'])}
                  className={INPUT_CLASS}
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className={LABEL_CLASS}>Date of Birth *</label>
                <input
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className={`${INPUT_CLASS} font-mono`}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Admission Date</label>
                <input
                  type="date"
                  value={admissionDate}
                  onChange={(e) => setAdmissionDate(e.target.value)}
                  className={`${INPUT_CLASS} font-mono`}
                />
              </div>
            </div>
          </section>

          {/* Section 2: Guardian & Structured Address */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-sm font-semibold text-slate-900">
                2. Guardian Information & Residential Address
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className={LABEL_CLASS}>Father's Name</label>
                <input
                  type="text"
                  placeholder="e.g. Diganta Saikia"
                  value={fatherName}
                  onChange={(e) => setFatherName(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Mother's Name</label>
                <input
                  type="text"
                  placeholder="e.g. Rupali Saikia"
                  value={motherName}
                  onChange={(e) => setMotherName(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Guardian Name (if different)</label>
                <input
                  type="text"
                  placeholder="Defaults to Father's name"
                  value={guardianName}
                  onChange={(e) => setGuardianName(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Mobile Number *</label>
                <input
                  type="text"
                  placeholder="10-digit mobile"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  className={`${INPUT_CLASS} font-mono font-semibold`}
                />
              </div>
            </div>

            {/* Separate Address Fields: Village/Town, Post Office, District, State, PIN */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 pt-1">
              <div className="lg:col-span-2">
                <label className={LABEL_CLASS}>Village / Town</label>
                <input
                  type="text"
                  placeholder="e.g. Dispur, Guwahati"
                  value={villageTown}
                  onChange={(e) => setVillageTown(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Post Office</label>
                <input
                  type="text"
                  placeholder="e.g. Dispur"
                  value={postOffice}
                  onChange={(e) => setPostOffice(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>District</label>
                <input
                  type="text"
                  placeholder="e.g. Kamrup Metro"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-1 gap-3">
                <div>
                  <label className={LABEL_CLASS}>State</label>
                  <input
                    type="text"
                    placeholder="e.g. Assam"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="sm:col-span-1">
                <label className={LABEL_CLASS}>PIN</label>
                <input
                  type="text"
                  placeholder="6-digit PIN"
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className={`${INPUT_CLASS} font-mono`}
                />
              </div>
            </div>
          </section>

          {/* Section 3: Fee Scheme & Due Schedule */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-sm font-semibold text-slate-900">
                3. Fee Ledger & Concession Settings
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={LABEL_CLASS}>Approved Concession / Scholarship</label>
                <select
                  value={concessionType}
                  onChange={(e) => setConcessionType(e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="None">None (Standard Fee Structure)</option>
                  <option value="Sibling Discount">Sibling Discount (10% on Tuition)</option>
                  <option value="Staff Child">Staff Child (25% on Tuition)</option>
                  <option value="Merit Scholarship">Merit Scholarship (50% on Tuition)</option>
                  <option value="Management Concession">Management Discretionary Concession</option>
                </select>
              </div>

              <div>
                <label className={LABEL_CLASS}>Next Scheduled Fee Due Date</label>
                <input
                  type="date"
                  value={nextPaymentDueDate}
                  onChange={(e) => setNextPaymentDueDate(e.target.value)}
                  className={`${INPUT_CLASS} font-mono`}
                />
              </div>
            </div>
          </section>
        </div>

        {/* Modal Footer */}
        <div className="bg-white border-t border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors"
          >
            Cancel
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            {!studentToEdit && (
              <button
                type="button"
                onClick={() => handleSave(false, true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 text-xs font-semibold transition-colors"
              >
                <PlusCircle className="w-4 h-4 text-blue-700" />
                <span>Save & New</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleSave(true, false)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-600 text-white text-xs font-semibold transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>Save & Print ID Card</span>
            </button>

            <button
              type="button"
              onClick={() => handleSave(false, false)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>{studentToEdit ? 'Update Student' : 'Save Student'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
