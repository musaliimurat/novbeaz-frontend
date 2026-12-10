import { baseApi, LIST_ID } from '@/shared/api/baseApi';
import type { DateKey } from '@/shared/lib/datetime';
import type { Appointment, CreateAppointmentRequest, TimeSlot } from '@/shared/types/api';

export interface SlotsArgs {
  masterId: string;
  serviceId: string;
  date: DateKey;
}

export const bookingApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getAvailableSlots: build.query<TimeSlot[], SlotsArgs>({
      query: ({ masterId, serviceId, date }) => ({
        url: `/masters/${encodeURIComponent(masterId)}/slots`,
        params: { serviceId, date },
      }),
      providesTags: (_result, _error, { masterId, date }) => [
        { type: 'Slot', id: `${masterId}:${date}` },
        { type: 'Slot', id: LIST_ID },
      ],
      // Free slots go stale quickly: keep them briefly (the hook also refetches on window focus).
      keepUnusedDataFor: 30,
    }),
    createAppointment: build.mutation<Appointment, CreateAppointmentRequest>({
      query: (body) => ({ url: '/appointments', method: 'POST', body }),
      // Invalidated on success AND on error (e.g. 409): the slot list is refreshed either way.
      invalidatesTags: [
        { type: 'Slot', id: LIST_ID },
        { type: 'Appointment', id: 'MY' },
        { type: 'Appointment', id: 'ADMIN' },
      ],
    }),
  }),
});

export const { useGetAvailableSlotsQuery, useCreateAppointmentMutation } = bookingApi;
