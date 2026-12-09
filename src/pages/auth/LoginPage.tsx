import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { AlertCircle, Eye, EyeOff, KeyRound, LogIn, Mail } from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider';
import { ApiError } from '../../lib/api';
import { HOME_BY_ROLE } from '../../lib/constants';
import { Alert } from '../../components/ui/Feedback';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { AuthLayout } from './AuthLayout';

type Translate = (key: string, options?: Record<string, unknown>) => string;

/** Wait time in words, in the active language. */
function waitText(seconds: number, t: Translate): string {
  const minutes = Math.max(1, Math.ceil(seconds / 60));
  if (minutes === 1) return t('دقيقة واحدة');
  if (minutes === 2) return t('دقيقتين');
  if (minutes <= 10) return t('{{count}} دقائق', { count: minutes });
  return t('{{count}} دقيقة', { count: minutes });
}

function loginErrorText(error: unknown, t: Translate): string {
  if (error instanceof ApiError) {
    const details = (error.details ?? {}) as { attemptsRemaining?: unknown; retryAfterSeconds?: unknown };
    if (error.status === 423 || error.code === 'ACCOUNT_LOCKED') {
      const seconds = typeof details.retryAfterSeconds === 'number' ? details.retryAfterSeconds : 15 * 60;
      return t('تم إيقاف تسجيل الدخول مؤقتًا بسبب محاولات خاطئة كثيرة. حاول بعد {{wait}}.', {
        wait: waitText(seconds, t),
      });
    }
    if (error.status === 429 || error.code === 'RATE_LIMITED') {
      const seconds = error.retryAfter ?? 60;
      return t('محاولات كثيرة من هذا الجهاز. حاول بعد {{wait}}.', { wait: waitText(seconds, t) });
    }
    if (error.status === 401) {
      const left = details.attemptsRemaining;
      if (typeof left === 'number' && left > 0 && left <= 4) {
        return t('البريد الإلكتروني أو كلمة المرور غير صحيحة. بقي لك {{count}} من المحاولات قبل إيقاف الدخول مؤقتًا.', {
          count: left,
        });
      }
      return t('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
    }
    if (error.status === 400) return t('تحقق من البريد الإلكتروني وكلمة المرور ثم حاول مرة أخرى.');
    if (error.status >= 500) return t('تعذر الاتصال بالخادم. حاول مرة أخرى بعد قليل.');
  }
  return t('تعذر تسجيل الدخول. حاول مرة أخرى.');
}

export function LoginPage() {
  const { login } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [localError, setLocalError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (credentials: { email: string; password: string }) =>
      login(credentials.email, credentials.password),
    onSuccess: (user) => {
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from && from !== '/login' ? from : HOME_BY_ROLE[user.role], { replace: true });
    },
  });

  // Password managers and browser autofill can fill the field without firing a
  // change event, so React state stays empty. Read what is actually in the form.
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mutation.isPending) return;
    const form = event.currentTarget;
    const emailValue = (form.querySelector('input[type="email"]') as HTMLInputElement | null)?.value ?? email;
    const passwordValue = (form.querySelector('#login-password') as HTMLInputElement | null)?.value ?? password;
    if (!emailValue.trim() || !passwordValue) {
      setLocalError(t('أدخل البريد الإلكتروني وكلمة المرور.'));
      return;
    }
    setLocalError(null);
    mutation.mutate({ email: emailValue.trim(), password: passwordValue });
  };

  const shownError = localError ?? (mutation.isError ? loginErrorText(mutation.error, t) : null);

  return (
    <AuthLayout title={t('تسجيل الدخول')} subtitle={t('استخدم البريد الجامعي وكلمة المرور للوصول إلى لوحة الإرشاد الأكاديمي.')}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {shownError && (
          <Alert tone="danger" icon={<AlertCircle className="h-5 w-5" />} className="items-center text-xs">
            {shownError}
          </Alert>
        )}

        <Input
          label={
            <span className="inline-flex items-center gap-2">
              <Mail className="h-4 w-4 text-ink-500" />
              {t('البريد الإلكتروني')}
            </span>
          }
          type="email"
          inputMode="email"
          autoComplete="username"
          dir="ltr"
          placeholder="name@university.edu.eg"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          leading={<Mail className="h-4 w-4" />}
          className="h-11"
          required
        />

        <div className="space-y-1.5">
          <div className="flex items-end justify-between gap-2">
            <label htmlFor="login-password" className="text-sm font-semibold text-ink-800">
              <span className="inline-flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-ink-500" />
                {t('كلمة المرور')}
              </span>
            </label>
            <Link to="/forgot-password" className="shrink-0 text-xs font-semibold text-brand-700 hover:text-brand-900">
              {t('نسيت كلمة المرور؟')}
            </Link>
          </div>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 start-3 flex items-center text-ink-400">
              <KeyRound className="h-4 w-4" />
            </span>
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              dir="ltr"
              placeholder="••••••••••••"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              onInput={(event) => setPassword((event.target as HTMLInputElement).value)}
              required
              className="h-11 w-full rounded-xl border border-ink-200 bg-surface px-3.5 ps-10 text-sm text-ink-900 placeholder:text-ink-400 shadow-sm transition focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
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
          className="h-11 w-full bg-gradient-to-r from-brand-600 to-brand-700 text-white shadow-lg shadow-brand-900/20 hover:from-brand-700 hover:to-brand-800"
          loading={mutation.isPending}
          icon={<LogIn className="h-4 w-4" />}
        >
          {t('دخول إلى المنصة')}
        </Button>
      </form>
    </AuthLayout>
  );
}
