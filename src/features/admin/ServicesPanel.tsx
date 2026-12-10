import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useGetCategoriesQuery } from '@/features/services/servicesApi';
import { getErrorMessage } from '@/shared/api/errors';
import { formatDuration } from '@/shared/lib/datetime';
import { formatPrice } from '@/shared/lib/format';
import type { Category, Service } from '@/shared/types/api';
import { AsyncContent, Button, Card, Checkbox, EmptyState, FormAlert, Input, Modal, Select, SkeletonCards, Textarea, useToast } from '@/shared/ui';
import {
  useCreateCategoryMutation,
  useCreateServiceMutation,
  useGetAdminServicesQuery,
  useUpdateCategoryMutation,
  useUpdateServiceMutation,
} from './catalogApi';
import { categorySchema, serviceSchema, type CategoryFormValues, type ServiceFormValues } from './catalogSchemas';
import { ActiveBadge, FormActions, ListRow, type EditorState } from './catalogShared';

function CategoryForm({ category, onDone }: { category: Category | null; onDone: () => void }) {
  const toast = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const [createCategory] = useCreateCategoryMutation();
  const [updateCategory] = useUpdateCategoryMutation();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({ resolver: zodResolver(categorySchema), defaultValues: { name: category?.name ?? '' } });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      if (category) await updateCategory({ id: category.id, ...values }).unwrap();
      else await createCategory(values).unwrap();
      toast.success(category ? 'Kateqoriya yeniləndi.' : 'Kateqoriya əlavə edildi.');
      onDone();
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  });

  return (
    <form noValidate className="space-y-4" onSubmit={(event) => void onSubmit(event)}>
      <FormAlert message={serverError} />
      <Input label="Ad" autoFocus error={errors.name?.message} {...register('name')} />
      <FormActions onCancel={onDone} isSaving={isSubmitting} />
    </form>
  );
}

function ServiceForm({ service, categories, onDone }: { service: Service | null; categories: Category[]; onDone: () => void }) {
  const toast = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const [createService] = useCreateServiceMutation();
  const [updateService] = useUpdateServiceMutation();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceSchema),
    defaultValues: service
      ? {
          name: service.name,
          categoryId: service.categoryId,
          description: service.description,
          durationMinutes: service.durationMinutes,
          price: service.price,
          isActive: service.isActive,
        }
      : { name: '', categoryId: '', description: '', durationMinutes: 60, price: 0, isActive: true },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      if (service) await updateService({ id: service.id, ...values }).unwrap();
      else await createService(values).unwrap();
      toast.success(service ? 'Xidmət yeniləndi.' : 'Xidmət əlavə edildi.');
      onDone();
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  });

  return (
    <form noValidate className="space-y-4" onSubmit={(event) => void onSubmit(event)}>
      <FormAlert message={serverError} />
      <Input label="Ad" autoFocus error={errors.name?.message} {...register('name')} />
      <Select label="Kateqoriya" error={errors.categoryId?.message} {...register('categoryId')}>
        <option value="">Seçin…</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </Select>
      <Textarea label="Təsvir" error={errors.description?.message} {...register('description')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Müddət (dəqiqə)"
          type="number"
          inputMode="numeric"
          min={15}
          max={480}
          step={15}
          error={errors.durationMinutes?.message}
          {...register('durationMinutes', { valueAsNumber: true })}
        />
        <Input
          label="Qiymət (₼)"
          type="number"
          inputMode="decimal"
          min={0}
          step={0.01}
          error={errors.price?.message}
          {...register('price', { valueAsNumber: true })}
        />
      </div>
      <Checkbox label="Aktiv (müştərilər görür və növbə ala bilir)" {...register('isActive')} />
      <FormActions onCancel={onDone} isSaving={isSubmitting} />
    </form>
  );
}

export function ServicesPanel() {
  const categoriesQuery = useGetCategoriesQuery();
  const servicesQuery = useGetAdminServicesQuery();
  const [categoryEditor, setCategoryEditor] = useState<EditorState<Category>>();
  const [serviceEditor, setServiceEditor] = useState<EditorState<Service>>();
  const categories = categoriesQuery.data ?? [];

  return (
    <div className="space-y-6">
      <Card className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold">Kateqoriyalar</h2>
          <Button size="sm" onClick={() => setCategoryEditor({ entity: null })}>
            Yeni kateqoriya
          </Button>
        </div>
        <AsyncContent
          query={categoriesQuery}
          loading={<SkeletonCards count={1} />}
          isEmpty={(items) => items.length === 0}
          empty={<p className="text-sm text-slate-500">Hələ kateqoriya yoxdur.</p>}
        >
          {(items) => (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((c) => (
                <ListRow key={c.id} title={c.name} onEdit={() => setCategoryEditor({ entity: c })} editLabel={`${c.name} kateqoriyasını redaktə et`} />
              ))}
            </ul>
          )}
        </AsyncContent>
      </Card>

      <Card className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold">Xidmətlər</h2>
          <Button size="sm" disabled={categories.length === 0} onClick={() => setServiceEditor({ entity: null })}>
            Yeni xidmət
          </Button>
        </div>
        <AsyncContent
          query={servicesQuery}
          loading={<SkeletonCards count={2} className="space-y-3" />}
          isEmpty={(items) => items.length === 0}
          empty={<EmptyState title="Xidmət yoxdur" description="İlk xidməti əlavə edin." />}
        >
          {(items) => (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((s) => (
                <ListRow
                  key={s.id}
                  title={s.name}
                  meta={`${s.categoryName} · ${formatDuration(s.durationMinutes)} · ${formatPrice(s.price)}`}
                  badge={<ActiveBadge isActive={s.isActive} />}
                  onEdit={() => setServiceEditor({ entity: s })}
                  editLabel={`${s.name} xidmətini redaktə et`}
                />
              ))}
            </ul>
          )}
        </AsyncContent>
      </Card>

      <Modal
        open={categoryEditor !== undefined}
        title={categoryEditor?.entity ? 'Kateqoriyanı redaktə et' : 'Yeni kateqoriya'}
        onClose={() => setCategoryEditor(undefined)}
      >
        {categoryEditor && (
          <CategoryForm key={categoryEditor.entity?.id ?? 'new'} category={categoryEditor.entity} onDone={() => setCategoryEditor(undefined)} />
        )}
      </Modal>

      <Modal
        open={serviceEditor !== undefined}
        title={serviceEditor?.entity ? 'Xidməti redaktə et' : 'Yeni xidmət'}
        onClose={() => setServiceEditor(undefined)}
      >
        {/* The form needs the category options before it mounts, or the select would lose its default value. */}
        {serviceEditor && !categoriesQuery.currentData && <SkeletonCards count={1} />}
        {serviceEditor && categoriesQuery.currentData && (
          <ServiceForm
            key={serviceEditor.entity?.id ?? 'new'}
            service={serviceEditor.entity}
            categories={categories}
            onDone={() => setServiceEditor(undefined)}
          />
        )}
      </Modal>
    </div>
  );
}
