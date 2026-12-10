import { Link, Navigate, Outlet, useLocation } from 'react-router';
import { useAppSelector } from '@/app/hooks';
import { selectCurrentUser, selectSessionStatus } from '@/shared/session/sessionSlice';
import type { Role } from '@/shared/types/api';
import { buttonClasses, EmptyState, FullPageSpinner } from '@/shared/ui';

import { getSafeRedirect } from '../lib/redirect';

export function ForbiddenState() {
  return (
    <EmptyState
      title="Giriş qadağandır"
      description="Bu səhifəni görmək üçün icazəniz yoxdur."
      action={
        <Link to="/services" className={buttonClasses({ variant: 'secondary', size: 'sm' })}>
          Xidmətlərə qayıt
        </Link>
      }
    />
  );
}

/** Route guard: requires a session and, optionally, one of the given roles. */
export function RequireAuth({ roles }: { roles?: Role[] }) {
  const status = useAppSelector(selectSessionStatus);
  const user = useAppSelector(selectCurrentUser);
  const location = useLocation();

  if (status === 'restoring') return <FullPageSpinner />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (roles && !roles.includes(user.role)) return <ForbiddenState />;
  return <Outlet />;
}

/** Login and register are only for guests; a signed-in user goes back to where they came from. */
export function GuestOnly() {
  const status = useAppSelector(selectSessionStatus);
  const user = useAppSelector(selectCurrentUser);
  const location = useLocation();

  if (status === 'restoring') return <FullPageSpinner />;
  if (user) return <Navigate to={getSafeRedirect(location.state)} replace />;
  return <Outlet />;
}
