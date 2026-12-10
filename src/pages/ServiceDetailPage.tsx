import { Link, useParams } from 'react-router';
import { MasterCard, ServiceMeta } from '@/features/services/components';
import { useGetServiceMastersQuery, useGetServiceQuery } from '@/features/services/servicesApi';
import { getHttpStatus } from '@/shared/api/errors';
import { AsyncContent, Badge, buttonClasses, Card, EmptyState, Skeleton, SkeletonCards } from '@/shared/ui';

function BackLink() {
  return (
    <Link to="/services" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-brand-700 dark:text-slate-400">
      <span aria-hidden="true">←</span> Bütün xidmətlər
    </Link>
  );
}

export function ServiceNotFound() {
  return (
    <EmptyState
      title="Xidmət tapılmadı"
      description="Bu xidmət silinib və ya link səhvdir."
      action={
        <Link to="/services" className={buttonClasses({ variant: 'secondary', size: 'sm' })}>
          Xidmətlərə qayıt
        </Link>
      }
    />
  );
}

export default function ServiceDetailPage() {
  const { serviceId = '' } = useParams();
  const serviceQuery = useGetServiceQuery(serviceId);
  const mastersQuery = useGetServiceMastersQuery(serviceId);

  if (getHttpStatus(serviceQuery.error) === 404) return <ServiceNotFound />;

  return (
    <>
      <BackLink />
      <AsyncContent
        query={serviceQuery}
        loading={
          <Card className="space-y-3" aria-hidden="true">
            <Skeleton className="h-5 w-24 rounded-full" />
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-4 w-full" />
          </Card>
        }
      >
        {(service) => (
          <Card className="mb-8 space-y-3 p-6">
            <Badge tone="brand">{service.categoryName}</Badge>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{service.name}</h1>
            <p className="text-slate-600 dark:text-slate-400">{service.description}</p>
            <ServiceMeta service={service} />
          </Card>
        )}
      </AsyncContent>

      <h2 className="mb-4 text-lg font-semibold">Mütəxəssislər</h2>
      <AsyncContent
        query={mastersQuery}
        loading={<SkeletonCards count={2} className="space-y-3" />}
        isEmpty={(masters) => masters.length === 0}
        empty={<EmptyState title="Mütəxəssis yoxdur" description="Bu xidmət üçün hazırda mütəxəssis təyin edilməyib." />}
      >
        {(masters) => (
          <div className="space-y-3">
            {masters.map((master) => (
              <MasterCard key={master.id} master={master} serviceId={serviceId} />
            ))}
          </div>
        )}
      </AsyncContent>
    </>
  );
}
