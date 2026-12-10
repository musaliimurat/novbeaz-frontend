import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { getErrorMessage } from '@/shared/api/errors';
import { cn } from '@/shared/lib/format';
import type { WorkingDay } from '@/shared/types/api';
import { AsyncContent, Button, Card, Checkbox, Input, Select, SkeletonCards, useToast } from '@/shared/ui';
import { useGetAdminMastersQuery, useGetWorkingHoursQuery, useUpdateWorkingHoursMutation } from './adminApi';
import { DAY_LABELS, toOrderedWeek, workingHoursSchema, type WorkingHoursFormValues } from './workingHours';

function WorkingHoursForm({ masterId, days }: { masterId: string; days: WorkingDay[] }) {
  const toast = useToast();
  const [save, { isLoading }] = useUpdateWorkingHoursMutation();
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isDirty },
  } = useForm<WorkingHoursFormValues>({
    resolver: zodResolver(workingHoursSchema),
    defaultValues: { days: toOrderedWeek(days) },
  });
  const values = useWatch({ control, name: 'days' });

  const onSubmit = handleSubmit(async (data) => {
    try {
      await save({ masterId, days: data.days }).unwrap();
      reset(data);
      toast.success('İş saatları yadda saxlanıldı.');
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  });

  return (
    <form noValidate onSubmit={(event) => void onSubmit(event)} className="space-y-4">
      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
        {values.map((day, index) => {
          const label = DAY_LABELS[day.dayOfWeek] ?? '';
          const off = !day.isWorkingDay;
          return (
            <li key={day.dayOfWeek} className="grid gap-3 py-3 sm:grid-cols-[10rem_8rem_1fr_1fr] sm:items-start">
              <p className="pt-2 font-medium">{label}</p>
              <Checkbox label="İş günü" className="sm:pt-2" {...register(`days.${index}.isWorkingDay`)} />
              {/* readOnly (not disabled) keeps the value in the submitted form data. */}
              <Input
                label={`${label}: başlama`}
                type="time"
                step={1800}
                readOnly={off}
                aria-disabled={off || undefined}
                className={cn(off && 'opacity-60')}
                error={errors.days?.[index]?.startTime?.message}
                {...register(`days.${index}.startTime`)}
              />
              <Input
                label={`${label}: bitmə`}
                type="time"
                step={1800}
                readOnly={off}
                aria-disabled={off || undefined}
                className={cn(off && 'opacity-60')}
                error={errors.days?.[index]?.endTime?.message}
                {...register(`days.${index}.endTime`)}
              />
            </li>
          );
        })}
      </ul>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" disabled={!isDirty || isLoading} onClick={() => reset()}>
          Ləğv et
        </Button>
        <Button type="submit" disabled={!isDirty} isLoading={isLoading}>
          Yadda saxla
        </Button>
      </div>
    </form>
  );
}

function WorkingHoursEditor({ masterId }: { masterId: string }) {
  const hoursQuery = useGetWorkingHoursQuery(masterId);
  return (
    <AsyncContent query={hoursQuery} loading={<SkeletonCards count={1} />}>
      {/* key resets the form when another master's data arrives */}
      {(days) => <WorkingHoursForm key={masterId} masterId={masterId} days={days} />}
    </AsyncContent>
  );
}

export function WorkingHoursPanel() {
  const mastersQuery = useGetAdminMastersQuery();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  return (
    <AsyncContent query={mastersQuery} loading={<SkeletonCards count={1} />}>
      {(masters) => {
        const masterId = selectedId ?? masters[0]?.id ?? null;
        return (
          <Card className="space-y-4">
            <div className="max-w-xs">
              <Select label="Mütəxəssis" value={masterId ?? ''} onChange={(event) => setSelectedId(event.target.value)}>
                {masters.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fullName}
                  </option>
                ))}
              </Select>
            </div>
            {masterId ? (
              <WorkingHoursEditor masterId={masterId} />
            ) : (
              <p className="text-sm text-slate-500">Mütəxəssis yoxdur.</p>
            )}
          </Card>
        );
      }}
    </AsyncContent>
  );
}
