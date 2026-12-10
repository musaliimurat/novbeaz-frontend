import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { MasterAvatar } from '@/features/services/components';
import { getErrorMessage } from '@/shared/api/errors';
import type { Master, Service } from '@/shared/types/api';
import { AsyncContent, Button, Card, Checkbox, EmptyState, FormAlert, Input, Modal, SkeletonCards, Textarea, useToast } from '@/shared/ui';
import { useGetAdminMastersQuery } from './adminApi';
import { useCreateMasterMutation, useGetAdminServicesQuery, useUpdateMasterMutation } from './catalogApi';
import { masterSchema, type MasterFormValues } from './catalogSchemas';
import { ActiveBadge, FormActions, type EditorState } from './catalogShared';

function MasterForm({ master, services, onDone }: { master: Master | null; services: Service[]; onDone: () => void }) {
  const toast = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const [createMaster] = useCreateMasterMutation();
  const [updateMaster] = useUpdateMasterMutation();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<MasterFormValues>({
    resolver: zodResolver(masterSchema),
    defaultValues: master
      ? { fullName: master.fullName, title: master.title, bio: master.bio, serviceIds: master.serviceIds, isActive: master.isActive }
      : { fullName: '', title: '', bio: '', serviceIds: [], isActive: true },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      if (master) await updateMaster({ id: master.id, ...values }).unwrap();
      else await createMaster(values).unwrap();
      toast.success(master ? 'Usta yeniləndi.' : 'Usta əlavə edildi. İş saatlarını "İş saatları" bölməsində təyin edin.');
      onDone();
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  });

  const servicesErrorId = 'master-services-error';

  return (
    <form noValidate className="space-y-4" onSubmit={(event) => void onSubmit(event)}>
      <FormAlert message={serverError} />
      <Input label="Ad və soyad" autoFocus error={errors.fullName?.message} {...register('fullName')} />
      <Input label="Vəzifə" hint="Məsələn: Baş stilist" error={errors.title?.message} {...register('title')} />
      <Textarea label="Haqqında" error={errors.bio?.message} {...register('bio')} />

      {/* A Controller keeps serviceIds an array even when only one service exists. */}
      <Controller
        control={control}
        name="serviceIds"
        render={({ field }) => (
          <fieldset aria-describedby={errors.serviceIds ? servicesErrorId : undefined} className="space-y-2">
            <legend className="mb-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">Göstərdiyi xidmətlər</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {services.map((s) => (
                <Checkbox
                  key={s.id}
                  label={s.isActive ? s.name : `${s.name} (deaktiv)`}
                  checked={field.value.includes(s.id)}
                  onBlur={field.onBlur}
                  onChange={(event) =>
                    field.onChange(event.target.checked ? [...field.value, s.id] : field.value.filter((id) => id !== s.id))
                  }
                />
              ))}
            </div>
            {errors.serviceIds && (
              <p id={servicesErrorId} role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                {errors.serviceIds.message}
              </p>
            )}
          </fieldset>
        )}
      />

      <Checkbox label="Aktiv (müştərilər görür və növbə ala bilir)" {...register('isActive')} />
      <FormActions onCancel={onDone} isSaving={isSubmitting} />
    </form>
  );
}

export function MastersPanel() {
  const mastersQuery = useGetAdminMastersQuery();
  const servicesQuery = useGetAdminServicesQuery();
  const [editor, setEditor] = useState<EditorState<Master>>();
  const services = servicesQuery.data ?? [];
  const serviceName = (id: string) => services.find((s) => s.id === id)?.name ?? id;

  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold">Ustalar</h2>
        <Button size="sm" disabled={services.length === 0} onClick={() => setEditor({ entity: null })}>
          Yeni usta
        </Button>
      </div>

      <AsyncContent
        query={mastersQuery}
        loading={<SkeletonCards count={2} className="space-y-3" />}
        isEmpty={(items) => items.length === 0}
        empty={<EmptyState title="Usta yoxdur" description="İlk ustanı əlavə edin." />}
      >
        {(masters) => (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {masters.map((m) => (
              <li key={m.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <MasterAvatar master={m} size="sm" />
                  <div className="min-w-0">
                    <p className="font-medium">{m.fullName}</p>
                    <p className="text-sm text-slate-600 dark:text-slate-400">{m.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{m.serviceIds.map(serviceName).join(', ')}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <ActiveBadge isActive={m.isActive} />
                  <Button variant="secondary" size="sm" onClick={() => setEditor({ entity: m })} aria-label={`${m.fullName} redaktə et`}>
                    Redaktə et
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </AsyncContent>

      <Modal open={editor !== undefined} title={editor?.entity ? 'Ustanı redaktə et' : 'Yeni usta'} onClose={() => setEditor(undefined)}>
        {editor && <MasterForm key={editor.entity?.id ?? 'new'} master={editor.entity} services={services} onDone={() => setEditor(undefined)} />}
      </Modal>
    </Card>
  );
}
