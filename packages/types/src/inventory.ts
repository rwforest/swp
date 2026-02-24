/** Product category */
export interface Category {
    id: number;
    name: string;
    description: string;
    createdAt: string;
}

/** Measurement unit */
export interface Unit {
    id: number;
    name: string;
    shortName: string;
}

/** Product */
export interface Product {
    id: number;
    name: string;
    sku: string;
    hsnCode: string;
    categoryId: number;
    unitId: number;
    purchasePrice: number;
    sellingPrice: number;
    gstRate: number;
    stockQty: number;
    lowStockThreshold: number;
    batchNo: string;
    expiryDate: string | null;
    description: string;
    createdAt: string;
    updatedAt: string;
}

/** Create product input */
export interface CreateProductInput {
    name: string;
    sku: string;
    hsnCode?: string;
    categoryId: number;
    unitId: number;
    purchasePrice: number;
    sellingPrice: number;
    gstRate: number;
    stockQty: number;
    lowStockThreshold?: number;
    batchNo?: string;
    expiryDate?: string | null;
    description?: string;
}

/** Update product input */
export interface UpdateProductInput extends Partial<CreateProductInput> {
    id: number;
}
