/** Invoice type */
export type InvoiceType = 'sale' | 'purchase' | 'credit_note' | 'debit_note';

/** Invoice status */
export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'partial' | 'cancelled';

/** Payment mode */
export type PaymentMode = 'cash' | 'upi' | 'bank_transfer' | 'cheque' | 'card' | 'other';

/** Invoice */
export interface Invoice {
    id: number;
    invoiceNo: string;
    type: InvoiceType;
    customerId: number | null;
    supplierId: number | null;
    date: string;
    dueDate: string | null;
    subtotal: number;
    taxAmount: number;
    discountAmount: number;
    total: number;
    amountPaid: number;
    status: InvoiceStatus;
    notes: string;
    createdAt: string;
    updatedAt: string;
}

/** Invoice line item */
export interface InvoiceItem {
    id: number;
    invoiceId: number;
    productId: number;
    productName: string;
    quantity: number;
    unitPrice: number;
    gstRate: number;
    taxAmount: number;
    discountPercent: number;
    discountAmount: number;
    total: number;
}

/** Create invoice input */
export interface CreateInvoiceInput {
    type: InvoiceType;
    customerId?: number | null;
    supplierId?: number | null;
    date: string;
    dueDate?: string | null;
    discountAmount?: number;
    notes?: string;
    items: CreateInvoiceItemInput[];
}

/** Create invoice item input */
export interface CreateInvoiceItemInput {
    productId: number;
    quantity: number;
    unitPrice: number;
    gstRate: number;
    discountPercent?: number;
}

/** Payment record */
export interface Payment {
    id: number;
    invoiceId: number;
    amount: number;
    date: string;
    mode: PaymentMode;
    reference: string;
    createdAt: string;
}
