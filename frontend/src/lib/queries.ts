import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import type { Category, Product, Supplier, Warehouse } from './types';

// Reference lists used by many screens and forms.
export const useCategories = () =>
  useQuery({ queryKey: ['categories'], queryFn: () => api<Category[]>('/api/categories') });

export const useSuppliers = () =>
  useQuery({ queryKey: ['suppliers'], queryFn: () => api<Supplier[]>('/api/suppliers') });

export const useWarehouses = () =>
  useQuery({ queryKey: ['warehouses'], queryFn: () => api<Warehouse[]>('/api/warehouses') });

export const useProductLookup = () =>
  useQuery({ queryKey: ['products', 'lookup'], queryFn: () => api<Product[]>('/api/products/lookup') });
