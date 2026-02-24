import { getDatabase } from '../connection';
import type { Product, CreateProductInput, UpdateProductInput, Category, Unit, PaginationParams, PaginatedResponse } from '@swp/types';

interface ProductRow {
    id: number; name: string; sku: string; hsn_code: string;
    category_id: number; unit_id: number; purchase_price: number;
    selling_price: number; gst_rate: number; stock_qty: number;
    low_stock_threshold: number; batch_no: string; expiry_date: string | null;
    description: string; created_at: string; updated_at: string;
}

function mapProduct(row: ProductRow): Product {
    return {
        id: row.id, name: row.name, sku: row.sku, hsnCode: row.hsn_code,
        categoryId: row.category_id, unitId: row.unit_id,
        purchasePrice: row.purchase_price, sellingPrice: row.selling_price,
        gstRate: row.gst_rate, stockQty: row.stock_qty,
        lowStockThreshold: row.low_stock_threshold, batchNo: row.batch_no,
        expiryDate: row.expiry_date, description: row.description,
        createdAt: row.created_at, updatedAt: row.updated_at,
    };
}

/** Repository for product CRUD operations */
export const ProductRepository = {
    findById(id: number): Product | null {
        const row = getDatabase().prepare('SELECT * FROM products WHERE id = ?').get(id) as ProductRow | undefined;
        return row ? mapProduct(row) : null;
    },

    findAll(params?: PaginationParams): PaginatedResponse<Product> {
        const db = getDatabase();
        const page = params?.page ?? 1;
        const limit = params?.limit ?? 50;
        const offset = (page - 1) * limit;
        const search = params?.search ?? '';

        let whereClause = '';
        const values: (string | number)[] = [];
        if (search) {
            whereClause = 'WHERE name LIKE ? OR sku LIKE ?';
            values.push(`%${search}%`, `%${search}%`);
        }

        const countRow = db.prepare(`SELECT COUNT(*) as cnt FROM products ${whereClause}`).get(...values) as { cnt: number };
        const rows = db.prepare(
            `SELECT * FROM products ${whereClause} ORDER BY name ASC LIMIT ? OFFSET ?`
        ).all(...values, limit, offset) as ProductRow[];

        return {
            items: rows.map(mapProduct),
            total: countRow.cnt,
            page, limit,
            totalPages: Math.ceil(countRow.cnt / limit),
        };
    },

    create(input: CreateProductInput): Product {
        const result = getDatabase().prepare(`
      INSERT INTO products (name, sku, hsn_code, category_id, unit_id, purchase_price,
        selling_price, gst_rate, stock_qty, low_stock_threshold, batch_no, expiry_date, description)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
            input.name, input.sku, input.hsnCode ?? '', input.categoryId, input.unitId,
            input.purchasePrice, input.sellingPrice, input.gstRate, input.stockQty,
            input.lowStockThreshold ?? 10, input.batchNo ?? '', input.expiryDate ?? null,
            input.description ?? ''
        );
        return this.findById(Number(result.lastInsertRowid))!;
    },

    update(input: UpdateProductInput): Product | null {
        const existing = this.findById(input.id);
        if (!existing) return null;

        getDatabase().prepare(`
      UPDATE products SET name=?, sku=?, hsn_code=?, category_id=?, unit_id=?,
        purchase_price=?, selling_price=?, gst_rate=?, stock_qty=?,
        low_stock_threshold=?, batch_no=?, expiry_date=?, description=?,
        updated_at=datetime('now')
      WHERE id=?
    `).run(
            input.name ?? existing.name, input.sku ?? existing.sku,
            input.hsnCode ?? existing.hsnCode, input.categoryId ?? existing.categoryId,
            input.unitId ?? existing.unitId, input.purchasePrice ?? existing.purchasePrice,
            input.sellingPrice ?? existing.sellingPrice, input.gstRate ?? existing.gstRate,
            input.stockQty ?? existing.stockQty, input.lowStockThreshold ?? existing.lowStockThreshold,
            input.batchNo ?? existing.batchNo, input.expiryDate ?? existing.expiryDate,
            input.description ?? existing.description, input.id
        );
        return this.findById(input.id);
    },

    delete(id: number): boolean {
        const result = getDatabase().prepare('DELETE FROM products WHERE id = ?').run(id);
        return result.changes > 0;
    },

    findLowStock(): Product[] {
        const rows = getDatabase().prepare(
            'SELECT * FROM products WHERE stock_qty <= low_stock_threshold ORDER BY stock_qty ASC'
        ).all() as ProductRow[];
        return rows.map(mapProduct);
    },

    adjustStock(id: number, adjustment: number): Product | null {
        getDatabase().prepare(
            'UPDATE products SET stock_qty = stock_qty + ?, updated_at = datetime(\'now\') WHERE id = ?'
        ).run(adjustment, id);
        return this.findById(id);
    },
};

/** Repository for categories */
export const CategoryRepository = {
    findAll(): Category[] {
        return getDatabase().prepare('SELECT * FROM categories ORDER BY name').all() as Category[];
    },
    create(name: string, description = ''): Category {
        const result = getDatabase().prepare('INSERT INTO categories (name, description) VALUES (?, ?)').run(name, description);
        return getDatabase().prepare('SELECT * FROM categories WHERE id = ?').get(Number(result.lastInsertRowid)) as Category;
    },
    delete(id: number): boolean {
        return getDatabase().prepare('DELETE FROM categories WHERE id = ?').run(id).changes > 0;
    },
};

/** Repository for units */
export const UnitRepository = {
    findAll(): Unit[] {
        return getDatabase().prepare('SELECT * FROM units ORDER BY name').all() as Unit[];
    },
    create(name: string, shortName = ''): Unit {
        const result = getDatabase().prepare('INSERT INTO units (name, short_name) VALUES (?, ?)').run(name, shortName);
        return getDatabase().prepare('SELECT * FROM units WHERE id = ?').get(Number(result.lastInsertRowid)) as Unit;
    },
};
