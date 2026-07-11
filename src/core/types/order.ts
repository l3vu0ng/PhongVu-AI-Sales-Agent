import type { Product } from "./domain";

export type OrderStatus = "paid" | "pending" | "failed";
export type PaymentMethod = "card" | "bank_transfer" | "cod";
export type StoredPaymentProvider =
  | PaymentMethod
  | "mock_card"
  | "mock_bank_transfer"
  | "mock_cod";
export type PaymentStatus = "paid" | "pending" | "failed";
export type WarrantyStatus =
  "pending" | "receiving" | "at_service_center" | "completed" | "returned";

export interface Order {
  id: string;
  sessionId: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  shippingAddress: string;
  subtotal: number;
  status: OrderStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  productSnapshot: Product;
  createdAt: Date;
}

export interface Payment {
  id: string;
  orderId: string;
  provider: PaymentMethod;
  amount: number;
  status: PaymentStatus;
  transactionId: string;
  createdAt: Date;
}

export type CreateOrderInput = {
  sessionId: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  shippingAddress: string;
  subtotal: number;
  status: OrderStatus;
};

export type CreateOrderItemInput = {
  productId: string;
  quantity: number;
  unitPrice: number;
  productSnapshot: Product;
};

export type CreatePaymentInput = {
  orderId: string;
  provider: PaymentMethod;
  amount: number;
  status: PaymentStatus;
  transactionId: string;
};

export interface Warranty {
  id: string;
  orderId: string;
  productId: string;
  serialNumber: string;
  customerPhone: string;
  status: WarrantyStatus;
  serviceCenter?: string;
  issueDescription?: string;
  hasPhongvuCare: boolean;
  expectedReturnDate?: Date;
  repairCost?: number;
  createdAt: Date;
  updatedAt: Date;
}

export type CreateWarrantyInput = {
  orderId: string;
  productId: string;
  serialNumber: string;
  customerPhone: string;
  serviceCenter?: string;
  issueDescription?: string;
  hasPhongvuCare?: boolean;
};

export type OrderConfirmation = {
  order: Order;
  items: OrderItem[];
  payment: Payment | null;
};

export interface WarrantyPolicy {
  id: string;
  code: string;
  name: string;
  description?: string;
  durationMonths: number;
  exchangePolicy?: string;
  termsAndConditions?: string;
  createdAt: Date;
  updatedAt: Date;
}
