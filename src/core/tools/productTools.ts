import type { ToolDefinition } from "@/core/types";
import { productAdapter } from "@/infrastructues/supabase/adapter";
import { traceTool } from "@/core/utils/tracing";

const searchProductsRaw: ToolDefinition<
  {
    query?: string;
    category?: string;
    priceMin?: number;
    priceMax?: number;
    brand?: string;
  },
  Awaited<ReturnType<typeof productAdapter.getProducts>>
> = {
  name: "searchProducts",
  description: "Tìm kiếm sản phẩm theo query, category, price range, brand",
  params: [
    {
      name: "query",
      type: "string",
      required: false,
      description: "Từ khóa tìm kiếm (tên sản phẩm, brand, category)",
    },
    {
      name: "category",
      type: "string",
      required: false,
      description: "Loại sản phẩm (Laptops, Monitors, Desktops...)",
    },
    {
      name: "priceMin",
      type: "number",
      required: false,
      description: "Giá tối thiểu (VNĐ)",
    },
    {
      name: "priceMax",
      type: "number",
      required: false,
      description: "Giá tối đa (VNĐ)",
    },
    {
      name: "brand",
      type: "string",
      required: false,
      description: "Thương hiệu",
    },
  ],
  execute: async ({ query, category, priceMin, priceMax, brand }) => {
    return await productAdapter.getProducts({
      query,
      category,
      priceMin,
      priceMax,
      brand,
    });
  },
};

const getProductDetailsRaw: ToolDefinition<
  { productId: string },
  Awaited<ReturnType<typeof productAdapter.getProductById>>
> = {
  name: "getProductDetails",
  description: "Lấy thông tin chi tiết sản phẩm",
  params: [
    {
      name: "productId",
      type: "string",
      required: true,
      description: "ID sản phẩm",
    },
  ],
  execute: async ({ productId }) => {
    return await productAdapter.getProductById(productId);
  },
};

const checkStockRaw: ToolDefinition<
  { productId: string },
  Awaited<ReturnType<typeof productAdapter.checkProductStock>>
> = {
  name: "checkStock",
  description: "Kiểm tra tình trạng tồn kho của sản phẩm",
  params: [
    {
      name: "productId",
      type: "string",
      required: true,
      description: "ID sản phẩm",
    },
  ],
  execute: async ({ productId }) => {
    return await productAdapter.checkProductStock(productId);
  },
};

const getPromotionsRaw: ToolDefinition<
  { productId?: string; category?: string },
  Awaited<ReturnType<typeof productAdapter.getActivePromotions>>
> = {
  name: "getPromotions",
  description: "Lấy danh sách khuyến mãi hiện tại",
  params: [
    {
      name: "productId",
      type: "string",
      required: false,
      description: "ID sản phẩm để kiểm tra khuyến mãi",
    },
    {
      name: "category",
      type: "string",
      required: false,
      description: "Category để kiểm tra khuyến mãi",
    },
  ],
  execute: async ({ productId, category }) => {
    return await productAdapter.getActivePromotions({ productId, category });
  },
};

// Wrap tools with tracing
export const searchProducts = traceTool(searchProductsRaw);
export const getProductDetails = traceTool(getProductDetailsRaw);
export const checkStock = traceTool(checkStockRaw);
export const getPromotions = traceTool(getPromotionsRaw);
