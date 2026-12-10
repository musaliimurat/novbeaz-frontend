import { isRouteErrorResponse, useRouteError } from 'react-router';
import { Button } from '@/shared/ui';
import NotFoundPage from './NotFoundPage';

/** Error boundary for the whole route tree (render errors, failed lazy chunks). */
export default function RouteErrorPage() {
  const error = useRouteError();

  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />;
  if (import.meta.env.DEV) console.error(error);

  return (
    <div role="alert" className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-2xl font-bold">Nəsə səhv getdi</h1>
      <p className="text-slate-600 dark:text-slate-400">Səhifəni yeniləyin. Problem təkrarlanarsa, bir az sonra yenidən cəhd edin.</p>
      <Button onClick={() => window.location.reload()}>Səhifəni yenilə</Button>
    </div>
  );
}
