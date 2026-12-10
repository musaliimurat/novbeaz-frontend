import { Link, NavLink, Outlet, useNavigate, useNavigation } from 'react-router';
import { useLogoutMutation } from '@/features/auth/authApi';
import { useRestoreSession } from '@/features/auth/useRestoreSession';
import { env } from '@/shared/config/env';
import { cn } from '@/shared/lib/format';
import { selectCurrentUser, selectSessionStatus } from '@/shared/session/sessionSlice';
import { Badge, Button, buttonClasses, Skeleton, Toaster } from '@/shared/ui';
import { useAppSelector } from './hooks';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'shrink-0 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
    isActive
      ? 'bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-100'
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800',
  );

function Header() {
  const user = useAppSelector(selectCurrentUser);
  const status = useAppSelector(selectSessionStatus);
  const [logout, { isLoading }] = useLogoutMutation();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/services');
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <Link to="/services" className="flex items-center gap-2 text-lg font-bold tracking-tight">
          <span aria-hidden="true" className="inline-flex size-8 items-center justify-center rounded-lg bg-brand-600 text-white">
            N
          </span>
          NövbəAz
          {env.useMock && (
            <Badge tone="warning" className="ml-1">
              Demo
            </Badge>
          )}
        </Link>

        <div className="ml-auto flex items-center gap-2 sm:order-last">
          {status === 'restoring' ? (
            <Skeleton className="h-9 w-28" />
          ) : user ? (
            <>
              <span className="hidden text-sm text-slate-600 md:inline dark:text-slate-400">{user.fullName}</span>
              <Button variant="secondary" size="sm" isLoading={isLoading} onClick={() => void handleLogout()}>
                Çıxış
              </Button>
            </>
          ) : (
            <>
              <Link to="/login" className={buttonClasses({ variant: 'ghost', size: 'sm' })}>
                Daxil ol
              </Link>
              <Link to="/register" className={buttonClasses({ size: 'sm' })}>
                Qeydiyyat
              </Link>
            </>
          )}
        </div>

        <nav aria-label="Əsas menyu" className="-mx-4 flex w-[calc(100%+2rem)] gap-1 overflow-x-auto px-4 sm:mx-0 sm:w-auto sm:px-0">
          <NavLink to="/services" className={navLinkClass}>
            Xidmətlər
          </NavLink>
          {user && (
            <NavLink to="/my-appointments" className={navLinkClass}>
              Növbələrim
            </NavLink>
          )}
          {user?.role === 'Admin' && (
            <NavLink to="/admin" className={navLinkClass}>
              İdarə paneli
            </NavLink>
          )}
        </nav>
      </div>
    </header>
  );
}

export function AppLayout() {
  useRestoreSession();
  const navigation = useNavigation();

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:shadow"
      >
        Əsas məzmuna keç
      </a>
      {navigation.state === 'loading' && (
        <div role="progressbar" aria-label="Səhifə yüklənir" className="fixed inset-x-0 top-0 z-50 h-0.5 animate-pulse bg-brand-500" />
      )}
      <Header />
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-10">
        <Outlet />
      </main>
      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        © {new Date().getFullYear()} NövbəAz · Onion Architecture kursu üçün demo layihə
      </footer>
      <Toaster />
    </div>
  );
}
