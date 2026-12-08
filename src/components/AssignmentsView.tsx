import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckSquare,
  Download,
  FileCheck,
  Plus,
  Square,
  Upload,
  X,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import type { Assignment, AssignmentSubmission, AssignmentTargetMode } from '../types/campus';
import {
  formatBytes,
  formatDateTime,
  formatShortDate,
  getCountdownText,
  readFileAsDataUrl,
  triggerDocumentDownload,
} from '../utils/fileHelpers';
import { StatusLabel } from './StatusLabel';

export function AssignmentsView() {
  const {
    currentUser,
    students,
    store,
    createAssignment,
    submitAssignment,
    gradeSubmission,
  } = useCampus();

  // Teacher state
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string | null>(
    store.assignments[0]?.id ?? null
  );
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [title, setTitle] = useState('');
  const [subjectCode, setSubjectCode] = useState(store.subjects[0]?.code || 'CS301');
  const [instructions, setInstructions] = useState('');
  const [dueDateInput, setDueDateInput] = useState(() => {
    const d = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 16);
  });
  const [maxMarks, setMaxMarks] = useState(25);
  const [targetMode, setTargetMode] = useState<AssignmentTargetMode>('all');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [refFile, setRefFile] = useState<File | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);

  // Grading modal
  const [gradingContext, setGradingContext] = useState<{
    assignment: Assignment;
    submission: AssignmentSubmission;
    studentName: string;
  } | null>(null);
  const [gradeMarks, setGradeMarks] = useState<string>('');
  const [gradeFeedback, setGradeFeedback] = useState<string>('');

  // Student submission modal
  const [submitTarget, setSubmitTarget] = useState<Assignment | null>(null);
  const [submitFile, setSubmitFile] = useState<File | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  if (!currentUser) return null;

  const isTeacher = currentUser.role === 'teacher';

  const visibleAssignments = useMemo(() => {
    if (isTeacher) return store.assignments;
    return store.assignments.filter(
      (a) => a.targetMode === 'all' || a.assignedStudentIds.includes(currentUser.id)
    );
  }, [isTeacher, store.assignments, currentUser.id]);

  const activeTeacherAssignment =
    store.assignments.find((a) => a.id === selectedAssignmentId) ?? store.assignments[0] ?? null;

  const toggleStudentSelection = (id: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    if (!title.trim() || !instructions.trim() || !dueDateInput) {
      setCreateError('Please fill out title, instructions, and due date.');
      return;
    }
    if (targetMode === 'specific' && selectedStudentIds.length === 0) {
      setCreateError('Please select at least one student for an individual assignment.');
      return;
    }

    const sub = store.subjects.find((s) => s.code === subjectCode) || store.subjects[0];
    let refDataUrl: string | undefined;
    if (refFile) {
      refDataUrl = await readFileAsDataUrl(refFile);
    }

    createAssignment({
      title: title.trim(),
      subjectCode: sub.code,
      subjectName: sub.name,
      instructions: instructions.trim(),
      dueDate: new Date(dueDateInput).toISOString(),
      maxMarks: Math.max(1, Number(maxMarks) || 20),
      targetMode,
      assignedStudentIds: targetMode === 'specific' ? selectedStudentIds : [],
      referenceFileName: refFile?.name,
      referenceFileSizeBytes: refFile?.size,
      referenceDataUrl: refDataUrl,
    });

    setTitle('');
    setInstructions('');
    setTargetMode('all');
    setSelectedStudentIds([]);
    setRefFile(null);
    setShowCreateModal(false);
  };

  const handleGradeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradingContext) return;
    const numericMarks = Math.min(
      gradingContext.assignment.maxMarks,
      Math.max(0, Number(gradeMarks) || 0)
    );
    gradeSubmission(gradingContext.submission.id, numericMarks, gradeFeedback);
    setGradingContext(null);
  };

  const handleStudentFileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!submitTarget || !submitFile) {
      setSubmitError('Please select a PDF or document file to submit.');
      return;
    }
    if (submitFile.size > 10 * 1024 * 1024) {
      setSubmitError('Submission file must be 10 MB or smaller.');
      return;
    }
    const dataUrl = await readFileAsDataUrl(submitFile);
    submitAssignment(submitTarget.id, {
      fileName: submitFile.name,
      fileSizeBytes: submitFile.size,
      dataUrl,
    });
    setSubmitTarget(null);
    setSubmitFile(null);
  };

  if (!isTeacher) {
    // STUDENT VIEW: My Assignments
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-semibold text-white tracking-tight">My Assignments</h2>
          <p className="text-sm text-slate-400 mt-1">
            Class-wide and individualized coursework with live due-date countdowns, submission status, and faculty grades.
          </p>
        </div>

        {visibleAssignments.length === 0 ? (
          <div className="p-12 text-center bg-[#161024] border border-[#2B2042] rounded-xl">
            <p className="text-sm text-slate-300 font-medium">No assignments assigned yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {visibleAssignments.map((asg) => {
              const sub = store.submissions.find(
                (s) => s.assignmentId === asg.id && s.studentId === currentUser.id
              );
              const countdown = getCountdownText(asg.dueDate);

              return (
                <div
                  key={asg.id}
                  className="tech-surface-interactive border border-[#2B2042]/90 rounded-xl p-5 space-y-4"
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap text-xs text-slate-400">
                        <span className="font-mono text-slate-300">{asg.subjectCode}</span>
                        <span>·</span>
                        <span>{asg.subjectName}</span>
                        <span>·</span>
                        <span>
                          {asg.targetMode === 'specific' ? 'Direct Assignment' : 'Class-Wide'}
                        </span>
                        <span>·</span>
                        <span className="font-mono">Max {asg.maxMarks} Marks</span>
                      </div>
                      <h3 className="text-lg font-semibold text-white">{asg.title}</h3>
                      <p className="text-sm text-slate-300 leading-relaxed">{asg.instructions}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      {!sub ? (
                        <StatusLabel
                          label={countdown.label}
                          tone={countdown.isOverdue ? 'red' : countdown.isUrgent ? 'amber' : 'blue'}
                          icon="clock"
                        />
                      ) : sub.status === 'Graded' ? (
                        <>
                          <StatusLabel
                            label={sub.timeliness}
                            tone={sub.timeliness === 'On Time' ? 'green' : 'amber'}
                          />
                          <StatusLabel label="Graded" tone="blue" icon="check" />
                        </>
                      ) : (
                        <StatusLabel
                          label={`Submitted · ${sub.timeliness}`}
                          tone={sub.timeliness === 'On Time' ? 'green' : 'amber'}
                          icon="check"
                        />
                      )}
                    </div>
                  </div>

                  {/* Grade & Feedback Box if graded */}
                  {sub?.status === 'Graded' && (
                    <div className="p-4 rounded-lg bg-[#0E0819] border border-[#2B2042] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-slate-300">
                          Faculty Feedback ({sub.gradedByName || asg.createdByName})
                        </p>
                        <p className="text-sm text-slate-200 mt-0.5">
                          {sub.feedback || 'Evaluated.'}
                        </p>
                      </div>
                      <div className="text-left sm:text-right shrink-0">
                        <p className="text-xs text-slate-400">Score Awarded</p>
                        <p className="text-xl font-bold font-mono text-emerald-400 tabular-nums">
                          {sub.marks} / {asg.maxMarks}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="pt-3 border-t border-[#2B2042] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs text-slate-400 flex items-center gap-3 flex-wrap">
                      <span>Assigned by {asg.createdByName}</span>
                      <span>·</span>
                      <span>Due {formatDateTime(asg.dueDate)}</span>
                      {asg.referenceFileName && (
                        <>
                          <span>·</span>
                          <button
                            type="button"
                            onClick={() =>
                              triggerDocumentDownload(
                                asg.referenceFileName!,
                                asg.title,
                                asg.instructions,
                                asg.referenceDataUrl
                              )
                            }
                            className="inline-flex items-center gap-1 text-rose-400 hover:text-rose-300 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>{asg.referenceFileName}</span>
                          </button>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {sub ? (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              triggerDocumentDownload(
                                sub.fileName,
                                asg.title,
                                `Submission by ${currentUser.fullName}`,
                                sub.dataUrl
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-[#0E0819] border border-[#2B2042] hover:border-slate-700 rounded-lg cursor-pointer"
                          >
                            <FileCheck className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="truncate max-w-[160px]">{sub.fileName}</span>
                          </button>
                          {sub.status !== 'Graded' && (
                            <button
                              type="button"
                              onClick={() => {
                                setSubmitTarget(asg);
                                setSubmitFile(null);
                                setSubmitError(null);
                              }}
                              className="px-3 py-1.5 text-xs font-medium text-amber-300 bg-amber-500/15 border border-amber-500/30 hover:bg-amber-500/25 rounded-lg cursor-pointer"
                            >
                              Resubmit
                            </button>
                          )}
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setSubmitTarget(asg);
                            setSubmitFile(null);
                            setSubmitError(null);
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 rounded-lg transition-colors cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Submit Work</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Student Submit Work Modal */}
        {submitTarget && (
          <div
            className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
            onClick={() => setSubmitTarget(null)}
          >
            <div
              className="w-full max-w-md bg-[#161024] border border-[#2B2042] rounded-xl p-6 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-white">Submit Assignment</h3>
                  <p className="text-xs text-slate-400 mt-0.5">{submitTarget.title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSubmitTarget(null)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {submitError && (
                <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                  {submitError}
                </div>
              )}

              <form onSubmit={handleStudentFileSubmit} className="space-y-4">
                <div className="text-xs text-slate-400">
                  Due: {formatDateTime(submitTarget.dueDate)} · Submissions past the deadline are automatically tagged <span className="text-amber-300">Late</span>.
                </div>

                <label className="flex items-center justify-between gap-3 p-4 bg-[#0E0819] border border-dashed border-[#3B2C59] hover:border-rose-500/60 rounded-lg cursor-pointer">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Upload className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="text-xs text-slate-300 truncate">
                      {submitFile
                        ? `${submitFile.name} (${formatBytes(submitFile.size)})`
                        : 'Select PDF or document (.pdf, .docx, .zip)'}
                    </span>
                  </div>
                  <input
                    type="file"
                    accept=".pdf,.docx,.zip"
                    onChange={(e) => setSubmitFile(e.target.files?.[0] ?? null)}
                    className="hidden"
                  />
                </label>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSubmitTarget(null)}
                    className="px-4 py-2 text-xs font-medium text-slate-300 bg-slate-800 rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-medium text-white bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 rounded-lg cursor-pointer"
                  >
                    Upload Submission
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // TEACHER VIEW: Create & Evaluate Assignments
  const targetStudents = activeTeacherAssignment
    ? activeTeacherAssignment.targetMode === 'all'
      ? students
      : students.filter((s) => activeTeacherAssignment.assignedStudentIds.includes(s.id))
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-white tracking-tight">
            Direct Assignment Manager
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Assign coursework class-wide or to specific individual students, track timeliness, and publish marks with feedback.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setCreateError(null);
            setShowCreateModal(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Create Assignment</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Assignment List */}
        <div className="lg:col-span-5 space-y-3">
          {store.assignments.map((asg) => {
            const isActive = activeTeacherAssignment?.id === asg.id;
            const assignedCount =
              asg.targetMode === 'all' ? students.length : asg.assignedStudentIds.length;
            const subCount = store.submissions.filter((s) => s.assignmentId === asg.id).length;
            const countdown = getCountdownText(asg.dueDate);

            return (
              <button
                key={asg.id}
                type="button"
                onClick={() => setSelectedAssignmentId(asg.id)}
                className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#221738] border-rose-500/50'
                    : 'bg-[#161024] border-[#2B2042] hover:border-[#3B2C59]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                  <span className="font-mono">{asg.subjectCode}</span>
                  <span>
                    {asg.targetMode === 'all'
                      ? 'All Students'
                      : `${assignedCount} Individual Student${assignedCount === 1 ? '' : 's'}`}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-white mt-1.5">{asg.title}</h3>
                <div className="flex items-center justify-between gap-2 mt-3 text-xs">
                  <span className="text-slate-400 font-mono tabular-nums">
                    {subCount}/{assignedCount} submitted
                  </span>
                  <span className={countdown.isOverdue ? 'text-rose-400' : 'text-slate-400'}>
                    Due {formatShortDate(asg.dueDate)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Submissions Table */}
        <div className="lg:col-span-7 bg-[#161024] border border-[#2B2042] rounded-xl overflow-hidden">
          {activeTeacherAssignment ? (
            <>
              <div className="p-5 border-b border-[#2B2042] space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-400">
                      {activeTeacherAssignment.subjectCode} · {activeTeacherAssignment.subjectName} · Max{' '}
                      {activeTeacherAssignment.maxMarks} Marks
                    </p>
                    <h3 className="text-lg font-semibold text-white mt-0.5">
                      {activeTeacherAssignment.title}
                    </h3>
                  </div>
                  <StatusLabel
                    label={
                      activeTeacherAssignment.targetMode === 'all'
                        ? 'Class-Wide'
                        : 'Targeted Individual'
                    }
                    tone="blue"
                  />
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {activeTeacherAssignment.instructions}
                </p>
                <p className="text-xs text-slate-500">
                  Due {formatDateTime(activeTeacherAssignment.dueDate)} · Created by{' '}
                  {activeTeacherAssignment.createdByName}
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#2B2042] bg-[#0E0819] text-xs font-medium text-slate-400">
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Marks</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2B2042]/80 text-sm">
                    {targetStudents.map((stu) => {
                      const sub = store.submissions.find(
                        (s) =>
                          s.assignmentId === activeTeacherAssignment.id && s.studentId === stu.id
                      );
                      return (
                        <tr key={stu.id} className="hover:bg-[#1E1433]/40">
                          <td className="py-3 px-4">
                            <p className="font-medium text-slate-100">{stu.fullName}</p>
                            <p className="text-xs font-mono text-slate-400">
                              {stu.roleId}
                              {sub ? ` · ${sub.fileName}` : ''}
                            </p>
                          </td>
                          <td className="py-3 px-4">
                            {!sub ? (
                              <StatusLabel label="Pending" tone="amber" icon="clock" />
                            ) : sub.status === 'Graded' ? (
                              <StatusLabel label="Graded" tone="blue" icon="check" />
                            ) : sub.status === 'Late' ? (
                              <StatusLabel label="Late" tone="red" icon="warn" />
                            ) : (
                              <StatusLabel label="Submitted" tone="green" icon="check" />
                            )}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-200">
                            {sub?.marks !== undefined
                              ? `${sub.marks}/${activeTeacherAssignment.maxMarks}`
                              : '—'}
                          </td>
                          <td className="py-3 px-4 text-right">
                            {sub ? (
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    triggerDocumentDownload(
                                      sub.fileName,
                                      activeTeacherAssignment.title,
                                      `Submission by ${stu.fullName}`,
                                      sub.dataUrl
                                    )
                                  }
                                  className="p-1.5 text-slate-400 hover:text-white rounded-lg cursor-pointer"
                                  title="Download submission"
                                >
                                  <Download className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setGradingContext({
                                      assignment: activeTeacherAssignment,
                                      submission: sub,
                                      studentName: stu.fullName,
                                    });
                                    setGradeMarks(
                                      sub.marks !== undefined ? String(sub.marks) : ''
                                    );
                                    setGradeFeedback(sub.feedback || '');
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 rounded-lg cursor-pointer"
                                >
                                  <Award className="w-3.5 h-3.5" />
                                  <span>{sub.status === 'Graded' ? 'Update' : 'Grade'}</span>
                                </button>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-500">Awaiting upload</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="p-10 text-center text-sm text-slate-400">
              Select an assignment to inspect submissions.
            </div>
          )}
        </div>
      </div>

      {/* Create Assignment Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            className="w-full max-w-xl bg-[#161024] border border-[#2B2042] rounded-xl p-6 space-y-5 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Create Assignment</h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {createError && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateAssignment} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Assignment Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., CS304 Socket Programming Lab"
                  className="w-full px-3.5 py-2 text-sm bg-[#0E0819] border border-[#2B2042] rounded-lg text-slate-100 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Subject
                  </label>
                  <select
                    value={subjectCode}
                    onChange={(e) => setSubjectCode(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#0E0819] border border-[#2B2042] rounded-lg text-slate-100 focus:outline-none focus:border-rose-500"
                  >
                    {store.subjects.map((sub) => (
                      <option key={sub.id} value={sub.code}>
                        {sub.code} — {sub.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Max Marks
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={maxMarks}
                    onChange={(e) => setMaxMarks(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono bg-[#0E0819] border border-[#2B2042] rounded-lg text-slate-100 focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Due Date & Time
                </label>
                <input
                  type="datetime-local"
                  required
                  value={dueDateInput}
                  onChange={(e) => setDueDateInput(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm font-mono bg-[#0E0819] border border-[#2B2042] rounded-lg text-slate-100 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Instructions
                </label>
                <textarea
                  rows={3}
                  required
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Describe deliverables, formatting, and submission expectations..."
                  className="w-full p-3 text-sm bg-[#0E0819] border border-[#2B2042] rounded-lg text-slate-100 focus:outline-none focus:border-rose-500"
                />
              </div>

              {/* Target Audience */}
              <div className="space-y-2.5">
                <label className="block text-xs font-medium text-slate-300">
                  Assign To
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setTargetMode('all')}
                    className={`p-3 rounded-lg border text-left cursor-pointer ${
                      targetMode === 'all'
                        ? 'bg-rose-500/15 border-rose-500/40 text-white'
                        : 'bg-[#0E0819] border-[#2B2042] text-slate-400'
                    }`}
                  >
                    <p className="text-xs font-semibold">All Students</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Class-wide ({students.length} students)
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTargetMode('specific')}
                    className={`p-3 rounded-lg border text-left cursor-pointer ${
                      targetMode === 'specific'
                        ? 'bg-rose-500/15 border-rose-500/40 text-white'
                        : 'bg-[#0E0819] border-[#2B2042] text-slate-400'
                    }`}
                  >
                    <p className="text-xs font-semibold">Specific Student(s)</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Multi-select individuals
                    </p>
                  </button>
                </div>

                {targetMode === 'specific' && (
                  <div className="max-h-40 overflow-y-auto border border-[#2B2042] rounded-lg divide-y divide-[#2B2042] bg-[#0E0819]">
                    {students.map((stu) => {
                      const checked = selectedStudentIds.includes(stu.id);
                      return (
                        <button
                          key={stu.id}
                          type="button"
                          onClick={() => toggleStudentSelection(stu.id)}
                          className="w-full px-3 py-2 text-left flex items-center justify-between text-xs text-slate-200 hover:bg-[#1E1433]/60 cursor-pointer"
                        >
                          <span>
                            {stu.fullName}{' '}
                            <span className="font-mono text-slate-400">({stu.roleId})</span>
                          </span>
                          {checked ? (
                            <CheckSquare className="w-4 h-4 text-rose-400" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-600" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Optional Reference File (.pdf)
                </label>
                <label className="flex items-center justify-between gap-3 p-3 bg-[#0E0819] border border-dashed border-slate-700 rounded-lg cursor-pointer">
                  <span className="text-xs text-slate-300 truncate">
                    {refFile ? refFile.name : 'Attach optional PDF brief'}
                  </span>
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={(e) => setRefFile(e.target.files?.[0] ?? null)}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-300 bg-slate-800 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 rounded-lg cursor-pointer"
                >
                  Publish Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Grade Submission Modal */}
      {gradingContext && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setGradingContext(null)}
        >
          <div
            className="w-full max-w-md bg-[#161024] border border-[#2B2042] rounded-xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-white">
                  Evaluate · {gradingContext.studentName}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {gradingContext.assignment.title} · Submitted {gradingContext.submission.timeliness}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGradingContext(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleGradeSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Marks (Out of {gradingContext.assignment.maxMarks})
                </label>
                <input
                  type="number"
                  min={0}
                  max={gradingContext.assignment.maxMarks}
                  required
                  value={gradeMarks}
                  onChange={(e) => setGradeMarks(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm font-mono bg-[#0E0819] border border-[#2B2042] rounded-lg text-slate-100 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Constructive Feedback
                </label>
                <textarea
                  rows={3}
                  required
                  value={gradeFeedback}
                  onChange={(e) => setGradeFeedback(e.target.value)}
                  placeholder="Provide specific review comments..."
                  className="w-full p-3 text-sm bg-[#0E0819] border border-[#2B2042] rounded-lg text-slate-100 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setGradingContext(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-300 bg-slate-800 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 rounded-lg cursor-pointer"
                >
                  Save Grade & Feedback
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
