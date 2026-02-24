import { getDatabase } from '../connection';
import type { Customer, Supplier, CreateCustomerInput, CreateSupplierInput, PaginationParams, PaginatedResponse } from '@swp/types';

interface CustomerRow {
    id: number; name: string; phone: string; email: string; gstin: string;
    address: string; outstanding_amount: number; created_at: string; updated_at: string;
}

function mapCustomer(row: CustomerRow): Customer {
    return {
        id: row.id, name: row.name, phone: row.phone, email: row.email,
        gstin: row.gstin, address: row.address, outstandingAmount: row.outstanding_amount,
        createdAt: row.created_at, updatedAt: row.updated_at,
    };
}

/** Repository for customer operations */
export const CustomerRepository = {
    findById(id: number): Customer | null {
        const row = getDatabase().prepare('SELECT * FROM customers WHERE id = ?').get(id) as CustomerRow | undefined;
        return row ? mapCustomer(row) : null;
    },

    findAll(params?: PaginationParams): PaginatedResponse<Customer> {
        const db = getDatabase();
        const page = params?.page ?? 1;
        const limit = params?.limit ?? 50;
        const offset = (page - 1) * limit;
        const search = params?.search ?? '';

        let where = '';
        const values: (string | number)[] = [];
        if (search) { where = 'WHERE name LIKE ? OR phone LIKE ?'; values.push(`%${search}%`, `%${search}%`); }

        const cnt = (db.prepare(`SELECT COUNT(*) as cnt FROM customers ${where}`).get(...values) as { cnt: number }).cnt;
        const rows = db.prepare(`SELECT * FROM customers ${where} ORDER BY name LIMIT ? OFFSET ?`).all(...values, limit, offset) as CustomerRow[];

        return { items: rows.map(mapCustomer), total: cnt, page, limit, totalPages: Math.ceil(cnt / limit) };
    },

    create(input: CreateCustomerInput): Customer {
        const result = getDatabase().prepare(
            'INSERT INTO customers (name, phone, email, gstin, address) VALUES (?, ?, ?, ?, ?)'
        ).run(input.name, input.phone ?? '', input.email ?? '', input.gstin ?? '', input.address ?? '');
        return this.findById(Number(result.lastInsertRowid))!;
    },

    update(id: number, input: Partial<CreateCustomerInput>): Customer | null {
        const existing = this.findById(id);
        if (!existing) return null;
        getDatabase().prepare(`
      UPDATE customers SET name=?, phone=?, email=?, gstin=?, address=?, updated_at=datetime('now') WHERE id=?
    `).run(input.name ?? existing.name, input.phone ?? existing.phone, input.email ?? existing.email,
            input.gstin ?? existing.gstin, input.address ?? existing.address, id);
        return this.findById(id);
    },

    delete(id: number): boolean {
        return getDatabase().prepare('DELETE FROM customers WHERE id = ?').run(id).changes > 0;
    },

    count(): number {
        return (getDatabase().prepare('SELECT COUNT(*) as cnt FROM customers').get() as { cnt: number }).cnt;
    },
};

/** Repository for supplier operations */
export const SupplierRepository = {
    findById(id: number): Supplier | null {
        const row = getDatabase().prepare('SELECT * FROM suppliers WHERE id = ?').get(id) as Supplier | undefined;
        return row ?? null;
    },

    findAll(params?: PaginationParams): PaginatedResponse<Supplier> {
        const db = getDatabase();
        const page = params?.page ?? 1;
        const limit = params?.limit ?? 50;
        const offset = (page - 1) * limit;
        const search = params?.search ?? '';

        let where = '';
        const values: (string | number)[] = [];
        if (search) { where = 'WHERE name LIKE ? OR phone LIKE ?'; values.push(`%${search}%`, `%${search}%`); }

        const cnt = (db.prepare(`SELECT COUNT(*) as cnt FROM suppliers ${where}`).get(...values) as { cnt: number }).cnt;
        const rows = db.prepare(`SELECT * FROM suppliers ${where} ORDER BY name LIMIT ? OFFSET ?`).all(...values, limit, offset) as Supplier[];

        return { items: rows, total: cnt, page, limit, totalPages: Math.ceil(cnt / limit) };
    },

    create(input: CreateSupplierInput): Supplier {
        const result = getDatabase().prepare(
            'INSERT INTO suppliers (name, phone, email, gstin, address) VALUES (?, ?, ?, ?, ?)'
        ).run(input.name, input.phone ?? '', input.email ?? '', input.gstin ?? '', input.address ?? '');
        return this.findById(Number(result.lastInsertRowid))!;
    },

    update(id: number, input: Partial<CreateSupplierInput>): Supplier | null {
        const existing = this.findById(id);
        if (!existing) return null;
        getDatabase().prepare(`
      UPDATE suppliers SET name=?, phone=?, email=?, gstin=?, address=?, updated_at=datetime('now') WHERE id=?
    `).run(input.name ?? existing.name, input.phone ?? existing.phone, input.email ?? existing.email,
            input.gstin ?? existing.gstin, input.address ?? existing.address, id);
        return this.findById(id);
    },

    delete(id: number): boolean {
        return getDatabase().prepare('DELETE FROM suppliers WHERE id = ?').run(id).changes > 0;
    },
};
