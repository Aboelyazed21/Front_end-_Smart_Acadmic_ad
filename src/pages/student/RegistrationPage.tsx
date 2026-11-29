import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { api, qs } from '../../lib/api';
import type { CourseOption, RegistrationRequestRow } from '../../lib/registration';
import { REGISTRATION_STATUS_LABELS } from '../../lib/registration';
import { currentTermValue, formatTerm } from '../../lib/format';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { PageHeader } from '../../components/ui/Page';
import { TermSelect } from '../../components/ui/PaginationBar';
import { LoadingBlock, EmptyState, ErrorState, Alert } from '../../components/ui/Feedback';

export function RegistrationPage() {
  const { t, i18n } = useTranslation();
  const qc = useQueryClient();
  const [term, setTerm] = useState(currentTermValue());
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [msg, setMsg] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);

  const coursesQuery = useQuery({
    queryKey: ['registration', 'courses', term],
    queryFn: () => api<{ data: CourseOption[] }>(`/registration/student/courses${qs({ term })}`).then((r) => r.data),
  });
  const myRequestsQuery = useQuery({
    queryKey: ['registration', 'mine', term],
    queryFn: () => api<{ data: RegistrationRequestRow[] }>(`/registration/student/requests${qs({ term })}`).then((r) => r.data),
  });

  const submit = useMutation({
    mutationFn: (body: { term: string; courseIds?: string[]; all?: boolean }) =>
      api(`/registration/student/requests`, { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => {
      setMsg({ tone: 'success', text: t('تم إرسال طلب التسجيل للمراجعة') });
      setSelected(new Set());
      void qc.invalidateQueries({ queryKey: ['registration'] });
    },
    onError: (e) => setMsg({ tone: 'danger', text: (e as Error).message }),
  });

  const cancel = useMutation({
    mutationFn: (id: string) => api(`/registration/student/requests/${id}/cancel`, { method: 'POST' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['registration'] }),
  });

  const courses = useMemo(() => coursesQuery.data ?? [], [coursesQuery.data]);
  const pickable = useMemo(
    () => courses.filter((c) => !c.already_passed && !c.already_requested),
    [courses],
  );
  const myRequests = myRequestsQuery.data ?? [];

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const nameOf = (c: CourseOption) => (i18n.language.startsWith('en') ? c.name_en : c.name_ar);

  return (
    <div>
      <PageHeader
        title={t('تسجيل مقررات')}
        description={t('اطلب تسجيل المقررات المطلوبة، وتُراجَع طلباتك من المسؤول أو مرشدك الأكاديمي قبل التسجيل. لا يتم تسجيل أي مقرر تلقائيًا.')}
      />

      {msg && <Alert tone={msg.tone} className="mb-4">{msg.text}</Alert>}

      <div className="mb-4 max-w-xs">
        <TermSelect value={term} onChange={(v) => { setTerm(v); setSelected(new Set()); }} />
      </div>

      <Card className="mb-4">
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle>{t('المقررات المتاحة')} · {formatTerm(term)}</CardTitle>
            <CardDescription>{t('اختر المقررات التي تريد طلب تسجيلها.')}</CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={submit.isPending || pickable.length === 0}
              onClick={() => submit.mutate({ term, all: true })}
            >
              {t('طلب تسجيل كل المواد')}
            </Button>
            <Button
              size="sm"
              disabled={submit.isPending || selected.size === 0}
              onClick={() => submit.mutate({ term, courseIds: [...selected] })}
            >
              {t('إرسال طلب التسجيل')} ({selected.size})
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {coursesQuery.isLoading ? (
            <LoadingBlock />
          ) : coursesQuery.isError ? (
            <ErrorState message={t('تعذّر تحميل المقررات')} onRetry={() => void coursesQuery.refetch()} />
          ) : pickable.length === 0 ? (
            <EmptyState title={t('لا توجد مقررات متاحة للطلب')} />
          ) : (
            <ul className="space-y-2">
              {pickable.map((c) => (
                <li key={c.id} className="flex items-center gap-3 rounded-lg border border-ink-100 p-3">
                  <input
                    type="checkbox"
                    className="h-4 w-4"
                    checked={selected.has(c.id)}
                    onChange={() => toggle(c.id)}
                    aria-label={nameOf(c)}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink-900">{c.code} · {nameOf(c)}</p>
                    <p className="text-xs text-ink-500">{c.credits} {t('ساعات')} · {t('المستوى')} {c.level_hint}{c.has_offering ? ` · ${t('متاح هذا الفصل')}` : ''}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>{t('طلباتي')}</CardTitle></CardHeader>
        <CardContent>
          {myRequestsQuery.isLoading ? (
            <LoadingBlock />
          ) : myRequests.length === 0 ? (
            <EmptyState title={t('لا توجد طلبات')} />
          ) : (
            <ul className="space-y-2">
              {myRequests.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-2 rounded-lg border border-ink-100 p-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-ink-900">{r.course_code}</p>
                    <p className="text-xs text-ink-500">{formatTerm(r.term)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={r.status === 'approved' ? 'success' : r.status === 'rejected' ? 'danger' : r.status === 'cancelled' ? 'neutral' : 'warning'}>
                      {t(REGISTRATION_STATUS_LABELS[r.status])}
                    </Badge>
                    {r.status === 'pending' && (
                      <Button size="sm" variant="ghost" disabled={cancel.isPending} onClick={() => cancel.mutate(r.id)}>{t('إلغاء')}</Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
