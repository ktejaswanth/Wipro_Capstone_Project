export type Role = 'ADMIN' | 'MANAGER' | 'EMPLOYEE';

export interface Account {
  id: number;
  fullName: string;
  email: string;
  role: Role;
  active: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface Session {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: Account;
}

export interface Profile {
  id: number;
  fullName: string;
  email: string;
  role: Role;
  active: boolean;
  phone: string | null;
  jobTitle: string | null;
  department: string | null;
  createdAt: string;
}

export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface Category {
  id: number;
  name: string;
  description: string | null;
  color: string | null;
  productCount: number;
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  description: string | null;
  categoryId: number;
  categoryName: string;
  categoryColor: string | null;
  unit: string;
  barcode: string | null;
  costPrice: number;
  sellingPrice: number;
  reorderLevel: number;
  reorderQuantity: number;
  supplierId: number | null;
  active: boolean;
  updatedAt: string;
}

export type SupplierStatus = 'ACTIVE' | 'ON_HOLD' | 'INACTIVE';

export interface Supplier {
  id: number;
  code: string;
  name: string;
  contactPerson: string | null;
  email: string;
  phone: string | null;
  address: string | null;
  city: string | null;
  taxId: string | null;
  paymentTerms: string | null;
  leadTimeDays: number;
  rating: number;
  status: SupplierStatus;
  deliveredOrders: number;
  onTimeRate: number | null;
  deliveredValue: number;
}

export type ZoneType = 'RECEIVING' | 'STORAGE' | 'PICKING' | 'COLD_STORAGE' | 'DISPATCH';

export interface Zone {
  id: number;
  code: string;
  name: string;
  type: ZoneType;
  capacity: number;
}

export interface Warehouse {
  id: number;
  code: string;
  name: string;
  city: string;
  address: string | null;
  managerName: string | null;
  capacity: number;
  active: boolean;
  zones: Zone[];
}

export interface StockRow {
  id: number;
  productId: number;
  sku: string;
  productName: string;
  categoryName: string | null;
  unit: string | null;
  warehouseId: number;
  quantity: number;
  binLocation: string | null;
  reorderLevel: number;
  totalQuantity: number;
  low: boolean;
  value: number;
  updatedAt: string;
}

export type MovementType = 'INWARD' | 'OUTWARD' | 'TRANSFER_IN' | 'TRANSFER_OUT' | 'ADJUSTMENT';

export interface Movement {
  id: number;
  reference: string;
  type: MovementType;
  productId: number;
  sku: string;
  productName: string;
  warehouseId: number;
  quantity: number;
  balanceAfter: number;
  reason: string | null;
  performedBy: string;
  createdAt: string;
}

export interface StockAlert {
  id: number;
  productId: number;
  sku: string;
  productName: string;
  currentQuantity: number;
  reorderLevel: number;
  suggestedQuantity: number;
  supplierId: number | null;
  status: 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED';
  acknowledgedBy: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface ReportSummary {
  stockedProducts: number;
  totalUnits: number;
  stockValue: number;
  openAlerts: number;
  outOfStock: number;
  unitsInLast30Days: number;
  unitsOutLast30Days: number;
}

export interface Valuation {
  byCategory: { category: string; units: number; value: number }[];
  byWarehouse: { warehouseId: number; units: number; value: number; products: number }[];
}

export interface TrendPoint {
  date: string;
  inward: number;
  outward: number;
}

export interface AbcRow {
  productId: number;
  sku: string;
  productName: string;
  unitsSold: number;
  consumptionValue: number;
  cumulativeShare: number;
  grade: 'A' | 'B' | 'C';
}

export interface DeadStockRow {
  productId: number;
  sku: string;
  productName: string;
  quantity: number;
  value: number;
}

export type OrderStatus =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'ORDERED'
  | 'PARTIALLY_RECEIVED'
  | 'RECEIVED'
  | 'CANCELLED';

export interface OrderSummary {
  id: number;
  poNumber: string;
  supplierId: number;
  supplierName: string;
  warehouseId: number;
  warehouseName: string;
  status: OrderStatus;
  expectedDate: string | null;
  totalAmount: number;
  lineCount: number;
  createdByName: string;
  createdAt: string;
}

export interface OrderLine {
  id: number;
  productId: number;
  sku: string;
  productName: string;
  quantity: number;
  receivedQuantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderDetail {
  summary: OrderSummary;
  notes: string | null;
  createdById: number;
  approvedByName: string | null;
  lines: OrderLine[];
  history: { status: OrderStatus; actor: string; comment: string | null; occurredAt: string }[];
}

export interface Notification {
  id: number;
  severity: 'INFO' | 'SUCCESS' | 'WARNING' | 'CRITICAL';
  title: string;
  message: string;
  link: string | null;
  createdAt: string;
  read: boolean;
}
