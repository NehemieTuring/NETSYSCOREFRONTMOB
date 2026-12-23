export type Role =
  | "SUPER_ADMIN"
  | "SCHOOL_ADMIN"
  | "REFERRAL_OFFICER"
  | "STUDENT"
  | "SYSTEM_SERVICE";

export type UserStatus = "INVITED" | "ACTIVE" | "SUSPENDED" | "REVOKED";

export type SchoolStatus = "ACTIVE" | "SUSPENDED";

export interface MeResponse {
  id: string;
  schoolId: string | null;
  role: Role;
  status: UserStatus;
  displayName: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  mfaEnabled: boolean;
  mfaRequired: boolean;
  mustChangePassword: boolean;
}

export interface LoginRequest {
  email: string;
  password: string;
  totp?: string;
}

export interface LoginResponse {
  status: "AUTHENTICATED" | "MFA_REQUIRED" | "MFA_ENROLLMENT_REQUIRED" | "PASSWORD_CHANGE_REQUIRED";
  sessionToken?: string;
  challengeToken?: string;
  user?: MeResponse;
}

export interface SchoolResponse {
  id: string;
  name: string;
  slug: string;
  status: SchoolStatus;
  createdAt: string;
}

export interface UserResponse {
  id: string;
  schoolId: string | null;
  role: Role;
  status: UserStatus;
  displayName: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  studentNumber: string | null;
  mfaEnabled: boolean;
  mustChangePassword: boolean;
  createdAt: string;
}

export interface CreatedAccountResponse {
  userId: string;
  email: string;
  emailSent: boolean;
}

export interface SchoolCreatedResponse {
  school: SchoolResponse;
  admin: CreatedAccountResponse;
}

export interface ApiError {
  code: string;
  message: string;
}

export type ReportCategory =
  | "HARASSMENT"
  | "VIOLENCE"
  | "INTIMIDATION"
  | "DISCRIMINATION"
  | "OTHER";

export type ReportSeverity = "LOW" | "MEDIUM" | "HIGH" | "IMMEDIATE";

export type ReportStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "RECEIVED"
  | "ACKNOWLEDGED"
  | "IN_PROGRESS"
  | "RESOLVED"
  | "CLOSED";

export interface ReportStatusEventResponse {
  oldStatus: ReportStatus | null;
  newStatus: ReportStatus;
  reasonCode: string | null;
  createdAt: string;
}

export interface ReportResponse {
  id: string;
  schoolId: string;
  reporterMode: "IDENTIFIED";
  category: ReportCategory;
  severity: ReportSeverity;
  narrative: string;
  status: ReportStatus;
  assignedOfficerId: string | null;
  assignedOfficerName: string | null;
  reporterUserId: string | null;
  reporterDisplayName: string | null;
  createdAt: string;
  updatedAt: string;
  statusEvents: ReportStatusEventResponse[];
}

export interface DashboardSummaryResponse {
  total: number;
  byStatus: Record<string, number>;
}

export interface OfficerSummaryResponse {
  id: string;
  displayName: string;
}

export interface ConversationMemberResponse {
  userId: string;
  displayName: string | null;
  memberRole: "STUDENT" | "OFFICER";
  joinedAt: string;
}

export interface ConversationResponse {
  id: string;
  reportId: string;
  schoolId: string;
  e2eeActive: boolean;
  e2eeStatus: "ACTIVE" | "NOT_ACTIVE";
  members: ConversationMemberResponse[];
  envelopeCount: number;
  createdAt: string;
}

export interface EnvelopeResponse {
  id: string;
  conversationId: string;
  senderId: string;
  ciphertext: string;
  createdAt: string;
}

export interface MessagingStatusResponse {
  e2eeActive: boolean;
  delivery: string;
  reason: string;
}

export interface AttachmentResponse {
  id: string;
  reportId: string;
  uploaderId: string;
  byteSize: number;
  createdAt: string;
}

export interface NotificationResponse {
  id: string;
  body: string;
  createdAt: string;
  readAt: string | null;
}

export interface DeviceResponse {
  id: string;
  platform: string;
  status: string;
  lastSeenAt: string | null;
  createdAt: string;
}
