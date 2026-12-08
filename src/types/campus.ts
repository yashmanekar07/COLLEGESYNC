export type UserRole = 'student' | 'teacher';

export interface UserAccount {
  id: string;
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
  roleId: string; // Roll Number for students, Faculty ID for teachers
  department: string; // e.g., "SE CSE - Div A"
  isClassTeacher: boolean;
  assignedClass?: string;
  phone?: string;
  parentName?: string;
  parentContact?: string;
  semester?: string;
  avatarUrl?: string;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  shortName: string;
  credits: number;
  facultyName: string;
}

export interface AttendanceRecord {
  studentId: string;
  subjectId: string;
  attended: number;
  total: number;
}

export interface InternalMarkRecord {
  studentId: string;
  subjectId: string;
  unitTest1: number; // out of 20
  unitTest2: number; // out of 20
  labWork: number; // out of 10
  maxTotal: number; // 50
}

export interface MentorNote {
  id: string;
  studentId: string;
  authorId: string;
  authorName: string;
  note: string;
  createdAt: string;
}

export interface FacultyVaultFile {
  id: string;
  title: string;
  category: 'Question Paper' | 'Circular' | 'Audit Report' | 'Lab Rubric' | 'Other';
  description: string;
  fileName: string;
  fileSizeBytes: number;
  fileType: 'pdf' | 'docx' | 'pptx';
  uploadedById: string;
  uploadedByName: string;
  department: string;
  uploadedAt: string;
  dataUrl?: string;
}

export type HubAccessMode = 'open' | 'request_access';

export interface StudentHubMaterial {
  id: string;
  title: string;
  subjectCode: string;
  subjectName: string;
  description: string;
  keywords: string[];
  fileName: string;
  fileSizeBytes: number;
  uploadedById: string;
  uploadedByName: string;
  uploadedByRoleId: string;
  uploadedAt: string;
  accessMode: HubAccessMode;
  upvotedBy: string[];
  dataUrl?: string;
}

export interface HubAccessRequest {
  id: string;
  materialId: string;
  requesterId: string;
  requesterName: string;
  requesterRoleId: string;
  message: string;
  status: 'pending' | 'approved' | 'denied';
  createdAt: string;
  resolvedAt?: string;
}

export interface NoteRequest {
  id: string;
  mode: 'public' | 'direct';
  title: string;
  subjectCode: string;
  subjectName: string;
  description: string;
  requesterId: string;
  requesterName: string;
  requesterRoleId: string;
  targetStudentId?: string;
  targetStudentName?: string;
  targetStudentRoleId?: string;
  status: 'open' | 'fulfilled';
  createdAt: string;
  fulfilledById?: string;
  fulfilledByName?: string;
  fulfilledAt?: string;
  fulfilledFileName?: string;
  fulfilledFileSizeBytes?: number;
  fulfilledDataUrl?: string;
}

export type AssignmentTargetMode = 'all' | 'specific';

export interface Assignment {
  id: string;
  title: string;
  subjectCode: string;
  subjectName: string;
  instructions: string;
  dueDate: string; // ISO string
  maxMarks: number;
  targetMode: AssignmentTargetMode;
  assignedStudentIds: string[]; // used when targetMode === 'specific'
  createdById: string;
  createdByName: string;
  createdAt: string;
  referenceFileName?: string;
  referenceFileSizeBytes?: number;
  referenceDataUrl?: string;
}

export type SubmissionStatus = 'Pending' | 'Submitted' | 'Late' | 'Graded';

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  studentId: string;
  fileName: string;
  fileSizeBytes: number;
  submittedAt: string; // ISO string
  timeliness: 'On Time' | 'Late';
  status: SubmissionStatus;
  marks?: number;
  feedback?: string;
  gradedAt?: string;
  gradedByName?: string;
  dataUrl?: string;
}

export interface LoginLockoutInfo {
  failedAttempts: number;
  lockedUntil: number | null; // epoch ms
}

export interface DirectMessage {
  id: string;
  senderId: string;
  receiverId: string;
  subject?: string;
  body: string;
  imageUrl?: string;
  imageName?: string;
  reactions?: Record<string, string[]>;
  createdAt: string;
  readAt?: string;
}

export interface CampusStore {
  users: UserAccount[];
  subjects: Subject[];
  attendance: AttendanceRecord[];
  internalMarks: InternalMarkRecord[];
  mentorNotes: MentorNote[];
  facultyVault: FacultyVaultFile[];
  studentHub: StudentHubMaterial[];
  hubAccessRequests: HubAccessRequest[];
  noteRequests: NoteRequest[];
  assignments: Assignment[];
  submissions: AssignmentSubmission[];
  messages: DirectMessage[];
  loginLockouts: Record<string, LoginLockoutInfo>;
  currentUserId: string | null;
}

export type RiskLevel = 'Safe' | 'Warning' | 'At-Risk';

export type ActiveTab =
  | 'overview'
  | 'class-students'
  | 'faculty-vault'
  | 'student-hub'
  | 'request-board'
  | 'assignments'
  | 'messages'
  | 'analytics'
  | 'settings';
