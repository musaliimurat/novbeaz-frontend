import { baseApi, LIST_ID } from '@/shared/api/baseApi';
import type { Appointment } from '@/shared/types/api';

export const appointmentsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getMyAppointments: build.query<Appointment[], void>({
      query: () => '/appointments/my',
      providesTags: (result) => [
        ...(result ?? []).map((a) => ({ type: 'Appointment' as const, id: a.id })),
        { type: 'Appointment', id: 'MY' },
      ],
    }),
    cancelAppointment: build.mutation<Appointment, string>({
      query: (id) => ({ url: `/appointments/${encodeURIComponent(id)}/cancel`, method: 'POST' }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Appointment', id },
        { type: 'Appointment', id: 'MY' },
        { type: 'Appointment', id: 'ADMIN' },
        { type: 'Slot', id: LIST_ID },
      ],
    }),
  }),
});

export const { useGetMyAppointmentsQuery, useCancelAppointmentMutation } = appointmentsApi;
