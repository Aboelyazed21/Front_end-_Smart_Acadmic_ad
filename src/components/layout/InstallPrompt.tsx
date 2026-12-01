import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const DISMISS_KEY = 'aidm-install-dismissed';
const SHOW_DELAY_MS = 30_000;

export function InstallPrompt() {
  const { t } = useTranslation();
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const dismissed = localStorage.getItem(DISMISS_KEY) === '1';
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone;
    if (standalone) return;
    // Only advertise install where it can actually work: iOS (manual steps) or a browser that fired beforeinstallprompt.
    // Wait before asking, so the banner never covers the page on first paint, and ask once per browser session.
    const snoozed = sessionStorage.getItem(DISMISS_KEY) === '1';
    let timer: number | undefined;
    const showLater = () => {
      if (snoozed) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setShow(true), SHOW_DELAY_MS);
    };
    if (!dismissed && /iphone|ipad|ipod/i.test(navigator.userAgent)) showLater();

    const onBefore = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      if (localStorage.getItem(DISMISS_KEY) !== '1') showLater();
    };
    window.addEventListener('beforeinstallprompt', onBefore);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('beforeinstallprompt', onBefore);
    };
  }, []);

  if (!show) return null;

  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);

  const install = async () => {
    if (deferred) {
      await deferred.prompt();
      await deferred.userChoice.catch(() => null);
      setDeferred(null);
      setShow(false);
      localStorage.setItem(DISMISS_KEY, '1');
      return;
    }
  };

  const dismiss = () => {
    setShow(false);
    sessionStorage.setItem(DISMISS_KEY, '1');
    localStorage.setItem(DISMISS_KEY, '1');
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-[60] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:inset-x-auto sm:bottom-4 sm:end-4 sm:max-w-sm" dir="auto">
      <div className="flex items-start gap-3 rounded-2xl border border-ink-200 bg-surface p-4 shadow-float" role="dialog" aria-label={t('ثبّت التطبيق على جهازك')}>
        <img src="/icons/icon-192.png" alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink-900">{t('ثبّت التطبيق على جهازك')}</p>
          <p className="mt-1 text-xs leading-5 text-ink-500">
            {isIos && !deferred
              ? t('من Safari اضغط مشاركة ثم "إضافة إلى الشاشة الرئيسية".')
              : t('افتحه مثل أي تطبيق مباشرة من شاشتك الرئيسية، بدون متصفح.')}
          </p>
          <div className="mt-3 flex gap-2">
            {deferred ? (
              <button type="button" onClick={install} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary hover:bg-brand-700">
                {t('تثبيت')}
              </button>
            ) : null}
            <button type="button" onClick={dismiss} className="rounded-lg border border-ink-200 px-3 py-1.5 text-xs font-semibold text-ink-700 hover:bg-ink-50">
              {t('ليس الآن')}
            </button>
          </div>
        </div>
        <button type="button" onClick={dismiss} className="rounded p-1 text-ink-400 hover:text-ink-700" aria-label={t('إغلاق')}>
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
