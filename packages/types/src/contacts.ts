/** Customer */
export interface Customer {
    id: number;
    name: string;
    phone: string;
    email: string;
    gstin: string;
    address: string;
    outstandingAmount: number;
    createdAt: string;
    updatedAt: string;
}

/** Create customer input */
export interface CreateCustomerInput {
    name: string;
    phone?: string;
    email?: string;
    gstin?: string;
    address?: string;
}

/** Supplier */
export interface Supplier {
    id: number;
    name: string;
    phone: string;
    email: string;
    gstin: string;
    address: string;
    createdAt: string;
    updatedAt: string;
}

/** Create supplier input */
export interface CreateSupplierInput {
    name: string;
    phone?: string;
    email?: string;
    gstin?: string;
    address?: string;
}
