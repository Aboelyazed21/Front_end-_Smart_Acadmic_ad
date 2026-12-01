import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Moon, Sun } from 'lucide-react';
import { BuaLogo } from '../../components/brand/BuaLogo';
import { cn } from '../../lib/format';
import { useTheme } from '../../theme/ThemeProvider';
import buaCampus from '../../assets/bua-campus.jpg';

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const { t } = useTranslation();
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <div className="grid min-h-screen bg-canvas text-ink-900 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex min-h-screen flex-col px-5 sm:px-10 lg:px-16">
        <header className="flex h-20 items-center justify-between gap-4">
          <BuaLogo
            variant={resolvedTheme === 'dark' ? 'white' : 'navy'}
            globeClassName="h-9 w-9"
            wordmarkClassName="h-8 w-auto"
          />
          <div role="group" aria-label={t('مظهر الواجهة')} className="inline-flex items-center rounded-lg border border-ink-200 p-0.5">
            {(
              [
                { key: 'light', icon: Sun, title: t('الوضع الفاتح') },
                { key: 'dark', icon: Moon, title: t('الوضع الداكن') },
              ] as const
            ).map((option) => {
              const active = resolvedTheme === option.key;
              const Icon = option.icon;
              return (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => setTheme(option.key)}
                  aria-pressed={active}
                  aria-label={option.title}
                  title={option.title}
                  className={cn(
                    'inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors',
                    active ? 'bg-primary text-on-primary' : 'text-ink-500 hover:text-ink-900',
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                </button>
              );
            })}
          </div>
        </header>

        <main className="flex flex-1 items-center py-10">
          <div className="mx-auto w-full max-w-[26rem]">
            <h1 className="font-display text-[1.75rem] font-semibold leading-tight tracking-tight text-ink-950">{title}</h1>
            <p className="mt-2 text-sm leading-6 text-ink-500">{subtitle}</p>
            <div className="mt-8">{children}</div>
            {footer && <div className="mt-6 border-t border-ink-100 pt-5 text-sm text-ink-500">{footer}</div>}
          </div>
        </main>

        <footer className="pb-6 text-xs text-ink-400">
          {t('الوصول محمي · الجلسات تُجدَّد تلقائيًا')}
        </footer>
      </div>

      <aside className="relative hidden min-h-screen flex-col bg-brand-900 lg:flex">
        <img
          src={buaCampus}
          alt={t('حرم جامعة بدر بأسيوط')}
          className="min-h-0 w-full flex-1 object-cover object-center"
        />
        <div className="bg-brand-900 px-12 py-10 text-white">
          <p className="text-xs font-medium uppercase tracking-wider text-gold-300">
            {t('كلية تكنولوجيا المعلومات وعلوم البيانات')}
          </p>
          <h2 className="mt-3 max-w-md text-balance font-display text-[1.75rem] font-semibold leading-snug">
            {t('قرارات أكاديمية واضحة،')} {t('لكل طالب وفي كل فصل.')}
          </h2>
          <p className="mt-3 max-w-md text-sm leading-7 text-white/70">
            {t(
              'المرشد الأكاديمي الذكي يقرأ لائحة الكلية، ويتحقق من كل متطلب، ويشرح كل قرار بالمادة والصفحة — دون أن يسجّل أي مقرر نيابة عن الطالب.',
            )}
          </p>
        </div>
      </aside>
    </div>
  );
}
