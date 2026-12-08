import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Calculator, CheckCircle2, Minus, Plus } from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import {
  calculateAttendanceGuidance,
  formatShortDate,
  getRiskLevel,
} from '../utils/fileHelpers';
import { StatusLabel } from './StatusLabel';

const RISK_COLORS = {
  Safe: '#16A34A',
  Warning: '#D97706',
  'At-Risk': '#DC2626',
};

export function AnalyticsTrackerView() {
  const {
    currentUser,
    students,
    store,
    getAllStudentMetrics,
    getStudentMetrics,
    updateAttendanceRecord,
    updateInternalMarks,
  } = useCampus();

  // Teacher filters & editor tab
  const [teacherSection, setTeacherSection] = useState<'analytics' | 'update'>('analytics');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('all');
  const [riskFilter, setRiskFilter] = useState<'all' | 'Safe' | 'Warning' | 'At-Risk'>('all');
  const [editSubjectId, setEditSubjectId] = useState<string>(store.subjects[0]?.id || 'sub-dsa');

  // Student simulator state
  const [simSubjectId, setSimSubjectId] = useState<string>('overall');
  const [simAttendNext, setSimAttendNext] = useState<number>(5);
  const [simMissNext, setSimMissNext] = useState<number>(0);

  if (!currentUser) return null;

  if (currentUser.role === 'teacher') {
    const allMetrics = getAllStudentMetrics();

    // Compute chart dataset filtered by subject if chosen
    const studentChartData = useMemo(() => {
      return students
        .map((stu) => {
          if (selectedSubjectId === 'all') {
            const m = allMetrics.find((item) => item.student.id === stu.id);
            const pct = m ? Number(m.overallAttendancePct.toFixed(1)) : 0;
            return {
              id: stu.id,
              name: stu.fullName.split(' ')[0],
              fullName: stu.fullName,
              rollNo: stu.roleId,
              attendancePct: pct,
              marksPct: m ? Number(m.averageMarksPct.toFixed(1)) : 0,
              risk: getRiskLevel(pct),
            };
          }
          const rec = store.attendance.find(
            (a) => a.studentId === stu.id && a.subjectId === selectedSubjectId
          );
          const pct =
            rec && rec.total > 0 ? Number(((rec.attended / rec.total) * 100).toFixed(1)) : 100;
          const mRec = store.internalMarks.find(
            (m) => m.studentId === stu.id && m.subjectId === selectedSubjectId
          );
          const marksPct = mRec
            ? Number(
                (
                  ((mRec.unitTest1 + mRec.unitTest2 + mRec.labWork) / mRec.maxTotal) *
                  100
                ).toFixed(1)
              )
            : 0;
          return {
            id: stu.id,
            name: stu.fullName.split(' ')[0],
            fullName: stu.fullName,
            rollNo: stu.roleId,
            attendancePct: pct,
            marksPct,
            risk: getRiskLevel(pct),
          };
        })
        .filter((row) => (riskFilter === 'all' ? true : row.risk === riskFilter));
    }, [students, allMetrics, store.attendance, store.internalMarks, selectedSubjectId, riskFilter]);

    const pieData = useMemo(() => {
      const counts = { Safe: 0, Warning: 0, 'At-Risk': 0 };
      studentChartData.forEach((d) => {
        counts[d.risk] += 1;
      });
      return [
        { name: 'Safe (>=80%)', key: 'Safe' as const, value: counts.Safe },
        { name: 'Warning (75–79.9%)', key: 'Warning' as const, value: counts.Warning },
        { name: 'At-Risk (<75%)', key: 'At-Risk' as const, value: counts['At-Risk'] },
      ].filter((item) => item.value > 0);
    }, [studentChartData]);

    const atRiskStudents = studentChartData.filter((s) => s.risk === 'At-Risk');

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold text-white tracking-tight">
              Attendance & Academic Analytics
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Monitor At-Risk attendance cohorts below 75%, filter by subject, and record attendance or internal marks.
            </p>
          </div>

          <div className="inline-flex p-1 bg-[#161024] border border-[#2B2042] rounded-lg self-start">
            <button
              type="button"
              onClick={() => setTeacherSection('analytics')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                teacherSection === 'analytics'
                  ? 'bg-gradient-to-r from-rose-600 to-amber-500 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Analytics Overview
            </button>
            <button
              type="button"
              onClick={() => setTeacherSection('update')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                teacherSection === 'update'
                  ? 'bg-gradient-to-r from-rose-600 to-amber-500 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Mark Attendance & Marks
            </button>
          </div>
        </div>

        {teacherSection === 'analytics' ? (
          <>
            {/* Filters */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={selectedSubjectId}
                  onChange={(e) => setSelectedSubjectId(e.target.value)}
                  className="px-3.5 py-2 text-xs bg-[#161024] border border-[#2B2042] rounded-lg text-slate-200 focus:outline-none focus:border-rose-500"
                >
                  <option value="all">All Subjects (Overall)</option>
                  {store.subjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.code} — {sub.name}
                    </option>
                  ))}
                </select>

                <select
                  value={riskFilter}
                  onChange={(e) =>
                    setRiskFilter(e.target.value as 'all' | 'Safe' | 'Warning' | 'At-Risk')
                  }
                  className="px-3.5 py-2 text-xs bg-[#161024] border border-[#2B2042] rounded-lg text-slate-200 focus:outline-none focus:border-rose-500"
                >
                  <option value="all">All Risk Tiers</option>
                  <option value="At-Risk">At-Risk (&lt; 75%)</option>
                  <option value="Warning">Warning (75–79.9%)</option>
                  <option value="Safe">Safe (&gt;= 80%)</option>
                </select>
              </div>

              <span className="text-xs text-slate-400 font-mono tabular-nums">
                Showing {studentChartData.length} of {students.length} students
              </span>
            </div>

            {/* At-Risk Alert Banner */}
            {atRiskStudents.length > 0 && (
              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-rose-200">
                      {atRiskStudents.length} Student{atRiskStudents.length > 1 ? 's' : ''} Below 75% Attendance Threshold
                    </p>
                    <p className="text-xs text-rose-300/80 mt-0.5">
                      {atRiskStudents
                        .map((s) => `${s.fullName} (${s.rollNo}: ${s.attendancePct}%)`)
                        .join(' · ')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTeacherSection('update')}
                  className="px-3.5 py-1.5 text-xs font-medium text-white bg-rose-600 hover:bg-rose-500 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Update Records
                </button>
              </div>
            )}

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 tech-surface border border-[#2B2042]/90 rounded-xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-base font-semibold text-white">
                      Student Attendance & Marks Comparison
                    </h3>
                    <p className="text-xs text-slate-400">
                      Dashed line marks the mandatory 75% attendance requirement
                    </p>
                  </div>
                </div>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={studentChartData} margin={{ top: 10, right: 16, left: -10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2B2042" />
                      <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} />
                      <YAxis domain={[0, 100]} stroke="#94A3B8" fontSize={12} unit="%" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#120B20',
                          borderColor: '#2B2042',
                          borderRadius: '8px',
                          fontSize: '12px',
                          color: '#F1F5F9',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <ReferenceLine y={75} stroke="#DC2626" strokeDasharray="4 4" />
                      <Bar dataKey="attendancePct" name="Attendance %" radius={[4, 4, 0, 0]}>
                        {studentChartData.map((entry) => (
                          <Cell key={entry.id} fill={RISK_COLORS[entry.risk]} />
                        ))}
                      </Bar>
                      <Bar dataKey="marksPct" name="Internal Marks %" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-4 tech-surface border border-[#2B2042]/90 rounded-xl p-5 flex flex-col justify-between">
                <div>
                  <h3 className="text-base font-semibold text-white">Attendance Risk Split</h3>
                  <p className="text-xs text-slate-400">Cohort distribution by threshold</p>
                </div>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={78}
                        paddingAngle={3}
                      >
                        {pieData.map((entry) => (
                          <Cell key={entry.key} fill={RISK_COLORS[entry.key]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#120B20',
                          borderColor: '#2B2042',
                          borderRadius: '8px',
                          fontSize: '12px',
                          color: '#F1F5F9',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2 pt-2 border-t border-[#2B2042] text-xs">
                  {pieData.map((entry) => (
                    <div key={entry.key} className="flex items-center justify-between">
                      <span className="text-slate-300">{entry.name}</span>
                      <span className="font-mono font-semibold text-white tabular-nums">
                        {entry.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        ) : (
          /* Teacher Mark Attendance & Internal Marks Panel */
          <div className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                {store.subjects.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setEditSubjectId(sub.id)}
                    className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      editSubjectId === sub.id
                        ? 'bg-rose-500/20 border-rose-500/50 text-rose-200'
                        : 'bg-[#161024] border-[#2B2042] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {sub.code} · {sub.shortName}
                  </button>
                ))}
              </div>
              <span className="text-xs text-slate-400">
                Changes save automatically and update At-Risk analytics immediately.
              </span>
            </div>

            <div className="tech-surface border border-[#2B2042]/90 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#2B2042] bg-[#0E0819] text-xs font-medium text-slate-400">
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Attended / Total</th>
                      <th className="py-3 px-4">Quick Lecture</th>
                      <th className="py-3 px-4 text-right">Subject %</th>
                      <th className="py-3 px-4 text-right">UT-1 (20)</th>
                      <th className="py-3 px-4 text-right">UT-2 (20)</th>
                      <th className="py-3 px-4 text-right">Lab (10)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2B2042]/80 text-sm">
                    {students.map((stu) => {
                      const att = store.attendance.find(
                        (a) => a.studentId === stu.id && a.subjectId === editSubjectId
                      ) ?? { studentId: stu.id, subjectId: editSubjectId, attended: 0, total: 0 };

                      const marks = store.internalMarks.find(
                        (m) => m.studentId === stu.id && m.subjectId === editSubjectId
                      ) ?? {
                        studentId: stu.id,
                        subjectId: editSubjectId,
                        unitTest1: 0,
                        unitTest2: 0,
                        labWork: 0,
                        maxTotal: 50,
                      };

                      const pct = att.total > 0 ? (att.attended / att.total) * 100 : 100;
                      const risk = getRiskLevel(pct);

                      return (
                        <tr key={stu.id} className="hover:bg-[#1E1433]/40">
                          <td className="py-3 px-4">
                            <p className="font-medium text-slate-100">{stu.fullName}</p>
                            <p className="text-xs font-mono text-slate-400">{stu.roleId}</p>
                          </td>
                          <td className="py-3 px-4">
                            <div className="inline-flex items-center gap-1.5 font-mono text-xs">
                              <input
                                type="number"
                                min={0}
                                max={att.total}
                                value={att.attended}
                                onChange={(e) =>
                                  updateAttendanceRecord(
                                    stu.id,
                                    editSubjectId,
                                    Number(e.target.value),
                                    att.total
                                  )
                                }
                                className="w-14 px-2 py-1 bg-[#0E0819] border border-[#2B2042] rounded text-slate-100 text-right tabular-nums"
                              />
                              <span className="text-slate-500">/</span>
                              <input
                                type="number"
                                min={0}
                                value={att.total}
                                onChange={(e) =>
                                  updateAttendanceRecord(
                                    stu.id,
                                    editSubjectId,
                                    att.attended,
                                    Number(e.target.value)
                                  )
                                }
                                className="w-14 px-2 py-1 bg-[#0E0819] border border-[#2B2042] rounded text-slate-100 text-right tabular-nums"
                              />
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  updateAttendanceRecord(
                                    stu.id,
                                    editSubjectId,
                                    att.attended + 1,
                                    att.total + 1
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 hover:bg-emerald-500/20 rounded cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                                <span>Present</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateAttendanceRecord(
                                    stu.id,
                                    editSubjectId,
                                    att.attended,
                                    att.total + 1
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-rose-300 bg-rose-500/10 border border-rose-500/25 hover:bg-rose-500/20 rounded cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                                <span>Absent</span>
                              </button>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <StatusLabel
                              label={`${pct.toFixed(1)}%`}
                              tone={risk === 'At-Risk' ? 'red' : risk === 'Warning' ? 'amber' : 'green'}
                            />
                          </td>
                          <td className="py-3 px-4 text-right">
                            <input
                              type="number"
                              min={0}
                              max={20}
                              value={marks.unitTest1}
                              onChange={(e) =>
                                updateInternalMarks({
                                  ...marks,
                                  unitTest1: Math.min(20, Math.max(0, Number(e.target.value) || 0)),
                                })
                              }
                              className="w-14 px-2 py-1 text-xs font-mono bg-[#0E0819] border border-[#2B2042] rounded text-slate-100 text-right tabular-nums"
                            />
                          </td>
                          <td className="py-3 px-4 text-right">
                            <input
                              type="number"
                              min={0}
                              max={20}
                              value={marks.unitTest2}
                              onChange={(e) =>
                                updateInternalMarks({
                                  ...marks,
                                  unitTest2: Math.min(20, Math.max(0, Number(e.target.value) || 0)),
                                })
                              }
                              className="w-14 px-2 py-1 text-xs font-mono bg-[#0E0819] border border-[#2B2042] rounded text-slate-100 text-right tabular-nums"
                            />
                          </td>
                          <td className="py-3 px-4 text-right">
                            <input
                              type="number"
                              min={0}
                              max={10}
                              value={marks.labWork}
                              onChange={(e) =>
                                updateInternalMarks({
                                  ...marks,
                                  labWork: Math.min(10, Math.max(0, Number(e.target.value) || 0)),
                                })
                              }
                              className="w-14 px-2 py-1 text-xs font-mono bg-[#0E0819] border border-[#2B2042] rounded text-slate-100 text-right tabular-nums"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // STUDENT VIEW: Subject-wise attendance, 75% safe/needed calculator, and Academic Growth LineChart
  const myMetrics = getStudentMetrics(currentUser.id);
  const overallAttended = myMetrics?.totalAttended ?? 0;
  const overallTotal = myMetrics?.totalClasses ?? 0;

  const simBase = useMemo(() => {
    if (simSubjectId === 'overall') {
      return { attended: overallAttended, total: overallTotal, label: 'All Subjects Combined' };
    }
    const sub = store.subjects.find((s) => s.id === simSubjectId);
    const rec = store.attendance.find(
      (a) => a.studentId === currentUser.id && a.subjectId === simSubjectId
    );
    return {
      attended: rec?.attended ?? 0,
      total: rec?.total ?? 0,
      label: sub ? `${sub.code} · ${sub.name}` : 'Subject',
    };
  }, [simSubjectId, overallAttended, overallTotal, store.attendance, store.subjects, currentUser.id]);

  const baseGuidance = calculateAttendanceGuidance(simBase.attended, simBase.total);
  const projectedAttended = simBase.attended + Math.max(0, simAttendNext);
  const projectedTotal = simBase.total + Math.max(0, simAttendNext) + Math.max(0, simMissNext);
  const projectedPct = projectedTotal > 0 ? (projectedAttended / projectedTotal) * 100 : 100;

  // Academic Growth Line Chart combining internal assessments and graded assignments
  const growthSeries = useMemo(() => {
    const myMarks = store.internalMarks.filter((m) => m.studentId === currentUser.id);
    const ut1Avg =
      myMarks.length > 0
        ? (myMarks.reduce((s, m) => s + m.unitTest1, 0) / (myMarks.length * 20)) * 100
        : 0;
    const ut2Avg =
      myMarks.length > 0
        ? (myMarks.reduce((s, m) => s + m.unitTest2, 0) / (myMarks.length * 20)) * 100
        : 0;
    const labAvg =
      myMarks.length > 0
        ? (myMarks.reduce((s, m) => s + m.labWork, 0) / (myMarks.length * 10)) * 100
        : 0;

    const points: { milestone: string; scorePct: number; category: string }[] = [
      { milestone: 'Unit Test 1', scorePct: Number(ut1Avg.toFixed(1)), category: 'Internal Exam' },
      { milestone: 'Lab Work', scorePct: Number(labAvg.toFixed(1)), category: 'Practical' },
      { milestone: 'Unit Test 2', scorePct: Number(ut2Avg.toFixed(1)), category: 'Internal Exam' },
    ];

    const gradedSubs = store.submissions
      .filter((s) => s.studentId === currentUser.id && s.status === 'Graded' && s.marks !== undefined)
      .sort((a, b) => new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime());

    gradedSubs.forEach((sub) => {
      const asg = store.assignments.find((a) => a.id === sub.assignmentId);
      if (!asg) return;
      const pct = Number((((sub.marks ?? 0) / asg.maxMarks) * 100).toFixed(1));
      points.push({
        milestone: `${asg.subjectCode} Asg (${formatShortDate(sub.submittedAt)})`,
        scorePct: pct,
        category: 'Assignment',
      });
    });

    return points;
  }, [store.internalMarks, store.submissions, store.assignments, currentUser.id]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-white tracking-tight">
          Attendance & Academic Growth
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          Track subject-wise attendance margins against the 75% policy and monitor your assessment trajectory.
        </p>
      </div>

      {/* Top Row: Calculator + Growth Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Safe Classes / Classes Needed Calculator */}
        <div className="lg:col-span-5 tech-surface border border-[#2B2042]/90 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-amber-400" />
              <h3 className="text-base font-semibold text-white">75% Attendance Calculator</h3>
            </div>
            <StatusLabel
              label={getRiskLevel(baseGuidance.percentage)}
              tone={
                baseGuidance.percentage < 75
                  ? 'red'
                  : baseGuidance.percentage < 80
                  ? 'amber'
                  : 'green'
              }
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Select Scope</label>
            <select
              value={simSubjectId}
              onChange={(e) => setSimSubjectId(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#0E0819] border border-[#2B2042] rounded-lg text-slate-100 focus:outline-none focus:border-rose-500"
            >
              <option value="overall">Overall Attendance ({overallAttended}/{overallTotal})</option>
              {store.subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.code} — {sub.name}
                </option>
              ))}
            </select>
          </div>

          <div className="p-4 rounded-lg bg-[#0E0819] border border-[#2B2042] space-y-2">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-slate-400">Current Standing</span>
              <span className="text-2xl font-bold font-mono text-white tabular-nums">
                {baseGuidance.percentage.toFixed(1)}%
              </span>
            </div>
            {baseGuidance.percentage < 75 ? (
              <p className="text-xs text-rose-300 leading-relaxed">
                You need to attend{' '}
                <span className="font-mono font-bold text-white">
                  {baseGuidance.classesNeededFor75} consecutive classes
                </span>{' '}
                in {simBase.label} to reach 75.0%.
              </p>
            ) : (
              <p className="text-xs text-emerald-300 leading-relaxed">
                Safe buffer: You can miss up to{' '}
                <span className="font-mono font-bold text-white">
                  {baseGuidance.safeClassesToMiss} classes
                </span>{' '}
                while remaining at or above 75.0%.
              </p>
            )}
          </div>

          {/* Interactive What-If Simulator */}
          <div className="space-y-3 pt-2 border-t border-[#2B2042]">
            <p className="text-xs font-semibold text-slate-300">What-If Scenario Simulator</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Attend Next Classes</label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={simAttendNext}
                  onChange={(e) => setSimAttendNext(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-1.5 text-sm font-mono bg-[#0E0819] border border-[#2B2042] rounded-lg text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Miss Next Classes</label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={simMissNext}
                  onChange={(e) => setSimMissNext(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-1.5 text-sm font-mono bg-[#0E0819] border border-[#2B2042] rounded-lg text-slate-100"
                />
              </div>
            </div>
            <div className="flex items-center justify-between text-xs pt-1">
              <span className="text-slate-400">
                Projected ({projectedAttended}/{projectedTotal}):
              </span>
              <span
                className={`font-mono font-semibold tabular-nums ${
                  projectedPct < 75 ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {projectedPct.toFixed(1)}%
              </span>
            </div>
          </div>
        </div>

        {/* Personal Academic Growth Line Chart */}
        <div className="lg:col-span-7 tech-surface border border-[#2B2042]/90 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-semibold text-white">
              Personal Academic Growth Trajectory
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Combined percentage trend across internal tests, lab work, and graded assignments
            </p>
          </div>

          <div className="h-72 w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={growthSeries} margin={{ top: 10, right: 20, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2B2042" />
                <XAxis dataKey="milestone" stroke="#94A3B8" fontSize={11} />
                <YAxis domain={[0, 100]} stroke="#94A3B8" fontSize={12} unit="%" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#120B20',
                    borderColor: '#2B2042',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F1F5F9',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="scorePct"
                  name="Score %"
                  stroke="#F43F5E"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#FBBF24', strokeWidth: 2, stroke: '#0A0612' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Subject-wise Breakdown Table */}
      <div className="tech-surface border border-[#2B2042]/90 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-[#2B2042] flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">Subject-wise Attendance & Marks</h3>
          <span className="text-xs font-mono text-slate-400">
            Overall: {myMetrics?.overallAttendancePct.toFixed(1)}%
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#2B2042] bg-[#0E0819] text-xs font-medium text-slate-400">
                <th className="py-3 px-4">Subject</th>
                <th className="py-3 px-4 text-right">Classes Attended</th>
                <th className="py-3 px-4 text-right">Attendance %</th>
                <th className="py-3 px-4">75% Buffer / Recovery</th>
                <th className="py-3 px-4 text-right">Internal Marks (50)</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2B2042]/80 text-sm">
              {store.subjects.map((sub) => {
                const rec = store.attendance.find(
                  (a) => a.studentId === currentUser.id && a.subjectId === sub.id
                );
                const attended = rec?.attended ?? 0;
                const total = rec?.total ?? 0;
                const guidance = calculateAttendanceGuidance(attended, total);
                const risk = getRiskLevel(guidance.percentage);

                const marks = store.internalMarks.find(
                  (m) => m.studentId === currentUser.id && m.subjectId === sub.id
                );
                const score =
                  (marks?.unitTest1 ?? 0) + (marks?.unitTest2 ?? 0) + (marks?.labWork ?? 0);

                return (
                  <tr key={sub.id} className="hover:bg-[#1E1433]/40">
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-100">{sub.name}</p>
                      <p className="text-xs text-slate-400">
                        <span className="font-mono">{sub.code}</span> · {sub.facultyName}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-300">
                      {attended}/{total}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-white">
                      {guidance.percentage.toFixed(1)}%
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {guidance.percentage < 75 ? (
                        <span className="text-rose-300">
                          Attend {guidance.classesNeededFor75} more to reach 75%
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-emerald-300">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Can miss {guidance.safeClassesToMiss} safely</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-200">
                      {score} / 50
                    </td>
                    <td className="py-3 px-4">
                      <StatusLabel
                        label={risk}
                        tone={risk === 'At-Risk' ? 'red' : risk === 'Warning' ? 'amber' : 'green'}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
