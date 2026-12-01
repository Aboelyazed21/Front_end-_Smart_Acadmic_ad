import { Fragment, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ChevronDown, Download, FileText, HelpCircle, Send, ShieldCheck } from 'lucide-react';
import { api, apiBlob, errorMessage } from '../../lib/api';
import type { StudyPlanDetail } from '../../lib/types';
import { PLAN_STATUS_LABELS } from '../../lib/constants';
import { formatDate, formatInt, formatTerm } from '../../lib/format';
import { Alert, ErrorState, LoadingBlock } from '../../components/ui/Feedback';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { KeyValue, PageHeader } from '../../components/ui/Page';
import { Table, TableEmpty, TableWrap, TBody, Td, Th, THead, Tr } from '../../components/ui/Table';
import { useToast } from '../../components/ui/Toast';
import { RuleCitation } from '../../components/ui/Decision';

interface RuleRef {
  code?: string;
  article?: string;
  page?: string;
}
interface PlanExplanation {
  plan_id: string;
  load?: { why_ar: string; why_en: string; rule?: RuleRef };
  included: Array<{
    course_code: string;
    name_ar?: string;
    name_en?: string;
    credits?: number;
    why_ar: string;
    why_en: string;
    engine_reason_ar?: string;
    engine_reason_en?: string;
    rule?: RuleRef;
  }>;
  excluded: Array<{
    course_code: string;
    name_ar?: string;
    name_en?: string;
    why_ar: string;
    why_en: string;
    conflict?: boolean;
    rule?: RuleRef;
  }>;
}

export function PlanDetailPage() {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language.startsWith('en');
  const pick = (ar?: string, en?: string) => (isEn ? en || ar : ar || en) ?? '';
  const [open, setOpen] = useState<string | null>(null);
  const { id = '' } = useParams();
  const toast = useToast();
  const queryClient = useQueryClient();

  const plan = useQuery({
    queryKey: ['student', 'plan', id],
    queryFn: () => api<{ data: StudyPlanDetail }>(`/student/plans/${id}`),
    enabled: Boolean(id),
  });

  const explanation = useQuery({
    queryKey: ['student', 'plan', id, 'explanation'],
    queryFn: () => api<{ data: PlanExplanation }>(`/student/plans/${id}/explanation`),
    enabled: Boolean(id),
    retry: false,
  });
  const why = explanation.data?.data;
  const whyByCode = new Map((why?.included ?? []).map((entry) => [entry.course_code, entry]));

  const submit = useMutation({
    mutationFn: () => api(`/student/plans/${id}/submit`, { method: 'POST' }),
    onSuccess: async () => {
      toast.success(t('تم تقديم الخطة'), t('ستظهر للمرشد الأكاديمي لمراجعتها.'));
      await queryClient.invalidateQueries({
        queryKey: ['student', 'plan', id],
      });
      await queryClient.invalidateQueries({ queryKey: ['student', 'plans'] });
    },
    onError: (error) => toast.error(t('تعذر تقديم الخطة'), errorMessage(error)),
  });

  const download = async () => {
    try {
      const blob = await apiBlob(`/student/plans/${id}/export`);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `advising-plan-${id.slice(0, 8)}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      toast.success(t('تم تنزيل الخطة'), t('الملف موقّع برمز QR للتحقق.'));
    } catch (error) {
      toast.error(t('تعذر تصدير الخطة'), errorMessage(error));
    }
  };

  if (plan.isLoading) return <LoadingBlock label={t('جارٍ تحميل الخطة…')} />;
  if (plan.isError || !plan.data) {
    return <ErrorState message={errorMessage(plan.error)} onRetry={() => void plan.refetch()} />;
  }

  const { plan: record, items } = plan.data.data;
  const status = PLAN_STATUS_LABELS[record.status];
  const total = items.reduce((sum, item) => sum + item.credits, 0);
  const loadDecision = record.engine_payload?.load_decision as
    | {
        reason_ar: string;
        rule_code: string;
        article: string;
        page: string;
        status: string;
      }
    | undefined;
  const excluded =
    (record.engine_payload?.excluded as Array<{
      course_code?: string;
      reason_ar?: string;
      rule_code?: string;
      status?: string;
    }>) ?? [];

  const renderReasons = (item: (typeof items)[number]) => (
    <>
      <p className="text-xs leading-5 text-ink-600">
        {whyByCode.has(item.course_code)
          ? pick(whyByCode.get(item.course_code)?.engine_reason_ar, whyByCode.get(item.course_code)?.engine_reason_en)
          : item.reason_ar}
      </p>
      {whyByCode.has(item.course_code) && (
        <button
          type="button"
          onClick={() => setOpen(open === item.course_code ? null : item.course_code)}
          aria-expanded={open === item.course_code}
          className="mt-1.5 inline-flex min-h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-brand-700 hover:bg-brand-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-600"
        >
          <HelpCircle className="h-3.5 w-3.5" />
          {t('لماذا؟')}
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform ${open === item.course_code ? 'rotate-180' : ''}`}
          />
        </button>
      )}
      {open === item.course_code && whyByCode.get(item.course_code) && (
        <div className="mt-2 space-y-1.5 rounded-xl bg-brand-50/60 p-3">
          <p className="text-xs font-semibold text-ink-900">{t('لماذا اختير هذا المقرر؟')}</p>
          <p className="text-xs leading-5 text-ink-700">
            {pick(whyByCode.get(item.course_code)?.why_ar, whyByCode.get(item.course_code)?.why_en)}
          </p>
          {whyByCode.get(item.course_code)?.rule?.code && (
            <RuleCitation
              ruleCode={whyByCode.get(item.course_code)?.rule?.code ?? ''}
              article={whyByCode.get(item.course_code)?.rule?.article ?? ''}
              page={whyByCode.get(item.course_code)?.rule?.page ?? ''}
            />
          )}
        </div>
      )}
      {item.anomaly_ids.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-1">
          {item.anomaly_ids.map((anomaly) => (
            <Badge key={anomaly} tone="warning" className="font-mono text-[10px]">
              {anomaly}
            </Badge>
          ))}
        </div>
      )}
    </>
  );

  return (
    <div>
      <Link
        to="/student/plans"
        className="mb-4 inline-flex items-center text-sm font-medium text-brand-700 underline-offset-4 hover:underline"
      >
        {t('كل الخطط')}
      </Link>
      <PageHeader
        eyebrow={t('خطة استشارية')}
        title={formatTerm(record.term)}
        description={t('مسودة خطة مولّدة من محرك القواعد. راجع كل مقرر ومرجعه قبل التقديم للمرشد.')}
        actions={
          <>
            <Button variant="outline" onClick={() => void download()} icon={<Download className="h-4 w-4" />}>
              {t('تصدير PDF')}
            </Button>
            {record.status === 'DRAFT' && (
              <Button onClick={() => submit.mutate()} loading={submit.isPending} icon={<Send className="h-4 w-4" />}>
                {t('تقديم للمرشد')}
              </Button>
            )}
          </>
        }
      />

      <div className="mb-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle
              action={
                <Badge tone={(status?.tone as never) ?? 'neutral'}>{status ? t(status.ar) : record.status}</Badge>
              }
            >
              {t('بيانات الخطة')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-x-8 sm:grid-cols-2">
              <KeyValue label={t('الفصل')} value={formatTerm(record.term)} />
              <KeyValue label={t('إجمالي الساعات')} value={t('{{n}} ساعة', { n: formatInt(total) })} />
              <KeyValue label={t('تاريخ الإنشاء')} value={formatDate(record.created_at, true)} />
              <KeyValue label={t('الخانة')} value={record.planning_slot ?? t('تلقائي')} />
              <KeyValue
                label={t('إصدار المحرك')}
                value={<span className="font-mono text-xs">{record.engine_version}</span>}
              />
              <KeyValue
                label={t('مراجعة المرشد')}
                value={record.reviewed_at ? formatDate(record.reviewed_at, true) : t('لم تُراجع بعد')}
              />
            </dl>
            {record.feedback && (
              <Alert tone="info" className="mt-4" title={t('ملاحظات المرشد')}>
                {record.feedback}
              </Alert>
            )}
            {record.load_flags?.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1">
                {record.load_flags.map((flag) => (
                  <Badge key={flag} tone="warning">
                    {flag}
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('قرار العبء')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {loadDecision || why?.load ? (
              <>
                <p className="text-sm leading-6 text-ink-700">
                  {why?.load ? pick(why.load.why_ar, why.load.why_en) : loadDecision?.reason_ar}
                </p>
                <RuleCitation
                  ruleCode={why?.load?.rule?.code ?? loadDecision?.rule_code}
                  article={why?.load?.rule?.article ?? loadDecision?.article}
                  page={why?.load?.rule?.page ?? loadDecision?.page}
                />
              </>
            ) : (
              <p className="text-sm text-ink-500">{t('لا يوجد قرار عبء محفوظ لهذه الخطة.')}</p>
            )}
            <Alert tone="neutral" icon={<ShieldCheck className="h-4 w-4" />}>
              {t('هذه الخطة لا تُسجل المقررات. التقديم يعني طلب مراجعة أكاديمية فقط.')}
            </Alert>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle
            action={<span className="text-xs text-ink-500">{t('{{n}} مقرر', { n: formatInt(items.length) })}</span>}
          >
            {t('مقررات الخطة')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 sm:hidden">
            {items.length === 0 ? (
              <p className="py-6 text-center text-sm text-ink-500">{t('لم يتضمن المحرك أي مقرر مؤهل لهذه الخطة.')}</p>
            ) : (
              items.map((item) => (
                <div key={item.id} className="rounded-xl border border-ink-100 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold text-brand-700">{item.course_code}</p>
                      <p className="text-sm font-semibold text-ink-900">
                        {isEn ? item.name_en || item.name_ar : item.name_ar}
                      </p>
                      <p className="text-xs text-ink-500">{isEn ? item.name_ar : item.name_en}</p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <Badge tone="success">{item.eligibility_status}</Badge>
                      <span className="text-xs tabular-nums text-ink-500">
                        {t('{{n}} ساعة', { n: formatInt(item.credits) })}
                      </span>
                    </div>
                  </div>
                  <div className="mt-2">
                    <RuleCitation ruleCode={item.rule_code} article={item.article} page={item.page} />
                  </div>
                  <div className="mt-2">{renderReasons(item)}</div>
                </div>
              ))
            )}
          </div>
          <div className="hidden sm:block">
            <TableWrap>
              <Table>
                <THead>
                  <Tr>
                    <Th>#</Th>
                    <Th>{t('المقرر')}</Th>
                    <Th>{t('الساعات')}</Th>
                    <Th>{t('الحالة')}</Th>
                    <Th>{t('المرجع')}</Th>
                    <Th>{t('الأسباب')}</Th>
                  </Tr>
                </THead>
                <TBody>
                  {items.length === 0 ? (
                    <TableEmpty colSpan={6} message={t('لم يتضمن المحرك أي مقرر مؤهل لهذه الخطة.')} />
                  ) : (
                    items.map((item) => (
                      <Fragment key={item.id}>
                        <Tr>
                          <Td className="text-xs text-ink-400">{item.position + 1}</Td>
                          <Td>
                            <p className="font-mono text-xs font-semibold text-brand-700">{item.course_code}</p>
                            <p className="text-sm font-semibold text-ink-900">{item.name_ar}</p>
                            <p className="text-xs text-ink-500">{item.name_en}</p>
                          </Td>
                          <Td className="tabular-nums">{formatInt(item.credits)}</Td>
                          <Td>
                            <Badge tone="success">{item.eligibility_status}</Badge>
                          </Td>
                          <Td>
                            <RuleCitation ruleCode={item.rule_code} article={item.article} page={item.page} />
                          </Td>
                          <Td className="max-w-xs">{renderReasons(item)}</Td>
                        </Tr>
                      </Fragment>
                    ))
                  )}
                </TBody>
              </Table>
            </TableWrap>
          </div>
        </CardContent>
      </Card>

      {(why ? why.excluded.length > 0 : excluded.length > 0) && (
        <Card className="mt-4">
          <CardHeader>
            <CardTitle>{t('مقررات استُبعدت')}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2 sm:grid-cols-2">
              {why
                ? why.excluded.map((item) => (
                    <div key={item.course_code} className="rounded-xl border border-ink-100 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-ink-700">{item.course_code}</span>
                        <Badge tone={item.conflict ? 'warning' : 'danger'}>
                          {item.conflict ? t('تعارض') : t('غير مؤهل')}
                        </Badge>
                      </div>
                      {(item.name_ar || item.name_en) && (
                        <p className="mt-1 text-sm font-semibold text-ink-900">{pick(item.name_ar, item.name_en)}</p>
                      )}
                      <p className="mt-1 text-xs leading-5 text-ink-600">{pick(item.why_ar, item.why_en)}</p>
                      {item.rule?.code && (
                        <div className="mt-2">
                          <RuleCitation
                            ruleCode={item.rule.code}
                            article={item.rule.article ?? ''}
                            page={item.rule.page ?? ''}
                          />
                        </div>
                      )}
                    </div>
                  ))
                : excluded.map((item, index) => (
                    <div key={`${item.course_code ?? index}`} className="rounded-xl border border-ink-100 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-ink-700">{item.course_code}</span>
                        <Badge tone={item.status === 'NOT_ELIGIBLE' ? 'danger' : 'warning'}>{item.status}</Badge>
                      </div>
                      <p className="mt-1 text-xs leading-5 text-ink-600">{item.reason_ar}</p>
                      {item.rule_code && <p className="mt-1 text-[11px] font-mono text-ink-400">{item.rule_code}</p>}
                    </div>
                  ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-ink-100 bg-surface p-4 text-xs text-ink-500">
        <span className="inline-flex items-center gap-2">
          <FileText className="h-4 w-4 text-brand-600" />
          {t('نسخة PDF تحمل رمز QR موقّعًا للتحقق من سلامة المستند.')}
        </span>
        <span className="font-mono">{record.id.slice(0, 8)}</span>
      </div>
    </div>
  );
}
