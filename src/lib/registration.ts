/** Course registration request types (shared by student/admin/advisor pages). */

export type RegistrationStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface CourseOption {
  id: string;
  code: string;
  name_ar: string;
  name_en: string;
  credits: number;
  level_hint: number;
  term_hint: number;
  has_offering: boolean;
  already_passed: boolean;
  already_requested: boolean;
}

export interface AcademicRisk {
  cgpa: number | null;
  passed_credits: number;
  lowest_grade_points: number | null;
  lowest_grade_letter: string | null;
  lowest_course_code: string | null;
  lowest_sgpa: number | null;
  warning_no: number;
  total_warnings: number;
  needs_attention: boolean;
}

export interface RegistrationRequestRow {
  id: string;
  student_id: string;
  student_code: string;
  student_name: string;
  student_program: string;
  student_level: number;
  advisor_id: string | null;
  course_id: string;
  course_code: string;
  course_name_ar: string;
  course_name_en: string;
  credits: number;
  term: string;
  academic_year: string;
  season: string;
  status: RegistrationStatus;
  requested_at: string;
  reviewed_at: string | null;
  decision_note: string | null;
}

export interface PendingRequest extends RegistrationRequestRow {
  risk: AcademicRisk;
}

export const REGISTRATION_STATUS_LABELS: Record<RegistrationStatus, string> = {
  pending: 'قيد المراجعة',
  approved: 'مُوافق',
  rejected: 'مرفوض',
  cancelled: 'ملغى',
};
