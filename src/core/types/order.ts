import type { Product } from "./domain";

export type OrderStatus = "paid" | "pending" | "failed";
export type MockPaymentMethod = "mock_card" | "mock_bank_transfer" | "mock_cod";
export type PaymentStatus = "paid" | "pending" | "failed";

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
  provider: MockPaymentMethod;
  amount: number;
  status: PaymentStatus;
  mockTransactionId: string;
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
  provider: MockPaymentMethod;
  amount: number;
  status: PaymentStatus;
  mockTransactionId: string;
};

export type OrderConfirmation = {
  order: Order;
  items: OrderItem[];
  payment: Payment | null;
};
