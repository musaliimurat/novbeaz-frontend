import { createApi } from '@reduxjs/toolkit/query/react';
import { baseQueryWithReauth } from './baseQuery';

/**
 * The single RTK Query API. Every feature adds its endpoints with `baseApi.injectEndpoints`.
 * Server data lives only in this cache; Redux slices hold client state only.
 */
export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Category', 'Service', 'Master', 'Slot', 'Appointment', 'WorkingHours'],
  refetchOnReconnect: true,
  endpoints: () => ({}),
});

export const LIST_ID = 'LIST';
