import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  FileLock2,
  Inbox,
  MessageCircle,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import type { ActiveTab } from '../types/campus';
import { getCountdownText } from '../utils/fileHelpers';
import { AnimatedNumber, RadialProgressRing } from './AnimatedMetrics';
import { StatusLabel } from './StatusLabel';
import { UserAvatar } from './UserAvatar';

export function OverviewDashboard({ onNavigate }: { onNavigate: (tab: ActiveTab) => void }) {
  const { currentUser, store, getAllStudentMetrics, getStudentMetrics } = useCampus();

  if (!currentUser) return null;

  const unreadMessagesCount = (store.messages ?? []).filter(
    (m) => m.receiverId === currentUser.id && !m.readAt
  ).length;

  if (currentUser.role === 'teacher') {
    const allMetrics = getAllStudentMetrics();
    const atRisk = allMetrics.filter((m) => m.riskLevel === 'At-Risk');
    const ungradedSubs = store.submissions.filter((s) => s.status !== 'Graded');

    const avgAttendance =
      allMetrics.length > 0
        ? allMetrics.reduce((s, m) => s + m.overallAttendancePct, 0) / allMetrics.length
        : 0;

    return (
      <div className="space-y-6">
        <div className="relative rounded-xl overflow-hidden border border-[#2B2042]">
          <img
            src="/src/assets/images/campus_twilight_banner_1796716897171.jpg"
            alt="CampusSync Twilight Campus"
            referrerPolicy="no-referrer"
            className="w-full h-36 sm:h-40 object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0A0612]/95 via-[#0A0612]/75 to-[#0A0612]/25" />
          <div className="absolute inset-0 p-5 sm:p-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <UserAvatar user={currentUser} size="lg" />
              <div className="min-w-0">
                <h2 className="text-2xl font-semibold text-white tracking-tight truncate">
                  Welcome back, {currentUser.fullName} 👋
                </h2>
                <p className="text-sm text-slate-300 mt-1 truncate">
                  {currentUser.roleId} · {currentUser.department}
                  {currentUser.isClassTeacher && currentUser.assignedClass
                    ? ` · Class Teacher (${currentUser.assignedClass})`
                    : ''}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 4-column KPI strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: 0.02 }}
            className="tech-surface-interactive border border-[#2B2042] rounded-xl p-4 flex items-center justify-between gap-3"
          >
            <div>
              <p className="text-xs text-slate-400">Active Students</p>
              <p className="text-2xl font-semibold text-white font-mono tabular-nums mt-1">
                <AnimatedNumber value={allMetrics.length} />
              </p>
            </div>
            <RadialProgressRing percentage={avgAttendance} color="#F43F5E" />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: 0.06 }}
            className="tech-surface-interactive border border-[#2B2042] rounded-xl p-4"
          >
            <p className="text-xs text-slate-400">At-Risk (&lt; 75% Attendance)</p>
            <p className="text-2xl font-semibold text-rose-400 font-mono tabular-nums mt-1">
              <AnimatedNumber value={atRisk.length} />
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: 0.1 }}
            className="tech-surface-interactive border border-[#2B2042] rounded-xl p-4"
          >
            <p className="text-xs text-slate-400">Submissions To Grade</p>
            <p className="text-2xl font-semibold text-amber-400 font-mono tabular-nums mt-1">
              <AnimatedNumber value={ungradedSubs.length} />
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: 0.14 }}
            className="tech-surface-interactive border border-[#2B2042] rounded-xl p-4"
          >
            <p className="text-xs text-slate-400">Faculty Vault Files</p>
            <p className="text-2xl font-semibold text-rose-400 font-mono tabular-nums mt-1">
              <AnimatedNumber value={store.facultyVault.length} />
            </p>
          </motion.div>
        </div>

        {/* Action Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="tech-surface border border-[#2B2042] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                <h3 className="text-base font-semibold text-white">Attendance Watchlist</h3>
              </div>
              <button
                type="button"
                onClick={() =>
                  onNavigate(currentUser.isClassTeacher ? 'class-students' : 'analytics')
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-rose-400 hover:text-rose-300 cursor-pointer"
              >
                <span>Open Directory</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="divide-y divide-[#2B2042]">
              {atRisk.map((m) => (
                <div key={m.student.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-slate-100">{m.student.fullName}</p>
                    <p className="text-xs font-mono text-slate-400">
                      {m.student.roleId} · {m.totalAttended}/{m.totalClasses} classes
                    </p>
                  </div>
                  <StatusLabel
                    label={`${m.overallAttendancePct.toFixed(1)}%`}
                    tone="red"
                    icon="alert"
                  />
                </div>
              ))}
              {atRisk.length === 0 && (
                <p className="py-4 text-xs text-slate-400">
                  All students currently meet the 75% attendance requirement.
                </p>
              )}
            </div>
          </div>

          <div className="tech-surface border border-[#2B2042] rounded-xl p-5 space-y-4">
            <h3 className="text-base font-semibold text-white">Quick Faculty Workflows</h3>
            <div className="space-y-2.5">
              {currentUser.isClassTeacher && (
                <button
                  type="button"
                  onClick={() => onNavigate('class-students')}
                  className="w-full p-3.5 rounded-lg bg-[#0E0819] border border-[#2B2042] hover:border-rose-500/50 flex items-center justify-between text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <Users className="w-4 h-4 text-rose-400" />
                    <div>
                      <p className="text-sm font-medium text-slate-100">My Class Students (360°)</p>
                      <p className="text-xs text-slate-400">
                        Inspect profiles, mentor notes, and export CSV
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-500" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('faculty-vault')}
                className="w-full p-3.5 rounded-lg bg-[#0E0819] border border-[#2B2042] hover:border-rose-500/50 flex items-center justify-between text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <FileLock2 className="w-4 h-4 text-amber-400" />
                  <div>
                    <p className="text-sm font-medium text-slate-100">Private Faculty Vault</p>
                    <p className="text-xs text-slate-400">
                      Access confidential question drafts & circulars
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-500" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('assignments')}
                className="w-full p-3.5 rounded-lg bg-[#0E0819] border border-[#2B2042] hover:border-rose-500/50 flex items-center justify-between text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <ClipboardCheck className="w-4 h-4 text-emerald-400" />
                  <div>
                    <p className="text-sm font-medium text-slate-100">Direct Assignment Manager</p>
                    <p className="text-xs text-slate-400">
                      Grade pending submissions or assign targeted work
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-500" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('messages')}
                className="w-full p-3.5 rounded-lg bg-[#0E0819] border border-[#2B2042] hover:border-rose-500/50 flex items-center justify-between text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <MessageCircle className="w-4 h-4 text-rose-400" />
                  <div>
                    <p className="text-sm font-medium text-slate-100">Messages & Campus Contacts</p>
                    <p className="text-xs text-slate-400">
                      {unreadMessagesCount > 0
                        ? `${unreadMessagesCount} unread message${unreadMessagesCount === 1 ? '' : 's'} from faculty or students`
                        : 'Contact & message fellow teachers or students'}
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-500" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // STUDENT OVERVIEW
  const myMetrics = getStudentMetrics(currentUser.id);
  const myMaterials = store.studentHub.filter((m) => m.uploadedById === currentUser.id);
  const myMaterialIds = new Set(myMaterials.map((m) => m.id));
  const pendingApprovals = store.hubAccessRequests.filter(
    (r) => myMaterialIds.has(r.materialId) && r.status === 'pending'
  );
  const openDirectForMe = store.noteRequests.filter(
    (r) => r.mode === 'direct' && r.targetStudentId === currentUser.id && r.status === 'open'
  );
  const myAssignments = store.assignments.filter(
    (a) => a.targetMode === 'all' || a.assignedStudentIds.includes(currentUser.id)
  );

  return (
    <div className="space-y-6">
      <div className="relative rounded-xl overflow-hidden border border-[#2B2042]">
        <img
          src="/src/assets/images/campus_twilight_banner_1796716897171.jpg"
          alt="CampusSync Twilight Campus"
          referrerPolicy="no-referrer"
          className="w-full h-36 sm:h-40 object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0A0612]/95 via-[#0A0612]/75 to-[#0A0612]/25" />
        <div className="absolute inset-0 p-5 sm:p-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <UserAvatar user={currentUser} size="lg" />
            <div className="min-w-0">
              <h2 className="text-2xl font-semibold text-white tracking-tight truncate">
                Welcome, {currentUser.fullName} 👋
              </h2>
              <p className="text-sm text-slate-300 mt-1 truncate">
                {currentUser.roleId} · {currentUser.department} · {currentUser.semester || 'Semester IV'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.02 }}
          className="tech-surface-interactive border border-[#2B2042] rounded-xl p-4 flex items-center justify-between gap-3"
        >
          <div>
            <p className="text-xs text-slate-400">Overall Attendance</p>
            <p
              className={`text-2xl font-semibold font-mono tabular-nums mt-1 ${
                (myMetrics?.overallAttendancePct ?? 100) < 75 ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              <AnimatedNumber
                value={myMetrics?.overallAttendancePct ?? 100}
                decimals={1}
                suffix="%"
              />
            </p>
          </div>
          <RadialProgressRing
            percentage={myMetrics?.overallAttendancePct ?? 100}
            color={(myMetrics?.overallAttendancePct ?? 100) < 75 ? '#EF4444' : '#10B981'}
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.06 }}
          className="tech-surface-interactive border border-[#2B2042] rounded-xl p-4"
        >
          <p className="text-xs text-slate-400">Pending Assignments</p>
          <p className="text-2xl font-semibold text-amber-400 font-mono tabular-nums mt-1">
            <AnimatedNumber value={myMetrics?.pendingAssignmentsCount ?? 0} />
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.1 }}
          className="tech-surface-interactive border border-[#2B2042] rounded-xl p-4"
        >
          <p className="text-xs text-slate-400">Hub Access Approvals</p>
          <p className="text-2xl font-semibold text-rose-400 font-mono tabular-nums mt-1">
            <AnimatedNumber value={pendingApprovals.length} />
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.14 }}
          className="tech-surface-interactive border border-[#2B2042] rounded-xl p-4"
        >
          <p className="text-xs text-slate-400">Direct Note Requests</p>
          <p className="text-2xl font-semibold text-white font-mono tabular-nums mt-1">
            <AnimatedNumber value={openDirectForMe.length} />
          </p>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="tech-surface border border-[#2B2042] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-white">Upcoming & Recent Assignments</h3>
            <button
              type="button"
              onClick={() => onNavigate('assignments')}
              className="inline-flex items-center gap-1 text-xs font-medium text-rose-400 hover:text-rose-300 cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-[#2B2042]">
            {myAssignments.map((asg) => {
              const sub = store.submissions.find(
                (s) => s.assignmentId === asg.id && s.studentId === currentUser.id
              );
              const countdown = getCountdownText(asg.dueDate);
              return (
                <div key={asg.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-100 truncate">{asg.title}</p>
                    <p className="text-xs text-slate-400">
                      {asg.subjectCode} · Max {asg.maxMarks} marks
                    </p>
                  </div>
                  {sub ? (
                    <StatusLabel
                      label={sub.status === 'Graded' ? `${sub.marks}/${asg.maxMarks}` : sub.status}
                      tone={sub.status === 'Graded' ? 'blue' : 'green'}
                    />
                  ) : (
                    <StatusLabel
                      label={countdown.label}
                      tone={countdown.isOverdue ? 'red' : 'amber'}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="tech-surface border border-[#2B2042] rounded-xl p-5 space-y-3">
          <h3 className="text-base font-semibold text-white">Peer & Growth Shortcuts</h3>
          <button
            type="button"
            onClick={() => onNavigate('student-hub')}
            className="w-full p-3.5 rounded-lg bg-[#0E0819] border border-[#2B2042] hover:border-rose-500/50 flex items-center justify-between text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <BookOpen className="w-4 h-4 text-rose-400" />
              <div>
                <p className="text-sm font-medium text-slate-100">Public Student Hub</p>
                <p className="text-xs text-slate-400">
                  {pendingApprovals.length > 0
                    ? `${pendingApprovals.length} classmate request waiting for your approval`
                    : 'Browse notes or upload study PDFs'}
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-500" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('request-board')}
            className="w-full p-3.5 rounded-lg bg-[#0E0819] border border-[#2B2042] hover:border-rose-500/50 flex items-center justify-between text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Inbox className="w-4 h-4 text-emerald-400" />
              <div>
                <p className="text-sm font-medium text-slate-100">Student Request Board</p>
                <p className="text-xs text-slate-400">
                  {openDirectForMe.length > 0
                    ? `${openDirectForMe.length} direct note request in your inbox`
                    : 'Post public or direct peer note requests'}
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-500" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('messages')}
            className="w-full p-3.5 rounded-lg bg-[#0E0819] border border-[#2B2042] hover:border-rose-500/50 flex items-center justify-between text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <MessageCircle className="w-4 h-4 text-rose-400" />
              <div>
                <p className="text-sm font-medium text-slate-100">Messages & Campus Contacts</p>
                <p className="text-xs text-slate-400">
                  {unreadMessagesCount > 0
                    ? `${unreadMessagesCount} unread message${unreadMessagesCount === 1 ? '' : 's'} waiting`
                    : 'Message classmates or reach faculty directly'}
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-500" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('analytics')}
            className="w-full p-3.5 rounded-lg bg-[#0E0819] border border-[#2B2042] hover:border-rose-500/50 flex items-center justify-between text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <TrendingUp className="w-4 h-4 text-amber-400" />
              <div>
                <p className="text-sm font-medium text-slate-100">75% Attendance Calculator & Growth</p>
                <p className="text-xs text-slate-400">
                  Simulate safe classes and track grade progression
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-500" />
          </button>
        </div>
      </div>
    </div>
  );
}
