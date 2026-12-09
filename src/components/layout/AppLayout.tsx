import { useMemo, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Activity,
  BadgeCheck,
  Bell,
  BellRing,
  BotMessageSquare,
  Building2,
  CalendarClock,
  Calculator,
  ChartColumn,
  ChevronDown,
  ClipboardCheck,
  ClipboardList,
  Contact,
  FileUp,
  FileWarning,
  GitCompareArrows,
  GraduationCap,
  Inbox,
  Library,
  LogOut,
  Megaphone,
  Menu,
  Moon,
  PanelsTopLeft,
  Scale,
  ScrollText,
  Settings,
  Siren,
  Sun,
  UserCog,
  UsersRound,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../auth/AuthProvider';
import { useTheme } from '../../theme/ThemeProvider';
import { useLanguage } from '../../i18n/LanguageProvider';
import { api, qs } from '../../lib/api';
import { NAV_GROUPS, ROLE_LABELS } from '../../lib/constants';
import { cn, initials } from '../../lib/format';
import type { NotificationRow, Paginated } from '../../lib/types';
import { IconButton } from '../ui/Button';
import { BuaLogo } from '../brand/BuaLogo';
import { FloatingAssistant } from '../assistant/FloatingAssistant';

const ICONS: Record<string, LucideIcon> = {
  PanelsTopLeft,
  BadgeCheck,
  ClipboardList,
  Activity,
  Siren,
  GraduationCap,
  Calculator,
  GitCompareArrows,
  Library,
  Contact,
  BotMessageSquare,
  BellRing,
  UsersRound,
  ClipboardCheck,
  CalendarClock,
  Inbox,
  UserCog,
  Building2,
  Scale,
  ScrollText,
  ChartColumn,
  FileUp,
  FileWarning,
  Megaphone,
};

function Logo() {
  const { resolvedTheme } = useTheme();
  return (
    <BuaLogo
      variant={resolvedTheme === 'dark' ? 'white' : 'navy'}
      globeClassName="h-8 w-8"
      wordmarkClassName="h-[19px] w-auto"
      className="max-w-[190px]"
    />
  );
}

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const { lang, toggleLang } = useLanguage();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = useMemo(() => (user ? NAV_GROUPS[user.role] : []), [user]);

  const { data: notifications } = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: () =>
      api<Paginated<NotificationRow>>(
        `/student/notifications${qs({ unread: 'true', page: 1, limit: 1 })}`,
      ),
    enabled: user?.role === 'student',
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

  const unread = notifications?.pagination.total ?? 0;

  const roleLabel = user ? t(ROLE_LABELS[user.role]) : '';

  // Current section label for the header. Prefer the most specific nav entry so
  // nested routes (e.g. /student/quizzes/123) still read as "الكويزات".
  const pageTitle = useMemo(() => {
    const items = [...navItems].sort((a, b) => b.to.length - a.to.length);
    const active = items.find(
      (item) => location.pathname === item.to || location.pathname.startsWith(`${item.to}/`),
    );
    if (active) return t(active.label);
    return user ? t(ROLE_LABELS[user.role]) : '';
  }, [navItems, location.pathname, t, user]);

  const onLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const closeMobile = () => setMobileOpen(false);

  return (
    <div className="min-h-screen bg-canvas">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[80] focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink-900 focus:shadow-float"
      >
        {t('تخطي إلى المحتوى')}
      </a>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-ink-950/40 lg:hidden"
          onClick={closeMobile}
          aria-hidden
        />
      )}

      <aside
        data-open={mobileOpen}
        className={cn(
          'app-sidebar fixed inset-y-0 start-0 z-40 flex w-64 max-w-[88vw] flex-col border-e border-ink-100 bg-surface',
          mobileOpen ? 'shadow-float' : '',
        )}
      >
        <div className="flex h-16 items-center justify-between gap-2 px-5">
          <Logo />
          <IconButton
            label={t('إغلاق القائمة')}
            className="lg:hidden"
            onClick={closeMobile}
          >
            <X className="h-5 w-5" />
          </IconButton>
        </div>

        <nav className="mt-2 flex-1 space-y-0.5 overflow-y-auto px-3 pb-4" aria-label={t('القائمة الرئيسية')}>
          {navItems.map((item) => {
            const Icon = ICONS[item.icon] ?? PanelsTopLeft;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to.split('/').length === 2}
                onClick={closeMobile}
                className={({ isActive }) =>
                  cn(
                    'relative flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors',
                    isActive
                      ? 'bg-ink-50 font-medium text-ink-950'
                      : 'text-ink-600 hover:bg-ink-50 hover:text-ink-900',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span aria-hidden className="absolute inset-y-1.5 start-0 w-0.5 rounded-full bg-gold-400" />
                    )}
                    <Icon
                      strokeWidth={1.5}
                      className={cn('h-4 w-4 shrink-0', isActive ? 'text-ink-900' : 'text-ink-400')}
                    />
                    <span className="flex-1">{t(item.label)}</span>
                    {item.to === '/student/notifications' && unread > 0 && (
                      <span className="rounded-md bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-on-primary">
                        {unread}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-ink-100">
          <div aria-hidden className="h-2 border-b border-ink-100 bg-ink-50" />
          <div className="p-3">
          <NavLink
            to="/settings"
            onClick={closeMobile}
            className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-ink-600 transition-colors hover:bg-ink-50 hover:text-ink-900"
          >
            <Settings strokeWidth={1.5} className="h-4 w-4 text-ink-400" />
            {t('إعدادات الحساب')}
          </NavLink>
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-ink-600 transition-colors hover:bg-ink-50 hover:text-ink-900"
          >
            <LogOut strokeWidth={1.5} className="h-4 w-4 text-ink-400" />
            {t('تسجيل الخروج')}
          </button>
          <p className="mt-2 px-3 text-[11px] leading-5 text-ink-400">
            {t('نظام استشاري فقط — لا يتم تسجيل أي مقررات تلقائيًا.')}
          </p>
          </div>
        </div>
      </aside>

      <div className="min-w-0 lg:ms-64">
        <header className="sticky top-0 z-20 border-b border-ink-100 bg-canvas">
          <div className="mx-auto flex h-16 w-full max-w-[1800px] items-center gap-2 px-3 sm:gap-3 sm:px-8 lg:px-10">
            <IconButton label={t('فتح القائمة')} className="lg:hidden" onClick={() => setMobileOpen(true)}>
              <Menu className="h-5 w-5" />
            </IconButton>

            <div className="min-w-0">
              <p className="truncate font-display text-base font-semibold text-ink-950">{pageTitle}</p>
            </div>

            <div className="ms-auto flex items-center gap-2">
              <div className="flex items-center gap-1">
                {user?.role === 'student' && (
                  <>
                    <NavLink
                      to="/student/notifications"
                      className="relative inline-flex h-9 w-9 items-center justify-center rounded-md text-ink-600 transition-colors hover:bg-ink-100 hover:text-ink-900"
                      aria-label={
                        unread
                          ? t('الإشعارات ({{count}} غير مقروء)', { count: unread })
                          : t('الإشعارات')
                      }
                    >
                      <Bell className="h-[18px] w-[18px]" />
                      {unread > 0 && (
                        <span className="absolute -end-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger-solid px-1 text-[10px] font-semibold text-white ring-2 ring-canvas">
                          {unread > 9 ? '9+' : unread}
                        </span>
                      )}
                    </NavLink>
                    <span className="mx-1 h-5 w-px bg-ink-200" aria-hidden />
                  </>
                )}

                <div
                  role="group"
                  aria-label={t('تبديل اللغة')}
                  className="segmented relative inline-flex h-9 items-center rounded-lg border border-ink-200 p-[var(--seg-pad)]"
                >
                  <span
                    aria-hidden
                    data-index={lang === 'en' ? 0 : 1}
                    className="segmented-indicator pointer-events-none absolute bottom-1 top-1 rounded-md bg-primary"
                  />
                  {(
                    [
                      { key: 'en', label: 'EN', title: t('English') },
                      { key: 'ar', label: 'ع', title: t('العربية') },
                    ] as const
                  ).map((option) => {
                    const active = lang === option.key;
                    return (
                      <button
                        key={option.key}
                        type="button"
                        onClick={() => !active && toggleLang()}
                        aria-pressed={active}
                        title={option.title}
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

                <span className="mx-1 hidden h-5 w-px bg-ink-200 sm:block" aria-hidden />

                <button
                  type="button"
                  onClick={() => setTheme(resolvedTheme === 'light' ? 'dark' : 'light')}
                  aria-label={t('مظهر الواجهة')}
                  title={t('مظهر الواجهة')}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-md text-ink-600 transition-colors hover:bg-ink-100 sm:hidden"
                >
                  {resolvedTheme === 'light' ? <Sun className="h-[18px] w-[18px]" aria-hidden /> : <Moon className="h-[18px] w-[18px]" aria-hidden />}
                </button>

                <div
                  role="group"
                  aria-label={t('مظهر الواجهة')}
                  className="segmented relative hidden h-9 items-center rounded-lg border border-ink-200 p-[var(--seg-pad)] sm:inline-flex"
                >
                  <span
                    aria-hidden
                    data-index={['light', 'dark'].indexOf(resolvedTheme)}
                    className="segmented-indicator pointer-events-none absolute bottom-1 top-1 rounded-md bg-primary"
                  />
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
                        onClick={() => !active && setTheme(option.key)}
                        aria-pressed={active}
                        aria-label={option.title}
                        title={option.title}
                        className={cn(
                          'segmented-item relative z-10 inline-flex h-7 items-center justify-center rounded-md transition-colors',
                          active ? 'text-on-primary' : 'text-ink-500 hover:text-ink-900',
                        )}
                      >
                        <Icon className="h-4 w-4" strokeWidth={1.9} aria-hidden />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((value) => !value)}
                  className={cn(
                    'flex h-10 items-center gap-2 rounded-lg border bg-surface ps-1 pe-1 text-start transition-colors sm:pe-2.5',
                    menuOpen ? 'border-ink-300' : 'border-ink-200 hover:border-ink-300',
                  )}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-xs font-semibold text-on-primary">
                    {initials(user?.fullName)}
                  </span>
                  <span className="hidden min-w-0 sm:block">
                    <span className="block max-w-[9.5rem] truncate text-xs font-semibold text-ink-900">
                      {user?.fullName}
                    </span>
                    <span className="block text-[10px] font-medium text-ink-500">{roleLabel}</span>
                  </span>
                  <ChevronDown
                    className={cn(
                      'hidden h-4 w-4 shrink-0 text-ink-400 transition sm:block',
                      menuOpen && 'rotate-180',
                    )}
                    aria-hidden
                  />
                </button>
                {menuOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} aria-hidden />
                    <div className="absolute end-0 z-20 mt-2 w-60 overflow-hidden rounded-lg border border-ink-200 bg-surface shadow-float">
                      <div className="flex items-center gap-3 border-b border-ink-100 px-4 py-3">
                        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-xs font-semibold text-on-primary">
                          {initials(user?.fullName)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink-900">{user?.fullName}</p>
                          <p className="truncate text-[11px] text-ink-500">{user?.email}</p>
                        </div>
                      </div>
                      <div className="p-1.5">
                        <NavLink
                          to="/settings"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-ink-700 transition-colors hover:bg-ink-50"
                        >
                          <Settings className="h-4 w-4 text-ink-400" /> {t('إعدادات الحساب')}
                        </NavLink>
                        <button
                          type="button"
                          onClick={onLogout}
                          className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-danger transition-colors hover:bg-red-50"
                        >
                          <LogOut className="h-4 w-4" /> {t('تسجيل الخروج')}
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {user?.mustChangePassword && (
            <div className="border-t border-amber-200 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-900 sm:px-6">
              {t('يجب تغيير كلمة المرور المؤقتة قبل متابعة استخدام النظام.')}{' '}
              <NavLink to="/settings" className="font-semibold underline">
                {t('تغيير كلمة المرور الآن')}
              </NavLink>
            </div>
          )}
        </header>

        <main id="main-content" className="app-main mx-auto w-full min-w-0 max-w-[1800px] px-4 py-6 sm:px-8 lg:px-10 sm:py-8 lg:py-10">{children}</main>

        <footer className="mx-auto mt-6 w-full max-w-[1800px] border-t border-ink-100 px-4 py-6 text-center text-xs leading-5 text-ink-400 sm:px-8 lg:px-10">
          <p className="mx-auto max-w-3xl text-balance">
            {t('كل الخطط والمخرجات استشارية (DRAFT) ولا تُعد تسجيلًا رسميًا. القرار النهائي للجنة الأكاديمية بالكلية.')}
          </p>
          <p className="mx-auto mt-1.5 flex max-w-3xl flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5">
            <span className="whitespace-nowrap" dir="ltr">
              {t('Smart Academic Advisor · Badr University in Assiut')}
            </span>
            <span aria-hidden>·</span>
            <span className="whitespace-nowrap" dir="ltr">
              © {new Date().getFullYear()} Aboelyazed Hatem Aboelyazed
            </span>
            <span aria-hidden>·</span>
            <span className="whitespace-nowrap">{t('جميع الحقوق محفوظة')}</span>
          </p>
        </footer>
      </div>

      <FloatingAssistant />
    </div>
  );
}
