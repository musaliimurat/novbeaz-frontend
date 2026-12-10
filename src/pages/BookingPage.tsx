import { Link, useParams, useSearchParams } from 'react-router';
import { BookingWizard } from '@/features/booking/BookingWizard';
import { useGetServiceMastersQuery, useGetServiceQuery } from '@/features/services/servicesApi';
import { getHttpStatus } from '@/shared/api/errors';
import { AsyncContent, EmptyState, PageHeader, SkeletonCards } from '@/shared/ui';
import { ServiceNotFound } from './ServiceDetailPage';

export default function BookingPage() {
  const { serviceId = '' } = useParams();
  const [searchParams] = useSearchParams();
  const serviceQuery = useGetServiceQuery(serviceId);
  const mastersQuery = useGetServiceMastersQuery(serviceId);
  const loading = <SkeletonCards count={3} className="grid gap-4 sm:grid-cols-2" />;

  if (getHttpStatus(serviceQuery.error) === 404) return <ServiceNotFound />;

  return (
    <AsyncContent query={serviceQuery} loading={loading}>
      {(service) => (
        <>
          <Link
            to={`/services/${service.id}`}
            className="mb-4 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-brand-700 dark:text-slate-400"
          >
            <span aria-hidden="true">←</span> {service.name}
          </Link>
          <PageHeader title="Növbə al" description={`${service.name} üçün mütəxəssis, tarix və saat seçin.`} />
          <AsyncContent
            query={mastersQuery}
            loading={loading}
            isEmpty={(masters) => masters.length === 0}
            empty={<EmptyState title="Mütəxəssis yoxdur" description="Bu xidmət üçün hazırda növbə almaq mümkün deyil." />}
          >
            {(masters) => <BookingWizard service={service} masters={masters} initialMasterId={searchParams.get('masterId')} />}
          </AsyncContent>
        </>
      )}
    </AsyncContent>
  );
}
