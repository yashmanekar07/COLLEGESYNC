import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Download,
  Mail,
  MessageCircle,
  MessageSquarePlus,
  Phone,
  Search,
  User,
  Users,
  X,
} from 'lucide-react';
import { useCampus, type StudentSummaryMetrics } from '../context/CampusContext';
import { exportCsvFile, formatDateTime, formatShortDate, getRiskLevel } from '../utils/fileHelpers';
import { AnimatedNumber } from './AnimatedMetrics';
import { StatusLabel } from './StatusLabel';
import { UserAvatar } from './UserAvatar';

export function ClassStudentsView({
  onMessageStudent,
}: {
  onMessageStudent?: (studentId: string) => void;
}) {
  const { currentUser, store, getAllStudentMetrics, addMentorNote } = useCampus();
  const [searchQuery, setSearchQuery] = useState('');
  const [atRiskOnly, setAtRiskOnly] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [newNoteText, setNewNoteText] = useState('');

  if (!currentUser || currentUser.role !== 'teacher' || !currentUser.isClassTeacher) {
    return (
      <div className="p-8 border border-[#2B2042] bg-[#161024] rounded-xl text-sm text-slate-400">
        Access restricted to assigned Class Teachers.
      </div>
    );
  }

  const allMetrics = getAllStudentMetrics();

  const filteredMetrics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allMetrics.filter((m) => {
      if (atRiskOnly && m.riskLevel !== 'At-Risk') return false;
      if (!q) return true;
      return (
        m.student.fullName.toLowerCase().includes(q) ||
        m.student.roleId.toLowerCase().includes(q) ||
        m.student.email.toLowerCase().includes(q)
      );
    });
  }, [allMetrics, searchQuery, atRiskOnly]);

  const atRiskCount = allMetrics.filter((m) => m.riskLevel === 'At-Risk').length;
  const warningCount = allMetrics.filter((m) => m.riskLevel === 'Warning').length;
  const avgClassAttendance =
    allMetrics.length > 0
      ? allMetrics.reduce((s, m) => s + m.overallAttendancePct, 0) / allMetrics.length
      : 0;

  const handleExportCsv = () => {
    const headers = [
      'Roll No',
      'Full Name',
      'Department',
      'College Email',
      'Phone',
      'Parent Name',
      'Parent Contact',
      'Overall Attendance %',
      'Average Marks %',
      'Pending Assignments',
      'Risk Status',
    ];
    const rows = filteredMetrics.map((m) => [
      m.student.roleId,
      m.student.fullName,
      m.student.department,
      m.student.email,
      m.student.phone || '',
      m.student.parentName || '',
      m.student.parentContact || '',
      m.overallAttendancePct.toFixed(1),
      m.averageMarksPct.toFixed(1),
      m.pendingAssignmentsCount,
      m.riskLevel,
    ]);
    exportCsvFile('class_students_360_summary.csv', headers, rows);
  };

  const selectedMetric: StudentSummaryMetrics | null = selectedStudentId
    ? allMetrics.find((m) => m.student.id === selectedStudentId) ?? null
    : null;

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMetric || !newNoteText.trim()) return;
    addMentorNote(selectedMetric.student.id, newNoteText);
    setNewNoteText('');
  };

  const renderRiskBadge = (risk: StudentSummaryMetrics['riskLevel']) => {
    if (risk === 'At-Risk') return <StatusLabel label="At-Risk" tone="red" icon="alert" />;
    if (risk === 'Warning') return <StatusLabel label="Warning" tone="amber" icon="warn" />;
    return <StatusLabel label="Safe" tone="green" icon="check" />;
  };

  return (
    <div className="space-y-6">
      {/* Header & Primary Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-white tracking-tight">
            My Class Students · {currentUser.assignedClass || currentUser.department}
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            360° directory tracking attendance risk, internal marks, submission status, and private counseling logs.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 text-white text-sm font-medium rounded-lg transition-all shadow-md shadow-rose-600/20 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="tech-surface-interactive border border-[#2B2042] rounded-xl p-4">
          <p className="text-xs text-slate-400">Total Enrolled</p>
          <p className="text-2xl font-semibold text-white font-mono tabular-nums mt-1">
            <AnimatedNumber value={allMetrics.length} />
          </p>
        </div>
        <div className="tech-surface-interactive border border-[#2B2042] rounded-xl p-4">
          <p className="text-xs text-slate-400">Class Average Attendance</p>
          <p className="text-2xl font-semibold text-white font-mono tabular-nums mt-1">
            <AnimatedNumber value={avgClassAttendance} decimals={1} suffix="%" />
          </p>
        </div>
        <div className="tech-surface-interactive border border-[#2B2042] rounded-xl p-4">
          <p className="text-xs text-slate-400">At-Risk (&lt; 75%)</p>
          <p className="text-2xl font-semibold text-rose-400 font-mono tabular-nums mt-1">
            <AnimatedNumber value={atRiskCount} />
          </p>
        </div>
        <div className="tech-surface-interactive border border-[#2B2042] rounded-xl p-4">
          <p className="text-xs text-slate-400">Warning (75–79.9%)</p>
          <p className="text-2xl font-semibold text-amber-400 font-mono tabular-nums mt-1">
            <AnimatedNumber value={warningCount} />
          </p>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by student name or roll number..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-[#161024] border border-[#2B2042] rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAtRiskOnly(false)}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              !atRiskOnly
                ? 'bg-[#221738] text-white border-[#3B2C59]'
                : 'bg-[#161024] text-slate-400 border-[#2B2042] hover:text-slate-200'
            }`}
          >
            All Students ({allMetrics.length})
          </button>
          <button
            type="button"
            onClick={() => setAtRiskOnly(true)}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              atRiskOnly
                ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                : 'bg-[#161024] text-slate-400 border-[#2B2042] hover:text-slate-200'
            }`}
          >
            At-Risk Only ({atRiskCount})
          </button>
        </div>
      </div>

      {/* Master Student Table */}
      <div className="tech-surface border border-[#2B2042] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#2B2042] bg-[#0E0819] text-xs font-medium text-slate-400">
                <th className="py-3 px-4">Roll No</th>
                <th className="py-3 px-4">Full Name</th>
                <th className="py-3 px-4 text-right">Overall Attendance</th>
                <th className="py-3 px-4 text-right">Average Marks</th>
                <th className="py-3 px-4 text-right">Pending Tasks</th>
                <th className="py-3 px-4">Risk Status</th>
                <th className="py-3 px-4 text-right">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2B2042]/80 text-sm">
              {filteredMetrics.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    No students match the current search or filter.
                  </td>
                </tr>
              ) : (
                filteredMetrics.map((m) => (
                  <tr
                    key={m.student.id}
                    onClick={() => setSelectedStudentId(m.student.id)}
                    className="hover:bg-[#1E1433]/50 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4 font-mono text-xs text-slate-300 tabular-nums whitespace-nowrap">
                      {m.student.roleId}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <UserAvatar user={m.student} size="sm" />
                        <div>
                          <div className="font-medium text-slate-100">{m.student.fullName}</div>
                          <div className="text-xs text-slate-400">{m.student.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-200">
                      {m.overallAttendancePct.toFixed(1)}%
                      <span className="block text-xs text-slate-500">
                        {m.totalAttended}/{m.totalClasses} classes
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-200">
                      {m.averageMarksPct.toFixed(1)}%
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-200">
                      {m.pendingAssignmentsCount}
                    </td>
                    <td className="py-3 px-4">{renderRiskBadge(m.riskLevel)}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedStudentId(m.student.id);
                        }}
                        className="text-xs font-medium text-rose-400 hover:text-rose-300 whitespace-nowrap cursor-pointer"
                      >
                        Open 360° →
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Student 360° Drawer Modal */}
      <AnimatePresence>
        {selectedMetric && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex justify-end"
            onClick={() => setSelectedStudentId(null)}
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="w-full max-w-2xl bg-[#0D0817] border-l border-[#2B2042] h-full overflow-y-auto p-6 space-y-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
            {/* Drawer Header */}
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#2B2042]">
              <div className="flex items-center gap-3.5 min-w-0">
                <UserAvatar user={selectedMetric.student} size="lg" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h3 className="text-xl font-semibold text-white">
                      {selectedMetric.student.fullName}
                    </h3>
                    {renderRiskBadge(selectedMetric.riskLevel)}
                  </div>
                  <p className="text-xs text-slate-400 mt-1 font-mono">
                    {selectedMetric.student.roleId} · {selectedMetric.student.department} ·{' '}
                    {selectedMetric.student.semester || 'Semester IV'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {onMessageStudent && (
                  <button
                    type="button"
                    onClick={() => {
                      const targetId = selectedMetric.student.id;
                      setSelectedStudentId(null);
                      onMessageStudent(targetId);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 rounded-lg transition-all cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Message</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedStudentId(null)}
                  className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  aria-label="Close Student 360 profile"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Personal & Parent Contact */}
            <section className="space-y-3">
              <h4 className="text-sm font-semibold text-slate-200">
                Personal & Parent Contact Details
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-lg bg-[#161024] border border-[#2B2042] space-y-1.5">
                  <div className="flex items-center gap-2 text-slate-400">
                    <Mail className="w-3.5 h-3.5" />
                    <span>College Email</span>
                  </div>
                  <p className="text-slate-100 font-medium">{selectedMetric.student.email}</p>
                </div>
                <div className="p-3.5 rounded-lg bg-[#161024] border border-[#2B2042] space-y-1.5">
                  <div className="flex items-center gap-2 text-slate-400">
                    <Phone className="w-3.5 h-3.5" />
                    <span>Student Phone</span>
                  </div>
                  <p className="text-slate-100 font-mono">{selectedMetric.student.phone || 'N/A'}</p>
                </div>
                <div className="p-3.5 rounded-lg bg-[#161024] border border-[#2B2042] space-y-1.5">
                  <div className="flex items-center gap-2 text-slate-400">
                    <User className="w-3.5 h-3.5" />
                    <span>Parent / Guardian</span>
                  </div>
                  <p className="text-slate-100 font-medium">
                    {selectedMetric.student.parentName || 'Not recorded'}
                  </p>
                </div>
                <div className="p-3.5 rounded-lg bg-[#161024] border border-[#2B2042] space-y-1.5">
                  <div className="flex items-center gap-2 text-slate-400">
                    <Users className="w-3.5 h-3.5" />
                    <span>Parent Contact</span>
                  </div>
                  <p className="text-slate-100 font-mono">
                    {selectedMetric.student.parentContact || 'Not recorded'}
                  </p>
                </div>
              </div>
            </section>

            {/* Subject-wise Attendance Breakdown */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-slate-200">
                  Subject-wise Attendance Breakdown
                </h4>
                <span className="text-xs font-mono text-slate-400 tabular-nums">
                  Overall: {selectedMetric.overallAttendancePct.toFixed(1)}%
                </span>
              </div>
              <div className="border border-[#2B2042] rounded-lg divide-y divide-[#2B2042] bg-[#161024]">
                {store.subjects.map((sub) => {
                  const rec = store.attendance.find(
                    (a) => a.studentId === selectedMetric.student.id && a.subjectId === sub.id
                  );
                  const attended = rec?.attended ?? 0;
                  const total = rec?.total ?? 0;
                  const pct = total > 0 ? (attended / total) * 100 : 100;
                  const subRisk = getRiskLevel(pct);
                  return (
                    <div key={sub.id} className="p-3.5 flex items-center justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-slate-400">{sub.code}</span>
                          <span className="text-sm font-medium text-slate-100 truncate">
                            {sub.name}
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-800 rounded-full mt-2 overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.min(100, pct)}%` }}
                            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                            className={`h-full rounded-full ${
                              subRisk === 'At-Risk'
                                ? 'bg-rose-500'
                                : subRisk === 'Warning'
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                            }`}
                          />
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-mono font-semibold text-slate-100 tabular-nums">
                          {pct.toFixed(1)}%
                        </p>
                        <p className="text-xs font-mono text-slate-400 tabular-nums">
                          {attended}/{total}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Internal Marks & Assignment History */}
            <section className="space-y-3">
              <h4 className="text-sm font-semibold text-slate-200">
                Internal Marks & Assignment History
              </h4>
              <div className="border border-[#2B2042] rounded-lg overflow-hidden bg-[#161024]">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#2B2042] bg-[#0E0819] text-slate-400">
                      <th className="py-2.5 px-3">Subject</th>
                      <th className="py-2.5 px-3 text-right">UT-1 (20)</th>
                      <th className="py-2.5 px-3 text-right">UT-2 (20)</th>
                      <th className="py-2.5 px-3 text-right">Lab (10)</th>
                      <th className="py-2.5 px-3 text-right">Total (50)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2B2042]/80">
                    {store.subjects.map((sub) => {
                      const m = store.internalMarks.find(
                        (r) => r.studentId === selectedMetric.student.id && r.subjectId === sub.id
                      );
                      const total = (m?.unitTest1 ?? 0) + (m?.unitTest2 ?? 0) + (m?.labWork ?? 0);
                      return (
                        <tr key={sub.id}>
                          <td className="py-2.5 px-3 text-slate-200">
                            <span className="font-mono text-slate-400 mr-1.5">{sub.code}</span>
                            {sub.shortName}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-300">
                            {m?.unitTest1 ?? 0}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-300">
                            {m?.unitTest2 ?? 0}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-300">
                            {m?.labWork ?? 0}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-white">
                            {total}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="border border-[#2B2042] rounded-lg divide-y divide-[#2B2042] bg-[#161024]">
                {store.assignments
                  .filter(
                    (a) =>
                      a.targetMode === 'all' ||
                      a.assignedStudentIds.includes(selectedMetric.student.id)
                  )
                  .map((asg) => {
                    const sub = store.submissions.find(
                      (s) => s.assignmentId === asg.id && s.studentId === selectedMetric.student.id
                    );
                    return (
                      <div key={asg.id} className="p-3.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-100 truncate">{asg.title}</p>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {asg.subjectCode} · Due {formatShortDate(asg.dueDate)}
                            {sub?.marks !== undefined && ` · Score: ${sub.marks}/${asg.maxMarks}`}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {!sub ? (
                            <StatusLabel label="Pending" tone="amber" icon="clock" />
                          ) : sub.status === 'Graded' ? (
                            <>
                              <StatusLabel
                                label={sub.timeliness}
                                tone={sub.timeliness === 'On Time' ? 'green' : 'amber'}
                              />
                              <StatusLabel label="Graded" tone="blue" icon="check" />
                            </>
                          ) : sub.timeliness === 'Late' ? (
                            <StatusLabel label="Late" tone="red" icon="warn" />
                          ) : (
                            <StatusLabel label="On Time" tone="green" icon="check" />
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </section>

            {/* Private Mentor Notes */}
            <section className="space-y-3">
              <h4 className="text-sm font-semibold text-slate-200">
                Private Mentor Notes (Class Teacher Only)
              </h4>
              <form onSubmit={handleAddNote} className="space-y-2.5">
                <textarea
                  rows={3}
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                  placeholder="Record counseling observations, parent follow-up calls, or remedial plans..."
                  className="w-full p-3 text-sm bg-[#161024] border border-[#2B2042] rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={!newNoteText.trim()}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 text-white text-xs font-medium rounded-lg transition-all cursor-pointer"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5" />
                    <span>Save Mentor Note</span>
                  </button>
                </div>
              </form>

              <div className="space-y-2.5">
                {store.mentorNotes
                  .filter((n) => n.studentId === selectedMetric.student.id)
                  .map((note) => (
                    <div
                      key={note.id}
                      className="p-3.5 rounded-lg bg-[#161024] border border-[#2B2042] space-y-1.5"
                    >
                      <p className="text-sm text-slate-200 leading-relaxed">{note.note}</p>
                      <p className="text-xs text-slate-500">
                        {note.authorName} · {formatDateTime(note.createdAt)}
                      </p>
                    </div>
                  ))}
                {store.mentorNotes.filter((n) => n.studentId === selectedMetric.student.id)
                  .length === 0 && (
                  <p className="text-xs text-slate-500 py-2">
                    No mentor notes recorded yet for this student.
                  </p>
                )}
              </div>
            </section>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
