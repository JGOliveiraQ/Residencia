export interface User {
  id: number;
  name: string;
  email: string;
  role: 'ADMIN' | 'OPERATOR';
  active: boolean;
}

export interface LoginResponse {
  token: string;
  tokenType: string;
  expiresIn: number;
  user: User;
}

export interface Category {
  id: number;
  name: string;
  description: string | null;
  active: boolean;
}

export interface Supplier {
  id: number;
  corporateName: string;
  tradeName: string | null;
  cnpj: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  active: boolean;
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  description: string | null;
  brand: string | null;
  unit: string;
  costPrice: number;
  salePrice: number;
  currentStock: number;
  minimumStock: number;
  active: boolean;
  categoryId: number;
  categoryName: string;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface MovementItem {
  productId: number;
  sku: string;
  name: string;
  quantity: number;
  previousStock: number;
  resultingStock: number;
  unitCost: number | null;
}

export interface Movement {
  id: number;
  type: 'ENTRY' | 'EXIT' | 'ADJUSTMENT';
  description: string | null;
  reason: string | null;
  createdAt: string;
  items: MovementItem[];
}

export interface DashboardSummary {
  activeProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  stockValue: number;
  entries: number;
  exits: number;
}
