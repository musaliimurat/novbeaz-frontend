import { Link } from 'react-router';
import { buttonClasses } from '@/shared/ui';

export default function NotFoundPage() {
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <p className="text-6xl font-extrabold text-brand-600">404</p>
      <h1 className="text-2xl font-bold">Səhifə tapılmadı</h1>
      <p className="max-w-md text-slate-600 dark:text-slate-400">Axtardığınız səhifə mövcud deyil və ya köçürülüb.</p>
      <Link to="/services" className={buttonClasses()}>
        Ana səhifəyə qayıt
      </Link>
    </div>
  );
}
