import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ClipboardList, GraduationCap, Inbox, TriangleAlert, Upload, Users } from 'lucide-react';
import { api, errorMessage } from '../../lib/api';
import type { AnalyticsOverview, BottleneckRow } from '../../lib/types';
import { formatInt, formatNumber } from '../../lib/format';
import { ErrorState, LoadingBlock } from '../../components/ui/Feedback';
import { Badge } from '../../components/ui/Badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { PageHeader, StatCard } from '../../components/ui/Page';
import { Table, TableEmpty, TableWrap, TBody, Td, Th, THead, Tr } from '../../components/ui/Table';

function count(value: string | number | null | undefined): number {
  return Number(value ?? 0);
}

export function AdminOverviewPage() {
  const { t } = useTranslation();
  const overview = useQuery({
    queryKey: ['admin', 'analytics', 'overview'],
    queryFn: () => api<{ data: AnalyticsOverview }>('/admin/analytics/overview'),
  });
  const bottlenecks = useQuery({
    queryKey: ['admin', 'analytics', 'bottlenecks'],
    queryFn: () => api<{ data: BottleneckRow[] }>('/admin/analytics/bottlenecks?limit=8'),
  });

  if (overview.isLoading) return <LoadingBlock label={t('جارٍ تحميل لوحة المسؤول…')} />;
  if (overview.isError || !overview.data) {
    return <ErrorState message={errorMessage(overview.error)} onRetry={() => void overview.refetch()} />;
  }

  const data = overview.data.data;
  const plans = data.plans;
  const escalations = data.escalations;
  const anomalies = data.anomalies;

  return (
    <div>
      <PageHeader
        eyebrow={t('لوحة المسؤول')}
        title={t('نظرة عامة على المنصة')}
        description={t(
          'مؤشرات التشغيل، الخطط، الحالات المحوّلة، وتعارضات البيانات. كل تغيير إداري يُسجّل في سجل التدقيق.',
        )}
      />

      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t('الطلاب')}
          value={formatInt(data.students.count)}
          hint={t('متوسط CGPA {{cgpa}}', { cgpa: formatNumber(data.students.averageCgpa, 2) })}
          icon={<GraduationCap className="h-5 w-5" />}
          tone="brand"
        />
        <StatCard
          label={t('المرشدون')}
          value={formatInt(data.advisors)}
          hint={t('{{n}} مقرر نشط', { n: formatInt(data.courses) })}
          icon={<Users className="h-5 w-5" />}
          tone="info"
        />
        <StatCard
          label={t('الخطط الدراسية')}
          value={formatInt(plans.total)}
          hint={t('{{draft}} مسودة · {{submitted}} مقدّمة', {
            draft: formatInt(plans.draft),
            submitted: formatInt(plans.submitted),
          })}
          icon={<ClipboardList className="h-5 w-5" />}
          tone="gold"
        />
        <StatCard
          label={t('حالات مفتوحة')}
          value={formatInt(escalations.open)}
          hint={t('{{critical}} حرجة من {{total}}', {
            critical: formatInt(escalations.critical),
            total: formatInt(escalations.total),
          })}
          icon={<Inbox className="h-5 w-5" />}
          tone={count(escalations.critical) > 0 ? 'danger' : 'neutral'}
        />
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <QuickCard
          to="/admin/anomalies?status=open"
          title={t('تعارضات مفتوحة')}
          value={formatInt(anomalies.open)}
          hint={t('{{n}} مانعة — توقف القرارات', { n: formatInt(anomalies.blocking) })}
          icon={<TriangleAlert className="h-5 w-5" />}
          tone={count(anomalies.blocking) > 0 ? 'danger' : 'warning'}
        />
        <QuickCard
          to="/admin/escalations?status=open"
          title={t('حالات بانتظار العمل')}
          value={formatInt(escalations.open)}
          hint={t('مفتوحة أو قيد المراجعة')}
          icon={<Inbox className="h-5 w-5" />}
          tone="warning"
        />
        <QuickCard
          to="/admin/imports"
          title={t('عمليات الاستيراد')}
          value={formatInt(data.imports.total)}
          hint={t('{{n}} فاشلة', { n: formatInt(data.imports.failed) })}
          icon={<Upload className="h-5 w-5" />}
          tone="info"
        />
        <QuickCard
          to="/admin/users"
          title={t('المستخدمون النشطون')}
          value={formatInt(data.users.active)}
          hint={t('من {{n}} حساب', { n: formatInt(data.users.total) })}
          icon={<Users className="h-5 w-5" />}
          tone="brand"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle
              action={
                <Link to="/admin/analytics" className="text-xs font-semibold text-brand-700 hover:underline">
                  {t('التحليلات الكاملة')}
                </Link>
              }
            >
              {t('المقررات الحرجة (اختناقات)')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {bottlenecks.isLoading ? (
              <LoadingBlock />
            ) : bottlenecks.isError ? (
              <ErrorState message={errorMessage(bottlenecks.error)} onRetry={() => void bottlenecks.refetch()} />
            ) : (
              <TableWrap>
                <Table>
                  <THead>
                    <Tr>
                      <Th>{t('المقرر')}</Th>
                      <Th>{t('الرسوب')}</Th>
                      <Th>{t('نسبة الرسوب')}</Th>
                      <Th>{t('يفتح لاحقًا')}</Th>
                    </Tr>
                  </THead>
                  <TBody>
                    {(bottlenecks.data?.data.length ?? 0) === 0 ? (
                      <TableEmpty colSpan={4} message={t('لا توجد بيانات كافية.')} />
                    ) : (
                      bottlenecks.data?.data.map((row) => (
                        <Tr key={row.code}>
                          <Td>
                            <p className="font-mono text-xs font-semibold text-brand-700">{row.code}</p>
                            <p className="text-sm font-semibold text-ink-900">{row.name_ar}</p>
                          </Td>
                          <Td>
                            {formatInt(row.failure_count)} / {formatInt(row.attempts)}
                          </Td>
                          <Td>
                            <Badge tone={row.failure_rate_pct >= 30 ? 'danger' : row.failure_rate_pct >= 15 ? 'warning' : 'neutral'}>
                              {t('{{pct}}٪', { pct: formatNumber(row.failure_rate_pct, 1) })}
                            </Badge>
                          </Td>
                          <Td>{t('{{n}} مقرر', { n: formatInt(row.downstream_unlocks) })}</Td>
                        </Tr>
                      ))
                    )}
                  </TBody>
                </Table>
              </TableWrap>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('ملخص سريع')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between border-b border-ink-100 py-3">
              <span className="text-ink-600">{t('خطط معتمدة')}</span>
              <span className="font-semibold text-emerald-700">{formatInt(plans.approved)}</span>
            </div>
            <div className="flex items-center justify-between border-b border-ink-100 py-3">
              <span className="text-ink-600">{t('خطط بانتظار المراجعة')}</span>
              <span className="font-semibold text-warning">{formatInt(plans.submitted)}</span>
            </div>
            <div className="flex items-center justify-between border-b border-ink-100 py-3">
              <span className="text-ink-600">{t('كل التعارضات')}</span>
              <span className="font-semibold">{formatInt(anomalies.total)}</span>
            </div>
            <div className="flex items-center justify-between border-b border-ink-100 py-3">
              <span className="text-ink-600">{t('المقررات')}</span>
              <span className="font-semibold">{formatInt(data.courses)}</span>
            </div>
            <Link
              to="/admin/courses"
              className="mt-3 inline-flex items-center text-sm font-medium text-brand-700 underline-offset-4 hover:underline"
            >
              {t('إدارة المقررات')}
            </Link>
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-6 text-amber-950">
        <p className="flex items-center gap-2 font-semibold">
          {t('قاعدة التشغيل')}
        </p>
        {t(
          'أي تعارض مانع (blocking) يوقف القرار ويحوّله للمراجعة. حل التعارض يعيد تقييم كل القرارات المتأثرة تلقائيًا ويُسجّل في سجل التدقيق.',
        )}
      </div>
    </div>
  );
}

function QuickCard({
  to,
  title,
  value,
  hint,
  icon,
  tone,
}: {
  to: string;
  title: string;
  value: string;
  hint: string;
  icon: React.ReactNode;
  tone: 'danger' | 'warning' | 'info' | 'brand';
}) {
  void icon;
  const tones = { danger: 'text-danger', warning: 'text-amber-800', info: 'text-ink-950', brand: 'text-ink-950' };
  return (
    <Link
      to={to}
      className="block rounded-xl border border-ink-100 bg-surface p-4 transition-colors hover:border-ink-300"
    >
      <div>
        <p className="text-xs font-semibold text-ink-500">{title}</p>
        <p className={`mt-1 font-display text-xl font-semibold ${tones[tone]}`}>{value}</p>
        <p className="mt-0.5 text-[11px] leading-4 text-ink-500">{hint}</p>
      </div>
    </Link>
  );
}
