import type { ComponentType } from 'react';
import { createBrowserRouter, Navigate } from 'react-router';
import { GuestOnly, RequireAuth } from '@/features/auth/components/guards';
import RouteErrorPage from '@/pages/RouteErrorPage';
import { FullPageSpinner } from '@/shared/ui';
import { AppLayout } from './AppLayout';

/** Code splitting: every page is its own chunk, loaded on first navigation. */
const page = (load: () => Promise<{ default: ComponentType }>) => async () => ({ Component: (await load()).default });

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    errorElement: <RouteErrorPage />,
    hydrateFallbackElement: <FullPageSpinner />,
    children: [
      { index: true, element: <Navigate to="/services" replace /> },
      { path: 'services', lazy: page(() => import('@/pages/ServicesPage')) },
      { path: 'services/:serviceId', lazy: page(() => import('@/pages/ServiceDetailPage')) },
      {
        element: <GuestOnly />,
        children: [
          { path: 'login', lazy: page(() => import('@/pages/LoginPage')) },
          { path: 'register', lazy: page(() => import('@/pages/RegisterPage')) },
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          { path: 'services/:serviceId/book', lazy: page(() => import('@/pages/BookingPage')) },
          { path: 'my-appointments', lazy: page(() => import('@/pages/MyAppointmentsPage')) },
        ],
      },
      {
        element: <RequireAuth roles={['Admin']} />,
        children: [{ path: 'admin', lazy: page(() => import('@/pages/AdminPage')) }],
      },
      { path: '*', lazy: page(() => import('@/pages/NotFoundPage')) },
    ],
  },
]);
