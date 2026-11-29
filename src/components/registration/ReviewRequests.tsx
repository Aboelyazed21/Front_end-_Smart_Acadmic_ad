import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Check, X } from 'lucide-react';
import { api } from '../../lib/api';
import type { PendingRequest } from '../../lib/registration';
import { formatTerm } from '../../lib/format';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { LoadingBlock, EmptyState, ErrorState, Alert } from '../ui/Feedback';

function RiskChips({ risk }: { risk: PendingRequest['risk'] }) {
  const { t } = useTranslation();
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
      <span className="rounded-md bg-ink-100 px-1.5 py-0.5 font-semibold text-ink-700">
        {t('المعدل')}: {risk.cgpa ?? '—'}
      </span>
      {risk.lowest_grade_points !== null && (
        <span
          className={
            'rounded-md px-1.5 py-0.5 font-semibold ' +
            (risk.lowest_grade_points < 1 ? 'bg-red-50 text-red-700' : 'bg-ink-100 text-ink-700')
          }
        >
          {t('أقل تقدير')}: {risk.lowest_grade_points.toFixed(2)}
          {risk.lowest_grade_letter ? ` (${risk.lowest_grade_letter})` : ''}
          {risk.lowest_course_code ? ` · ${risk.lowest_course_code}` : ''}
        </span>
      )}
      {risk.lowest_sgpa !== null && (
        <span className="rounded-md bg-ink-100 px-1.5 py-0.5 font-semibold text-ink-700">
          {t('أقل فصل')}: {risk.lowest_sgpa}
        </span>
      )}
      {risk.total_warnings > 0 && (
        <span className="rounded-md bg-amber-50 px-1.5 py-0.5 font-semibold text-amber-800">
          {risk.total_warnings} {t('إنذار')}
        </span>
      )}
      {risk.needs_attention && <Badge tone="danger">{t('يحتاج متابعة')}</Badge>}
    </div>
  );
}

/** Admin/advisor review list for pending registration requests. */
export function ReviewRequests({ title }: { title?: string }) {
  const { t, i18n } = useTranslation();
  const qc = useQueryClient();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['registration', 'pending'],
    queryFn: () => api<{ data: PendingRequest[] }>('/registration/review/pending').then((r) => r.data),
  });

  const decide = useMutation({
    mutationFn: ({ id, decision, note }: { id: string; decision: 'approved' | 'rejected'; note?: string }) =>
      api(`/registration/review/${id}/decision`, { method: 'POST', body: JSON.stringify({ decision, note }) }),
    onSuccess: () => {
      setMessage(t('تم تنفيذ القرار'));
      void qc.invalidateQueries({ queryKey: ['registration', 'pending'] });
    },
  });

  const rows = query.data ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title ?? t('طلبات تسجيل المقررات')}</CardTitle>
        <CardDescription>{t('راجع الطلبات المعلّقة واتخذ الموافقة أو الرفض. تظهر أقل تقديرات الطالب لمساعدتك.')}</CardDescription>
      </CardHeader>
      <CardContent>
        {message && <Alert tone="success" className="mb-3">{message}</Alert>}
        {query.isLoading ? (
          <LoadingBlock />
        ) : query.isError ? (
          <ErrorState message={t('تعذّر تحميل الطلبات')} onRetry={() => void query.refetch()} />
        ) : rows.length === 0 ? (
          <EmptyState title={t('لا توجد طلبات معلّقة')} />
        ) : (
          <ul className="space-y-3">
            {rows.map((r) => (
              <li key={r.id} className="rounded-xl border border-ink-100 p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-ink-900">
                      {r.course_code} · {i18n.language.startsWith('en') ? r.course_name_en : r.course_name_ar}
                    </p>
                    <p className="text-xs text-ink-500">
                      {r.student_name} · {r.student_code} · {r.student_program} · {t('الفصل')}: {formatTerm(r.term)}
                    </p>
                    <RiskChips risk={r.risk} />
                  </div>
                  <span className="text-[11px] text-ink-400">{new Date(r.requested_at).toLocaleString()}</span>
                </div>
                <input
                  className="mt-2 w-full rounded-lg border border-ink-200 px-2 py-1 text-xs"
                  placeholder={t('ملاحظة القرار (اختياري)')}
                  value={notes[r.id] ?? ''}
                  onChange={(e) => setNotes((n) => ({ ...n, [r.id]: e.target.value }))}
                />
                <div className="mt-2 flex gap-2">
                  <Button
                    size="sm"
                    disabled={decide.isPending}
                    onClick={() => decide.mutate({ id: r.id, decision: 'approved', note: notes[r.id] })}
                  >
                    <Check className="h-4 w-4" /> {t('موافقة')}
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={decide.isPending}
                    onClick={() => decide.mutate({ id: r.id, decision: 'rejected', note: notes[r.id] })}
                  >
                    <X className="h-4 w-4" /> {t('رفض')}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
