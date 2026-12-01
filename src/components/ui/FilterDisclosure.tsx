import { useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../lib/format';

/** On phones the filter form collapses behind a button so the data shows first; from md up it is always open. */
export function FilterDisclosure({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between rounded-lg border border-ink-200 px-3.5 py-2.5 text-sm font-semibold text-ink-800 md:hidden"
      >
        {t('الفلاتر')}
        <ChevronDown className={cn('h-4 w-4 transition', open && 'rotate-180')} aria-hidden="true" />
      </button>
      <div className={cn(open ? 'mt-3 block' : 'hidden', 'md:mt-0 md:block')}>{children}</div>
    </div>
  );
}
