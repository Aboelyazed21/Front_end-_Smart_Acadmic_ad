import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Pagination } from '../../lib/types';
import { formatInt, formatTerm, termOptions } from '../../lib/format';
import { IconButton } from './Button';
import { Select } from './Input';

function pageWindow(page: number, pages: number): Array<number | null> {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const set = new Set([1, pages, page - 1, page, page + 1]);
  const list = [...set].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const out: Array<number | null> = [];
  list.forEach((n, i) => {
    if (i > 0 && n - list[i - 1]! > 1) out.push(null);
    out.push(n);
  });
  return out;
}

export function PaginationBar({
  pagination,
  onPage,
  className,
}: {
  pagination: Pagination;
  onPage: (page: number) => void;
  className?: string;
}) {
  const { t } = useTranslation();
  if (!pagination || pagination.total === 0) return null;
  return (
    <div className={className}>
      <div className="gold-edge mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-2.5 text-sm text-ink-500">
        <span>
          {t('عرض {{from}}–{{to}} من {{total}}', {
            from: formatInt((pagination.page - 1) * pagination.limit + 1),
            to: formatInt(Math.min(pagination.page * pagination.limit, pagination.total)),
            total: formatInt(pagination.total),
          })}
        </span>
        <div className="flex items-center gap-1">
          <IconButton
            label={t('الصفحة السابقة')}
            disabled={pagination.page <= 1}
            onClick={() => onPage(pagination.page - 1)}
            className="disabled:opacity-40"
          >
            <ChevronLeft className="h-5 w-5 rtl:rotate-180" />
          </IconButton>
          {pageWindow(pagination.page, Math.max(1, pagination.pages)).map((n, i) =>
            n === null ? (
              <span key={`gap-${i}`} className="px-1 text-xs text-ink-400">
                …
              </span>
            ) : (
              <button
                key={n}
                type="button"
                aria-current={n === pagination.page ? 'page' : undefined}
                onClick={() => onPage(n)}
                className={
                  n === pagination.page
                    ? 'min-w-8 rounded-lg bg-gold-300/20 px-2 py-1 text-xs font-semibold text-gold-300'
                    : 'min-w-8 rounded-lg px-2 py-1 text-xs font-semibold text-ink-600 hover:bg-gold-300/10'
                }
              >
                {formatInt(n)}
              </button>
            ),
          )}
          <IconButton
            label={t('الصفحة التالية')}
            disabled={pagination.page >= pagination.pages}
            onClick={() => onPage(pagination.page + 1)}
            className="disabled:opacity-40"
          >
            <ChevronRight className="h-5 w-5 rtl:rotate-180" />
          </IconButton>
        </div>
      </div>
    </div>
  );
}

export function TermSelect({
  value,
  onChange,
  label,
  allowAll = false,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  allowAll?: boolean;
  className?: string;
}) {
  const { t } = useTranslation();
  const fieldLabel = label ?? t('الفصل الدراسي');
  const options = termOptions(8);
  if (value && !options.some((option) => option.value === value)) {
    options.unshift({ value, label: formatTerm(value) });
  }
  return (
    <Select
      label={fieldLabel}
      className={className}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      options={allowAll ? [{ value: '', label: t('كل الفصول') }, ...options] : options}
    />
  );
}
