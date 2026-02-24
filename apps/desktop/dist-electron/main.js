"use strict";
const electron = require("electron");
const path = require("path");
const Database = require("better-sqlite3");
const bcrypt = require("bcryptjs");
const fs = require("fs");
function runMigrations(db2) {
  db2.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT 'staff' CHECK(role IN ('admin', 'staff')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS units (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      short_name TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      sku TEXT NOT NULL DEFAULT '',
      hsn_code TEXT NOT NULL DEFAULT '',
      category_id INTEGER REFERENCES categories(id),
      unit_id INTEGER REFERENCES units(id),
      purchase_price REAL NOT NULL DEFAULT 0,
      selling_price REAL NOT NULL DEFAULT 0,
      gst_rate REAL NOT NULL DEFAULT 0,
      stock_qty REAL NOT NULL DEFAULT 0,
      low_stock_threshold REAL NOT NULL DEFAULT 10,
      batch_no TEXT NOT NULL DEFAULT '',
      expiry_date TEXT,
      description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      gstin TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      outstanding_amount REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS suppliers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      gstin TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_no TEXT NOT NULL UNIQUE,
      type TEXT NOT NULL CHECK(type IN ('sale', 'purchase', 'credit_note', 'debit_note')),
      customer_id INTEGER REFERENCES customers(id),
      supplier_id INTEGER REFERENCES suppliers(id),
      date TEXT NOT NULL,
      due_date TEXT,
      subtotal REAL NOT NULL DEFAULT 0,
      tax_amount REAL NOT NULL DEFAULT 0,
      discount_amount REAL NOT NULL DEFAULT 0,
      total REAL NOT NULL DEFAULT 0,
      amount_paid REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'sent', 'paid', 'partial', 'cancelled')),
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS invoice_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_id INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
      product_id INTEGER REFERENCES products(id),
      product_name TEXT NOT NULL DEFAULT '',
      quantity REAL NOT NULL DEFAULT 0,
      unit_price REAL NOT NULL DEFAULT 0,
      gst_rate REAL NOT NULL DEFAULT 0,
      tax_amount REAL NOT NULL DEFAULT 0,
      discount_percent REAL NOT NULL DEFAULT 0,
      discount_amount REAL NOT NULL DEFAULT 0,
      total REAL NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL DEFAULT 'other',
      amount REAL NOT NULL DEFAULT 0,
      date TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      payment_mode TEXT NOT NULL DEFAULT 'cash',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_id INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
      amount REAL NOT NULL DEFAULT 0,
      date TEXT NOT NULL,
      mode TEXT NOT NULL DEFAULT 'cash',
      reference TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ledger_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      account TEXT NOT NULL,
      debit REAL NOT NULL DEFAULT 0,
      credit REAL NOT NULL DEFAULT 0,
      date TEXT NOT NULL,
      reference_type TEXT NOT NULL DEFAULT '',
      reference_id INTEGER,
      narration TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS backups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
  const unitCount = db2.prepare("SELECT COUNT(*) as cnt FROM units").get();
  if (unitCount.cnt === 0) {
    const insertUnit = db2.prepare("INSERT INTO units (name, short_name) VALUES (?, ?)");
    const defaultUnits = [
      ["Pieces", "pcs"],
      ["Kilograms", "kg"],
      ["Grams", "g"],
      ["Litres", "L"],
      ["Metres", "m"],
      ["Box", "box"],
      ["Dozen", "dz"],
      ["Pair", "pr"],
      ["Set", "set"]
    ];
    const insertMany = db2.transaction(() => {
      for (const [name, short] of defaultUnits) {
        insertUnit.run(name, short);
      }
    });
    insertMany();
  }
  const catCount = db2.prepare("SELECT COUNT(*) as cnt FROM categories").get();
  if (catCount.cnt === 0) {
    const insertCat = db2.prepare("INSERT INTO categories (name, description) VALUES (?, ?)");
    const defaultCategories = [
      ["General", "General products"],
      ["Electronics", "Electronic items"],
      ["Clothing", "Apparel and clothing"],
      ["Food & Beverages", "Food items and beverages"],
      ["Stationery", "Office and stationery supplies"]
    ];
    const insertMany = db2.transaction(() => {
      for (const [name, desc] of defaultCategories) {
        insertCat.run(name, desc);
      }
    });
    insertMany();
  }
  const settingsCount = db2.prepare("SELECT COUNT(*) as cnt FROM settings").get();
  if (settingsCount.cnt === 0) {
    const insertSetting = db2.prepare("INSERT INTO settings (key, value) VALUES (?, ?)");
    const defaults = [
      ["businessName", "My Business"],
      ["businessAddress", ""],
      ["businessPhone", ""],
      ["businessEmail", ""],
      ["businessGstin", ""],
      ["invoicePrefix", "INV"],
      ["currencySymbol", "$"],
      ["financialYearStart", "04"],
      ["theme", "light"]
    ];
    const insertMany = db2.transaction(() => {
      for (const [key, value] of defaults) {
        insertSetting.run(key, value);
      }
    });
    insertMany();
  }
}
let db = null;
function initDatabase(dbPath) {
  if (db) return db;
  db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  runMigrations(db);
  return db;
}
function getDatabase() {
  if (!db) {
    throw new Error("Database not initialized. Call initDatabase() first.");
  }
  return db;
}
function closeDatabase() {
  if (db) {
    db.close();
    db = null;
  }
}
function getDefaultDbPath(userDataPath) {
  return path.join(userDataPath, "swp-data.db");
}
function mapRow(row) {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    role: row.role,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}
const UserRepository = {
  /** Find user by ID */
  findById(id) {
    const row = getDatabase().prepare("SELECT * FROM users WHERE id = ?").get(id);
    return row ? mapRow(row) : null;
  },
  /** Find user by username */
  findByUsername(username) {
    const row = getDatabase().prepare("SELECT * FROM users WHERE username = ?").get(username);
    return row ? mapRow(row) : null;
  },
  /** Create a new user with hashed password */
  create(input) {
    const hash = bcrypt.hashSync(input.password, 10);
    const result = getDatabase().prepare(
      "INSERT INTO users (username, password_hash, display_name, role) VALUES (?, ?, ?, ?)"
    ).run(input.username, hash, input.displayName, input.role);
    return this.findById(Number(result.lastInsertRowid));
  },
  /** Verify password for authentication */
  verifyPassword(username, password) {
    const row = getDatabase().prepare("SELECT * FROM users WHERE username = ?").get(username);
    if (!row) return null;
    if (!bcrypt.compareSync(password, row.password_hash)) return null;
    return mapRow(row);
  },
  /** List all users */
  findAll() {
    const rows = getDatabase().prepare("SELECT * FROM users ORDER BY created_at DESC").all();
    return rows.map(mapRow);
  },
  /** Count users */
  count() {
    const result = getDatabase().prepare("SELECT COUNT(*) as cnt FROM users").get();
    return result.cnt;
  }
};
function mapProduct(row) {
  return {
    id: row.id,
    name: row.name,
    sku: row.sku,
    hsnCode: row.hsn_code,
    categoryId: row.category_id,
    unitId: row.unit_id,
    purchasePrice: row.purchase_price,
    sellingPrice: row.selling_price,
    gstRate: row.gst_rate,
    stockQty: row.stock_qty,
    lowStockThreshold: row.low_stock_threshold,
    batchNo: row.batch_no,
    expiryDate: row.expiry_date,
    description: row.description,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}
const ProductRepository = {
  findById(id) {
    const row = getDatabase().prepare("SELECT * FROM products WHERE id = ?").get(id);
    return row ? mapProduct(row) : null;
  },
  findAll(params) {
    const db2 = getDatabase();
    const page = (params == null ? void 0 : params.page) ?? 1;
    const limit = (params == null ? void 0 : params.limit) ?? 50;
    const offset = (page - 1) * limit;
    const search = (params == null ? void 0 : params.search) ?? "";
    let whereClause = "";
    const values = [];
    if (search) {
      whereClause = "WHERE name LIKE ? OR sku LIKE ?";
      values.push(`%${search}%`, `%${search}%`);
    }
    const countRow = db2.prepare(`SELECT COUNT(*) as cnt FROM products ${whereClause}`).get(...values);
    const rows = db2.prepare(
      `SELECT * FROM products ${whereClause} ORDER BY name ASC LIMIT ? OFFSET ?`
    ).all(...values, limit, offset);
    return {
      items: rows.map(mapProduct),
      total: countRow.cnt,
      page,
      limit,
      totalPages: Math.ceil(countRow.cnt / limit)
    };
  },
  create(input) {
    const result = getDatabase().prepare(`
      INSERT INTO products (name, sku, hsn_code, category_id, unit_id, purchase_price,
        selling_price, gst_rate, stock_qty, low_stock_threshold, batch_no, expiry_date, description)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      input.name,
      input.sku,
      input.hsnCode ?? "",
      input.categoryId,
      input.unitId,
      input.purchasePrice,
      input.sellingPrice,
      input.gstRate,
      input.stockQty,
      input.lowStockThreshold ?? 10,
      input.batchNo ?? "",
      input.expiryDate ?? null,
      input.description ?? ""
    );
    return this.findById(Number(result.lastInsertRowid));
  },
  update(input) {
    const existing = this.findById(input.id);
    if (!existing) return null;
    getDatabase().prepare(`
      UPDATE products SET name=?, sku=?, hsn_code=?, category_id=?, unit_id=?,
        purchase_price=?, selling_price=?, gst_rate=?, stock_qty=?,
        low_stock_threshold=?, batch_no=?, expiry_date=?, description=?,
        updated_at=datetime('now')
      WHERE id=?
    `).run(
      input.name ?? existing.name,
      input.sku ?? existing.sku,
      input.hsnCode ?? existing.hsnCode,
      input.categoryId ?? existing.categoryId,
      input.unitId ?? existing.unitId,
      input.purchasePrice ?? existing.purchasePrice,
      input.sellingPrice ?? existing.sellingPrice,
      input.gstRate ?? existing.gstRate,
      input.stockQty ?? existing.stockQty,
      input.lowStockThreshold ?? existing.lowStockThreshold,
      input.batchNo ?? existing.batchNo,
      input.expiryDate ?? existing.expiryDate,
      input.description ?? existing.description,
      input.id
    );
    return this.findById(input.id);
  },
  delete(id) {
    const result = getDatabase().prepare("DELETE FROM products WHERE id = ?").run(id);
    return result.changes > 0;
  },
  findLowStock() {
    const rows = getDatabase().prepare(
      "SELECT * FROM products WHERE stock_qty <= low_stock_threshold ORDER BY stock_qty ASC"
    ).all();
    return rows.map(mapProduct);
  },
  adjustStock(id, adjustment) {
    getDatabase().prepare(
      "UPDATE products SET stock_qty = stock_qty + ?, updated_at = datetime('now') WHERE id = ?"
    ).run(adjustment, id);
    return this.findById(id);
  }
};
const CategoryRepository = {
  findAll() {
    return getDatabase().prepare("SELECT * FROM categories ORDER BY name").all();
  },
  create(name, description = "") {
    const result = getDatabase().prepare("INSERT INTO categories (name, description) VALUES (?, ?)").run(name, description);
    return getDatabase().prepare("SELECT * FROM categories WHERE id = ?").get(Number(result.lastInsertRowid));
  },
  delete(id) {
    return getDatabase().prepare("DELETE FROM categories WHERE id = ?").run(id).changes > 0;
  }
};
const UnitRepository = {
  findAll() {
    return getDatabase().prepare("SELECT * FROM units ORDER BY name").all();
  },
  create(name, shortName = "") {
    const result = getDatabase().prepare("INSERT INTO units (name, short_name) VALUES (?, ?)").run(name, shortName);
    return getDatabase().prepare("SELECT * FROM units WHERE id = ?").get(Number(result.lastInsertRowid));
  }
};
function mapInvoice(row) {
  return {
    id: row.id,
    invoiceNo: row.invoice_no,
    type: row.type,
    customerId: row.customer_id,
    supplierId: row.supplier_id,
    date: row.date,
    dueDate: row.due_date,
    subtotal: row.subtotal,
    taxAmount: row.tax_amount,
    discountAmount: row.discount_amount,
    total: row.total,
    amountPaid: row.amount_paid,
    status: row.status,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}
function mapItem(row) {
  return {
    id: row.id,
    invoiceId: row.invoice_id,
    productId: row.product_id,
    productName: row.product_name,
    quantity: row.quantity,
    unitPrice: row.unit_price,
    gstRate: row.gst_rate,
    taxAmount: row.tax_amount,
    discountPercent: row.discount_percent,
    discountAmount: row.discount_amount,
    total: row.total
  };
}
const InvoiceRepository = {
  findById(id) {
    const row = getDatabase().prepare("SELECT * FROM invoices WHERE id = ?").get(id);
    return row ? mapInvoice(row) : null;
  },
  findItems(invoiceId) {
    const rows = getDatabase().prepare("SELECT * FROM invoice_items WHERE invoice_id = ?").all(invoiceId);
    return rows.map(mapItem);
  },
  findAll(params) {
    const db2 = getDatabase();
    const page = (params == null ? void 0 : params.page) ?? 1;
    const limit = (params == null ? void 0 : params.limit) ?? 50;
    const offset = (page - 1) * limit;
    const conditions = [];
    const values = [];
    if (params == null ? void 0 : params.type) {
      conditions.push("type = ?");
      values.push(params.type);
    }
    if (params == null ? void 0 : params.status) {
      conditions.push("status = ?");
      values.push(params.status);
    }
    if (params == null ? void 0 : params.search) {
      conditions.push("invoice_no LIKE ?");
      values.push(`%${params.search}%`);
    }
    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const countRow = db2.prepare(`SELECT COUNT(*) as cnt FROM invoices ${where}`).get(...values);
    const rows = db2.prepare(`SELECT * FROM invoices ${where} ORDER BY date DESC, id DESC LIMIT ? OFFSET ?`).all(...values, limit, offset);
    return {
      items: rows.map(mapInvoice),
      total: countRow.cnt,
      page,
      limit,
      totalPages: Math.ceil(countRow.cnt / limit)
    };
  },
  /** Generate next invoice number */
  generateInvoiceNo(prefix, type) {
    const typePrefix = type === "sale" ? "S" : type === "purchase" ? "P" : type === "credit_note" ? "CN" : "DN";
    const latest = getDatabase().prepare(
      "SELECT invoice_no FROM invoices WHERE type = ? ORDER BY id DESC LIMIT 1"
    ).get(type);
    let nextNum = 1;
    if (latest) {
      const match = latest.invoice_no.match(/(\d+)$/);
      if (match == null ? void 0 : match[1]) nextNum = parseInt(match[1], 10) + 1;
    }
    return `${prefix}-${typePrefix}-${String(nextNum).padStart(5, "0")}`;
  },
  /** Create invoice with items in a transaction */
  create(input, invoiceNo) {
    const db2 = getDatabase();
    const insertInvoice = db2.transaction(() => {
      let subtotal = 0;
      let taxAmount = 0;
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
      const result = db2.prepare(`
        INSERT INTO invoices (invoice_no, type, customer_id, supplier_id, date, due_date,
          subtotal, tax_amount, discount_amount, total, amount_paid, status, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'draft', ?)
      `).run(
        invoiceNo,
        input.type,
        input.customerId ?? null,
        input.supplierId ?? null,
        input.date,
        input.dueDate ?? null,
        subtotal,
        taxAmount,
        discountAmount,
        total,
        input.notes ?? ""
      );
      const invoiceId2 = Number(result.lastInsertRowid);
      const itemStmt = db2.prepare(`
        INSERT INTO invoice_items (invoice_id, product_id, product_name, quantity,
          unit_price, gst_rate, tax_amount, discount_percent, discount_amount, total)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const item of calculatedItems) {
        const product = db2.prepare("SELECT name FROM products WHERE id = ?").get(item.productId);
        itemStmt.run(
          invoiceId2,
          item.productId,
          (product == null ? void 0 : product.name) ?? "",
          item.quantity,
          item.unitPrice,
          item.gstRate,
          item.lineTax,
          item.discountPct,
          item.discountAmt,
          item.lineTotal
        );
      }
      return invoiceId2;
    });
    const invoiceId = insertInvoice();
    return this.findById(invoiceId);
  },
  delete(id) {
    return getDatabase().prepare("DELETE FROM invoices WHERE id = ?").run(id).changes > 0;
  },
  /** Get sales total for date range */
  getSalesTotal(filter) {
    const result = getDatabase().prepare(
      "SELECT COALESCE(SUM(total), 0) as total FROM invoices WHERE type = 'sale' AND date BETWEEN ? AND ?"
    ).get(filter.startDate, filter.endDate);
    return result.total;
  },
  /** Get purchases total for date range */
  getPurchasesTotal(filter) {
    const result = getDatabase().prepare(
      "SELECT COALESCE(SUM(total), 0) as total FROM invoices WHERE type = 'purchase' AND date BETWEEN ? AND ?"
    ).get(filter.startDate, filter.endDate);
    return result.total;
  },
  /** Get monthly sales aggregation */
  getMonthlySales(year) {
    const rows = getDatabase().prepare(`
      SELECT strftime('%m', date) as month, COALESCE(SUM(total), 0) as amount
      FROM invoices WHERE type = 'sale' AND strftime('%Y', date) = ?
      GROUP BY strftime('%m', date) ORDER BY month
    `).all(String(year));
    return rows;
  },
  /** Get recent invoices */
  getRecent(limit = 10) {
    const rows = getDatabase().prepare(
      "SELECT * FROM invoices ORDER BY created_at DESC LIMIT ?"
    ).all(limit);
    return rows.map(mapInvoice);
  }
};
const PaymentRepository = {
  create(invoiceId, amount, date, mode, reference = "") {
    const db2 = getDatabase();
    const result = db2.prepare(
      "INSERT INTO payments (invoice_id, amount, date, mode, reference) VALUES (?, ?, ?, ?, ?)"
    ).run(invoiceId, amount, date, mode, reference);
    db2.prepare(`
      UPDATE invoices SET amount_paid = amount_paid + ?,
        status = CASE WHEN amount_paid + ? >= total THEN 'paid' ELSE 'partial' END,
        updated_at = datetime('now')
      WHERE id = ?
    `).run(amount, amount, invoiceId);
    return db2.prepare("SELECT * FROM payments WHERE id = ?").get(Number(result.lastInsertRowid));
  },
  findByInvoice(invoiceId) {
    return getDatabase().prepare("SELECT * FROM payments WHERE invoice_id = ? ORDER BY date DESC").all(invoiceId);
  }
};
function mapCustomer(row) {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    email: row.email,
    gstin: row.gstin,
    address: row.address,
    outstandingAmount: row.outstanding_amount,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}
const CustomerRepository = {
  findById(id) {
    const row = getDatabase().prepare("SELECT * FROM customers WHERE id = ?").get(id);
    return row ? mapCustomer(row) : null;
  },
  findAll(params) {
    const db2 = getDatabase();
    const page = (params == null ? void 0 : params.page) ?? 1;
    const limit = (params == null ? void 0 : params.limit) ?? 50;
    const offset = (page - 1) * limit;
    const search = (params == null ? void 0 : params.search) ?? "";
    let where = "";
    const values = [];
    if (search) {
      where = "WHERE name LIKE ? OR phone LIKE ?";
      values.push(`%${search}%`, `%${search}%`);
    }
    const cnt = db2.prepare(`SELECT COUNT(*) as cnt FROM customers ${where}`).get(...values).cnt;
    const rows = db2.prepare(`SELECT * FROM customers ${where} ORDER BY name LIMIT ? OFFSET ?`).all(...values, limit, offset);
    return { items: rows.map(mapCustomer), total: cnt, page, limit, totalPages: Math.ceil(cnt / limit) };
  },
  create(input) {
    const result = getDatabase().prepare(
      "INSERT INTO customers (name, phone, email, gstin, address) VALUES (?, ?, ?, ?, ?)"
    ).run(input.name, input.phone ?? "", input.email ?? "", input.gstin ?? "", input.address ?? "");
    return this.findById(Number(result.lastInsertRowid));
  },
  update(id, input) {
    const existing = this.findById(id);
    if (!existing) return null;
    getDatabase().prepare(`
      UPDATE customers SET name=?, phone=?, email=?, gstin=?, address=?, updated_at=datetime('now') WHERE id=?
    `).run(
      input.name ?? existing.name,
      input.phone ?? existing.phone,
      input.email ?? existing.email,
      input.gstin ?? existing.gstin,
      input.address ?? existing.address,
      id
    );
    return this.findById(id);
  },
  delete(id) {
    return getDatabase().prepare("DELETE FROM customers WHERE id = ?").run(id).changes > 0;
  },
  count() {
    return getDatabase().prepare("SELECT COUNT(*) as cnt FROM customers").get().cnt;
  }
};
const SupplierRepository = {
  findById(id) {
    const row = getDatabase().prepare("SELECT * FROM suppliers WHERE id = ?").get(id);
    return row ?? null;
  },
  findAll(params) {
    const db2 = getDatabase();
    const page = (params == null ? void 0 : params.page) ?? 1;
    const limit = (params == null ? void 0 : params.limit) ?? 50;
    const offset = (page - 1) * limit;
    const search = (params == null ? void 0 : params.search) ?? "";
    let where = "";
    const values = [];
    if (search) {
      where = "WHERE name LIKE ? OR phone LIKE ?";
      values.push(`%${search}%`, `%${search}%`);
    }
    const cnt = db2.prepare(`SELECT COUNT(*) as cnt FROM suppliers ${where}`).get(...values).cnt;
    const rows = db2.prepare(`SELECT * FROM suppliers ${where} ORDER BY name LIMIT ? OFFSET ?`).all(...values, limit, offset);
    return { items: rows, total: cnt, page, limit, totalPages: Math.ceil(cnt / limit) };
  },
  create(input) {
    const result = getDatabase().prepare(
      "INSERT INTO suppliers (name, phone, email, gstin, address) VALUES (?, ?, ?, ?, ?)"
    ).run(input.name, input.phone ?? "", input.email ?? "", input.gstin ?? "", input.address ?? "");
    return this.findById(Number(result.lastInsertRowid));
  },
  update(id, input) {
    const existing = this.findById(id);
    if (!existing) return null;
    getDatabase().prepare(`
      UPDATE suppliers SET name=?, phone=?, email=?, gstin=?, address=?, updated_at=datetime('now') WHERE id=?
    `).run(
      input.name ?? existing.name,
      input.phone ?? existing.phone,
      input.email ?? existing.email,
      input.gstin ?? existing.gstin,
      input.address ?? existing.address,
      id
    );
    return this.findById(id);
  },
  delete(id) {
    return getDatabase().prepare("DELETE FROM suppliers WHERE id = ?").run(id).changes > 0;
  }
};
const ExpenseRepository = {
  findAll(filter) {
    if (filter) {
      return getDatabase().prepare(
        "SELECT * FROM expenses WHERE date BETWEEN ? AND ? ORDER BY date DESC"
      ).all(filter.startDate, filter.endDate);
    }
    return getDatabase().prepare("SELECT * FROM expenses ORDER BY date DESC").all();
  },
  create(input) {
    const result = getDatabase().prepare(
      "INSERT INTO expenses (category, amount, date, description, payment_mode) VALUES (?, ?, ?, ?, ?)"
    ).run(input.category, input.amount, input.date, input.description ?? "", input.paymentMode ?? "cash");
    return getDatabase().prepare("SELECT * FROM expenses WHERE id = ?").get(Number(result.lastInsertRowid));
  },
  getTotal(filter) {
    const result = getDatabase().prepare(
      "SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE date BETWEEN ? AND ?"
    ).get(filter.startDate, filter.endDate);
    return result.total;
  },
  getBreakdown(filter) {
    const rows = getDatabase().prepare(
      "SELECT category, SUM(amount) as total FROM expenses WHERE date BETWEEN ? AND ? GROUP BY category"
    ).all(filter.startDate, filter.endDate);
    const result = {};
    for (const row of rows) {
      result[row.category] = row.total;
    }
    return result;
  },
  delete(id) {
    return getDatabase().prepare("DELETE FROM expenses WHERE id = ?").run(id).changes > 0;
  }
};
const LedgerRepository = {
  create(entry) {
    const result = getDatabase().prepare(`
      INSERT INTO ledger_entries (account, debit, credit, date, reference_type, reference_id, narration)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      entry.account,
      entry.debit,
      entry.credit,
      entry.date,
      entry.referenceType,
      entry.referenceId,
      entry.narration
    );
    return getDatabase().prepare("SELECT * FROM ledger_entries WHERE id = ?").get(Number(result.lastInsertRowid));
  },
  findAll(filter) {
    if (filter) {
      return getDatabase().prepare(
        "SELECT * FROM ledger_entries WHERE date BETWEEN ? AND ? ORDER BY date DESC, id DESC"
      ).all(filter.startDate, filter.endDate);
    }
    return getDatabase().prepare("SELECT * FROM ledger_entries ORDER BY date DESC, id DESC").all();
  }
};
const SettingsRepository = {
  get(key) {
    const row = getDatabase().prepare("SELECT value FROM settings WHERE key = ?").get(key);
    return (row == null ? void 0 : row.value) ?? null;
  },
  set(key, value) {
    getDatabase().prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)").run(key, value);
  },
  getAll() {
    const rows = getDatabase().prepare("SELECT * FROM settings").all();
    const map = {};
    for (const row of rows) {
      map[row.key] = row.value;
    }
    return {
      businessName: map["businessName"] ?? "My Business",
      businessAddress: map["businessAddress"] ?? "",
      businessPhone: map["businessPhone"] ?? "",
      businessEmail: map["businessEmail"] ?? "",
      businessGstin: map["businessGstin"] ?? "",
      invoicePrefix: map["invoicePrefix"] ?? "INV",
      currencySymbol: map["currencySymbol"] ?? "$",
      financialYearStart: map["financialYearStart"] ?? "04",
      theme: map["theme"] ?? "light"
    };
  },
  updateAll(settings) {
    const db2 = getDatabase();
    const update = db2.transaction(() => {
      for (const [key, value] of Object.entries(settings)) {
        if (value !== void 0) {
          db2.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)").run(key, String(value));
        }
      }
    });
    update();
  }
};
function registerIpcHandlers() {
  electron.ipcMain.handle("auth:login", (_e, username, password) => {
    const user = UserRepository.verifyPassword(username, password);
    if (!user) return { success: false, error: "Invalid credentials" };
    return { success: true, data: user };
  });
  electron.ipcMain.handle("auth:register", (_e, input) => {
    try {
      const user = UserRepository.create(input);
      return { success: true, data: user };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Registration failed";
      return { success: false, error: message };
    }
  });
  electron.ipcMain.handle("auth:user-count", () => {
    return UserRepository.count();
  });
  electron.ipcMain.handle("products:list", (_e, params) => {
    return ProductRepository.findAll(params);
  });
  electron.ipcMain.handle("products:get", (_e, id) => {
    return ProductRepository.findById(id);
  });
  electron.ipcMain.handle("products:create", (_e, input) => {
    return ProductRepository.create(input);
  });
  electron.ipcMain.handle("products:update", (_e, input) => {
    return ProductRepository.update(input);
  });
  electron.ipcMain.handle("products:delete", (_e, id) => {
    return ProductRepository.delete(id);
  });
  electron.ipcMain.handle("products:low-stock", () => {
    return ProductRepository.findLowStock();
  });
  electron.ipcMain.handle("products:adjust-stock", (_e, id, adjustment) => {
    return ProductRepository.adjustStock(id, adjustment);
  });
  electron.ipcMain.handle("categories:list", () => {
    return CategoryRepository.findAll();
  });
  electron.ipcMain.handle("categories:create", (_e, name, description) => {
    return CategoryRepository.create(name, description);
  });
  electron.ipcMain.handle("units:list", () => {
    return UnitRepository.findAll();
  });
  electron.ipcMain.handle("customers:list", (_e, params) => {
    return CustomerRepository.findAll(params);
  });
  electron.ipcMain.handle("customers:get", (_e, id) => {
    return CustomerRepository.findById(id);
  });
  electron.ipcMain.handle("customers:create", (_e, input) => {
    return CustomerRepository.create(input);
  });
  electron.ipcMain.handle("customers:update", (_e, input) => {
    const { id, ...rest } = input;
    return CustomerRepository.update(id, rest);
  });
  electron.ipcMain.handle("customers:delete", (_e, id) => {
    return CustomerRepository.delete(id);
  });
  electron.ipcMain.handle("customers:count", () => {
    return CustomerRepository.count();
  });
  electron.ipcMain.handle("suppliers:list", (_e, params) => {
    return SupplierRepository.findAll(params);
  });
  electron.ipcMain.handle("suppliers:create", (_e, input) => {
    return SupplierRepository.create(input);
  });
  electron.ipcMain.handle("suppliers:delete", (_e, id) => {
    return SupplierRepository.delete(id);
  });
  electron.ipcMain.handle("suppliers:update", (_e, input) => {
    const { id, ...rest } = input;
    return SupplierRepository.update(id, rest);
  });
  electron.ipcMain.handle("invoices:list", (_e, params) => {
    return InvoiceRepository.findAll(params);
  });
  electron.ipcMain.handle("invoices:get", (_e, id) => {
    return InvoiceRepository.findById(id);
  });
  electron.ipcMain.handle("invoices:get-items", (_e, invoiceId) => {
    return InvoiceRepository.findItems(invoiceId);
  });
  electron.ipcMain.handle("invoices:create", (_e, input, prefix) => {
    const invoiceNo = InvoiceRepository.generateInvoiceNo(prefix, input.type);
    return InvoiceRepository.create(input, invoiceNo);
  });
  electron.ipcMain.handle("invoices:delete", (_e, id) => {
    return InvoiceRepository.delete(id);
  });
  electron.ipcMain.handle("invoices:recent", (_e, limit) => {
    return InvoiceRepository.getRecent(limit);
  });
  electron.ipcMain.handle("invoices:sales-total", (_e, filter) => {
    return InvoiceRepository.getSalesTotal(filter);
  });
  electron.ipcMain.handle("invoices:purchases-total", (_e, filter) => {
    return InvoiceRepository.getPurchasesTotal(filter);
  });
  electron.ipcMain.handle("invoices:monthly-sales", (_e, year) => {
    return InvoiceRepository.getMonthlySales(year);
  });
  electron.ipcMain.handle("payments:create", (_e, invoiceId, amount, date, mode, reference) => {
    return PaymentRepository.create(invoiceId, amount, date, mode, reference);
  });
  electron.ipcMain.handle("payments:by-invoice", (_e, invoiceId) => {
    return PaymentRepository.findByInvoice(invoiceId);
  });
  electron.ipcMain.handle("expenses:list", (_e, filter) => {
    return ExpenseRepository.findAll(filter);
  });
  electron.ipcMain.handle("expenses:create", (_e, input) => {
    return ExpenseRepository.create(input);
  });
  electron.ipcMain.handle("expenses:total", (_e, filter) => {
    return ExpenseRepository.getTotal(filter);
  });
  electron.ipcMain.handle("expenses:breakdown", (_e, filter) => {
    return ExpenseRepository.getBreakdown(filter);
  });
  electron.ipcMain.handle("expenses:delete", (_e, id) => {
    return ExpenseRepository.delete(id);
  });
  electron.ipcMain.handle("settings:get-all", () => {
    return SettingsRepository.getAll();
  });
  electron.ipcMain.handle("settings:update", (_e, settings) => {
    SettingsRepository.updateAll(settings);
    return SettingsRepository.getAll();
  });
  electron.ipcMain.handle("ledger:list", (_e, filter) => {
    return LedgerRepository.findAll(filter);
  });
  electron.ipcMain.handle("backup:create", async () => {
    const result = await electron.dialog.showSaveDialog({
      title: "Save Backup",
      defaultPath: `swp-backup-${(/* @__PURE__ */ new Date()).toISOString().split("T")[0]}.db`,
      filters: [{ name: "SQLite Database", extensions: ["db"] }]
    });
    if (result.canceled || !result.filePath) return { success: false };
    const srcPath = getDefaultDbPath(electron.app.getPath("userData"));
    fs.copyFileSync(srcPath, result.filePath);
    return { success: true, path: result.filePath };
  });
  electron.ipcMain.handle("backup:restore", async () => {
    const result = await electron.dialog.showOpenDialog({
      title: "Restore Backup",
      filters: [{ name: "SQLite Database", extensions: ["db"] }],
      properties: ["openFile"]
    });
    if (result.canceled || result.filePaths.length === 0) return { success: false };
    const destPath = getDefaultDbPath(electron.app.getPath("userData"));
    fs.copyFileSync(result.filePaths[0], destPath);
    return { success: true, message: "Backup restored. Please restart the application." };
  });
}
electron.app.disableHardwareAcceleration();
let mainWindow = null;
function createWindow() {
  mainWindow = new electron.BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    title: "SWP - Business Accounting",
    icon: path.join(__dirname, "../public/icon.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
      // Required for better-sqlite3 native module via preload
    },
    show: false,
    // Show after ready-to-show
    titleBarStyle: "hiddenInset",
    backgroundColor: "#0a0a0f"
  });
  mainWindow.once("ready-to-show", () => {
    mainWindow == null ? void 0 : mainWindow.show();
  });
  if (process.env["VITE_DEV_SERVER_URL"]) {
    mainWindow.loadURL(process.env["VITE_DEV_SERVER_URL"]);
  } else {
    mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));
  }
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}
electron.app.whenReady().then(() => {
  const dbPath = getDefaultDbPath(electron.app.getPath("userData"));
  initDatabase(dbPath);
  registerIpcHandlers();
  createWindow();
  electron.app.on("activate", () => {
    if (electron.BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});
electron.app.on("window-all-closed", () => {
  closeDatabase();
  if (process.platform !== "darwin") {
    electron.app.quit();
  }
});
electron.app.on("web-contents-created", (_, contents) => {
  contents.setWindowOpenHandler(() => {
    return { action: "deny" };
  });
});
