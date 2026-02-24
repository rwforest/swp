import { getDatabase } from '../connection';
import type {
    Invoice, InvoiceItem, CreateInvoiceInput,
    InvoiceType, InvoiceStatus, Payment, PaymentMode,
    PaginationParams, PaginatedResponse, DateRangeFilter,
} from '@swp/types';

interface InvoiceRow {
    id: number; invoice_no: string; type: string; customer_id: number | null;
    supplier_id: number | null; date: string; due_date: string | null;
    subtotal: number; tax_amount: number; discount_amount: number;
    total: number; amount_paid: number; status: string; notes: string;
    created_at: string; updated_at: string;
}

interface InvoiceItemRow {
    id: number; invoice_id: number; product_id: number; product_name: string;
    quantity: number; unit_price: number; gst_rate: number; tax_amount: number;
    discount_percent: number; discount_amount: number; total: number;
}

function mapInvoice(row: InvoiceRow): Invoice {
    return {
        id: row.id, invoiceNo: row.invoice_no, type: row.type as InvoiceType,
        customerId: row.customer_id, supplierId: row.supplier_id,
        date: row.date, dueDate: row.due_date, subtotal: row.subtotal,
        taxAmount: row.tax_amount, discountAmount: row.discount_amount,
        total: row.total, amountPaid: row.amount_paid,
        status: row.status as InvoiceStatus, notes: row.notes,
        createdAt: row.created_at, updatedAt: row.updated_at,
    };
}

function mapItem(row: InvoiceItemRow): InvoiceItem {
    return {
        id: row.id, invoiceId: row.invoice_id, productId: row.product_id,
        productName: row.product_name, quantity: row.quantity,
        unitPrice: row.unit_price, gstRate: row.gst_rate, taxAmount: row.tax_amount,
        discountPercent: row.discount_percent, discountAmount: row.discount_amount,
        total: row.total,
    };
}

/** Repository for invoice CRUD operations */
export const InvoiceRepository = {
    findById(id: number): Invoice | null {
        const row = getDatabase().prepare('SELECT * FROM invoices WHERE id = ?').get(id) as InvoiceRow | undefined;
        return row ? mapInvoice(row) : null;
    },

    findItems(invoiceId: number): InvoiceItem[] {
        const rows = getDatabase().prepare('SELECT * FROM invoice_items WHERE invoice_id = ?').all(invoiceId) as InvoiceItemRow[];
        return rows.map(mapItem);
    },

    findAll(params?: PaginationParams & { type?: InvoiceType; status?: InvoiceStatus }): PaginatedResponse<Invoice> {
        const db = getDatabase();
        const page = params?.page ?? 1;
        const limit = params?.limit ?? 50;
        const offset = (page - 1) * limit;

        const conditions: string[] = [];
        const values: (string | number)[] = [];

        if (params?.type) { conditions.push('type = ?'); values.push(params.type); }
        if (params?.status) { conditions.push('status = ?'); values.push(params.status); }
        if (params?.search) { conditions.push('invoice_no LIKE ?'); values.push(`%${params.search}%`); }

        const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        const countRow = db.prepare(`SELECT COUNT(*) as cnt FROM invoices ${where}`).get(...values) as { cnt: number };
        const rows = db.prepare(`SELECT * FROM invoices ${where} ORDER BY date DESC, id DESC LIMIT ? OFFSET ?`).all(...values, limit, offset) as InvoiceRow[];

        return {
            items: rows.map(mapInvoice), total: countRow.cnt,
            page, limit, totalPages: Math.ceil(countRow.cnt / limit),
        };
    },

    /** Generate next invoice number */
    generateInvoiceNo(prefix: string, type: InvoiceType): string {
        const typePrefix = type === 'sale' ? 'S' : type === 'purchase' ? 'P' : type === 'credit_note' ? 'CN' : 'DN';
        const latest = getDatabase().prepare(
            "SELECT invoice_no FROM invoices WHERE type = ? ORDER BY id DESC LIMIT 1"
        ).get(type) as { invoice_no: string } | undefined;

        let nextNum = 1;
        if (latest) {
            const match = latest.invoice_no.match(/(\d+)$/);
            if (match?.[1]) nextNum = parseInt(match[1], 10) + 1;
        }
        return `${prefix}-${typePrefix}-${String(nextNum).padStart(5, '0')}`;
    },

    /** Create invoice with items in a transaction */
    create(input: CreateInvoiceInput, invoiceNo: string): Invoice {
        const db = getDatabase();

        const insertInvoice = db.transaction(() => {
            let subtotal = 0;
            let taxAmount = 0;

            // Calculate totals from items
            const calculatedItems = input.items.map((item) => {
                const lineSubtotal = item.quantity * item.unitPrice;
                const discountPct = item.discountPercent ?? 0;
                const discountAmt = lineSubtotal * (discountPct / 100);
                const taxableAmount = lineSubtotal - discountAmt;
                const lineTax = taxableAmount * (item.gstRate / 100);
                const lineTotal = taxableAmount + lineTax;

                subtotal += taxableAmount;
                taxAmount += lineTax;

                return { ...item, discountPct, discountAmt, lineTax, lineTotal, lineSubtotal };
            });

            const discountAmount = input.discountAmount ?? 0;
            const total = subtotal + taxAmount - discountAmount;

            const result = db.prepare(`
        INSERT INTO invoices (invoice_no, type, customer_id, supplier_id, date, due_date,
          subtotal, tax_amount, discount_amount, total, amount_paid, status, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'draft', ?)
      `).run(
                invoiceNo, input.type, input.customerId ?? null, input.supplierId ?? null,
                input.date, input.dueDate ?? null, subtotal, taxAmount, discountAmount,
                total, input.notes ?? ''
            );

            const invoiceId = Number(result.lastInsertRowid);

            // Insert items
            const itemStmt = db.prepare(`
        INSERT INTO invoice_items (invoice_id, product_id, product_name, quantity,
          unit_price, gst_rate, tax_amount, discount_percent, discount_amount, total)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

            for (const item of calculatedItems) {
                // Get product name
                const product = db.prepare('SELECT name FROM products WHERE id = ?').get(item.productId) as { name: string } | undefined;
                itemStmt.run(
                    invoiceId, item.productId, product?.name ?? '', item.quantity,
                    item.unitPrice, item.gstRate, item.lineTax, item.discountPct,
                    item.discountAmt, item.lineTotal
                );
            }

            return invoiceId;
        });

        const invoiceId = insertInvoice();
        return this.findById(invoiceId)!;
    },

    delete(id: number): boolean {
        return getDatabase().prepare('DELETE FROM invoices WHERE id = ?').run(id).changes > 0;
    },

    /** Get sales total for date range */
    getSalesTotal(filter: DateRangeFilter): number {
        const result = getDatabase().prepare(
            "SELECT COALESCE(SUM(total), 0) as total FROM invoices WHERE type = 'sale' AND date BETWEEN ? AND ?"
        ).get(filter.startDate, filter.endDate) as { total: number };
        return result.total;
    },

    /** Get purchases total for date range */
    getPurchasesTotal(filter: DateRangeFilter): number {
        const result = getDatabase().prepare(
            "SELECT COALESCE(SUM(total), 0) as total FROM invoices WHERE type = 'purchase' AND date BETWEEN ? AND ?"
        ).get(filter.startDate, filter.endDate) as { total: number };
        return result.total;
    },

    /** Get monthly sales aggregation */
    getMonthlySales(year: number): Array<{ month: string; amount: number }> {
        const rows = getDatabase().prepare(`
      SELECT strftime('%m', date) as month, COALESCE(SUM(total), 0) as amount
      FROM invoices WHERE type = 'sale' AND strftime('%Y', date) = ?
      GROUP BY strftime('%m', date) ORDER BY month
    `).all(String(year)) as Array<{ month: string; amount: number }>;
        return rows;
    },

    /** Get recent invoices */
    getRecent(limit = 10): Invoice[] {
        const rows = getDatabase().prepare(
            'SELECT * FROM invoices ORDER BY created_at DESC LIMIT ?'
        ).all(limit) as InvoiceRow[];
        return rows.map(mapInvoice);
    },
};

/** Repository for payments */
export const PaymentRepository = {
    create(invoiceId: number, amount: number, date: string, mode: PaymentMode, reference = ''): Payment {
        const db = getDatabase();
        const result = db.prepare(
            'INSERT INTO payments (invoice_id, amount, date, mode, reference) VALUES (?, ?, ?, ?, ?)'
        ).run(invoiceId, amount, date, mode, reference);

        // Update invoice amount_paid and status
        db.prepare(`
      UPDATE invoices SET amount_paid = amount_paid + ?,
        status = CASE WHEN amount_paid + ? >= total THEN 'paid' ELSE 'partial' END,
        updated_at = datetime('now')
      WHERE id = ?
    `).run(amount, amount, invoiceId);

        return db.prepare('SELECT * FROM payments WHERE id = ?').get(Number(result.lastInsertRowid)) as Payment;
    },

    findByInvoice(invoiceId: number): Payment[] {
        return getDatabase().prepare('SELECT * FROM payments WHERE invoice_id = ? ORDER BY date DESC').all(invoiceId) as Payment[];
    },
};
