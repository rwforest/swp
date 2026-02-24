"use strict";
const electron = require("electron");
const api = {
  // ─── Auth ─────────────────────────────────────────
  auth: {
    login: (username, password) => electron.ipcRenderer.invoke("auth:login", username, password),
    register: (input) => electron.ipcRenderer.invoke("auth:register", input),
    getUserCount: () => electron.ipcRenderer.invoke("auth:user-count")
  },
  // ─── Products ─────────────────────────────────────
  products: {
    list: (params) => electron.ipcRenderer.invoke("products:list", params),
    get: (id) => electron.ipcRenderer.invoke("products:get", id),
    create: (input) => electron.ipcRenderer.invoke("products:create", input),
    update: (input) => electron.ipcRenderer.invoke("products:update", input),
    delete: (id) => electron.ipcRenderer.invoke("products:delete", id),
    getLowStock: () => electron.ipcRenderer.invoke("products:low-stock"),
    adjustStock: (id, adjustment) => electron.ipcRenderer.invoke("products:adjust-stock", id, adjustment)
  },
  // ─── Categories ───────────────────────────────────
  categories: {
    list: () => electron.ipcRenderer.invoke("categories:list"),
    create: (name, description) => electron.ipcRenderer.invoke("categories:create", name, description)
  },
  // ─── Units ────────────────────────────────────────
  units: {
    list: () => electron.ipcRenderer.invoke("units:list")
  },
  // ─── Customers ────────────────────────────────────
  customers: {
    list: (params) => electron.ipcRenderer.invoke("customers:list", params),
    get: (id) => electron.ipcRenderer.invoke("customers:get", id),
    create: (input) => electron.ipcRenderer.invoke("customers:create", input),
    update: (input) => electron.ipcRenderer.invoke("customers:update", input),
    delete: (id) => electron.ipcRenderer.invoke("customers:delete", id),
    count: () => electron.ipcRenderer.invoke("customers:count")
  },
  // ─── Suppliers ────────────────────────────────────
  suppliers: {
    list: (params) => electron.ipcRenderer.invoke("suppliers:list", params),
    create: (input) => electron.ipcRenderer.invoke("suppliers:create", input),
    update: (input) => electron.ipcRenderer.invoke("suppliers:update", input),
    delete: (id) => electron.ipcRenderer.invoke("suppliers:delete", id)
  },
  // ─── Invoices ─────────────────────────────────────
  invoices: {
    list: (params) => electron.ipcRenderer.invoke("invoices:list", params),
    get: (id) => electron.ipcRenderer.invoke("invoices:get", id),
    getItems: (invoiceId) => electron.ipcRenderer.invoke("invoices:get-items", invoiceId),
    create: (input, prefix) => electron.ipcRenderer.invoke("invoices:create", input, prefix),
    delete: (id) => electron.ipcRenderer.invoke("invoices:delete", id),
    getRecent: (limit) => electron.ipcRenderer.invoke("invoices:recent", limit),
    getSalesTotal: (filter) => electron.ipcRenderer.invoke("invoices:sales-total", filter),
    getPurchasesTotal: (filter) => electron.ipcRenderer.invoke("invoices:purchases-total", filter),
    getMonthlySales: (year) => electron.ipcRenderer.invoke("invoices:monthly-sales", year)
  },
  // ─── Payments ─────────────────────────────────────
  payments: {
    create: (invoiceId, amount, date, mode, reference) => electron.ipcRenderer.invoke("payments:create", invoiceId, amount, date, mode, reference),
    byInvoice: (invoiceId) => electron.ipcRenderer.invoke("payments:by-invoice", invoiceId)
  },
  // ─── Expenses ─────────────────────────────────────
  expenses: {
    list: (filter) => electron.ipcRenderer.invoke("expenses:list", filter),
    create: (input) => electron.ipcRenderer.invoke("expenses:create", input),
    getTotal: (filter) => electron.ipcRenderer.invoke("expenses:total", filter),
    getBreakdown: (filter) => electron.ipcRenderer.invoke("expenses:breakdown", filter),
    delete: (id) => electron.ipcRenderer.invoke("expenses:delete", id)
  },
  // ─── Ledger ───────────────────────────────────────
  ledger: {
    getAll: (filter) => electron.ipcRenderer.invoke("ledger:list", filter)
  },
  // ─── Settings ─────────────────────────────────────
  settings: {
    getAll: () => electron.ipcRenderer.invoke("settings:get-all"),
    update: (settings) => electron.ipcRenderer.invoke("settings:update", settings)
  },
  // ─── Backup ───────────────────────────────────────
  backup: {
    create: () => electron.ipcRenderer.invoke("backup:create"),
    restore: () => electron.ipcRenderer.invoke("backup:restore")
  }
};
electron.contextBridge.exposeInMainWorld("api", api);
