import { useSearchParams } from 'react-router';
import { CategoryFilter, ServiceCard, ServiceGridSkeleton } from '@/features/services/components';
import { useGetCategoriesQuery, useGetServicesQuery } from '@/features/services/servicesApi';
import { Button, EmptyState, PageHeader, AsyncContent, Skeleton } from '@/shared/ui';

export default function ServicesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryId = searchParams.get('category') ?? undefined;
  const categoriesQuery = useGetCategoriesQuery();
  const servicesQuery = useGetServicesQuery({ categoryId });

  const selectCategory = (id: string | undefined) => {
    setSearchParams(id ? { category: id } : {}, { replace: true });
  };

  return (
    <>
      <PageHeader title="Xidmətlər" description="Xidməti seçin, mütəxəssisi və uyğun vaxtı tapın — növbə bir dəqiqəyə hazırdır." />

      <div className="mb-6">
        {categoriesQuery.isLoading ? (
          <div className="flex gap-2" aria-hidden="true">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-9 w-28 rounded-full" />
            ))}
          </div>
        ) : (
          <CategoryFilter categories={categoriesQuery.data ?? []} selectedId={categoryId} onSelect={selectCategory} />
        )}
      </div>

      <AsyncContent
        query={servicesQuery}
        loading={<ServiceGridSkeleton />}
        isEmpty={(services) => services.length === 0}
        empty={
          <EmptyState
            title="Bu kateqoriyada xidmət yoxdur"
            description="Başqa kateqoriya seçin və ya bütün xidmətlərə baxın."
            action={
              <Button variant="secondary" size="sm" onClick={() => selectCategory(undefined)}>
                Bütün xidmətlər
              </Button>
            }
          />
        }
      >
        {(services) => (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <ServiceCard key={service.id} service={service} />
            ))}
          </div>
        )}
      </AsyncContent>
    </>
  );
}
