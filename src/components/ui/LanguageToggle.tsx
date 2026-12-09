import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../i18n/LanguageProvider';
import { cn } from '../../lib/format';

const OPTIONS = [
  { key: 'en', label: 'EN', title: 'English' },
  { key: 'ar', label: 'ع', title: 'العربية' },
] as const;

/**
 * English / Arabic switch, identical to the one in the dashboard header.
 * Writes the choice through LanguageProvider, which persists it and flips
 * <html lang/dir>, so the page keeps the language across reloads.
 */
export function LanguageToggle({ className }: { className?: string }) {
  const { t } = useTranslation();
  const { lang, setLang } = useLanguage();

  return (
    <div
      role="group"
      aria-label={t('تبديل اللغة')}
      className={cn(
        'segmented relative inline-flex h-9 items-center rounded-lg border border-ink-200 bg-surface/80 p-[var(--seg-pad)]',
        className,
      )}
    >
      <span
        aria-hidden
        data-index={lang === 'en' ? 0 : 1}
        className="segmented-indicator pointer-events-none absolute bottom-1 top-1 rounded-md bg-primary"
      />
      {OPTIONS.map((option) => {
        const active = lang === option.key;
        return (
          <button
            key={option.key}
            type="button"
            onClick={() => !active && setLang(option.key)}
            aria-pressed={active}
            aria-label={t(option.title)}
            title={t(option.title)}
            className={cn(
              'segmented-item relative z-10 inline-flex h-7 items-center justify-center rounded-md text-[11px] font-semibold tracking-wide transition-colors',
              active ? 'text-on-primary' : 'text-ink-500 hover:text-ink-900',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
