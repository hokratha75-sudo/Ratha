import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  ShoppingCart, 
  Package, 
  History, 
  LogOut, 
  Plus, 
  Trash2, 
  Search, 
  Printer, 
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  User,
  Settings,
  Download,
  TrendingUp,
  CreditCard,
  Percent,
  Upload,
  Users,
  Clock,
  Wallet,
  UsersRound
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';
import { InvoicePrinter } from './services/InvoicePrinter';

// Types
interface Product {
  id: number;
  name: string;
  price: number;
  quantity: number;
  category: string;
  imageUrl?: string;
}

interface User {
  id: number;
  username: string;
  role: 'admin' | 'cashier';
}

interface Customer {
  id: number;
  name: string;
  email: string;
  phone: string;
  points: number;
}

interface Employee {
  id: number;
  userId: number;
  name: string;
  hourlyRate: number;
  totalHours: number;
}

interface CartItem extends Product {
  cartQuantity: number;
}

interface Receipt {
  id: number;
  total: number;
  tax: number;
  timestamp: string;
  cashier_name: string;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<'pos' | 'inventory' | 'history' | 'analytics' | 'crm' | 'employees'>('pos');
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [analyticsData, setAnalyticsData] = useState<any[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [employeePerformance, setEmployeePerformance] = useState<any[]>([]);
  const [isLoginOpen, setIsLoginOpen] = useState(true);
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // POS State
  const [discountPercent, setDiscountPercent] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'Card' | 'Mobile' | 'Contactless'>('Cash');
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);

  // Inventory Modal State
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Employee Modal State
  const [isEmployeeModalOpen, setIsEmployeeModalOpen] = useState(false);
  const [employeeForm, setEmployeeForm] = useState({ name: '', username: '', password: '', hourlyRate: '0' });

  useEffect(() => {
    if (user) {
      fetchProducts();
      fetchReceipts();
      fetchAnalytics();
      fetchCustomers();
      fetchEmployees();
      fetchEmployeePerformance();
    }
  }, [user]);

  const fetchProducts = async () => {
    const res = await fetch('/api/products');
    const data = await res.json();
    setProducts(data);
  };

  const fetchCustomers = async () => {
    const res = await fetch('/api/customers');
    const data = await res.json();
    setCustomers(data);
  };

  const fetchEmployees = async () => {
    const res = await fetch('/api/employees');
    const data = await res.json();
    setEmployees(data);
  };

  const fetchEmployeePerformance = async () => {
    const res = await fetch('/api/employees/performance');
    const data = await res.json();
    setEmployeePerformance(data);
  };

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/employees', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(employeeForm)
    });
    if (res.ok) {
      setSuccess('Employee added successfully');
      setIsEmployeeModalOpen(false);
      setEmployeeForm({ name: '', username: '', password: '', hourlyRate: '0' });
      fetchEmployees();
      setTimeout(() => setSuccess(null), 3000);
    } else {
      const data = await res.json();
      setError(data.error || 'Failed to add employee');
    }
  };

  const fetchReceipts = async () => {
    const res = await fetch('/api/receipts');
    const data = await res.json();
    setReceipts(data);
  };

  const fetchAnalytics = async () => {
    const res = await fetch('/api/analytics/daily-sales');
    const data = await res.json();
    setAnalyticsData(data);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(loginForm)
    });
    if (res.ok) {
      const userData = await res.json();
      setUser(userData);
      setIsLoginOpen(false);
      setError(null);
    } else {
      setError('Invalid username or password');
    }
  };

  const addToCart = (product: Product) => {
    if (product.quantity <= 0) {
      setError('Product out of stock');
      return;
    }
    
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        if (existing.cartQuantity >= product.quantity) {
          setError('Cannot add more than available stock');
          return prev;
        }
        return prev.map(item => 
          item.id === product.id 
            ? { ...item, cartQuantity: item.cartQuantity + 1 } 
            : item
        );
      }
      return [...prev, { ...product, cartQuantity: 1 }];
    });
  };

  const removeFromCart = (productId: number) => {
    setCart(prev => prev.filter(item => item.id !== productId));
  };

  const updateCartQuantity = (productId: number, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === productId) {
        const newQty = item.cartQuantity + delta;
        if (newQty > 0 && newQty <= item.quantity) {
          return { ...item, cartQuantity: newQty };
        }
      }
      return item;
    }));
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    
    const res = await fetch('/api/sell', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: cart.map(item => ({ productId: item.id, quantity: item.cartQuantity })),
        cashierId: user?.id,
        discountPercent,
        paymentMethod,
        customerId: selectedCustomerId
      })
    });

    if (res.ok) {
      const result = await res.json();
      setSuccess('Transaction completed successfully!');
      setCart([]);
      setDiscountPercent(0);
      setSelectedCustomerId(null);
      fetchProducts();
      fetchReceipts();
      fetchAnalytics();
      fetchCustomers();
      fetchEmployeePerformance();
      const printJob = {
        items: cart.map(item => ({
          name: item.name,
          quantity: item.cartQuantity,
          price: item.price
        })),
        subtotal: result.subtotal || 0,
        tax: result.vat || result.tax || 0,
        total: result.total || 0,
        cashierName: user?.username || 'Unknown',
        receiptId: result.receiptId.toString().padStart(6, '0')
      };

      // Mimics PrinterJob.printDialog()
      if (InvoicePrinter.showPrintDialog(printJob)) {
        console.log("Print job sent to dialog successfully.");
      }

      setPaymentMethod('Cash');
      setTimeout(() => setSuccess(null), 3000);
    } else {
      const data = await res.json();
      setError(data.error || 'Checkout failed');
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const method = editingProduct?.id ? 'PUT' : 'POST';
    const url = editingProduct?.id ? `/api/products/${editingProduct.id}` : '/api/products';
    
    const formData = new FormData();
    formData.append('name', editingProduct?.name || '');
    formData.append('category', editingProduct?.category || '');
    formData.append('price', (editingProduct?.price || 0).toString());
    formData.append('quantity', (editingProduct?.quantity || 0).toString());
    if (editingProduct?.imageUrl) {
      formData.append('imageUrl', editingProduct.imageUrl);
    }
    if (selectedFile) {
      formData.append('image', selectedFile);
    }

    const res = await fetch(url, {
      method,
      body: formData
    });

    if (res.ok) {
      setIsProductModalOpen(false);
      setEditingProduct(null);
      setSelectedFile(null);
      fetchProducts();
      setSuccess('Product saved successfully');
      setTimeout(() => setSuccess(null), 3000);
    } else {
      const data = await res.json();
      setError(data.error || 'Failed to save product');
    }
  };

  const deleteProduct = async (id: number) => {
    if (!confirm('Are you sure you want to delete this product?')) return;
    const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
    if (res.ok) {
      fetchProducts();
    }
  };

  const handleExportCSV = () => {
    if (products.length === 0) {
      setError('No inventory data to export');
      setTimeout(() => setError(null), 3000);
      return;
    }

    const headers = ['ID', 'Name', 'Category', 'Price', 'Stock'];
    const csvRows = [
      headers.join(','),
      ...products.map(p => [
        p.id,
        `"${p.name.replace(/"/g, '""')}"`,
        `"${p.category.replace(/"/g, '""')}"`,
        p.price.toFixed(2),
        p.quantity
      ].join(','))
    ];

    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `inventory_export_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    setSuccess('Inventory exported to CSV successfully');
    setTimeout(() => setSuccess(null), 3000);
  };

  const handlePrintHistory = async (receiptId: number) => {
    const res = await fetch(`/api/receipts/${receiptId}`);
    if (res.ok) {
      const data = await res.json();
      const printJob = {
        items: data.items.map((item: any) => ({
          name: item.name,
          quantity: item.quantity,
          price: item.price_at_sale
        })),
        subtotal: (data.total || 0) - (data.tax || 0),
        tax: data.tax || 0,
        total: data.total || 0,
        cashierName: data.cashier_name || 'System',
        receiptId: data.id.toString().padStart(6, '0')
      };

      InvoicePrinter.showPrintDialog(printJob);
    }
  };

  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.cartQuantity), 0);
  const discountAmount = subtotal * (discountPercent / 100);
  const discountedSubtotal = subtotal - discountAmount;
  const tax = discountedSubtotal * 0.10;
  const total = discountedSubtotal + tax;

  const filteredProducts = products.filter(p => {
    const name = p.name || '';
    const category = p.category || '';
    const query = searchQuery.toLowerCase();
    return name.toLowerCase().includes(query) || category.toLowerCase().includes(query);
  });

  if (isLoginOpen) {
    return (
      <div className="min-h-screen bg-[#E4E3E0] flex items-center justify-center p-4 font-sans">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden border border-black/5"
        >
          <div className="bg-black p-8 text-white">
            <h1 className="text-3xl font-bold tracking-tighter italic font-serif">MarketMaster Pro</h1>
            <p className="text-white/60 text-sm mt-2 uppercase tracking-widest font-mono">System Authentication</p>
          </div>
          <form onSubmit={handleLogin} className="p-8 space-y-6">
            {error && (
              <div className="bg-red-50 text-red-600 p-4 rounded-xl flex items-center gap-3 text-sm border border-red-100">
                <AlertCircle size={18} />
                {error}
              </div>
            )}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-black/40 ml-1">Username</label>
              <input 
                type="text" 
                required
                className="w-full bg-[#F5F5F3] border-none rounded-xl p-4 focus:ring-2 focus:ring-black transition-all"
                placeholder="Enter username"
                value={loginForm.username}
                onChange={e => setLoginForm({ ...loginForm, username: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-black/40 ml-1">Password</label>
              <input 
                type="password" 
                required
                className="w-full bg-[#F5F5F3] border-none rounded-xl p-4 focus:ring-2 focus:ring-black transition-all"
                placeholder="Enter password"
                value={loginForm.password}
                onChange={e => setLoginForm({ ...loginForm, password: e.target.value })}
              />
            </div>
            <button 
              type="submit"
              className="w-full bg-black text-white rounded-xl p-4 font-bold hover:bg-black/90 transition-all transform active:scale-[0.98]"
            >
              Sign In
            </button>
            <div className="text-center">
              <p className="text-xs text-black/30 font-mono">DEFAULT: admin / admin123</p>
            </div>
          </form>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#E4E3E0] flex font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-black text-white flex flex-col border-r border-black">
        <div className="p-6 border-bottom border-white/10">
          <h2 className="text-xl font-bold italic font-serif tracking-tight">MarketMaster</h2>
          <div className="flex items-center gap-2 mt-4 p-2 bg-white/5 rounded-lg">
            <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-xs font-bold">
              {user?.username[0].toUpperCase()}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-medium truncate">{user?.username}</p>
              <p className="text-[10px] uppercase tracking-widest text-white/40">{user?.role}</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          <button 
            onClick={() => setView('pos')}
            className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${view === 'pos' ? 'bg-white text-black' : 'hover:bg-white/10 text-white/60'}`}
          >
            <ShoppingCart size={20} />
            <span className="text-sm font-medium">Point of Sale</span>
          </button>
          
          {user?.role === 'admin' && (
            <button 
              onClick={() => setView('inventory')}
              className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${view === 'inventory' ? 'bg-white text-black' : 'hover:bg-white/10 text-white/60'}`}
            >
              <Package size={20} />
              <span className="text-sm font-medium">Inventory</span>
            </button>
          )}

          <button 
            onClick={() => setView('history')}
            className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${view === 'history' ? 'bg-white text-black' : 'hover:bg-white/10 text-white/60'}`}
          >
            <History size={20} />
            <span className="text-sm font-medium">Transactions</span>
          </button>

          <button 
            onClick={() => setView('crm')}
            className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${view === 'crm' ? 'bg-white text-black' : 'hover:bg-white/10 text-white/60'}`}
          >
            <UsersRound size={20} />
            <span className="text-sm font-medium">CRM</span>
          </button>

          {user?.role === 'admin' && (
            <button 
              onClick={() => setView('employees')}
              className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${view === 'employees' ? 'bg-white text-black' : 'hover:bg-white/10 text-white/60'}`}
            >
              <Users size={20} />
              <span className="text-sm font-medium">Employees</span>
            </button>
          )}

          {user?.role === 'admin' && (
            <button 
              onClick={() => setView('analytics')}
              className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${view === 'analytics' ? 'bg-white text-black' : 'hover:bg-white/10 text-white/60'}`}
            >
              <TrendingUp size={20} />
              <span className="text-sm font-medium">Analytics</span>
            </button>
          )}
        </nav>

        <div className="p-4 border-t border-white/10">
          <button 
            onClick={() => setUser(null)}
            className="w-full flex items-center gap-3 p-3 rounded-xl text-red-400 hover:bg-red-400/10 transition-all"
          >
            <LogOut size={20} />
            <span className="text-sm font-medium">Log Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-20 bg-white border-b border-black/5 flex items-center justify-between px-8">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold tracking-tight text-black capitalize">{view.replace('_', ' ')}</h1>
            {success && (
              <motion.div 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center gap-2 text-emerald-600 text-sm font-medium bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100"
              >
                <CheckCircle2 size={16} />
                {success}
              </motion.div>
            )}
          </div>
          
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-black/30" size={18} />
              <input 
                type="text" 
                placeholder="Search products..."
                className="bg-[#F5F5F3] border-none rounded-full pl-10 pr-4 py-2 text-sm focus:ring-2 focus:ring-black w-64 transition-all"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </header>

        {/* View Content */}
        <div className={`flex-1 p-8 ${view === 'pos' ? 'overflow-hidden' : 'overflow-auto'}`}>
          {view === 'pos' && (
            <div className="flex gap-8 h-full">
              {/* Product Grid */}
              <div className="flex-1 space-y-6 overflow-y-auto pr-4 custom-scrollbar">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {filteredProducts.map(product => (
                    <motion.button
                      key={product.id}
                      whileHover={{ y: -8, scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => addToCart(product)}
                      disabled={product.quantity <= 0}
                      className={`text-left bg-white p-6 rounded-3xl border border-black/5 shadow-sm transition-all group ${product.quantity <= 0 ? 'opacity-50 grayscale cursor-not-allowed' : 'hover:shadow-xl hover:border-black/20'}`}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-[10px] uppercase tracking-widest font-bold text-black/30 font-mono">{product.category}</span>
                        <span className="text-xs font-mono font-bold bg-black/5 px-2 py-1 rounded">Stock: {product.quantity}</span>
                      </div>
                      {product.imageUrl && (
                        <div className="aspect-square w-full mb-4 overflow-hidden rounded-xl bg-[#F5F5F3]">
                          <img 
                            src={product.imageUrl} 
                            alt={product.name} 
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      )}
                      <h3 className="font-bold text-lg mb-1 truncate">{product.name}</h3>
                      <p className="text-2xl font-light font-mono">${(product.price || 0).toFixed(2)}</p>
                      <div className="mt-4 flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity">
                        <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                          Add to cart <ChevronRight size={14} />
                        </span>
                      </div>
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Cart Sidebar */}
              <div className="w-96 bg-white rounded-3xl border border-black/5 shadow-xl flex flex-col overflow-hidden h-full">
                <div className="p-6 border-b border-black/5 bg-black text-white">
                  <h2 className="text-xl font-bold flex items-center gap-2">
                    <ShoppingCart size={20} />
                    Current Order
                  </h2>
                </div>
                
                <div className="flex-1 overflow-auto p-4 space-y-4">
                  {cart.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-black/20 space-y-4">
                      <ShoppingCart size={48} strokeWidth={1} />
                      <p className="font-medium">Cart is empty</p>
                    </div>
                  ) : (
                    cart.map(item => (
                      <div key={item.id} className="flex items-center gap-4 p-4 rounded-2xl bg-black/[0.03] border border-black/[0.02] group hover:bg-black/[0.05] transition-colors">
                        <div className="flex-1">
                          <h4 className="font-bold text-sm truncate">{item.name}</h4>
                          <p className="text-xs font-mono text-black/40">${(item.price || 0).toFixed(2)} / unit</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => updateCartQuantity(item.id, -1)}
                            className="w-8 h-8 rounded-full bg-white flex items-center justify-center hover:bg-black hover:text-white transition-all shadow-sm"
                          >
                            -
                          </button>
                          <span className="w-8 text-center font-bold font-mono">{item.cartQuantity}</span>
                          <button 
                            onClick={() => updateCartQuantity(item.id, 1)}
                            className="w-8 h-8 rounded-full bg-white flex items-center justify-center hover:bg-black hover:text-white transition-all shadow-sm"
                          >
                            +
                          </button>
                        </div>
                        <button 
                          onClick={() => removeFromCart(item.id)}
                          className="p-2 text-black/20 hover:text-red-500 transition-colors"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    ))
                  )}
                </div>

                <div className="p-6 bg-[#F5F5F3] border-t border-black/5 space-y-4">
                  <div className="space-y-4 text-sm">
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest font-bold text-black/40 flex items-center gap-1">
                        <UsersRound size={12} /> Customer (Loyalty)
                      </label>
                      <select 
                        className="w-full bg-white border-none rounded-xl p-2 text-sm focus:ring-2 focus:ring-black/5"
                        value={selectedCustomerId || ''}
                        onChange={(e) => setSelectedCustomerId(e.target.value ? parseInt(e.target.value) : null)}
                      >
                        <option value="">Guest Customer</option>
                        {customers.map(c => (
                          <option key={c.id} value={c.id}>{c.name} ({c.points} pts)</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest font-bold text-black/40 flex items-center gap-1">
                        <Percent size={12} /> Discount (%)
                      </label>
                      <input 
                        type="number" 
                        min="0" 
                        max="100"
                        value={discountPercent}
                        onChange={(e) => setDiscountPercent(Math.min(100, Math.max(0, parseInt(e.target.value) || 0)))}
                        className="w-full bg-[#F5F5F3] border-none rounded-xl p-2 font-mono text-sm focus:ring-2 focus:ring-black/5"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest font-bold text-black/40 flex items-center gap-1">
                        <CreditCard size={12} /> Payment Method
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {(['Cash', 'Card', 'Mobile', 'Contactless'] as const).map((method) => (
                          <button
                            key={method}
                            onClick={() => setPaymentMethod(method)}
                            className={`py-2 rounded-xl text-xs font-bold transition-all ${paymentMethod === method ? 'bg-black text-white shadow-md' : 'bg-[#F5F5F3] text-black/40 hover:bg-black/5'}`}
                          >
                            {method}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="pt-4 space-y-2 border-t border-black/5">
                      <div className="flex justify-between text-black/40">
                        <span>Subtotal</span>
                        <span className="font-mono">${(subtotal || 0).toFixed(2)}</span>
                      </div>
                      {discountAmount > 0 && (
                        <div className="flex justify-between text-emerald-600">
                          <span>Discount ({discountPercent}%)</span>
                          <span className="font-mono">-${(discountAmount || 0).toFixed(2)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-black/40">
                        <span>VAT (10%)</span>
                        <span className="font-mono">${(tax || 0).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-xl font-bold pt-2 border-t border-black/10">
                        <span>Total</span>
                        <span className="font-mono">${(total || 0).toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                  
                  <button 
                    onClick={handleCheckout}
                    disabled={cart.length === 0}
                    className="w-full bg-black text-white rounded-2xl p-4 font-bold flex items-center justify-center gap-2 hover:bg-black/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg active:scale-[0.98]"
                  >
                    Complete Sale
                    <ChevronRight size={20} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {view === 'inventory' && (
            <div className="bg-white rounded-3xl border border-black/5 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-black/5 flex justify-between items-center">
                <h2 className="text-xl font-bold">Product Management</h2>
                <div className="flex gap-2">
                  <button 
                    onClick={handleExportCSV}
                    className="bg-white text-black border border-black/10 px-4 py-2 rounded-full text-sm font-bold flex items-center gap-2 hover:bg-black/5 transition-all"
                  >
                    <Download size={18} />
                    Export CSV
                  </button>
                  <button 
                    onClick={() => {
                      setEditingProduct({ name: '', price: 0, quantity: 0, category: '' });
                      setIsProductModalOpen(true);
                    }}
                    className="bg-black text-white px-4 py-2 rounded-full text-sm font-bold flex items-center gap-2 hover:bg-black/80 transition-all"
                  >
                    <Plus size={18} />
                    Add Product
                  </button>
                </div>
              </div>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F5F5F3] text-[10px] uppercase tracking-widest font-bold text-black/40">
                    <th className="p-4 pl-8">ID</th>
                    <th className="p-4">Product Name</th>
                    <th className="p-4">Category</th>
                    <th className="p-4">Price</th>
                    <th className="p-4">Stock</th>
                    <th className="p-4 pr-8 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {filteredProducts.map(product => (
                    <tr key={product.id} className="hover:bg-[#F5F5F3]/50 transition-colors group">
                      <td className="p-4 pl-8 font-mono text-xs text-black/30">#{product.id}</td>
                      <td className="p-4 font-bold">
                        <div className="flex items-center gap-3">
                          {product.imageUrl ? (
                            <img 
                              src={product.imageUrl} 
                              alt={product.name} 
                              className="w-10 h-10 rounded-lg object-cover bg-[#F5F5F3]"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-lg bg-[#F5F5F3] flex items-center justify-center text-black/10">
                              <Package size={16} />
                            </div>
                          )}
                          <span>{product.name}</span>
                        </div>
                      </td>
                      <td className="p-4">
                        <span className="text-xs font-bold bg-black/5 px-2 py-1 rounded uppercase tracking-wider">{product.category}</span>
                      </td>
                      <td className="p-4 font-mono">${(product.price || 0).toFixed(2)}</td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${product.quantity < 10 ? 'bg-red-500 animate-pulse' : 'bg-emerald-500'}`} />
                          <span className="font-mono">{product.quantity}</span>
                        </div>
                      </td>
                      <td className="p-4 pr-8 text-right">
                        <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button 
                            onClick={() => {
                              setEditingProduct(product);
                              setIsProductModalOpen(true);
                            }}
                            className="p-2 hover:bg-black hover:text-white rounded-lg transition-all"
                          >
                            <Settings size={18} />
                          </button>
                          <button 
                            onClick={() => deleteProduct(product.id)}
                            className="p-2 hover:bg-red-500 hover:text-white rounded-lg transition-all"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {view === 'history' && (
            <div className="bg-white rounded-3xl border border-black/5 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-black/5">
                <h2 className="text-xl font-bold">Transaction History</h2>
              </div>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F5F5F3] text-[10px] uppercase tracking-widest font-bold text-black/40">
                    <th className="p-4 pl-8">Receipt ID</th>
                    <th className="p-4">Date & Time</th>
                    <th className="p-4">Cashier</th>
                    <th className="p-4">Tax</th>
                    <th className="p-4">Total</th>
                    <th className="p-4 pr-8 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {receipts.map(receipt => (
                    <tr key={receipt.id} className="hover:bg-[#F5F5F3]/50 transition-colors">
                      <td className="p-4 pl-8 font-mono font-bold">#{receipt.id.toString().padStart(6, '0')}</td>
                      <td className="p-4 text-sm text-black/60">
                        {new Date(receipt.timestamp).toLocaleString()}
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <User size={14} className="text-black/30" />
                          <span className="text-sm font-medium">{receipt.cashier_name}</span>
                        </div>
                      </td>
                      <td className="p-4 font-mono text-sm text-black/40">${(receipt.tax || 0).toFixed(2)}</td>
                      <td className="p-4 font-mono font-bold">${(receipt.total || 0).toFixed(2)}</td>
                      <td className="p-4 pr-8 text-right">
                        <button 
                          onClick={() => handlePrintHistory(receipt.id)}
                          className="p-2 hover:bg-black hover:text-white rounded-lg transition-all"
                        >
                          <Printer size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {view === 'crm' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold">Customer Directory</h2>
                <button 
                  onClick={() => {
                    // Add customer logic could go here
                    const name = prompt('Customer Name:');
                    const email = prompt('Customer Email:');
                    const phone = prompt('Customer Phone:');
                    if (name) {
                      fetch('/api/customers', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ name, email, phone })
                      }).then(() => fetchCustomers());
                    }
                  }}
                  className="bg-black text-white px-6 py-2 rounded-xl font-bold hover:bg-black/90 transition-all flex items-center gap-2"
                >
                  <Plus size={18} />
                  Add Customer
                </button>
              </div>
              <div className="bg-white rounded-3xl border border-black/5 shadow-sm overflow-hidden">
                <table className="w-full text-left">
                  <thead className="bg-black text-white">
                    <tr>
                      <th className="p-4 text-xs font-bold uppercase tracking-widest">Name</th>
                      <th className="p-4 text-xs font-bold uppercase tracking-widest">Contact</th>
                      <th className="p-4 text-xs font-bold uppercase tracking-widest">Loyalty Points</th>
                      <th className="p-4 text-xs font-bold uppercase tracking-widest">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/5">
                    {customers.map(customer => (
                      <tr key={customer.id} className="hover:bg-black/[0.02] transition-all">
                        <td className="p-4">
                          <p className="font-bold">{customer.name}</p>
                          <p className="text-xs text-black/40">ID: #{customer.id.toString().padStart(4, '0')}</p>
                        </td>
                        <td className="p-4">
                          <p className="text-sm">{customer.email}</p>
                          <p className="text-xs text-black/40">{customer.phone}</p>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <div className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-xs font-bold">
                              {customer.points} pts
                            </div>
                          </div>
                        </td>
                        <td className="p-4 text-sm text-black/40">
                          {new Date(customer.createdAt || '').toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {view === 'employees' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold">Employee Management</h2>
                <button 
                  onClick={() => setIsEmployeeModalOpen(true)}
                  className="bg-black text-white px-6 py-2 rounded-xl font-bold hover:bg-black/90 transition-all flex items-center gap-2"
                >
                  <Plus size={18} />
                  Add Employee
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white p-8 rounded-3xl border border-black/5 shadow-sm">
                  <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                    <Clock size={20} />
                    Shift Management
                  </h2>
                  <div className="space-y-4">
                    {employees.map(emp => (
                      <div key={emp.id} className="flex items-center justify-between p-4 bg-[#F5F5F3] rounded-2xl">
                        <div>
                          <p className="font-bold">{emp.name}</p>
                          <p className="text-[10px] text-black/40 font-mono">User: {employeePerformance.find(p => p.id === emp.userId)?.username || 'N/A'}</p>
                          <p className="text-xs text-black/40">Rate: ${emp.hourlyRate}/hr | Total: {emp.totalHours.toFixed(1)}h</p>
                        </div>
                        <div className="flex gap-2">
                          <button 
                            onClick={() => {
                              const newPass = prompt(`Enter new password for ${emp.name}:`);
                              if (newPass) {
                                fetch('/api/employees/update-password', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ userId: emp.userId, newPassword: newPass })
                                }).then(() => {
                                  setSuccess('Password updated successfully');
                                  setTimeout(() => setSuccess(null), 3000);
                                });
                              }
                            }}
                            className="bg-black text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-black/80 transition-all"
                          >
                            Change Password
                          </button>
                          <button 
                            onClick={() => {
                              fetch('/api/employees/clock-in', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ employeeId: emp.id })
                              }).then(() => {
                                setSuccess(`${emp.name} clocked in`);
                                setTimeout(() => setSuccess(null), 3000);
                              });
                            }}
                            className="bg-emerald-500 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-emerald-600 transition-all"
                          >
                            Clock In
                          </button>
                          <button 
                            onClick={() => {
                              fetch('/api/employees/clock-out', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ employeeId: emp.id })
                              }).then(() => {
                                setSuccess(`${emp.name} clocked out`);
                                setTimeout(() => setSuccess(null), 3000);
                                fetchEmployees();
                              });
                            }}
                            className="bg-red-500 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-red-600 transition-all"
                          >
                            Clock Out
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="bg-white p-8 rounded-3xl border border-black/5 shadow-sm">
                  <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                    <TrendingUp size={20} />
                    Sales Performance
                  </h2>
                  <div className="space-y-4">
                    {employeePerformance.map((perf, idx) => (
                      <div key={idx} className="flex items-center justify-between p-4 border-b border-black/5">
                        <div>
                          <p className="font-bold capitalize">{perf.username}</p>
                          <p className="text-xs text-black/40">{perf.sales_count} Transactions</p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono font-bold">${perf.total_revenue?.toFixed(2) || '0.00'}</p>
                          <div className="w-24 h-1 bg-black/5 rounded-full mt-1 overflow-hidden">
                            <div 
                              className="h-full bg-black" 
                              style={{ width: `${Math.min((perf.total_revenue / 1000) * 100, 100)}%` }} 
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
          {view === 'analytics' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-3xl border border-black/5 shadow-sm">
                  <p className="text-[10px] uppercase tracking-widest font-bold text-black/40 mb-1">Total Revenue</p>
                  <h3 className="text-3xl font-bold font-mono">
                    ${analyticsData.reduce((sum, d) => sum + d.total, 0).toFixed(2)}
                  </h3>
                </div>
                <div className="bg-white p-6 rounded-3xl border border-black/5 shadow-sm">
                  <p className="text-[10px] uppercase tracking-widest font-bold text-black/40 mb-1">Total Transactions</p>
                  <h3 className="text-3xl font-bold font-mono">{receipts.length}</h3>
                </div>
                <div className="bg-white p-6 rounded-3xl border border-black/5 shadow-sm">
                  <p className="text-[10px] uppercase tracking-widest font-bold text-black/40 mb-1">Avg. Ticket</p>
                  <h3 className="text-3xl font-bold font-mono">
                    ${(receipts.reduce((sum, r) => sum + r.total, 0) / (receipts.length || 1)).toFixed(2)}
                  </h3>
                </div>
              </div>

              <div className="bg-white p-8 rounded-3xl border border-black/5 shadow-sm">
                <div className="flex justify-between items-center mb-8">
                  <h2 className="text-xl font-bold">Daily Sales Performance</h2>
                  <div className="flex items-center gap-2 text-xs font-bold text-black/40">
                    <div className="w-3 h-3 rounded-full bg-black" />
                    Revenue ($)
                  </div>
                </div>
                <div className="h-[400px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analyticsData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                      <XAxis 
                        dataKey="date" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fontSize: 12, fill: '#999' }}
                        dy={10}
                      />
                      <YAxis 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fontSize: 12, fill: '#999' }}
                      />
                      <Tooltip 
                        cursor={{ fill: '#f5f5f3' }}
                        contentStyle={{ 
                          borderRadius: '16px', 
                          border: 'none', 
                          boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
                          padding: '12px'
                        }}
                      />
                      <Bar 
                        dataKey="total" 
                        fill="#000" 
                        radius={[8, 8, 0, 0]} 
                        barSize={40}
                      >
                        {analyticsData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={index === analyticsData.length - 1 ? '#000' : '#333'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Employee Modal */}
      <AnimatePresence>
        {isEmployeeModalOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="bg-black p-6 text-white flex justify-between items-center">
                <h3 className="text-xl font-bold">Add New Employee</h3>
                <button onClick={() => setIsEmployeeModalOpen(false)} className="text-white/60 hover:text-white">✕</button>
              </div>
              <form onSubmit={handleAddEmployee} className="p-8 space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-widest font-bold text-black/40 ml-1">Full Name</label>
                  <input 
                    type="text" 
                    required
                    className="w-full bg-[#F5F5F3] border-none rounded-xl p-3 focus:ring-2 focus:ring-black transition-all"
                    value={employeeForm.name}
                    onChange={e => setEmployeeForm({ ...employeeForm, name: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-widest font-bold text-black/40 ml-1">Username</label>
                  <input 
                    type="text" 
                    required
                    className="w-full bg-[#F5F5F3] border-none rounded-xl p-3 focus:ring-2 focus:ring-black transition-all"
                    value={employeeForm.username}
                    onChange={e => setEmployeeForm({ ...employeeForm, username: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-widest font-bold text-black/40 ml-1">Password</label>
                  <input 
                    type="password" 
                    required
                    className="w-full bg-[#F5F5F3] border-none rounded-xl p-3 focus:ring-2 focus:ring-black transition-all"
                    value={employeeForm.password}
                    onChange={e => setEmployeeForm({ ...employeeForm, password: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-widest font-bold text-black/40 ml-1">Hourly Rate ($)</label>
                  <input 
                    type="number" 
                    step="0.01"
                    required
                    className="w-full bg-[#F5F5F3] border-none rounded-xl p-3 focus:ring-2 focus:ring-black transition-all"
                    value={employeeForm.hourlyRate}
                    onChange={e => setEmployeeForm({ ...employeeForm, hourlyRate: e.target.value })}
                  />
                </div>
                <div className="pt-4 flex gap-3">
                  <button 
                    type="button"
                    onClick={() => setIsEmployeeModalOpen(false)}
                    className="flex-1 bg-[#F5F5F3] text-black rounded-xl p-3 font-bold hover:bg-black/5 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 bg-black text-white rounded-xl p-3 font-bold hover:bg-black/90 transition-all"
                  >
                    Create Account
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {isProductModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsProductModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="bg-black p-6 text-white">
                <h3 className="text-xl font-bold">{editingProduct?.id ? 'Edit Product' : 'Add New Product'}</h3>
              </div>
              <form onSubmit={handleSaveProduct} className="p-8 space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <div className="col-span-2 space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-black/40">Product Name</label>
                    <input 
                      type="text" 
                      required
                      className="w-full bg-[#F5F5F3] border-none rounded-xl p-4 focus:ring-2 focus:ring-black"
                      value={editingProduct?.name || ''}
                      onChange={e => setEditingProduct({ ...editingProduct, name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-black/40">Category</label>
                    <input 
                      type="text" 
                      required
                      className="w-full bg-[#F5F5F3] border-none rounded-xl p-4 focus:ring-2 focus:ring-black"
                      value={editingProduct?.category || ''}
                      onChange={e => setEditingProduct({ ...editingProduct, category: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-black/40">Price ($)</label>
                    <input 
                      type="number" 
                      step="0.01"
                      required
                      className="w-full bg-[#F5F5F3] border-none rounded-xl p-4 focus:ring-2 focus:ring-black"
                      value={editingProduct?.price || ''}
                      onChange={e => setEditingProduct({ ...editingProduct, price: parseFloat(e.target.value) })}
                    />
                  </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-wider text-black/40">Stock Quantity</label>
                      <input 
                        type="number" 
                        required
                        className="w-full bg-[#F5F5F3] border-none rounded-xl p-4 focus:ring-2 focus:ring-black"
                        value={editingProduct?.quantity || ''}
                        onChange={e => setEditingProduct({ ...editingProduct, quantity: parseInt(e.target.value) })}
                      />
                    </div>
                    <div className="col-span-2 space-y-2">
                      <label className="text-xs font-bold uppercase tracking-wider text-black/40">Product Image</label>
                      <div className="flex gap-4 items-center">
                        <div className="flex-1">
                          <input 
                            type="file" 
                            accept="image/*"
                            className="hidden"
                            id="product-image-upload"
                            onChange={e => setSelectedFile(e.target.files?.[0] || null)}
                          />
                          <label 
                            htmlFor="product-image-upload"
                            className="flex items-center justify-center gap-2 w-full bg-[#F5F5F3] border-2 border-dashed border-black/10 rounded-xl p-4 cursor-pointer hover:border-black/20 transition-all"
                          >
                            <Upload size={18} className="text-black/40" />
                            <span className="text-sm font-medium text-black/60">
                              {selectedFile ? selectedFile.name : 'Upload Image'}
                            </span>
                          </label>
                        </div>
                        <div className="text-center text-black/20 font-bold">OR</div>
                        <div className="flex-1">
                          <input 
                            type="text" 
                            className="w-full bg-[#F5F5F3] border-none rounded-xl p-4 focus:ring-2 focus:ring-black"
                            placeholder="Image URL"
                            value={editingProduct?.imageUrl || ''}
                            onChange={e => setEditingProduct({ ...editingProduct, imageUrl: e.target.value })}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                <div className="flex gap-4 pt-4">
                  <button 
                    type="button"
                    onClick={() => setIsProductModalOpen(false)}
                    className="flex-1 bg-[#F5F5F3] text-black rounded-xl p-4 font-bold hover:bg-black/5 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 bg-black text-white rounded-xl p-4 font-bold hover:bg-black/90 transition-all shadow-lg"
                  >
                    Save Product
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
