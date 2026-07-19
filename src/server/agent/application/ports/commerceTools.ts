import type { CartItem, Event, Product, Promotion } from "@/core/types";
import type {
  UploadedImageAttachment,
  UploadedImageAttachmentStatus,
} from "../../image-search/types";
import type { ProductSearchParams } from "../../search/productSearchCriteria";

export interface CommerceToolsPort {
  searchProducts(params?: ProductSearchParams): Promise<Product[]>;
  getProductById(productId: string): Promise<Product | null>;
  checkProductStock(productId: string): Promise<{
    stockStatus: Product["stockStatus"];
    lastUpdated: Date;
  }>;
  checkProductPrice(productId: string): Promise<{
    originalPrice: number;
    salePrice?: number;
    lastUpdated: Date;
  } | null>;
  getActivePromotions(params?: {
    productId?: string;
    category?: string;
  }): Promise<Promotion[]>;
  addToCart(params: {
    sessionId: string;
    productId: string;
    quantity: number;
  }): Promise<CartItem>;
  removeFromCart(params: {
    sessionId: string;
    productId: string;
  }): Promise<{ productId: string; removed: boolean }>;
  recordEvent(event: Omit<Event, "id" | "createdAt">): Promise<Event>;
  getConversationAttachment(
    attachmentId: string,
  ): Promise<UploadedImageAttachment | null>;
  markConversationAttachmentStatus(params: {
    attachmentId: string;
    status: UploadedImageAttachmentStatus;
    analysis?: Record<string, unknown>;
    deletedAt?: Date;
  }): Promise<UploadedImageAttachment>;
}
