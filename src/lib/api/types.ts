import type { components } from "./schema";

type Schemas = components["schemas"];

export type Language = "fr" | "en";

export type SchoolSummary = {
  id: number;
  name: string;
  code: string;
  logo_url: string | null;
  currency: string;
  timezone: string;
  default_language: Language;
  idle_timeout_minutes: number;
};

export type RoleBrief = { id: number | null; key: string; name: string };

export type MembershipInfo = {
  school: SchoolSummary;
  roles: RoleBrief[];
  permissions: string[];
};

export type Me = {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  phone: string;
  language: Language;
  must_change_password: boolean;
  is_platform_admin: boolean;
  memberships: MembershipInfo[];
};

export type SessionResponse = { access: string; user: Me };

export type PermissionGroup = {
  module: string;
  label: string;
  permissions: { code: string; label: string }[];
};

// Types generated from the backend OpenAPI schema (npm run gen:api).
export type School = Schemas["School"];
export type Role = Schemas["Role"];
export type Member = Schemas["Member"];
export type AuditLogEntry = Schemas["AuditLog"];
export type AcademicYear = Schemas["AcademicYear"];
export type Term = Schemas["Term"];
export type Level = Schemas["Level"];
export type ClassGroup = Schemas["ClassGroup"];
export type Subject = Schemas["Subject"];
export type ClassSubject = Schemas["ClassSubject"];
export type StudentListItem = Schemas["StudentList"];
export type Student = Schemas["Student"];
export type EnrollmentBrief = Schemas["EnrollmentBrief"];
export type Guardian = Schemas["Guardian"];
export type GuardianLink = Schemas["GuardianLink"];
export type Staff = Schemas["Staff"];
export type Enrollment = Schemas["Enrollment"];
export type SchoolDocument = Schemas["Document"];
export type Department = Schemas["Department"];
export type Announcement = Schemas["Announcement"];
export type AnnouncementPriority = Schemas["PriorityEnum"];
export type CalendarEvent = Schemas["CalendarEvent"];
export type CalendarEventKind = Schemas["CalendarEventKindEnum"];
export type AppNotification = Schemas["Notification"];
export type NotificationKind = Schemas["NotificationKindEnum"];
export type NotificationPreference = Schemas["Preference"];
export type Backup = Schemas["Backup"];
export type BackupStatus = Schemas["BackupStatus"];
export type PromoteResult = Schemas["PromoteResult"];
export type FeeCategory = Schemas["FeeCategory"];
export type FeeCategoryKind = Schemas["FeeCategoryKindEnum"];
export type FeeSchedule = Schemas["FeeSchedule"];
export type FeeAppliesTo = Schemas["FeeAppliesToEnum"];
export type StudentDiscount = Schemas["StudentDiscount"];
export type DiscountKind = Schemas["DiscountKindEnum"];
export type DiscountReason = Schemas["DiscountReasonEnum"];
export type Invoice = Schemas["Invoice"];
export type InvoiceListItem = Schemas["InvoiceList"];
export type PaymentStatus = Schemas["PaymentStatusEnum"];
export type GenerateInvoicesResult = Schemas["GenerateInvoicesResult"];
export type Payment = Schemas["Payment"];
export type PaymentListItem = Schemas["PaymentList"];
export type PaymentMethod = Schemas["PaymentMethodEnum"];
export type PaymentState = Schemas["PaymentStateEnum"];
export type StudentAccount = Schemas["StudentAccount"];
export type OpenLine = Schemas["OpenLine"];
export type Expense = Schemas["Expense"];
export type ExpenseCategory = Schemas["ExpenseCategoryEnum"];
export type ExpenseStatus = Schemas["ExpenseStatusEnum"];
export type Refund = Schemas["Refund"];
export type CashRegister = Schemas["CashRegister"];
export type CashSession = Schemas["CashSession"];
export type CashSessionDetail = Schemas["CashSessionDetail"];
export type CashMovement = Schemas["CashMovement"];
export type CashDirection = Schemas["CashDirectionEnum"];
export type CashSource = Schemas["CashSourceEnum"];
export type GradingScale = Schemas["GradingScale"];
export type ScaleBrief = Schemas["ScaleBrief"];
export type RankMethod = Schemas["RankMethodEnum"];
export type Gradebook = Schemas["Gradebook"];
export type GradebookDetail = Schemas["GradebookDetail"];
export type GradebookStatus = Schemas["GradebookStatusEnum"];
export type MissingPolicy = Schemas["MissingPolicyEnum"];
export type GradeCategory = Schemas["GradeCategory"];
export type GradeCategoryMethod = Schemas["GradeCategoryMethodEnum"];
export type Assessment = Schemas["Assessment"];
export type GradebookSheet = Schemas["GradebookSheet"];
export type SheetStudent = Schemas["SheetStudent"];
export type ClassResults = Schemas["ClassResults"];
export type Mention = Schemas["Mention"];
export type ReportCommentRow = Schemas["ReportCommentRow"];
export type StudentResults = Schemas["StudentResults"];
export type IssuedReportCard = Schemas["IssuedReportCard"];
export type Job = Schemas["Job"];
export type JobStatus = Schemas["JobStatusEnum"];
export type AttendanceStatus = Schemas["AttendanceStatusEnum"];
export type StaffAttendanceStatus = Schemas["StaffAttendanceStatusEnum"];
export type DayClass = Schemas["DayClass"];
export type RegisterSheet = Schemas["RegisterSheet"];
export type RegisterStudent = Schemas["RegisterStudent"];
export type ClassMonth = Schemas["ClassMonth"];
export type AbsenceRow = Schemas["AbsenceRow"];
export type StudentAttendance = Schemas["StudentAttendance"];
export type StaffSheet = Schemas["StaffSheet"];
export type AbsenceAlert = Schemas["AbsenceAlert"];
export type AbsenceAlertStatus = Schemas["AbsenceAlertStatusEnum"];

/** GET /reports/finance/{key}/ and /reports/academic/{key}/: a report as titled sections of columns and rows. */
export type ReportKind = "text" | "money" | "number" | "percent" | "mark" | "date" | "datetime" | "auto";
export type ReportCell = string | number | null;
export type ReportRow = Record<string, ReportCell> & { kind?: ReportKind };
export type ReportSection = {
  title: string;
  note: string;
  columns: { key: string; label: string; kind: ReportKind }[];
  rows: ReportRow[];
  row_count: number;
  truncated: boolean;
  totals: ReportRow | null;
};
export type FinanceReport = { key: string; title: string; subtitle: string; currency: string; sections: ReportSection[] };
export type AcademicReport = FinanceReport;
export type PlatformSchool = Schemas["PlatformSchool"];
export type RegisterSchoolRequest = Schemas["RegisterSchoolRequest"];
export type AccountStatus = Schemas["AccountStatusEnum"];

export type Gender = "M" | "F";
export type Relationship = "father" | "mother" | "guardian" | "other";

export type DashboardSummary = {
  academic_year: { id: number; name: string } | null;
  /** "my_classes": the figures cover only the classes the user teaches or leads. */
  scope?: "school" | "my_classes";
  students?: number;
  students_male?: number;
  students_female?: number;
  classes?: number;
  capacity?: number | null;
  teachers?: number;
  staff?: number;
  new_enrollments_30d?: number;
  by_level?: { level_id: number; level: string; count: number }[];
  /** Today's registers (users who see attendance); null otherwise. */
  attendance_today?: {
    date: string;
    registers_taken: number;
    classes: number;
    present: number;
    absent: number;
    late: number;
    excused: number;
  } | null;
  /** Open high-absenteeism alerts in the classes counted (null without attendance.view). */
  absence_alerts?: number | null;
  filters?: { term: number | null; term_name: string; level: number | null; class_group: number | null; payment_status: string };
  by_class?: { class_group: number; class_name: string; count: number; capacity: number | null }[];
  /** Money as decimal strings; null without finance.view. */
  finance?: {
    currency: string;
    expected: string;
    collected: string;
    outstanding: string;
    overdue: string;
    students_with_balance: number;
    students_overdue: number;
    collection_rate: string | null;
    by_month: { month: string; amount: string }[];
    outstanding_by_class: { class_name: string; amount: string; students: number }[];
    upcoming_deadlines: { invoices: number; amount: string; days: number };
  } | null;
  attendance?: {
    date_from: string;
    date_to: string;
    rate: string | null;
    present: number;
    absent: number;
    late: number;
    excused: number;
    days: { date: string; present: number; absent: number; late: number; excused: number; rate: string | null }[];
  } | null;
  performance?: {
    term: { id: number; name: string };
    counted: number;
    passed: number;
    pass_rate: string | null;
    distribution: { label: string; count: number; below_pass?: boolean }[];
    by_class: { class_name: string; average: string; pass_rate: string | null; counted: number }[];
  } | null;
  missing_grades?: {
    term: { id: number; name: string; end_date: string };
    open: number;
    submitted: number;
    published: number;
  } | null;
  upcoming_exams?: { id: number; title: string; start_date: string; end_date: string }[];
  announcements?: { id: number; title: string; priority: string; pinned: boolean; publish_at: string }[];
};

export type SearchHit = { id: number; title: string; subtitle: string; status?: string; student_id?: number | null };
export type SearchResults = {
  students: SearchHit[];
  guardians: SearchHit[];
  staff: SearchHit[];
  classes: SearchHit[];
  receipts?: SearchHit[];
  invoices?: SearchHit[];
};

export type ImportResult = {
  total: number;
  valid: number;
  created: number;
  errors: { row: number; column: string; message: string }[];
  preview: Record<string, string | number | null>[];
  columns_found: string[];
  columns_missing: string[];
};

// Courses, homework, forum, calendar and internal mail.
export type Person = Schemas["Person"];
export type Course = Schemas["Course"];
export type CourseDetail = Schemas["CourseDetail"];
export type Homework = Schemas["Homework"];
export type SubmissionRow = Schemas["SubmissionRow"];
export type Topic = Schemas["Topic"];
export type TopicDetail = Schemas["TopicDetail"];
export type AgendaItem = Schemas["AgendaItem"];
export type MyResults = Schemas["MyResults"];
export type Message = Schemas["Message"];
export type MessageDetail = Schemas["MessageDetail"];
export type ThreadMessage = Schemas["ThreadMessage"];
export type Draft = Schemas["Draft"];
export type ReplyAll = Schemas["ReplyAll"];
export type MailAction = Schemas["MailActionActionEnum"];
export type AudienceKind = Schemas["AudienceKindEnum"];
export type AudienceOption = Schemas["AudienceOption"];
export type NewLogin = Schemas["NewLogin"];
export type SignIn = Schemas["SignIn"];
export type SignInClass = Schemas["SignInClass"];
export type NewPassword = Schemas["NewPassword"];
export type NewGuardianLogin = Schemas["NewGuardianLogin"];

// The parent portal, and the student's own ID card.
export type Child = Schemas["Child"];
export type ChildAttendance = Schemas["ChildAttendance"];
export type ChildHomework = Schemas["ChildHomework"];
export type StudentCard = Schemas["StudentCard"];
