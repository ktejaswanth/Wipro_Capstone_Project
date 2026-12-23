import { BellRing, History, LayoutDashboard, Layers, Package, Tags, Truck, Warehouse, type LucideIcon } from 'lucide-react';
import type { Role } from '../../lib/types';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  roles?: Role[];
}

export const navigation: { heading: string; items: NavItem[] }[] = [
  {
    heading: 'Overview',
    items: [{ to: '/', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    heading: 'Warehouse',
    items: [
      { to: '/inventory', label: 'Stock', icon: Layers },
      { to: '/movements', label: 'Stock ledger', icon: History },
      { to: '/alerts', label: 'Low stock', icon: BellRing },
      { to: '/warehouses', label: 'Warehouses', icon: Warehouse },
    ],
  },
  {
    heading: 'Catalogue',
    items: [
      { to: '/products', label: 'Products', icon: Package },
      { to: '/categories', label: 'Categories', icon: Tags },
      { to: '/suppliers', label: 'Suppliers', icon: Truck },
    ],
  },
];
