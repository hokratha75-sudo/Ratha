import { DatabaseConnection } from "./database.ts";
import { Product, ReceiptItem, Customer, Employee } from "./models.ts";
import bcrypt from "bcrypt";

const db = DatabaseConnection.getInstance();

/**
 * UserDAO
 */
export class UserDAO {
  private static SALT_ROUNDS = 10;

  public static async hashPassword(password: string): Promise<string> {
    return await bcrypt.hash(password, this.SALT_ROUNDS);
  }

  public static async comparePassword(password: string, hash: string): Promise<boolean> {
    return await bcrypt.compare(password, hash);
  }

  public static create(username: string, passwordHash: string, role: string): number {
    const result = db.prepare("INSERT INTO users (username, password, role) VALUES (?, ?, ?)")
      .run(username, passwordHash, role);
    return result.lastInsertRowid as number;
  }

  public static updatePassword(userId: number, passwordHash: string): void {
    db.prepare("UPDATE users SET password = ? WHERE id = ?").run(passwordHash, userId);
  }
}

/**
 * CustomerDAO
 */
export class CustomerDAO {
  public static getAll(): Customer[] {
    const rows = db.prepare("SELECT * FROM customers").all() as any[];
    return rows.map(r => new Customer(r.id, r.name, r.email, r.phone, r.points, r.created_at));
  }

  public static getById(id: number): Customer | null {
    const r = db.prepare("SELECT * FROM customers WHERE id = ?").get(id) as any;
    return r ? new Customer(r.id, r.name, r.email, r.phone, r.points, r.created_at) : null;
  }

  public static add(c: Customer): number {
    const result = db.prepare("INSERT INTO customers (name, email, phone, points) VALUES (?, ?, ?, ?)")
      .run(c.name, c.email, c.phone, c.points);
    return result.lastInsertRowid as number;
  }

  public static updatePoints(id: number, points: number): void {
    db.prepare("UPDATE customers SET points = points + ? WHERE id = ?").run(points, id);
  }
}

/**
 * EmployeeDAO
 */
export class EmployeeDAO {
  public static getAll(): Employee[] {
    const rows = db.prepare("SELECT * FROM employees").all() as any[];
    return rows.map(r => new Employee(r.id, r.user_id, r.name, r.hourly_rate, r.total_hours));
  }

  public static getByUserId(userId: number): Employee | null {
    const r = db.prepare("SELECT * FROM employees WHERE user_id = ?").get(userId) as any;
    return r ? new Employee(r.id, r.user_id, r.name, r.hourly_rate, r.total_hours) : null;
  }

  public static clockIn(employeeId: number): void {
    db.prepare("INSERT INTO employee_shifts (employee_id, clock_in) VALUES (?, CURRENT_TIMESTAMP)").run(employeeId);
  }

  public static clockOut(employeeId: number): void {
    const shift = db.prepare("SELECT id, clock_in FROM employee_shifts WHERE employee_id = ? AND clock_out IS NULL ORDER BY clock_in DESC LIMIT 1").get(employeeId) as any;
    if (shift) {
      db.prepare("UPDATE employee_shifts SET clock_out = CURRENT_TIMESTAMP WHERE id = ?").run(shift.id);
      
      // Calculate hours (simplified)
      const updatedShift = db.prepare("SELECT (julianday(clock_out) - julianday(clock_in)) * 24 as hours FROM employee_shifts WHERE id = ?").get(shift.id) as any;
      if (updatedShift) {
        db.prepare("UPDATE employees SET total_hours = total_hours + ? WHERE id = ?").run(updatedShift.hours, employeeId);
      }
    }
  }

  public static getPerformance(): any[] {
    return db.prepare(`
      SELECT u.id, u.username, COUNT(r.id) as sales_count, SUM(r.total) as total_revenue
      FROM users u
      LEFT JOIN receipts r ON u.id = r.cashier_id
      GROUP BY u.id
    `).all();
  }

  public static add(e: Employee, username: string, passwordHash: string): number {
    const transaction = db.transaction(() => {
      const userId = UserDAO.create(username, passwordHash, 'cashier');
      const result = db.prepare("INSERT INTO employees (user_id, name, hourly_rate, total_hours) VALUES (?, ?, ?, ?)")
        .run(userId, e.name, e.hourlyRate, e.totalHours);
      return result.lastInsertRowid as number;
    });
    return transaction();
  }
}

/**
 * ProductDAO (Data Access Object)
 * Handles all SQL operations for Products using Prepared Statements
 */
export class ProductDAO {
  
  public static searchProductById(id: number): Product | null {
    try {
      const r = db.prepare("SELECT * FROM products WHERE id = ?").get(id) as any;
      return r ? new Product(r.id, r.name, r.price, r.quantity, r.category, r.image_url) : null;
    } catch (error) {
      console.error("Database Error in searchProductById:", error);
      throw new Error("Could not fetch product from database.");
    }
  }

  public static getAll(): Product[] {
    try {
      const rows = db.prepare("SELECT * FROM products").all() as any[];
      return rows.map(r => new Product(r.id, r.name, r.price, r.quantity, r.category, r.image_url));
    } catch (error) {
      throw new Error("Failed to retrieve inventory.");
    }
  }

  public static addProduct(p: Product): number {
    try {
      const result = db.prepare("INSERT INTO products (name, price, quantity, category, image_url) VALUES (?, ?, ?, ?, ?)")
        .run(p.name, p.price, p.quantity, p.category, p.imageUrl);
      return result.lastInsertRowid as number;
    } catch (error) {
      throw new Error("Failed to add new product.");
    }
  }

  public static updateProduct(p: Product): void {
    try {
      db.prepare("UPDATE products SET name = ?, price = ?, quantity = ?, category = ?, image_url = ? WHERE id = ?")
        .run(p.name, p.price, p.quantity, p.category, p.imageUrl, p.id);
    } catch (error) {
      throw new Error("Failed to update product details.");
    }
  }

  public static deleteProduct(id: number): void {
    try {
      db.prepare("DELETE FROM products WHERE id = ?").run(id);
    } catch (error) {
      throw new Error("Failed to remove product from inventory.");
    }
  }

  public static updateStock(id: number, quantityChange: number): void {
    try {
      db.prepare("UPDATE products SET quantity = quantity + ? WHERE id = ?")
        .run(quantityChange, id);
    } catch (error) {
      throw new Error("Failed to update stock levels.");
    }
  }
}

/**
 * TransactionController (Service Logic)
 * Manages the "Sell" process and financial calculations
 */
export class TransactionController {
  
  public static calculateTotals(subtotal: number, discountPercent: number = 0) {
    const discountAmount = subtotal * (discountPercent / 100);
    const discountedSubtotal = subtotal - discountAmount;
    const vat = discountedSubtotal * 0.10; // 10% VAT
    const total = discountedSubtotal + vat;
    return { subtotal, discountAmount, vat, total };
  }

  public static processSale(items: { productId: number, quantity: number }[], cashierId: number, discountPercent: number = 0, paymentMethod: string = 'Cash', customerId: number | null = null) {
    const transaction = db.transaction(() => {
      let subtotal = 0;
      const processedItems: ReceiptItem[] = [];

      for (const item of items) {
        const product = ProductDAO.searchProductById(item.productId);
        
        if (!product) {
          throw new Error(`Product ID ${item.productId} not found.`);
        }
        
        if (!product.hasStock(item.quantity)) {
          throw new Error(`Insufficient stock for ${product.name}. Available: ${product.quantity}`);
        }

        const itemTotal = product.price * item.quantity;
        subtotal += itemTotal;

        // Update stock (Decrement)
        ProductDAO.updateStock(item.productId, -item.quantity);

        processedItems.push({
          productId: item.productId,
          quantity: item.quantity,
          priceAtSale: product.price
        });
      }

      const { discountAmount, vat, total } = this.calculateTotals(subtotal, discountPercent);

      // Create Receipt
      const receiptResult = db.prepare("INSERT INTO receipts (subtotal, discount, total, tax, payment_method, cashier_id, customer_id) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .run(subtotal, discountAmount, total, vat, paymentMethod, cashierId, customerId);
      const receiptId = receiptResult.lastInsertRowid as number;

      // Update Loyalty Points (1 point per $1 spent)
      if (customerId) {
        CustomerDAO.updatePoints(customerId, Math.floor(total));
      }

      // Create Receipt Items
      const insertItem = db.prepare("INSERT INTO receipt_items (receipt_id, product_id, quantity, price_at_sale) VALUES (?, ?, ?, ?)");
      for (const item of processedItems) {
        insertItem.run(receiptId, item.productId, item.quantity, item.priceAtSale);
      }

      return { receiptId, total, vat, subtotal, discountAmount };
    });

    try {
      return transaction();
    } catch (error: any) {
      console.error("Transaction Failed:", error);
      throw error; // Re-throw for API handler
    }
  }

  public static getHistory(): any[] {
    try {
      return db.prepare(`
        SELECT r.*, u.username as cashier_name 
        FROM receipts r 
        JOIN users u ON r.cashier_id = u.id 
        ORDER BY r.timestamp DESC
      `).all();
    } catch (error) {
      throw new Error("Failed to load sales history.");
    }
  }

  public static getDailySales(): any[] {
    try {
      return db.prepare(`
        SELECT strftime('%Y-%m-%d', timestamp) as date, SUM(total) as total
        FROM receipts
        GROUP BY date
        ORDER BY date ASC
        LIMIT 7
      `).all();
    } catch (error) {
      return [];
    }
  }
}
