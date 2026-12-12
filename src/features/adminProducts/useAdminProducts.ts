import { useAsyncResource } from '@/hooks/useAsyncResource'
import { fetchAdminCategories, fetchAdminProducts, fetchAdminBestSellers } from './api'
import type { AdminProductQuery, Category, Product } from '@/types/api'
import type { AdminBestSeller } from './api'

export const useAdminProducts = (query: AdminProductQuery) =>
  useAsyncResource<Product[]>((signal) => fetchAdminProducts(query, signal), [
    query.search,
    query.status,
    query.isActive,
    query.categoryId,
  ])

export const useAdminCategories = () =>
  useAsyncResource<Category[]>(() => fetchAdminCategories(), [])

export const useAdminBestSellers = (limit = 10) =>
  useAsyncResource<AdminBestSeller[]>(() => fetchAdminBestSellers(limit), [limit])