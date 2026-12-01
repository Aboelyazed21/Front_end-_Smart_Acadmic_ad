import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Search, Users } from 'lucide-react';
import { api, errorMessage, qs } from '../../lib/api';
import { PROGRAM_LABELS } from '../../lib/constants';
import type { Program } from '../../lib/types';
import { Alert } from '../../components/ui/Feedback';

interface CourseStudentsResponse {
  course: { id: string; code: string; name_ar: string; name_en: string };
  term: string;
  availableTerms: string[];
  count: number;
  students: Array<{
    studentId: string;
    studentCode: string;
    fullName: string;
    program: Program;
    level: number;
    enrollmentStatus: string;
    term: string;
  }>;
}

const input = 'w-full rounded-xl border border-ink-200 bg-surface px-3 py-2 text-sm';

export function DoctorCourseStudentsPage() {
  const { t } = useTranslation();
  const { courseId } = useParams<{ courseId: string }>();
  const [term, setTerm] = useState('');
  const [search, setSearch] = useState('');

  const query = useQuery({
    queryKey: ['doctor-course-students', courseId, term],
    queryFn: () =>
      api<{ data: CourseStudentsResponse }>(
        `/doctor/courses/${courseId}/students${qs({ term: term || undefined })}`,
      ),
    enabled: Boolean(courseId),
  });

  const payload = query.data?.data;
  const course = payload?.course;
  const rows = useMemo(() => payload?.students ?? [], [payload]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter(
      (s) => s.fullName.toLowerCase().includes(needle) || String(s.studentCode).toLowerCase().includes(needle),
    );
  }, [rows, search]);

  const programLabel = (program: Program) => {
    const labels = PROGRAM_LABELS[program];
    return labels ? t(labels.ar) : program;
  };

  return (
    <div className="space-y-4">
      <Link to="/doctor" className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:text-brand-900">
        <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
        {t('لوحة المحاضر')}
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink-900">
            {t('طلاب المادة')}{course ? `: ${course.code}` : ''}
          </h1>
          {course && <p className="text-sm text-ink-500">{course.name_ar}</p>}
        </div>
        {(payload?.availableTerms.length ?? 0) > 1 && (
          <select
            className="rounded-xl border border-ink-200 bg-surface px-3 py-2 text-sm"
            value={term || payload?.term || ''}
            onChange={(e) => setTerm(e.target.value)}
            dir="ltr"
          >
            {(payload?.availableTerms ?? []).map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="relative max-w-sm">
        <span className="pointer-events-none absolute inset-y-0 start-3 flex items-center text-ink-400">
          <Search className="h-4 w-4" />
        </span>
        <input
          className={`${input} ps-9`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('ابحث بالاسم أو رقم الطالب')}
          dir="auto"
        />
      </div>

      {query.isError && <Alert tone="danger">{errorMessage(query.error)}</Alert>}

      {query.isLoading ? (
        <p className="text-sm text-ink-500">{t('جارٍ التحميل…')}</p>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-ink-100 bg-surface p-8 text-center shadow-card">
          <Users className="h-6 w-6 text-ink-300" />
          <p className="text-sm text-ink-500">
            {rows.length === 0 ? t('لا يوجد طلاب مسجلون في هذه المادة بعد.') : t('لا يوجد طلاب مطابقون')}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-ink-100 bg-surface shadow-card">
          <table className="w-full min-w-[36rem] text-sm">
            <thead>
              <tr className="border-b border-ink-100 text-xs text-ink-500">
                <th className="px-4 py-2.5 text-start font-medium">{t('الاسم')}</th>
                <th className="px-4 py-2.5 text-start font-medium">{t('رقم الطالب')}</th>
                <th className="px-4 py-2.5 text-start font-medium">{t('المستوى')}</th>
                <th className="px-4 py-2.5 text-start font-medium">{t('الحالة')}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.studentId} className="border-b border-ink-50 last:border-0">
                  <td className="px-4 py-2.5">
                    <p className="font-medium text-ink-900">{s.fullName}</p>
                    <p className="text-[11px] text-ink-500">{programLabel(s.program)}</p>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-ink-600" dir="ltr">
                    {s.studentCode}
                  </td>
                  <td className="px-4 py-2.5 text-ink-600">{s.level}</td>
                  <td className="px-4 py-2.5 text-xs text-ink-600">{t(s.enrollmentStatus)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
