import { baseApi, LIST_ID } from '@/shared/api/baseApi';
import type { DateKey } from '@/shared/lib/datetime';
import type { AdminStatusChange, Appointment, Master, WorkingDay } from '@/shared/types/api';

export interface UpdateStatusArgs {
  id: string;
  status: AdminStatusChange;
  /** Date of the admin list being shown, used for the optimistic cache update. */
  date: DateKey;
}

export const adminApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getAdminAppointments: build.query<Appointment[], { date: DateKey }>({
      query: ({ date }) => ({ url: '/admin/appointments', params: { date } }),
      providesTags: (result) => [
        ...(result ?? []).map((a) => ({ type: 'Appointment' as const, id: a.id })),
        { type: 'Appointment', id: 'ADMIN' },
      ],
    }),
    updateAppointmentStatus: build.mutation<Appointment, UpdateStatusArgs>({
      query: ({ id, status }) => ({
        url: `/admin/appointments/${encodeURIComponent(id)}/status`,
        method: 'PATCH',
        body: { status },
      }),
      // Optimistic update: the row changes at once and rolls back if the server refuses.
      async onQueryStarted({ id, status, date }, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          adminApi.util.updateQueryData('getAdminAppointments', { date }, (draft) => {
            const appointment = draft.find((a) => a.id === id);
            if (appointment) appointment.status = status;
          }),
        );
        try {
          await queryFulfilled;
        } catch {
          patch.undo();
        }
      },
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Appointment', id },
        { type: 'Appointment', id: 'MY' },
      ],
    }),
    getAdminMasters: build.query<Master[], void>({
      query: () => '/admin/masters',
      providesTags: [{ type: 'Master', id: LIST_ID }],
    }),
    getWorkingHours: build.query<WorkingDay[], string>({
      query: (masterId) => `/admin/masters/${encodeURIComponent(masterId)}/working-hours`,
      providesTags: (_result, _error, masterId) => [{ type: 'WorkingHours', id: masterId }],
    }),
    updateWorkingHours: build.mutation<WorkingDay[], { masterId: string; days: WorkingDay[] }>({
      query: ({ masterId, days }) => ({
        url: `/admin/masters/${encodeURIComponent(masterId)}/working-hours`,
        method: 'PUT',
        body: { days },
      }),
      invalidatesTags: (_result, _error, { masterId }) => [
        { type: 'WorkingHours', id: masterId },
        { type: 'Slot', id: LIST_ID },
      ],
    }),
  }),
});

export const {
  useGetAdminAppointmentsQuery,
  useUpdateAppointmentStatusMutation,
  useGetAdminMastersQuery,
  useGetWorkingHoursQuery,
  useUpdateWorkingHoursMutation,
} = adminApi;
