import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { createSeedStore } from '../data/seedData';
import type {
  Assignment,
  AssignmentSubmission,
  CampusStore,
  DirectMessage,
  FacultyVaultFile,
  HubAccessRequest,
  InternalMarkRecord,
  MentorNote,
  NoteRequest,
  RiskLevel,
  StudentHubMaterial,
  UserAccount,
  UserRole,
} from '../types/campus';
import { getRiskLevel } from '../utils/fileHelpers';

const STORAGE_KEY = 'campussync_store_v1';
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 3;

export interface StudentSummaryMetrics {
  student: UserAccount;
  overallAttendancePct: number;
  totalAttended: number;
  totalClasses: number;
  averageMarksPct: number;
  pendingAssignmentsCount: number;
  riskLevel: RiskLevel;
}

export interface AuthResult {
  ok: boolean;
  error?: string;
  lockedUntil?: number | null;
  remainingAttempts?: number;
}

interface CampusContextValue {
  store: CampusStore;
  currentUser: UserAccount | null;
  students: UserAccount[];
  teachers: UserAccount[];
  // Auth & Security
  signIn: (email: string, password: string, selectedRole: UserRole) => AuthResult;
  quickSignIn: (email: string) => AuthResult;
  signUp: (payload: {
    fullName: string;
    email: string;
    password: string;
    role: UserRole;
    roleId: string;
    department: string;
    isClassTeacher: boolean;
    assignedClass?: string;
    phone?: string;
    parentName?: string;
    parentContact?: string;
  }) => AuthResult;
  signOut: () => void;
  getLockoutRemainingMs: (email: string) => number;
  resetDemoData: () => void;
  // Metrics
  getStudentMetrics: (studentId: string) => StudentSummaryMetrics | null;
  getAllStudentMetrics: () => StudentSummaryMetrics[];
  // Module 2: Mentor Notes
  addMentorNote: (studentId: string, note: string) => void;
  // Module 3: Faculty Vault
  addFacultyFile: (file: Omit<FacultyVaultFile, 'id' | 'uploadedAt' | 'uploadedById' | 'uploadedByName'>) => void;
  deleteFacultyFile: (fileId: string) => void;
  // Module 4: Student Hub
  addHubMaterial: (
    material: Omit<StudentHubMaterial, 'id' | 'uploadedAt' | 'uploadedById' | 'uploadedByName' | 'uploadedByRoleId' | 'upvotedBy'>
  ) => void;
  toggleHubUpvote: (materialId: string) => void;
  requestHubAccess: (materialId: string, message: string) => void;
  resolveHubAccessRequest: (requestId: string, decision: 'approved' | 'denied') => void;
  // Module 5: Request Board
  createNoteRequest: (payload: {
    mode: 'public' | 'direct';
    title: string;
    subjectCode: string;
    subjectName: string;
    description: string;
    targetStudentId?: string;
  }) => void;
  fulfillNoteRequest: (
    requestId: string,
    filePayload: { fileName: string; fileSizeBytes: number; dataUrl: string }
  ) => void;
  // Module 6: Assignments
  createAssignment: (
    payload: Omit<Assignment, 'id' | 'createdAt' | 'createdById' | 'createdByName'>
  ) => void;
  submitAssignment: (
    assignmentId: string,
    filePayload: { fileName: string; fileSizeBytes: number; dataUrl: string }
  ) => void;
  gradeSubmission: (submissionId: string, marks: number, feedback: string) => void;
  // Module 7: Attendance & Marks
  updateAttendanceRecord: (studentId: string, subjectId: string, attended: number, total: number) => void;
  updateInternalMarks: (record: InternalMarkRecord) => void;
  // Module 8: Campus Messaging & Contacts
  sendDirectMessage: (
    receiverId: string,
    body: string,
    subject?: string,
    imageAttachment?: { imageUrl: string; imageName: string }
  ) => void;
  markConversationRead: (peerId: string) => void;
  toggleMessageReaction: (messageId: string, emoji: string) => void;
  updateCurrentUserAvatar: (avatarUrl: string) => void;
}

const CampusContext = createContext<CampusContextValue | null>(null);

function loadInitialStore(): CampusStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedStore();
    const parsed = JSON.parse(raw) as CampusStore;
    if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.subjects)) {
      return createSeedStore();
    }
    const seed = createSeedStore();
    const seedAvatarById = new Map(seed.users.map((u) => [u.id, u.avatarUrl]));
    parsed.users = parsed.users.map((u) =>
      u.avatarUrl ? u : { ...u, avatarUrl: seedAvatarById.get(u.id) }
    );
    if (!Array.isArray(parsed.messages)) {
      parsed.messages = seed.messages;
    }
    return parsed;
  } catch {
    return createSeedStore();
  }
}

export function CampusProvider({ children }: { children: React.ReactNode }) {
  const [store, setStore] = useState<CampusStore>(loadInitialStore);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore quota exceeded errors on oversized uploaded attachments
    }
  }, [store]);

  const currentUser = useMemo(
    () => store.users.find((u) => u.id === store.currentUserId) ?? null,
    [store.users, store.currentUserId]
  );

  const students = useMemo(
    () => store.users.filter((u) => u.role === 'student'),
    [store.users]
  );

  const teachers = useMemo(
    () => store.users.filter((u) => u.role === 'teacher'),
    [store.users]
  );

  const getLockoutRemainingMs = (email: string): number => {
    const key = email.trim().toLowerCase();
    const info = store.loginLockouts[key];
    if (!info || !info.lockedUntil) return 0;
    const rem = info.lockedUntil - Date.now();
    return rem > 0 ? rem : 0;
  };

  const signIn = (email: string, password: string, selectedRole: UserRole): AuthResult => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      return { ok: false, error: 'Please enter both your college email and password.' };
    }

    const existingLock = store.loginLockouts[normalizedEmail];
    if (existingLock?.lockedUntil && existingLock.lockedUntil > Date.now()) {
      return {
        ok: false,
        lockedUntil: existingLock.lockedUntil,
        error: 'Account temporarily locked due to 3 consecutive failed login attempts.',
      };
    }

    const user = store.users.find((u) => u.email.toLowerCase() === normalizedEmail);
    const isRoleMatch = user ? user.role === selectedRole : false;
    const isPasswordMatch = user ? user.password === password : false;

    if (!user || !isPasswordMatch || !isRoleMatch) {
      const prevFailures =
        existingLock?.lockedUntil && existingLock.lockedUntil <= Date.now()
          ? 0
          : existingLock?.failedAttempts ?? 0;
      const nextFailures = prevFailures + 1;

      if (nextFailures >= MAX_FAILED_ATTEMPTS) {
        const lockedUntil = Date.now() + LOCKOUT_DURATION_MS;
        setStore((prev) => ({
          ...prev,
          loginLockouts: {
            ...prev.loginLockouts,
            [normalizedEmail]: { failedAttempts: nextFailures, lockedUntil },
          },
        }));
        return {
          ok: false,
          lockedUntil,
          remainingAttempts: 0,
          error: 'Maximum login attempts exceeded. Account locked for 15 minutes.',
        };
      }

      setStore((prev) => ({
        ...prev,
        loginLockouts: {
          ...prev.loginLockouts,
          [normalizedEmail]: { failedAttempts: nextFailures, lockedUntil: null },
        },
      }));

      const remaining = MAX_FAILED_ATTEMPTS - nextFailures;
      const roleHint =
        user && isPasswordMatch && !isRoleMatch
          ? `This email belongs to a ${user.role} account. Switch the role toggle above.`
          : 'Invalid college email or password.';

      return {
        ok: false,
        remainingAttempts: remaining,
        error: `${roleHint} (${remaining} attempt${remaining === 1 ? '' : 's'} remaining before 15-min lockout)`,
      };
    }

    // Success: reset failed attempts for this email and log user in
    setStore((prev) => {
      const nextLockouts = { ...prev.loginLockouts };
      delete nextLockouts[normalizedEmail];
      return {
        ...prev,
        currentUserId: user.id,
        loginLockouts: nextLockouts,
      };
    });

    return { ok: true };
  };

  const quickSignIn = (email: string): AuthResult => {
    const normalizedEmail = email.trim().toLowerCase();
    const existingLock = store.loginLockouts[normalizedEmail];
    if (existingLock?.lockedUntil && existingLock.lockedUntil > Date.now()) {
      return {
        ok: false,
        lockedUntil: existingLock.lockedUntil,
        error: 'This demo account is currently locked from failed password attempts. Wait for timer or reset demo data.',
      };
    }
    const user = store.users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!user) {
      return { ok: false, error: 'Demo account not found. Try resetting demo data.' };
    }
    setStore((prev) => {
      const nextLockouts = { ...prev.loginLockouts };
      delete nextLockouts[normalizedEmail];
      return {
        ...prev,
        currentUserId: user.id,
        loginLockouts: nextLockouts,
      };
    });
    return { ok: true };
  };

  const signUp: CampusContextValue['signUp'] = (payload) => {
    const normalizedEmail = payload.email.trim().toLowerCase();
    if (!payload.fullName.trim() || !normalizedEmail || !payload.password || !payload.roleId.trim() || !payload.department.trim()) {
      return { ok: false, error: 'Please complete all required registration fields.' };
    }
    if (payload.password.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters.' };
    }
    if (payload.role === 'teacher' && payload.isClassTeacher && !payload.assignedClass?.trim()) {
      return { ok: false, error: 'Please enter the Assigned Class for a Class Teacher account.' };
    }
    if (store.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      return { ok: false, error: 'An account with this college email already exists.' };
    }

    const newId = `${payload.role === 'teacher' ? 't' : 's'}-${Date.now()}`;
    const newUser: UserAccount = {
      id: newId,
      fullName: payload.fullName.trim(),
      email: normalizedEmail,
      password: payload.password,
      role: payload.role,
      roleId: payload.roleId.trim().toUpperCase(),
      department: payload.department.trim(),
      isClassTeacher: payload.role === 'teacher' ? payload.isClassTeacher : false,
      assignedClass: payload.role === 'teacher' && payload.isClassTeacher ? payload.assignedClass?.trim() : undefined,
      phone: payload.phone?.trim() || '+91 98200 00000',
      parentName: payload.role === 'student' ? payload.parentName?.trim() || 'Guardian' : undefined,
      parentContact: payload.role === 'student' ? payload.parentContact?.trim() || 'Not provided' : undefined,
      semester: payload.role === 'student' ? 'Semester IV' : undefined,
    };

    setStore((prev) => {
      // Seed baseline attendance & marks rows for new student so analytics work seamlessly
      const extraAttendance =
        newUser.role === 'student'
          ? prev.subjects.map((sub) => ({
              studentId: newId,
              subjectId: sub.id,
              attended: 20,
              total: 24,
            }))
          : [];
      const extraMarks =
        newUser.role === 'student'
          ? prev.subjects.map((sub) => ({
              studentId: newId,
              subjectId: sub.id,
              unitTest1: 15,
              unitTest2: 16,
              labWork: 8,
              maxTotal: 50,
            }))
          : [];

      return {
        ...prev,
        users: [...prev.users, newUser],
        attendance: [...prev.attendance, ...extraAttendance],
        internalMarks: [...prev.internalMarks, ...extraMarks],
        currentUserId: newId,
      };
    });

    return { ok: true };
  };

  const signOut = () => {
    setStore((prev) => ({ ...prev, currentUserId: null }));
  };

  const resetDemoData = () => {
    const fresh = createSeedStore();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    setStore(fresh);
  };

  const getStudentMetrics = (studentId: string): StudentSummaryMetrics | null => {
    const student = store.users.find((u) => u.id === studentId && u.role === 'student');
    if (!student) return null;

    const attRows = store.attendance.filter((a) => a.studentId === studentId);
    const totalAttended = attRows.reduce((sum, r) => sum + r.attended, 0);
    const totalClasses = attRows.reduce((sum, r) => sum + r.total, 0);
    const overallAttendancePct = totalClasses > 0 ? (totalAttended / totalClasses) * 100 : 100;

    const markRows = store.internalMarks.filter((m) => m.studentId === studentId);
    const totalScored = markRows.reduce((sum, m) => sum + m.unitTest1 + m.unitTest2 + m.labWork, 0);
    const totalMax = markRows.reduce((sum, m) => sum + m.maxTotal, 0);
    const averageMarksPct = totalMax > 0 ? (totalScored / totalMax) * 100 : 0;

    const applicableAssignments = store.assignments.filter(
      (a) => a.targetMode === 'all' || a.assignedStudentIds.includes(studentId)
    );
    const submittedIds = new Set(
      store.submissions.filter((s) => s.studentId === studentId).map((s) => s.assignmentId)
    );
    const pendingAssignmentsCount = applicableAssignments.filter((a) => !submittedIds.has(a.id)).length;

    return {
      student,
      overallAttendancePct,
      totalAttended,
      totalClasses,
      averageMarksPct,
      pendingAssignmentsCount,
      riskLevel: getRiskLevel(overallAttendancePct),
    };
  };

  const getAllStudentMetrics = (): StudentSummaryMetrics[] => {
    return students
      .map((s) => getStudentMetrics(s.id))
      .filter((m): m is StudentSummaryMetrics => m !== null);
  };

  const addMentorNote = (studentId: string, note: string) => {
    if (!currentUser || !note.trim()) return;
    const entry: MentorNote = {
      id: `mn-${Date.now()}`,
      studentId,
      authorId: currentUser.id,
      authorName: currentUser.fullName,
      note: note.trim(),
      createdAt: new Date().toISOString(),
    };
    setStore((prev) => ({
      ...prev,
      mentorNotes: [entry, ...prev.mentorNotes],
    }));
  };

  const addFacultyFile: CampusContextValue['addFacultyFile'] = (file) => {
    if (!currentUser || currentUser.role !== 'teacher') return;
    const entry: FacultyVaultFile = {
      ...file,
      id: `fv-${Date.now()}`,
      uploadedById: currentUser.id,
      uploadedByName: currentUser.fullName,
      uploadedAt: new Date().toISOString(),
    };
    setStore((prev) => ({
      ...prev,
      facultyVault: [entry, ...prev.facultyVault],
    }));
  };

  const deleteFacultyFile = (fileId: string) => {
    if (!currentUser || currentUser.role !== 'teacher') return;
    setStore((prev) => ({
      ...prev,
      facultyVault: prev.facultyVault.filter((f) => f.id !== fileId),
    }));
  };

  const addHubMaterial: CampusContextValue['addHubMaterial'] = (material) => {
    if (!currentUser) return;
    const entry: StudentHubMaterial = {
      ...material,
      id: `hub-${Date.now()}`,
      uploadedById: currentUser.id,
      uploadedByName: currentUser.fullName,
      uploadedByRoleId: currentUser.roleId,
      uploadedAt: new Date().toISOString(),
      upvotedBy: [],
    };
    setStore((prev) => ({
      ...prev,
      studentHub: [entry, ...prev.studentHub],
    }));
  };

  const toggleHubUpvote = (materialId: string) => {
    if (!currentUser) return;
    setStore((prev) => ({
      ...prev,
      studentHub: prev.studentHub.map((item) => {
        if (item.id !== materialId) return item;
        const exists = item.upvotedBy.includes(currentUser.id);
        return {
          ...item,
          upvotedBy: exists
            ? item.upvotedBy.filter((id) => id !== currentUser.id)
            : [...item.upvotedBy, currentUser.id],
        };
      }),
    }));
  };

  const requestHubAccess = (materialId: string, message: string) => {
    if (!currentUser) return;
    setStore((prev) => {
      const existing = prev.hubAccessRequests.find(
        (r) => r.materialId === materialId && r.requesterId === currentUser.id
      );
      if (existing) {
        return {
          ...prev,
          hubAccessRequests: prev.hubAccessRequests.map((r) =>
            r.id === existing.id
              ? { ...r, status: 'pending', message: message.trim() || r.message, createdAt: new Date().toISOString() }
              : r
          ),
        };
      }
      const nextReq: HubAccessRequest = {
        id: `har-${Date.now()}`,
        materialId,
        requesterId: currentUser.id,
        requesterName: currentUser.fullName,
        requesterRoleId: currentUser.roleId,
        message: message.trim() || 'Requesting access to study this material.',
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      return {
        ...prev,
        hubAccessRequests: [nextReq, ...prev.hubAccessRequests],
      };
    });
  };

  const resolveHubAccessRequest = (requestId: string, decision: 'approved' | 'denied') => {
    setStore((prev) => ({
      ...prev,
      hubAccessRequests: prev.hubAccessRequests.map((r) =>
        r.id === requestId
          ? { ...r, status: decision, resolvedAt: new Date().toISOString() }
          : r
      ),
    }));
  };

  const createNoteRequest: CampusContextValue['createNoteRequest'] = (payload) => {
    if (!currentUser) return;
    const target = payload.targetStudentId
      ? store.users.find((u) => u.id === payload.targetStudentId)
      : undefined;

    const entry: NoteRequest = {
      id: `nr-${Date.now()}`,
      mode: payload.mode,
      title: payload.title.trim(),
      subjectCode: payload.subjectCode,
      subjectName: payload.subjectName,
      description: payload.description.trim(),
      requesterId: currentUser.id,
      requesterName: currentUser.fullName,
      requesterRoleId: currentUser.roleId,
      targetStudentId: payload.mode === 'direct' ? target?.id : undefined,
      targetStudentName: payload.mode === 'direct' ? target?.fullName : undefined,
      targetStudentRoleId: payload.mode === 'direct' ? target?.roleId : undefined,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    setStore((prev) => ({
      ...prev,
      noteRequests: [entry, ...prev.noteRequests],
    }));
  };

  const fulfillNoteRequest: CampusContextValue['fulfillNoteRequest'] = (requestId, filePayload) => {
    if (!currentUser) return;
    setStore((prev) => ({
      ...prev,
      noteRequests: prev.noteRequests.map((req) =>
        req.id === requestId
          ? {
              ...req,
              status: 'fulfilled',
              fulfilledById: currentUser.id,
              fulfilledByName: currentUser.fullName,
              fulfilledAt: new Date().toISOString(),
              fulfilledFileName: filePayload.fileName,
              fulfilledFileSizeBytes: filePayload.fileSizeBytes,
              fulfilledDataUrl: filePayload.dataUrl,
            }
          : req
      ),
    }));
  };

  const createAssignment: CampusContextValue['createAssignment'] = (payload) => {
    if (!currentUser || currentUser.role !== 'teacher') return;
    const entry: Assignment = {
      ...payload,
      id: `asg-${Date.now()}`,
      createdById: currentUser.id,
      createdByName: currentUser.fullName,
      createdAt: new Date().toISOString(),
    };
    setStore((prev) => ({
      ...prev,
      assignments: [entry, ...prev.assignments],
    }));
  };

  const submitAssignment: CampusContextValue['submitAssignment'] = (assignmentId, filePayload) => {
    if (!currentUser || currentUser.role !== 'student') return;
    const assignment = store.assignments.find((a) => a.id === assignmentId);
    if (!assignment) return;

    const now = new Date();
    const isLate = now.getTime() > new Date(assignment.dueDate).getTime();
    const timeliness: 'On Time' | 'Late' = isLate ? 'Late' : 'On Time';

    setStore((prev) => {
      const existing = prev.submissions.find(
        (s) => s.assignmentId === assignmentId && s.studentId === currentUser.id
      );
      if (existing) {
        return {
          ...prev,
          submissions: prev.submissions.map((s) =>
            s.id === existing.id
              ? {
                  ...s,
                  fileName: filePayload.fileName,
                  fileSizeBytes: filePayload.fileSizeBytes,
                  dataUrl: filePayload.dataUrl,
                  submittedAt: now.toISOString(),
                  timeliness,
                  status: isLate ? 'Late' : 'Submitted',
                }
              : s
          ),
        };
      }
      const nextSub: AssignmentSubmission = {
        id: `subm-${Date.now()}`,
        assignmentId,
        studentId: currentUser.id,
        fileName: filePayload.fileName,
        fileSizeBytes: filePayload.fileSizeBytes,
        dataUrl: filePayload.dataUrl,
        submittedAt: now.toISOString(),
        timeliness,
        status: isLate ? 'Late' : 'Submitted',
      };
      return {
        ...prev,
        submissions: [nextSub, ...prev.submissions],
      };
    });
  };

  const gradeSubmission = (submissionId: string, marks: number, feedback: string) => {
    if (!currentUser || currentUser.role !== 'teacher') return;
    setStore((prev) => ({
      ...prev,
      submissions: prev.submissions.map((s) =>
        s.id === submissionId
          ? {
              ...s,
              marks,
              feedback: feedback.trim(),
              status: 'Graded',
              gradedAt: new Date().toISOString(),
              gradedByName: currentUser.fullName,
            }
          : s
      ),
    }));
  };

  const updateAttendanceRecord = (studentId: string, subjectId: string, attended: number, total: number) => {
    const safeTotal = Math.max(0, total);
    const safeAttended = Math.min(safeTotal, Math.max(0, attended));
    setStore((prev) => {
      const exists = prev.attendance.some(
        (a) => a.studentId === studentId && a.subjectId === subjectId
      );
      if (exists) {
        return {
          ...prev,
          attendance: prev.attendance.map((a) =>
            a.studentId === studentId && a.subjectId === subjectId
              ? { ...a, attended: safeAttended, total: safeTotal }
              : a
          ),
        };
      }
      return {
        ...prev,
        attendance: [...prev.attendance, { studentId, subjectId, attended: safeAttended, total: safeTotal }],
      };
    });
  };

  const updateInternalMarks = (record: InternalMarkRecord) => {
    setStore((prev) => {
      const exists = prev.internalMarks.some(
        (m) => m.studentId === record.studentId && m.subjectId === record.subjectId
      );
      if (exists) {
        return {
          ...prev,
          internalMarks: prev.internalMarks.map((m) =>
            m.studentId === record.studentId && m.subjectId === record.subjectId ? record : m
          ),
        };
      }
      return {
        ...prev,
        internalMarks: [...prev.internalMarks, record],
      };
    });
  };

  const sendDirectMessage: CampusContextValue['sendDirectMessage'] = (
    receiverId,
    body,
    subject,
    imageAttachment
  ) => {
    if (!currentUser || !receiverId || (!body.trim() && !imageAttachment?.imageUrl)) return;
    const msg: DirectMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      senderId: currentUser.id,
      receiverId,
      subject: subject?.trim() ? subject.trim() : undefined,
      body: body.trim(),
      imageUrl: imageAttachment?.imageUrl,
      imageName: imageAttachment?.imageName,
      createdAt: new Date().toISOString(),
    };
    setStore((prev) => ({
      ...prev,
      messages: [...prev.messages, msg],
    }));
  };

  const markConversationRead = (peerId: string) => {
    if (!currentUser) return;
    setStore((prev) => {
      const hasUnread = prev.messages.some(
        (m) => m.senderId === peerId && m.receiverId === currentUser.id && !m.readAt
      );
      if (!hasUnread) return prev;
      const nowIso = new Date().toISOString();
      return {
        ...prev,
        messages: prev.messages.map((m) =>
          m.senderId === peerId && m.receiverId === currentUser.id && !m.readAt
            ? { ...m, readAt: nowIso }
            : m
        ),
      };
    });
  };

  const toggleMessageReaction = (messageId: string, emoji: string) => {
    if (!currentUser) return;
    setStore((prev) => ({
      ...prev,
      messages: prev.messages.map((m) => {
        if (m.id !== messageId) return m;
        const currentReactions = { ...(m.reactions ?? {}) };
        const usersForEmoji = currentReactions[emoji] ?? [];
        const hasReacted = usersForEmoji.includes(currentUser.id);
        const nextUsers = hasReacted
          ? usersForEmoji.filter((id) => id !== currentUser.id)
          : [...usersForEmoji, currentUser.id];
        if (nextUsers.length === 0) {
          delete currentReactions[emoji];
        } else {
          currentReactions[emoji] = nextUsers;
        }
        return {
          ...m,
          reactions: currentReactions,
        };
      }),
    }));
  };

  const updateCurrentUserAvatar = (avatarUrl: string) => {
    if (!currentUser) return;
    setStore((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === currentUser.id ? { ...u, avatarUrl } : u)),
    }));
  };

  return (
    <CampusContext.Provider
      value={{
        store,
        currentUser,
        students,
        teachers,
        signIn,
        quickSignIn,
        signUp,
        signOut,
        getLockoutRemainingMs,
        resetDemoData,
        getStudentMetrics,
        getAllStudentMetrics,
        addMentorNote,
        addFacultyFile,
        deleteFacultyFile,
        addHubMaterial,
        toggleHubUpvote,
        requestHubAccess,
        resolveHubAccessRequest,
        createNoteRequest,
        fulfillNoteRequest,
        createAssignment,
        submitAssignment,
        gradeSubmission,
        updateAttendanceRecord,
        updateInternalMarks,
        sendDirectMessage,
        markConversationRead,
        toggleMessageReaction,
        updateCurrentUserAvatar,
      }}
    >
      {children}
    </CampusContext.Provider>
  );
}

export function useCampus() {
  const ctx = useContext(CampusContext);
  if (!ctx) throw new Error('useCampus must be used inside CampusProvider');
  return ctx;
}
