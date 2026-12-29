import {
  BellRing, Boxes, CalendarClock, ChartColumn, ClipboardCheck, ScanBarcode, ShieldCheck, ShoppingCart, Tags, Truck,
  Users, Warehouse, type LucideIcon,
} from 'lucide-react';
import type { Role } from '../lib/types';

/** What the product does, told once and used by both the landing page and the in-app guide. */

export interface Module {
  title: string;
  summary: string;
  icon: LucideIcon;
  to: string;
  roles?: Role[];
}

export const modules: Module[] = [
  { title: 'Stock by warehouse', to: '/inventory', icon: Boxes,
    summary: 'See every product in every warehouse with its bin location, and record stock in, out, transfers and counts.' },
  { title: 'Scan desk', to: '/scan', icon: ScanBarcode,
    summary: 'Scan a barcode or type a SKU to receive or dispatch in seconds. Works with any USB scanner.' },
  { title: 'Low stock alerts', to: '/alerts', icon: BellRing,
    summary: 'An alert is raised the moment a product reaches its reorder level, with the order ready to place.' },
  { title: 'Reorder planner', to: '/planner', icon: CalendarClock, roles: ['ADMIN', 'MANAGER'],
    summary: 'Shows how many days each product will last and the date you must order by, with a demand what-if.' },
  { title: 'Purchase orders', to: '/purchase-orders', icon: ShoppingCart,
    summary: 'Draft, approve, send and receive orders, including part deliveries, with a full history.' },
  { title: 'Reports', to: '/reports', icon: ChartColumn, roles: ['ADMIN', 'MANAGER'],
    summary: 'Stock valuation, movement trends, ABC analysis and dead stock, exportable to CSV.' },
  { title: 'Products and categories', to: '/products', icon: Tags,
    summary: 'A clean catalogue with prices, barcodes, reorder levels and bulk CSV import.' },
  { title: 'Suppliers', to: '/suppliers', icon: Truck,
    summary: 'Contacts, lead times and ratings, with on-time delivery worked out from your orders.' },
  { title: 'Warehouses and zones', to: '/warehouses', icon: Warehouse,
    summary: 'Sites, zones and live capacity, so you know where there is room.' },
  { title: 'Team and roles', to: '/users', icon: Users, roles: ['ADMIN', 'MANAGER'],
    summary: 'Admin, manager and employee access, enforced on every request.' },
];

export const flow = [
  { title: 'Set up', text: 'Add your warehouses, suppliers and products with a reorder level for each.', to: '/products' },
  { title: 'Move stock', text: 'Scan goods in and out. Every change is written to a permanent stock ledger.', to: '/scan' },
  { title: 'Get warned', text: 'When a product runs low, an alert and a notification arrive by themselves.', to: '/alerts' },
  { title: 'Order', text: 'Turn the alert into a purchase order, get it approved and send it.', to: '/purchase-orders' },
  { title: 'Receive', text: 'Record the delivery. Stock goes up and the alert clears on its own.', to: '/purchase-orders' },
];

export const roles: { role: Role; icon: LucideIcon; title: string; text: string; can: string[] }[] = [
  { role: 'ADMIN', icon: ShieldCheck, title: 'Admin', text: 'Runs the whole system.',
    can: ['Manage accounts and roles', 'Create warehouses', 'Approve any purchase order'] },
  { role: 'MANAGER', icon: ClipboardCheck, title: 'Manager', text: 'Plans and approves.',
    can: ['Edit products and suppliers', "Approve other people's orders", 'Read reports and the planner'] },
  { role: 'EMPLOYEE', icon: ScanBarcode, title: 'Employee', text: 'Works the floor.',
    can: ['Scan stock in and out', 'Raise purchase orders', 'Receive deliveries'] },
];
