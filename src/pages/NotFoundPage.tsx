import { Link } from 'react-router-dom';

import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthProvider';
import { HOME_BY_ROLE } from '../lib/constants';
import { Button } from '../components/ui/Button';

export function NotFoundPage() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const home = user ? HOME_BY_ROLE[user.role] : '/login';

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
      <div className="w-full max-w-md rounded-xl border border-ink-100 bg-surface p-8 text-center shadow-card">
        <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-brand-700">404</p>
        <h1 className="mt-1 font-display text-2xl font-semibold text-ink-950">{t('الصفحة غير موجودة')}</h1>
        <p className="mt-2 text-sm leading-7 text-ink-500">
          {t('الرابط الذي فتحته غير صحيح أو تم نقل الصفحة. استخدم القائمة للوصول إلى وجهتك.')}
        </p>
        <Link to={home} className="mt-5 inline-block">
          <Button>{t('العودة إلى الصفحة الرئيسية')}</Button>
        </Link>
      </div>
    </div>
  );
}
