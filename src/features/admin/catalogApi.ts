import { baseApi, LIST_ID } from '@/shared/api/baseApi';
import type { Category, CategoryInput, Master, MasterInput, Service, ServiceInput } from '@/shared/types/api';

const ADMIN_ID = 'ADMIN';

/** Admin CRUD for the catalogue. Public lists (services, masters, slots) are invalidated so customers see changes. */
export const catalogApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getAdminServices: build.query<Service[], void>({
      query: () => '/admin/services',
      providesTags: (result) => [
        ...(result ?? []).map((s) => ({ type: 'Service' as const, id: s.id })),
        { type: 'Service', id: ADMIN_ID },
      ],
    }),
    createService: build.mutation<Service, ServiceInput>({
      query: (body) => ({ url: '/admin/services', method: 'POST', body }),
      invalidatesTags: [
        { type: 'Service', id: LIST_ID },
        { type: 'Service', id: ADMIN_ID },
      ],
    }),
    updateService: build.mutation<Service, ServiceInput & { id: string }>({
      query: ({ id, ...body }) => ({ url: `/admin/services/${encodeURIComponent(id)}`, method: 'PUT', body }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Service', id },
        { type: 'Service', id: LIST_ID },
        { type: 'Service', id: ADMIN_ID },
        { type: 'Master', id: LIST_ID },
        { type: 'Slot', id: LIST_ID },
      ],
    }),
    createCategory: build.mutation<Category, CategoryInput>({
      query: (body) => ({ url: '/admin/categories', method: 'POST', body }),
      invalidatesTags: [{ type: 'Category', id: LIST_ID }],
    }),
    updateCategory: build.mutation<Category, CategoryInput & { id: string }>({
      query: ({ id, ...body }) => ({ url: `/admin/categories/${encodeURIComponent(id)}`, method: 'PUT', body }),
      // Services carry categoryName, so every cached service (lists and detail pages) is refetched.
      invalidatesTags: ['Category', 'Service'],
    }),
    createMaster: build.mutation<Master, MasterInput>({
      query: (body) => ({ url: '/admin/masters', method: 'POST', body }),
      invalidatesTags: [{ type: 'Master', id: LIST_ID }],
    }),
    updateMaster: build.mutation<Master, MasterInput & { id: string }>({
      query: ({ id, ...body }) => ({ url: `/admin/masters/${encodeURIComponent(id)}`, method: 'PUT', body }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Master', id },
        { type: 'Master', id: LIST_ID },
        { type: 'Slot', id: LIST_ID },
      ],
    }),
  }),
});

export const {
  useGetAdminServicesQuery,
  useCreateServiceMutation,
  useUpdateServiceMutation,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useCreateMasterMutation,
  useUpdateMasterMutation,
} = catalogApi;
