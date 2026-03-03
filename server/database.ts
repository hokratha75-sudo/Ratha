import Database from "better-sqlite3";

export class DatabaseConnection {
  private static instance: Database.Database;

  public static getInstance(): Database.Database {
    if (!DatabaseConnection.instance) {
      DatabaseConnection.instance = new Database("supermarket.db");
      this.initialize();
    }
    return DatabaseConnection.instance;
  }

  private static initialize() {
    const db = DatabaseConnection.instance;
    db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE,
        password TEXT,
        role TEXT CHECK(role IN ('admin', 'cashier'))
      );

      CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        price REAL NOT NULL,
        quantity INTEGER NOT NULL,
        category TEXT,
        image_url TEXT
      );

      CREATE TABLE IF NOT EXISTS receipts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        subtotal REAL NOT NULL DEFAULT 0,
        discount REAL NOT NULL DEFAULT 0,
        tax REAL NOT NULL,
        total REAL NOT NULL,
        payment_method TEXT DEFAULT 'Cash',
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        cashier_id INTEGER,
        FOREIGN KEY(cashier_id) REFERENCES users(id)
      );

      CREATE TABLE IF NOT EXISTS receipt_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        receipt_id INTEGER,
        product_id INTEGER,
        quantity INTEGER,
        price_at_sale REAL,
        FOREIGN KEY(receipt_id) REFERENCES receipts(id),
        FOREIGN KEY(product_id) REFERENCES products(id)
      );

      CREATE TABLE IF NOT EXISTS customers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE,
        phone TEXT,
        points INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS employees (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER UNIQUE,
        name TEXT NOT NULL,
        hourly_rate REAL DEFAULT 0,
        total_hours REAL DEFAULT 0,
        FOREIGN KEY(user_id) REFERENCES users(id)
      );

      CREATE TABLE IF NOT EXISTS employee_shifts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        employee_id INTEGER,
        clock_in DATETIME DEFAULT CURRENT_TIMESTAMP,
        clock_out DATETIME,
        FOREIGN KEY(employee_id) REFERENCES employees(id)
      );
    `);

    // Migration: Add missing columns to receipts if they don't exist
    const tableInfo = db.prepare("PRAGMA table_info(receipts)").all() as any[];
    const columns = tableInfo.map(c => c.name);
    
    if (!columns.includes('subtotal')) {
      db.exec("ALTER TABLE receipts ADD COLUMN subtotal REAL NOT NULL DEFAULT 0");
    }
    if (!columns.includes('discount')) {
      db.exec("ALTER TABLE receipts ADD COLUMN discount REAL NOT NULL DEFAULT 0");
    }
    if (!columns.includes('payment_method')) {
      db.exec("ALTER TABLE receipts ADD COLUMN payment_method TEXT DEFAULT 'Cash'");
    }
    if (!columns.includes('customer_id')) {
      db.exec("ALTER TABLE receipts ADD COLUMN customer_id INTEGER");
    }

    // Migration for products table
    const productTableInfo = db.prepare("PRAGMA table_info(products)").all() as any[];
    const productColumns = productTableInfo.map(c => c.name);
    if (!productColumns.includes('image_url')) {
      db.exec("ALTER TABLE products ADD COLUMN image_url TEXT");
    }
  }
}
