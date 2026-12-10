import { baseApi, LIST_ID } from '@/shared/api/baseApi';
import type { Category, Master, Service } from '@/shared/types/api';

export const servicesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getCategories: build.query<Category[], void>({
      query: () => '/categories',
      providesTags: [{ type: 'Category', id: LIST_ID }],
    }),
    getServices: build.query<Service[], { categoryId?: string }>({
      query: ({ categoryId }) => ({ url: '/services', params: categoryId ? { categoryId } : undefined }),
      providesTags: (result) => [
        ...(result ?? []).map((service) => ({ type: 'Service' as const, id: service.id })),
        { type: 'Service', id: LIST_ID },
      ],
    }),
    getService: build.query<Service, string>({
      query: (id) => `/services/${encodeURIComponent(id)}`,
      providesTags: (_result, _error, id) => [{ type: 'Service', id }],
    }),
    getServiceMasters: build.query<Master[], string>({
      query: (serviceId) => `/services/${encodeURIComponent(serviceId)}/masters`,
      providesTags: (result) => [
        ...(result ?? []).map((master) => ({ type: 'Master' as const, id: master.id })),
        { type: 'Master', id: LIST_ID },
      ],
    }),
  }),
});

export const { useGetCategoriesQuery, useGetServicesQuery, useGetServiceQuery, useGetServiceMastersQuery } = servicesApi;
