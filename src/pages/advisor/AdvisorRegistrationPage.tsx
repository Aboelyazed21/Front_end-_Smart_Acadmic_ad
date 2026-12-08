import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { api, qs } from '../../lib/api';
import { currentTermValue } from '../../lib/format';
import { PageHeader } from '../../components/ui/Page';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { TermSelect } from '../../components/ui/PaginationBar';
import { ReviewRequests } from '../../components/registration/ReviewRequests';
import { LoadingBlock, EmptyState } from '../../components/ui/Feedback';

interface StudentLite { id: string; student_code: string; full_name: string }
interface CatalogCourse { id: string; code: string; name_ar: string; name_en: string; credits: number }
interface Offering { id: string; course_id: string; course_code: string; course_name_ar: string; student_id: string }

export function AdvisorRegistrationPage() {
  const { t, i18n } = useTranslation();
  const qc = useQueryClient();
  const [term, setTerm] = useState(currentTermValue());
  const [studentId, setStudentId] = useState('');
  const [courseId, setCourseId] = useState('');

  const studentsQuery = useQuery({
    queryKey: ['advisor', 'students-lookup'],
    queryFn: () =>
      api<{ data: StudentLite[] }>(`/advisor/students${qs({ page: 1, limit: 100 })}`).then((r) => r.data),
  });
  const coursesQuery = useQuery({
    queryKey: ['registration', 'catalog'],
    queryFn: () => api<{ data: CatalogCourse[] }>('/registration/offerings/courses').then((r) => r.data),
  });
  const offeringsQuery = useQuery({
    queryKey: ['registration', 'offerings', term, studentId],
    queryFn: () =>
      api<{ data: Offering[] }>(`/registration/offerings${qs({ term, studentId: studentId || undefined })}`).then((r) => r.data),
  });

  const invalidate = () => void qc.invalidateQueries({ queryKey: ['registration', 'offerings'] });
  const add = useMutation({
    mutationFn: () => api('/registration/offerings', { method: 'POST', body: JSON.stringify({ studentId, courseId, term }) }),
    onSuccess: () => { setCourseId(''); invalidate(); },
  });
  const remove = useMutation({
    mutationFn: (id: string) => api(`/registration/offerings/${id}`, { method: 'DELETE' }),
    onSuccess: invalidate,
  });

  const students = studentsQuery.data ?? [];
  const courses = coursesQuery.data ?? [];
  const offerings = offeringsQuery.data ?? [];
  const en = i18n.language.startsWith('en');

  return (
    <div>
      <PageHeader
        title={t('طلبات تسجيل المقررات')}
        description={t('أضف المواد المتاحة للتسجيل لكل طالب؛ الطالب يطلب فقط ما تضيفه، ويظهر لك أقل تقديراته للمتابعة.')}
      />

      <Card className="mb-4">
        <CardHeader>
          <CardTitle>{t('المواد المتاحة للتسجيل')}</CardTitle>
          <CardDescription>{t('اختر الطالب والمقرر والفصل ثم أضف. لا يظهر للطالب إلا ما تضيفه.')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-3">
            <select
              className="rounded-lg border border-ink-200 px-2 py-1.5 text-sm"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
            >
              <option value="">{t('اختر الطالب')}</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>{s.full_name} · {s.student_code}</option>
              ))}
            </select>
            <select
              className="rounded-lg border border-ink-200 px-2 py-1.5 text-sm"
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
            >
              <option value="">{t('اختر المقرر')}</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.code} · {en ? c.name_en : c.name_ar}</option>
              ))}
            </select>
            <div className="flex items-center gap-2">
              <TermSelect value={term} onChange={setTerm} className="flex-1" />
              <Button size="sm" disabled={!studentId || !courseId || add.isPending} onClick={() => add.mutate()}>{t('إضافة')}</Button>
            </div>
          </div>

          {offeringsQuery.isLoading ? (
            <LoadingBlock />
          ) : offerings.length === 0 ? (
            <EmptyState title={t('لم تُضف مواد بعد')} />
          ) : (
            <ul className="space-y-1.5">
              {offerings.map((o) => (
                <li key={o.id} className="flex items-center justify-between rounded-lg border border-ink-100 px-3 py-2 text-sm">
                  <span>{o.course_code} · {o.course_name_ar}</span>
                  <Button size="sm" variant="ghost" disabled={remove.isPending} onClick={() => remove.mutate(o.id)}>{t('حذف')}</Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <ReviewRequests />
    </div>
  );
}
