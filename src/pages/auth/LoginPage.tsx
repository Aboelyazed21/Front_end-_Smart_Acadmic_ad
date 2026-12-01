import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider';
import { errorMessage } from '../../lib/api';
import { HOME_BY_ROLE } from '../../lib/constants';
import { Alert } from '../../components/ui/Feedback';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { AuthLayout } from './AuthLayout';

export function LoginPage() {
  const { login } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [registerHint, setRegisterHint] = useState(false);

  const mutation = useMutation({
    mutationFn: () => login(email.trim(), password),
    onSuccess: (user) => {
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from && from !== '/login' ? from : HOME_BY_ROLE[user.role], { replace: true });
    },
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!mutation.isPending) mutation.mutate();
  };

  return (
    <AuthLayout
      title={t('تسجيل الدخول')}
      subtitle={t('استخدم البريد الجامعي وكلمة المرور للوصول إلى لوحة الإرشاد الأكاديمي.')}
      footer={
        <div className="space-y-2">
          <span>
            {t('لا تملك حسابًا؟')}{' '}
            <button
              type="button"
              onClick={() => setRegisterHint((value) => !value)}
              className="font-semibold text-brand-700 underline-offset-2 hover:underline"
            >
              {t('سجّل هنا')}
            </button>
          </span>
          {registerHint && (
            <Alert tone="info" className="text-start text-xs">
              {t('تُنشأ الحسابات من قِبل إدارة الكلية. تواصل مع الدعم لطلب الوصول.')}
            </Alert>
          )}
        </div>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {mutation.isError && (
          <Alert tone="danger" className="items-center text-xs">
            {errorMessage(mutation.error)}
          </Alert>
        )}

        <Input
          label={t('البريد الإلكتروني')}
          type="email"
          inputMode="email"
          autoComplete="username"
          dir="ltr"
          placeholder="student1@aidm.bua.edu.eg"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />

        <div className="space-y-1.5">
          <div className="flex items-end justify-between gap-2">
            <label htmlFor="login-password" className="text-sm font-medium text-ink-800">
              {t('كلمة المرور')} <span className="text-danger">*</span>
            </label>
            <Link to="/forgot-password" className="shrink-0 text-xs font-semibold text-brand-700 underline-offset-2 hover:underline">
              {t('نسيت كلمة المرور؟')}
            </Link>
          </div>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              dir="ltr"
              placeholder="••••••••••••"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              className="h-10 w-full rounded-lg border border-ink-200 bg-surface px-3.5 pe-10 text-sm text-ink-900 placeholder:text-ink-400 transition focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute end-3 top-1/2 -translate-y-1/2 rounded p-1 text-ink-400 hover:text-ink-700"
              aria-label={showPassword ? t('إخفاء كلمة المرور') : t('إظهار كلمة المرور')}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <Button
          type="submit"
          size="lg"
          className="w-full"
          loading={mutation.isPending}
        >
          {t('دخول إلى المنصة')}
        </Button>
      </form>
    </AuthLayout>
  );
}
