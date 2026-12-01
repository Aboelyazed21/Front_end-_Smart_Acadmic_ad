import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../../lib/api';

type StudentSummary = {
  student_id: string; full_name: string; email: string; student_code: string;
  attempts: number; submitted: number; passed: boolean | null;
  best_score: string | null; best_percentage: string | null; total_marks: string | null; last_submitted_at: string | null;
};

type Stats = {
  in_progress: number; submitted: number; expired: number;
  unique_students: number; unique_entered: number; total_attempts: number;
  avg_percentage: string | null; passed: number; failed: number;
};

export function DoctorQuizAttemptsPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const students = useQuery({ queryKey: ['quiz-students', id], queryFn: () => api<{ data: StudentSummary[] }>(`/quizzes/${id}/students`) });
  const stats = useQuery({ queryKey: ['quiz-stats', id], queryFn: () => api<{ data: Stats }>(`/quizzes/${id}/stats`) });

  const s = stats.data?.data;

  return (
    <div className="space-y-5">
      <h1 className="font-display text-2xl font-semibold">{t('المحاولات')}</h1>

      {s && (
        <div className="grid gap-3 sm:grid-cols-5">
          <Stat label={t('دخلوا الامتحان')} value={s.unique_entered} hint={t('طالب فريد')} />
          <Stat label={t('تسليم')} value={s.submitted} hint={t('محاولات')} />
          <Stat label={t('متوسط النسبة')} value={s.avg_percentage ?? '—'} />
          <Stat label={t('ناجح')} value={s.passed} />
          <Stat label={t('راسب')} value={s.failed} />
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-ink-100 bg-surface shadow-card">
        <table className="w-full text-sm">
          <thead className="bg-ink-50 text-xs text-ink-500">
            <tr>
              <th className="p-3 text-start">{t('الطالب')}</th>
              <th className="p-3">{t('دخل الامتحان')}</th>
              <th className="p-3">{t('تسليم')}</th>
              <th className="p-3">{t('أفضل درجة')}</th>
              <th className="p-3">{t('أفضل نسبة')}</th>
              <th className="p-3">{t('النتيجة')}</th>
            </tr>
          </thead>
          <tbody>
            {(students.data?.data ?? []).map((st) => (
              <tr key={st.student_id} className="border-t border-ink-100">
                <td className="p-3"><div>{st.full_name}</div><div className="text-xs text-ink-500">{st.student_code} · {st.email}</div></td>
                <td className="p-3 text-center">{st.attempts}</td>
                <td className="p-3 text-center">{st.submitted}</td>
                <td className="p-3 text-center">{st.best_score ?? '—'}/{st.total_marks ?? '—'}</td>
                <td className="p-3 text-center">{st.best_percentage ? `${st.best_percentage}%` : '—'}</td>
                <td className="p-3 text-center">{st.submitted === 0 ? '—' : st.passed ? t('ناجح') : t('راسب')}</td>
              </tr>
            ))}
            {(students.data?.data ?? []).length === 0 && !students.isLoading && (
              <tr><td className="p-3 text-ink-500" colSpan={6}>{t('لا توجد محاولات بعد')}</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <div className="rounded-xl border border-ink-100 bg-surface p-4 shadow-card">
      <p className="text-xs text-ink-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
      {hint && <p className="text-[10px] text-ink-400">{hint}</p>}
    </div>
  );
}
