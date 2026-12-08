import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  BookOpen,
  GraduationCap,
  KeyRound,
  Lock,
  RotateCcw,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { DEMO_ACCOUNTS } from '../data/seedData';
import type { UserRole } from '../types/campus';
import { EcosystemTopology } from './EcosystemTopology';
import { UserAvatar } from './UserAvatar';

function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

export function AuthScreen() {
  const { signIn, quickSignIn, signUp, getLockoutRemainingMs, resetDemoData, store } = useCampus();

  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [role, setRole] = useState<UserRole>('student');

  // Sign-In fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Sign-Up fields
  const [fullName, setFullName] = useState('');
  const [roleId, setRoleId] = useState('');
  const [department, setDepartment] = useState('SE CSE - Div A');
  const [isClassTeacher, setIsClassTeacher] = useState(false);
  const [assignedClass, setAssignedClass] = useState('SE CSE - Div A');
  const [phone, setPhone] = useState('');
  const [parentName, setParentName] = useState('');
  const [parentContact, setParentContact] = useState('');

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState(() => Date.now());

  const activeLockRemainingMs = email.trim() ? getLockoutRemainingMs(email) : 0;
  const anyLockActive = Object.values(store.loginLockouts).some(
    (entry) => entry.lockedUntil && entry.lockedUntil > nowTick
  );

  useEffect(() => {
    if (activeLockRemainingMs <= 0 && !anyLockActive) return;
    const timer = window.setInterval(() => {
      setNowTick(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeLockRemainingMs, anyLockActive]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (authMode === 'signin') {
      const res = signIn(email, password, role);
      if (!res.ok) {
        setErrorMessage(res.error || 'Unable to sign in.');
      }
      return;
    }

    const res = signUp({
      fullName,
      email,
      password,
      role,
      roleId,
      department,
      isClassTeacher: role === 'teacher' ? isClassTeacher : false,
      assignedClass: role === 'teacher' && isClassTeacher ? assignedClass : undefined,
      phone,
      parentName: role === 'student' ? parentName : undefined,
      parentContact: role === 'student' ? parentContact : undefined,
    });
    if (!res.ok) {
      setErrorMessage(res.error || 'Unable to create account.');
    }
  };

  const handleQuickLogin = (targetEmail: string, targetRole: UserRole) => {
    setErrorMessage(null);
    setAuthMode('signin');
    setRole(targetRole);
    setEmail(targetEmail);
    setPassword(DEMO_ACCOUNTS.defaultPassword);
    const res = quickSignIn(targetEmail);
    if (!res.ok) {
      setErrorMessage(res.error || 'Account is currently locked.');
    }
  };

  return (
    <div className="min-h-screen text-slate-100 flex flex-col justify-center px-4 py-10">
      <div className="w-full max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Column: Brand Context & Judge Quick-Fill */}
        <motion.div
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5 flex flex-col justify-between tech-surface border border-[#2B2042] rounded-xl p-7"
        >
          <div>
            <div className="relative h-28 rounded-lg overflow-hidden border border-[#2B2042] mb-5">
              <img
                src="/src/assets/images/campus_twilight_banner_1796716897171.jpg"
                alt="CampusSync Twilight Campus"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A0612] via-[#0A0612]/45 to-transparent" />
              <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-500/30 to-amber-500/30 border border-rose-400/50 backdrop-blur-xs flex items-center justify-center text-amber-300">
                    <GraduationCap className="w-4 h-4" />
                  </div>
                  <div>
                    <h1 className="text-lg font-bold tracking-tight text-white leading-tight">
                      CampusSync
                    </h1>
                    <p className="text-[11px] text-amber-200/90">Universal College Ecosystem</p>
                  </div>
                </div>
              </div>
            </div>

            <h2 className="text-2xl font-semibold text-white tracking-tight text-balance mb-3">
              Unified academic workspace for faculty and students.
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed mb-5">
              Manage student 360° profiles, private faculty circulars, peer-to-peer study PDFs with granular access approvals, direct messages with pictures &amp; emojis, assignments, and attendance analytics in one place.
            </p>

            <div className="mb-5">
              <EcosystemTopology />
            </div>

            <div className="border-t border-[#2B2042] pt-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-300">
                  Demo Credentials — One-Click Sign In
                </span>
                <button
                  type="button"
                  onClick={() => {
                    resetDemoData();
                    setErrorMessage(null);
                  }}
                  className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                  title="Reset demo records and clear any login lockouts"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Demo</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {(() => {
                  const demoTeacher = store.users.find(
                    (u) => u.email.toLowerCase() === DEMO_ACCOUNTS.classTeacherEmail
                  );
                  const demoStudent1 = store.users.find(
                    (u) => u.email.toLowerCase() === DEMO_ACCOUNTS.student1Email
                  );
                  const demoStudent2 = store.users.find(
                    (u) => u.email.toLowerCase() === DEMO_ACCOUNTS.student2Email
                  );
                  return (
                    <>
                      <button
                        type="button"
                        onClick={() => handleQuickLogin(DEMO_ACCOUNTS.classTeacherEmail, 'teacher')}
                        className="w-full text-left p-3.5 rounded-lg bg-[#0E0819] border border-[#2B2042] hover:border-rose-500/50 hover:bg-[#1E1433]/80 transition-colors cursor-pointer group"
                      >
                        <div className="flex items-center justify-between gap-2.5">
                          <div className="flex items-center gap-3 min-w-0">
                            <UserAvatar
                              user={
                                demoTeacher ?? {
                                  fullName: 'Prof. Ananya Kulkarni',
                                  role: 'teacher',
                                }
                              }
                              size="sm"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-100 group-hover:text-rose-300 transition-colors">
                                Demo Class Teacher
                              </p>
                              <p className="text-xs text-slate-400 truncate mt-0.5">
                                Prof. Ananya Kulkarni · FAC-CS-101 · SE CSE - Div A
                              </p>
                            </div>
                          </div>
                          <span className="text-xs font-medium text-amber-400 whitespace-nowrap shrink-0">
                            Sign in →
                          </span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleQuickLogin(DEMO_ACCOUNTS.student1Email, 'student')}
                        className="w-full text-left p-3.5 rounded-lg bg-[#0E0819] border border-[#2B2042] hover:border-rose-500/50 hover:bg-[#1E1433]/80 transition-colors cursor-pointer group"
                      >
                        <div className="flex items-center justify-between gap-2.5">
                          <div className="flex items-center gap-3 min-w-0">
                            <UserAvatar
                              user={
                                demoStudent1 ?? {
                                  fullName: 'Aarav Sharma',
                                  role: 'student',
                                }
                              }
                              size="sm"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-100 group-hover:text-rose-300 transition-colors">
                                Demo Student 1
                              </p>
                              <p className="text-xs text-slate-400 truncate mt-0.5">
                                Aarav Sharma · SE-CSE-01 · Has pending hub approvals
                              </p>
                            </div>
                          </div>
                          <span className="text-xs font-medium text-amber-400 whitespace-nowrap shrink-0">
                            Sign in →
                          </span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleQuickLogin(DEMO_ACCOUNTS.student2Email, 'student')}
                        className="w-full text-left p-3.5 rounded-lg bg-[#0E0819] border border-[#2B2042] hover:border-rose-500/50 hover:bg-[#1E1433]/80 transition-colors cursor-pointer group"
                      >
                        <div className="flex items-center justify-between gap-2.5">
                          <div className="flex items-center gap-3 min-w-0">
                            <UserAvatar
                              user={
                                demoStudent2 ?? {
                                  fullName: 'Priya Nair',
                                  role: 'student',
                                }
                              }
                              size="sm"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-100 group-hover:text-rose-300 transition-colors">
                                Demo Student 2
                              </p>
                              <p className="text-xs text-slate-400 truncate mt-0.5">
                                Priya Nair · SE-CSE-02 · Test peer requests & unlocks
                              </p>
                            </div>
                          </div>
                          <span className="text-xs font-medium text-amber-400 whitespace-nowrap shrink-0">
                            Sign in →
                          </span>
                        </div>
                      </button>
                    </>
                  );
                })()}
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[#2B2042] flex items-center justify-between text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Brute-force protection active</span>
            </span>
            <span className="font-mono text-slate-500">Pw: Password123!</span>
          </div>
        </motion.div>

        {/* Right Column: Auth Form */}
        <motion.div
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1], delay: 0.05 }}
          className="lg:col-span-7 tech-surface border border-[#2B2042] rounded-xl p-7 flex flex-col justify-center"
        >
          {/* Sign In / Sign Up Mode Switch */}
          <div className="flex items-center justify-between gap-4 mb-6">
            <div className="inline-flex p-1 bg-[#0E0819] border border-[#2B2042] rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signin');
                  setErrorMessage(null);
                }}
                className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  authMode === 'signin'
                    ? 'bg-gradient-to-r from-rose-600 to-amber-500 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signup');
                  setErrorMessage(null);
                }}
                className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  authMode === 'signup'
                    ? 'bg-gradient-to-r from-rose-600 to-amber-500 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Create Account
              </button>
            </div>

            {/* Role Toggle */}
            <div className="inline-flex p-1 bg-[#0E0819] border border-[#2B2042] rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setRole('student');
                  setErrorMessage(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  role === 'student'
                    ? 'bg-[#221738] text-white border border-[#3B2C59]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Student</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRole('teacher');
                  setErrorMessage(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  role === 'teacher'
                    ? 'bg-[#221738] text-white border border-[#3B2C59]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Teacher</span>
              </button>
            </div>
          </div>

          <div className="mb-5">
            <h3 className="text-lg font-semibold text-white">
              {authMode === 'signin'
                ? `Sign in as ${role === 'teacher' ? 'Faculty / Teacher' : 'Student'}`
                : `Register new ${role === 'teacher' ? 'Faculty / Teacher' : 'Student'} account`}
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              {authMode === 'signin'
                ? 'Accounts lock for 15 minutes after 3 consecutive failed sign-in attempts.'
                : 'Role-based workspace permissions are assigned automatically on registration.'}
            </p>
          </div>

          {/* Lockout Countdown Banner */}
          {authMode === 'signin' && activeLockRemainingMs > 0 && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/30 flex items-start gap-3 text-rose-200"
            >
              <Lock className="w-4 h-4 text-rose-400 mt-0.5 shrink-0" />
              <div className="text-xs leading-relaxed">
                <p className="font-semibold text-rose-300">
                  Account Temporarily Locked (Brute-Force Protection)
                </p>
                <p className="mt-0.5">
                  Too many failed attempts for <span className="font-mono">{email}</span>. Try again in{' '}
                  <span className="font-mono font-semibold text-white tabular-nums">
                    {formatCountdown(activeLockRemainingMs)}
                  </span>
                  .
                </p>
              </div>
            </div>
          )}

          {/* Error Banner */}
          {errorMessage && activeLockRemainingMs <= 0 && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-200"
            >
              <AlertCircle className="w-4 h-4 text-rose-400 mt-0.5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {authMode === 'signup' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={role === 'teacher' ? 'Prof. Neha Deshpande' : 'Ishaan Deshmukh'}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0E0819] border border-[#2B2042] rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    {role === 'teacher' ? 'Faculty ID' : 'Roll Number'}
                  </label>
                  <input
                    type="text"
                    required
                    value={roleId}
                    onChange={(e) => setRoleId(e.target.value)}
                    placeholder={role === 'teacher' ? 'FAC-CS-115' : 'SE-CSE-07'}
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#0E0819] border border-[#2B2042] rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className={authMode === 'signin' ? 'sm:col-span-2' : ''}>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  College Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={
                    role === 'teacher'
                      ? 'ananya.kulkarni@campus.edu'
                      : 'aarav.sharma@campus.edu'
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-[#0E0819] border border-[#2B2042] rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
                />
              </div>

              {authMode === 'signup' && (
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Department / Division
                  </label>
                  <input
                    type="text"
                    required
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="SE CSE - Div A"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0E0819] border border-[#2B2042] rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password (min 6 chars)"
                className="w-full px-3.5 py-2.5 text-sm bg-[#0E0819] border border-[#2B2042] rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
              />
            </div>

            {authMode === 'signup' && role === 'teacher' && (
              <div className="p-3.5 rounded-lg bg-[#0E0819] border border-[#2B2042] space-y-3">
                <label className="flex items-center justify-between cursor-pointer">
                  <div>
                    <span className="text-sm font-medium text-slate-200">
                      Class Teacher Role
                    </span>
                    <p className="text-xs text-slate-400">
                      Enables Student 360° directory, mentor notes, and CSV exports.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={isClassTeacher}
                    onChange={(e) => setIsClassTeacher(e.target.checked)}
                    className="w-4 h-4 accent-rose-500 rounded cursor-pointer"
                  />
                </label>

                {isClassTeacher && (
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Assigned Class
                    </label>
                    <input
                      type="text"
                      required
                      value={assignedClass}
                      onChange={(e) => setAssignedClass(e.target.value)}
                      placeholder="SE CSE - Div A"
                      className="w-full px-3.5 py-2 text-sm bg-[#161024] border border-[#2B2042] rounded-lg text-slate-100 focus:outline-none focus:border-rose-500"
                    />
                  </div>
                )}
              </div>
            )}

            {authMode === 'signup' && role === 'student' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98201 00000"
                    className="w-full px-3 py-2 text-sm bg-[#0E0819] border border-[#2B2042] rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Parent / Guardian Name
                  </label>
                  <input
                    type="text"
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    placeholder="Guardian Name"
                    className="w-full px-3 py-2 text-sm bg-[#0E0819] border border-[#2B2042] rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Parent Contact
                  </label>
                  <input
                    type="text"
                    value={parentContact}
                    onChange={(e) => setParentContact(e.target.value)}
                    placeholder="+91 98201 11000"
                    className="w-full px-3 py-2 text-sm bg-[#0E0819] border border-[#2B2042] rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={authMode === 'signin' && activeLockRemainingMs > 0}
              className="w-full py-2.5 px-4 bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 text-white text-sm font-semibold rounded-lg transition-all shadow-md shadow-rose-600/20 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
              <span>
                {authMode === 'signin'
                  ? `Sign In as ${role === 'teacher' ? 'Teacher' : 'Student'}`
                  : `Create ${role === 'teacher' ? 'Teacher' : 'Student'} Account`}
              </span>
            </button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
