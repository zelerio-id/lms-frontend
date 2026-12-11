import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  active: boolean;
  createdAt: string;
}

export interface CreateTenantInput {
  name: string;
  slug: string;
}

const PAGE_SIZE = 20;

export function useTenants(page: number) {
  return useQuery({
    queryKey: ['tenants', page],
    queryFn: () => api<Tenant[]>(`/tenants?page=${page}&limit=${PAGE_SIZE}`),
    placeholderData: keepPreviousData,
  });
}

export function useCreateTenant() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateTenantInput) =>
      (await api<Tenant>('/tenants', { method: 'POST', body: input })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tenants'] }),
  });
}

/** "PT Tambang Contoh" → "pt-tambang-contoh", within the API's 40 characters. */
export function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/, '');
}
