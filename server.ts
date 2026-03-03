import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import multer from "multer";
import fs from "fs";
import { DatabaseConnection } from "./server/database.ts";
import { ProductDAO, TransactionController, CustomerDAO, EmployeeDAO, UserDAO } from "./server/controllers.ts";
import { Product, Customer, Employee } from "./server/models.ts";
import bcrypt from "bcrypt";

const db = DatabaseConnection.getInstance();

// Multer configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ storage });

// Seed default admin if not exists
const seedUsers = async () => {
  try {
    const users = db.prepare("SELECT * FROM users").all() as any[];
    
    // Helper to check if password is likely a bcrypt hash
    // Bcrypt hashes are 60 chars long and start with $2
    const isHashed = (pass: string) => typeof pass === 'string' && pass.length === 60 && pass.startsWith('$2');

    if (users.length === 0) {
      console.log("Seeding default users...");
      const adminHash = await bcrypt.hash("admin123", 10);
      const cashierHash = await bcrypt.hash("cashier123", 10);
      db.prepare("INSERT INTO users (username, password, role) VALUES (?, ?, ?)").run("admin", adminHash, "admin");
      db.prepare("INSERT INTO users (username, password, role) VALUES (?, ?, ?)").run("cashier", cashierHash, "cashier");
      console.log("Default users seeded.");
    } else {
      // Update existing plain text passwords
      let updatedCount = 0;
      for (const user of users) {
        if (!isHashed(user.password)) {
          console.log(`Hashing plain text password for user: ${user.username}`);
          const newHash = await bcrypt.hash(user.password, 10);
          db.prepare("UPDATE users SET password = ? WHERE id = ?").run(newHash, user.id);
          updatedCount++;
        }
      }
      if (updatedCount > 0) console.log(`Updated ${updatedCount} plain text passwords to hashes.`);
    }
  } catch (error) {
    console.error("Error during user seeding:", error);
  }
};
seedUsers();

// Seed products if empty
const productCount = db.prepare("SELECT COUNT(*) as count FROM products").get() as { count: number };
if (productCount.count === 0) {
  ProductDAO.addProduct(new Product(null, "Milk 1L", 1.50, 50, "Dairy"));
  ProductDAO.addProduct(new Product(null, "Bread", 2.00, 30, "Bakery"));
  ProductDAO.addProduct(new Product(null, "Eggs 12pk", 3.50, 20, "Dairy"));
  ProductDAO.addProduct(new Product(null, "Apple (kg)", 2.50, 100, "Produce"));
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use("/uploads", express.static(path.join(process.cwd(), "public", "uploads")));

  // API Routes using Controllers (The "Controller Layer")
  
  app.post("/api/login", async (req, res) => {
    try {
      const username = req.body.username?.trim();
      const password = req.body.password?.trim(); // Trim password to prevent accidental whitespace issues
      
      console.log(`Login attempt for username: "${username}"`);
      
      if (!username || !password) {
        return res.status(400).json({ error: "Username and password are required" });
      }

      // Case-insensitive lookup
      const user = db.prepare("SELECT id, username, password, role FROM users WHERE LOWER(username) = LOWER(?)").get(username) as any;
      
      if (!user) {
        console.log(`Login failed: User "${username}" not found.`);
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const isMatch = await UserDAO.comparePassword(password, user.password);
      if (isMatch) {
        console.log(`Login successful for user: ${user.username}`);
        const { password: _, ...userWithoutPassword } = user;
        res.json(userWithoutPassword);
      } else {
        console.log(`Login failed: Incorrect password for user "${user.username}". Input length: ${password.length}. Hash starts with: ${user.password.substring(0, 10)}...`);
        res.status(401).json({ error: "Invalid credentials" });
      }
    } catch (e: any) {
      console.error(`Login error for ${req.body.username}:`, e);
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/products", (req, res) => {
    try {
      res.json(ProductDAO.getAll());
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/products", upload.single("image"), (req, res) => {
    try {
      const { name, price, quantity, category } = req.body;
      let imageUrl = req.body.imageUrl;
      
      if (req.file) {
        imageUrl = `/uploads/${req.file.filename}`;
      }

      const id = ProductDAO.addProduct(new Product(null, name, parseFloat(price), parseInt(quantity), category, imageUrl));
      res.json({ id });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.put("/api/products/:id", upload.single("image"), (req, res) => {
    try {
      const { name, price, quantity, category } = req.body;
      let imageUrl = req.body.imageUrl;

      if (req.file) {
        imageUrl = `/uploads/${req.file.filename}`;
      }

      ProductDAO.updateProduct(new Product(parseInt(req.params.id), name, parseFloat(price), parseInt(quantity), category, imageUrl));
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.delete("/api/products/:id", (req, res) => {
    try {
      ProductDAO.deleteProduct(parseInt(req.params.id));
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.post("/api/sell", (req, res) => {
    try {
      const { items, cashierId, discountPercent, paymentMethod, customerId } = req.body;
      const result = TransactionController.processSale(items, cashierId, discountPercent, paymentMethod, customerId);
      res.json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // CRM Routes
  app.get("/api/customers", (req, res) => {
    res.json(CustomerDAO.getAll());
  });

  app.post("/api/customers", (req, res) => {
    const { name, email, phone } = req.body;
    const id = CustomerDAO.add(new Customer(null, name, email, phone));
    res.json({ id });
  });

  // Employee Routes
  app.get("/api/employees", (req, res) => {
    res.json(EmployeeDAO.getAll());
  });

  app.post("/api/employees", async (req, res) => {
    try {
      const { name, hourlyRate } = req.body;
      const username = req.body.username?.trim();
      const password = req.body.password?.trim(); // Trim password during creation
      
      if (!username || !password) {
        return res.status(400).json({ error: "Username and password are required" });
      }

      // Check for existing username (case-insensitive)
      const existing = db.prepare("SELECT id FROM users WHERE LOWER(username) = LOWER(?)").get(username);
      if (existing) {
        return res.status(400).json({ error: "Username already exists" });
      }

      console.log(`Creating employee: ${name} (username: ${username})`);
      const passwordHash = await UserDAO.hashPassword(password);
      const id = EmployeeDAO.add(new Employee(null, 0, name, parseFloat(hourlyRate)), username, passwordHash);
      console.log(`Employee created with ID: ${id}`);
      res.json({ id });
    } catch (e: any) {
      console.error(`Error creating employee ${req.body.username}:`, e);
      res.status(400).json({ error: e.message });
    }
  });

  app.post("/api/employees/update-password", async (req, res) => {
    try {
      const { userId } = req.body;
      const newPassword = req.body.newPassword?.trim(); // Trim new password
      const passwordHash = await UserDAO.hashPassword(newPassword);
      UserDAO.updatePassword(userId, passwordHash);
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.post("/api/employees/clock-in", (req, res) => {
    const { employeeId } = req.body;
    EmployeeDAO.clockIn(employeeId);
    res.json({ success: true });
  });

  app.post("/api/employees/clock-out", (req, res) => {
    const { employeeId } = req.body;
    EmployeeDAO.clockOut(employeeId);
    res.json({ success: true });
  });

  app.get("/api/employees/performance", (req, res) => {
    res.json(EmployeeDAO.getPerformance());
  });

  app.get("/api/analytics/daily-sales", (req, res) => {
    try {
      res.json(TransactionController.getDailySales());
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/receipts", (req, res) => {
    res.json(TransactionController.getHistory());
  });

  // Vite middleware
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, "dist")));
    app.get("*", (req, res) => res.sendFile(path.resolve(__dirname, "dist", "index.html")));
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
