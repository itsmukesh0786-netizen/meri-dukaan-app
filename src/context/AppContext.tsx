import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import {
  DEFAULT_SHOP_ID,
  User,
  Product,
  Customer,
  Sale,
  Expense,
  ShopSettings,
  CartItem,
  PaymentMode,
  UserRole,
  calculateCartTotals,
  generateInvoiceNumber,
  hashPin,
  hasPermission,
  resolveBillSlogan,
} from '../utils/billing';
import {
  INITIAL_SETTINGS,
  createBlankShopSettings,
} from '../data/seedData';

import {
  AppReleaseInfo,
  RemoteFeatureFlag,
  compareVersions,
  isUpdateMandatory,
  validateDatabaseIntegrity,
} from '../utils/versionCheck';
import {
  DEFAULT_UPI_ID,
  DEFAULT_UPI_PAYEE_NAME,
  EffectiveSubscriptionStatus,
  PAID_PLAN_OPTIONS,
  PaidPlanOptionId,
  PaymentRequest,
  TestModeState,
  UserSubscription,
  canUseTestMode,
  createActivatedSubscription,
  createDefaultTrialSubscription,
  evaluateSubscriptionAccess,
  formatLocalDate,
  isOwnerEmail,
  isPrivilegedOwnerAdmin,
  resolveEffectiveUpiConfig,
  syncPaymentRejectionOptional,
  syncPaymentRequestOptional,
  syncSubscriptionApprovalOptional,
  validateUpiId,
  validateUtrNumber,
} from '../utils/subscription';

const STORAGE_KEY = 'meri_dukaan_v3_clean';
const REMOTE_FLAGS_CACHE_KEY = 'meri_dukaan_remote_flags_v2';
const LEGACY_REMOTE_FLAGS_CACHE_KEY = 'meri_dukaan_remote_flags_v1';
const SESSION_USER_KEY = 'meri_dukaan_active_user_id';
const ALLOWED_FEATURE_KEYS = new Set(['enable_barcode_scanner', 'enable_gst_tax_breakdown']);
export const APP_CURRENT_VERSION = '1.0.0';
export const APP_CURRENT_VERSION_CODE = 100;

export interface ToastMessage {
  id: string;
  text: string;
  type?: 'success' | 'error' | 'info';
}

interface AppContextType {
  isLoaded: boolean;
  // App Version & Remote Update System
  currentVersion: string;
  currentVersionCode: number;
  remoteReleaseInfo: AppReleaseInfo | null;
  remoteFeatureFlags: RemoteFeatureFlag[];
  isCheckingUpdates: boolean;
  updateCheckError: string | null;
  lastUpdateCheckTime: string | null;
  hasUpdateAvailable: boolean;
  isMandatoryUpdate: boolean;
  showUpdateBanner: boolean;
  dismissUpdateBanner: () => void;
  checkForUpdates: (silent?: boolean) => Promise<boolean>;
  toggleRemoteFeature: (key: string) => Promise<boolean>;
  resetRemoteFeatures: () => Promise<boolean>;
  isFeatureEnabled: (key: string) => boolean;
  // Subscription & UPI Verification
  subscriptions: Record<string, UserSubscription>;
  paymentRequests: PaymentRequest[];
  subscriptionStatus: EffectiveSubscriptionStatus;
  refreshSubscriptionCheck: () => void;
  isOwnerAdmin: boolean;
  isOwnerTestModeAllowed: boolean;
  testModeState: TestModeState;
  setTestModeState: (mode: TestModeState) => void;
  saveUpiId: (rawUpiId: string, rawPayeeName?: string) => { success: boolean; message: string };
  submitPaymentRequest: (
    planOptionId: PaidPlanOptionId,
    utrNumber: string
  ) => Promise<{ success: boolean; message: string }>;
  approvePaymentRequest: (requestId: string) => Promise<{ success: boolean; message: string }>;
  rejectPaymentRequest: (requestId: string, reason?: string) => Promise<{ success: boolean; message: string }>;
  // Auth & Roles (Multi-Shop)
  activeShopId: string;
  shopNamesById: Record<string, string>;
  currentUser: User | null;
  users: User[];
  shopUsers: User[];
  login: (username: string, pin: string) => Promise<{ success: boolean; message: string }>;
  logout: () => void;
  setupOwner: (
    shopName: string,
    name: string,
    username: string,
    pin: string,
    email?: string
  ) => Promise<boolean>;
  registerCustomerShop: (
    shopName: string,
    name: string,
    username: string,
    pin: string,
    email?: string
  ) => Promise<{ success: boolean; message: string }>;
  addUser: (data: Omit<User, 'id' | 'createdAt' | 'pinHash'> & { pin: string }) => Promise<boolean>;
  updateUser: (id: string, data: Partial<Omit<User, 'id' | 'pinHash'>> & { pin?: string }) => Promise<boolean>;
  deleteUser: (id: string) => boolean;
  can: (action: 'billing' | 'stock' | 'customers' | 'expenses' | 'reports' | 'users' | 'settings') => boolean;

  // Settings
  settings: ShopSettings;
  updateSettings: (newSettings: ShopSettings) => void;

  // Categories (Per-shop, empty by default)
  categories: string[];
  addCategory: (name: string) => { success: boolean; message: string };
  renameCategory: (oldName: string, newName: string) => { success: boolean; message: string };
  deleteCategory: (
    name: string,
    options?: { unassignProducts?: boolean }
  ) => { success: boolean; message: string; usedByCount?: number };
  expenseCategories: string[];
  addExpenseCategory: (name: string) => { success: boolean; message: string };
  renameExpenseCategory: (oldName: string, newName: string) => { success: boolean; message: string };
  deleteExpenseCategory: (
    name: string,
    options?: { unassignExpenses?: boolean }
  ) => { success: boolean; message: string; usedByCount?: number };

  // Products & Stock
  products: Product[];
  addProduct: (product: Omit<Product, 'id' | 'updatedAt'>) => { success: boolean; message?: string };
  updateProduct: (id: string, product: Partial<Omit<Product, 'id'>>) => { success: boolean; message?: string };
  deleteProduct: (id: string) => { success: boolean; message?: string };

  // Billing & Cart
  cart: CartItem[];
  discount: number;
  selectedCustomerId: string;
  paymentMode: PaymentMode;
  paidAmount: number;
  addToCart: (product: Product, qty?: number) => boolean;
  updateCartQty: (productId: string, qty: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  setDiscount: (val: number) => void;
  setSelectedCustomerId: (id: string) => void;
  setPaymentMode: (mode: PaymentMode) => void;
  setPaidAmount: (amount: number) => void;
  completeSale: () => { success: boolean; sale?: Sale; message?: string };

  // Sales History
  sales: Sale[];
  lastReceipt: Sale | null;
  setLastReceipt: (sale: Sale | null) => void;

  // Customers (Khata)
  customers: Customer[];
  addCustomer: (data: { name: string; phone: string; address: string; initialBalance?: number }) => boolean;
  updateCustomer: (id: string, data: Partial<Omit<Customer, 'id' | 'transactions'>>) => boolean;
  deleteCustomer: (id: string) => { success: boolean; message?: string };
  recordCustomerPayment: (customerId: string, amount: number, note?: string) => boolean;

  // Expenses
  expenses: Expense[];
  addExpense: (expense: Omit<Expense, 'id' | 'createdAt' | 'createdBy'>) => boolean;
  deleteExpense: (id: string) => boolean;

  // Data management
  exportBackup: () => void;
  importBackup: (file: File) => Promise<{ success: boolean; message: string }>;
  resetAllData: () => void;

  // Toasts
  toast: (text: string, type?: 'success' | 'error' | 'info') => void;
  activeToast: ToastMessage | null;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [settingsByShop, setSettingsByShop] = useState<Record<string, ShopSettings>>({
    [DEFAULT_SHOP_ID]: INITIAL_SETTINGS,
  });
  const [globalUpiConfig, setGlobalUpiConfig] = useState<{ upiId: string; payeeName: string }>({
    upiId: DEFAULT_UPI_ID,
    payeeName: DEFAULT_UPI_PAYEE_NAME,
  });
  const [categoriesByShop, setCategoriesByShop] = useState<Record<string, string[]>>({
    [DEFAULT_SHOP_ID]: [],
  });
  const [expenseCategoriesByShop, setExpenseCategoriesByShop] = useState<Record<string, string[]>>({
    [DEFAULT_SHOP_ID]: [],
  });
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [allCustomers, setAllCustomers] = useState<Customer[]>([]);
  const [allSales, setAllSales] = useState<Sale[]>([]);
  const [allExpenses, setAllExpenses] = useState<Expense[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [subscriptions, setSubscriptions] = useState<Record<string, UserSubscription>>({});
  const [paymentRequests, setPaymentRequests] = useState<PaymentRequest[]>([]);
  const [testModeState, setTestModeStateInternal] = useState<TestModeState>(null);
  const [subscriptionCheckTick, setSubscriptionCheckTick] = useState<number>(0);

  // Billing state
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discount, setDiscount] = useState<number>(0);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('नकद');
  const [paidAmount, setPaidAmount] = useState<number>(0);
  const [paidAmountTouched, setPaidAmountTouched] = useState<boolean>(false);
  const [lastReceipt, setLastReceipt] = useState<Sale | null>(null);

  // Remote Update & Feature System state
  const [remoteReleaseInfo, setRemoteReleaseInfo] = useState<AppReleaseInfo | null>(null);
  const [remoteFeatureFlags, setRemoteFeatureFlags] = useState<RemoteFeatureFlag[]>([]);
  const [isCheckingUpdates, setIsCheckingUpdates] = useState(false);
  const [updateCheckError, setUpdateCheckError] = useState<string | null>(null);
  const [lastUpdateCheckTime, setLastUpdateCheckTime] = useState<string | null>(null);
  const [showUpdateBanner, setShowUpdateBanner] = useState(false);

  // Toast
  const [activeToast, setActiveToast] = useState<ToastMessage | null>(null);

  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setActiveToast({ id: String(Date.now()), text, type });
  };

  useEffect(() => {
    if (activeToast) {
      const timer = setTimeout(() => setActiveToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [activeToast]);

  // Load from local storage with safe multi-shop migration (preserves all existing users & shop data)
  useEffect(() => {
    try {
      // Clear legacy storage keys and any saved session user so reload always asks for PIN
      localStorage.removeItem('meri_dukaan_v1');
      localStorage.removeItem('meri_dukaan_v2');
      localStorage.removeItem(LEGACY_REMOTE_FLAGS_CACHE_KEY);
      sessionStorage.removeItem(SESSION_USER_KEY);

      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const rawUsers: User[] = Array.isArray(parsed.users) ? parsed.users : [];
        const loadedUsers: User[] = rawUsers.map((u) => ({
          ...u,
          shopId: u.shopId || DEFAULT_SHOP_ID,
        }));

        const loadedSubs: Record<string, UserSubscription> =
          parsed.subscriptions && typeof parsed.subscriptions === 'object' ? { ...parsed.subscriptions } : {};

        // Safe migration: existing local users without a subscription record start a fresh 7-day FREE TRIAL from today
        const migrationNow = new Date();
        for (const u of loadedUsers) {
          if (!loadedSubs[u.id]) {
            loadedSubs[u.id] = createDefaultTrialSubscription(u.id, migrationNow);
          }
        }

        const loadedProducts: Product[] = (Array.isArray(parsed.products) ? parsed.products : []).map(
          (p: Product) => ({ ...p, shopId: p.shopId || DEFAULT_SHOP_ID })
        );
        const loadedCustomers: Customer[] = (Array.isArray(parsed.customers) ? parsed.customers : []).map(
          (c: Customer) => ({ ...c, shopId: c.shopId || DEFAULT_SHOP_ID })
        );
        const loadedSales: Sale[] = (Array.isArray(parsed.sales) ? parsed.sales : []).map(
          (s: Sale) => ({ ...s, shopId: s.shopId || DEFAULT_SHOP_ID })
        );
        const loadedExpenses: Expense[] = (Array.isArray(parsed.expenses) ? parsed.expenses : []).map(
          (e: Expense) => ({ ...e, shopId: e.shopId || DEFAULT_SHOP_ID })
        );

        // Resolve global app-owner UPI configuration
        const savedUpiId =
          parsed.globalUpiConfig?.upiId !== undefined
            ? parsed.globalUpiConfig.upiId
            : parsed.settings?.upiId !== undefined
            ? parsed.settings.upiId
            : DEFAULT_UPI_ID;
        const savedPayeeName =
          parsed.globalUpiConfig?.payeeName !== undefined
            ? parsed.globalUpiConfig.payeeName
            : parsed.settings?.upiPayeeName !== undefined
            ? parsed.settings.upiPayeeName
            : DEFAULT_UPI_PAYEE_NAME;
        setGlobalUpiConfig({ upiId: savedUpiId, payeeName: savedPayeeName });

        // Migrate per-shop settings safely
        const loadedSettingsByShop: Record<string, ShopSettings> =
          parsed.settingsByShop && typeof parsed.settingsByShop === 'object'
            ? { ...parsed.settingsByShop }
            : {};
        if (!loadedSettingsByShop[DEFAULT_SHOP_ID]) {
          loadedSettingsByShop[DEFAULT_SHOP_ID] = {
            ...INITIAL_SETTINGS,
            ...(parsed.settings || {}),
            invoiceStartNumber: parsed.settings?.invoiceStartNumber || 1,
          };
        }

        // Migrate per-shop product categories safely (empty [] for shops without categories/products)
        const loadedCategoriesByShop: Record<string, string[]> =
          parsed.categoriesByShop && typeof parsed.categoriesByShop === 'object'
            ? { ...parsed.categoriesByShop }
            : {};
        if (!Array.isArray(loadedCategoriesByShop[DEFAULT_SHOP_ID])) {
          const derived = Array.from(
            new Set(
              loadedProducts
                .filter((p) => (p.shopId || DEFAULT_SHOP_ID) === DEFAULT_SHOP_ID)
                .map((p) => (p.category || '').trim())
                .filter(Boolean)
            )
          );
          loadedCategoriesByShop[DEFAULT_SHOP_ID] = derived;
        }

        // Migrate per-shop expense categories safely (empty [] for shops without expenses)
        const loadedExpenseCategoriesByShop: Record<string, string[]> =
          parsed.expenseCategoriesByShop && typeof parsed.expenseCategoriesByShop === 'object'
            ? { ...parsed.expenseCategoriesByShop }
            : {};
        if (!Array.isArray(loadedExpenseCategoriesByShop[DEFAULT_SHOP_ID])) {
          const derivedExp = Array.from(
            new Set(
              loadedExpenses
                .filter((e) => (e.shopId || DEFAULT_SHOP_ID) === DEFAULT_SHOP_ID)
                .map((e) => (e.category || '').trim())
                .filter(Boolean)
            )
          );
          loadedExpenseCategoriesByShop[DEFAULT_SHOP_ID] = derivedExp;
        }

        setSettingsByShop(loadedSettingsByShop);
        setCategoriesByShop(loadedCategoriesByShop);
        setExpenseCategoriesByShop(loadedExpenseCategoriesByShop);
        setAllProducts(loadedProducts);
        setAllCustomers(loadedCustomers);
        setAllSales(loadedSales);
        setAllExpenses(loadedExpenses);
        setUsers(loadedUsers);
        setSubscriptions(loadedSubs);
        setPaymentRequests(Array.isArray(parsed.paymentRequests) ? parsed.paymentRequests : []);
      } else {
        // First run - start 100% clean and empty (no sample products, categories, customers, expenses, or users)
        setAllProducts([]);
        setAllCustomers([]);
        setAllExpenses([]);
        setUsers([]);
        setAllSales([]);
        setSettingsByShop({ [DEFAULT_SHOP_ID]: INITIAL_SETTINGS });
        setCategoriesByShop({ [DEFAULT_SHOP_ID]: [] });
        setExpenseCategoriesByShop({ [DEFAULT_SHOP_ID]: [] });
        setGlobalUpiConfig({ upiId: DEFAULT_UPI_ID, payeeName: DEFAULT_UPI_PAYEE_NAME });
        setSubscriptions({});
        setPaymentRequests([]);
      }
    } catch {
      // Fallback
    } finally {
      setIsLoaded(true);
    }
  }, []);

  // Keep in-memory authenticated user synced if user records change; never auto-login on reload
  useEffect(() => {
    if (!isLoaded) return;
    setCurrentUser((prev) => {
      if (!prev) return null;
      const updated = users.find((u) => u.id === prev.id && u.active);
      return updated || null;
    });
  }, [isLoaded, users]);

  // Clear owner Test Mode if user logs out or switches to a non-owner account
  useEffect(() => {
    if (!canUseTestMode(currentUser)) {
      setTestModeStateInternal(null);
    }
  }, [currentUser]);

  // Re-evaluate subscription state whenever window gains focus or visibility changes
  useEffect(() => {
    const triggerCheck = () => setSubscriptionCheckTick((t) => t + 1);
    window.addEventListener('focus', triggerCheck);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') triggerCheck();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('focus', triggerCheck);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Active shop scoping (every shop has an isolated workspace)
  const activeShopId = currentUser?.shopId || DEFAULT_SHOP_ID;

  const settings = useMemo<ShopSettings>(() => {
    const base = settingsByShop[activeShopId] || createBlankShopSettings('मेरी दुकान');
    return {
      ...base,
      upiId: globalUpiConfig.upiId,
      upiPayeeName: globalUpiConfig.payeeName,
    };
  }, [settingsByShop, activeShopId, globalUpiConfig]);

  const products = useMemo(
    () => allProducts.filter((p) => (p.shopId || DEFAULT_SHOP_ID) === activeShopId),
    [allProducts, activeShopId]
  );

  const customers = useMemo(
    () => allCustomers.filter((c) => (c.shopId || DEFAULT_SHOP_ID) === activeShopId),
    [allCustomers, activeShopId]
  );

  const sales = useMemo(
    () => allSales.filter((s) => (s.shopId || DEFAULT_SHOP_ID) === activeShopId),
    [allSales, activeShopId]
  );

  const expenses = useMemo(
    () => allExpenses.filter((e) => (e.shopId || DEFAULT_SHOP_ID) === activeShopId),
    [allExpenses, activeShopId]
  );

  const categories = useMemo(
    () => categoriesByShop[activeShopId] || [],
    [categoriesByShop, activeShopId]
  );

  const expenseCategories = useMemo(
    () => expenseCategoriesByShop[activeShopId] || [],
    [expenseCategoriesByShop, activeShopId]
  );

  const shopUsers = useMemo(
    () => users.filter((u) => (u.shopId || DEFAULT_SHOP_ID) === activeShopId),
    [users, activeShopId]
  );

  const shopNamesById = useMemo(() => {
    const map: Record<string, string> = {};
    Object.entries(settingsByShop).forEach(([sid, s]) => {
      map[sid] = s.shopName || 'मेरी दुकान';
    });
    return map;
  }, [settingsByShop]);

  // Save changes to localStorage
  useEffect(() => {
    if (!isLoaded) return;
    try {
      const defaultShopSettings = settingsByShop[DEFAULT_SHOP_ID] || INITIAL_SETTINGS;
      const payload = {
        version: 4,
        settings: {
          ...defaultShopSettings,
          upiId: globalUpiConfig.upiId,
          upiPayeeName: globalUpiConfig.payeeName,
        },
        settingsByShop,
        globalUpiConfig,
        categoriesByShop,
        expenseCategoriesByShop,
        products: allProducts,
        customers: allCustomers,
        sales: allSales,
        expenses: allExpenses,
        users,
        subscriptions,
        paymentRequests,
        updatedAt: new Date().toISOString(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {
      console.error('Failed to save to localStorage:', e);
    }
  }, [
    settingsByShop,
    globalUpiConfig,
    categoriesByShop,
    expenseCategoriesByShop,
    allProducts,
    allCustomers,
    allSales,
    allExpenses,
    users,
    subscriptions,
    paymentRequests,
    isLoaded,
  ]);

  // Load cached remote feature flags on startup
  useEffect(() => {
    try {
      const cached = localStorage.getItem(REMOTE_FLAGS_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) {
          setRemoteFeatureFlags(parsed.filter((f) => ALLOWED_FEATURE_KEYS.has(f.key)));
        }
      }
    } catch {
      // Ignore cache read error
    }
    // Perform initial background update check
    checkForUpdates(true);
  }, []);

  const hasUpdateAvailable = useMemo(() => {
    if (!remoteReleaseInfo) return false;
    return compareVersions(APP_CURRENT_VERSION, remoteReleaseInfo.version) < 0;
  }, [remoteReleaseInfo]);

  const isMandatoryUpdate = useMemo(() => {
    if (!remoteReleaseInfo) return false;
    return isUpdateMandatory(APP_CURRENT_VERSION, remoteReleaseInfo.minSupportedVersion);
  }, [remoteReleaseInfo]);

  const isFeatureEnabled = (key: string): boolean => {
    const flag = remoteFeatureFlags.find((f) => f.key === key);
    if (!flag) {
      if (key === 'enable_barcode_scanner') return true;
      return false;
    }
    if (compareVersions(APP_CURRENT_VERSION, flag.minVersionRequired) < 0) return false;
    return flag.enabled;
  };

  const checkForUpdates = async (silent: boolean = false): Promise<boolean> => {
    setIsCheckingUpdates(true);
    setUpdateCheckError(null);
    try {
      const [verRes, featRes] = await Promise.all([
        fetch('/api/app-version'),
        fetch('/api/remote-features'),
      ]);

      if (!verRes.ok || !featRes.ok) {
        throw new Error('सर्वर से अपडेट की जानकारी प्राप्त नहीं हो सकी');
      }

      const verData = await verRes.json();
      const featData = await featRes.json();

      if (verData.success && verData.data) {
        setRemoteReleaseInfo(verData.data);
        setShowUpdateBanner(false);
        if (!silent) {
          showToast(`कोई नया अपडेट उपलब्ध नहीं है। आप वर्तमान संस्करण v${APP_CURRENT_VERSION} पर हैं।`);
        }
      }

      if (featData.success && Array.isArray(featData.data)) {
        const verifiedFlags = featData.data.filter((f: RemoteFeatureFlag) => ALLOWED_FEATURE_KEYS.has(f.key));
        setRemoteFeatureFlags(verifiedFlags);
        localStorage.setItem(REMOTE_FLAGS_CACHE_KEY, JSON.stringify(verifiedFlags));
      }

      setLastUpdateCheckTime(new Date().toISOString());
      return true;
    } catch (err: any) {
      console.warn('Update check failed:', err);
      setUpdateCheckError(err?.message || 'अपडेट सर्वर से संपर्क नहीं हो सका');
      if (!silent) {
        showToast('अपडेट सर्वर से संपर्क नहीं हो सका (ऑफलाइन मोड चालू)', 'error');
      }
      return false;
    } finally {
      setIsCheckingUpdates(false);
    }
  };

  const toggleRemoteFeature = async (key: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/remote-features/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key }),
      });
      const data = await res.json();
      if (data.success && data.allFlags) {
        setRemoteFeatureFlags(data.allFlags);
        localStorage.setItem(REMOTE_FLAGS_CACHE_KEY, JSON.stringify(data.allFlags));
        showToast(data.message || 'फ़ीचर फ्लैग अपडेट हुआ');
        return true;
      }
      return false;
    } catch {
      // Local optimistic fallback if offline
      setRemoteFeatureFlags((prev) => {
        const next = prev.map((f) => (f.key === key ? { ...f, enabled: !f.enabled } : f));
        localStorage.setItem(REMOTE_FLAGS_CACHE_KEY, JSON.stringify(next));
        return next;
      });
      showToast('ऑफलाइन स्थानीय मोड में फ़ीचर बदला गया');
      return true;
    }
  };

  const resetRemoteFeatures = async (): Promise<boolean> => {
    try {
      const res = await fetch('/api/remote-features/reset', { method: 'POST' });
      const data = await res.json();
      if (data.success && data.allFlags) {
        setRemoteFeatureFlags(data.allFlags);
        localStorage.setItem(REMOTE_FLAGS_CACHE_KEY, JSON.stringify(data.allFlags));
        showToast('सभी फ़ीचर्स डिफ़ॉल्ट पर रीसेट हुए');
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  // Update paid amount automatically with total unless user customized it
  const cartTotals = useMemo(() => calculateCartTotals(cart, discount), [cart, discount]);
  useEffect(() => {
    if (!paidAmountTouched) {
      if (paymentMode === 'उधार') {
        setPaidAmount(0);
      } else {
        setPaidAmount(cartTotals.total);
      }
    }
  }, [cartTotals.total, paymentMode, paidAmountTouched]);

  // Subscription access evaluation (re-evaluated on tick / route change / user change)
  const isOwnerAdmin = useMemo(() => isPrivilegedOwnerAdmin(currentUser), [currentUser]);
  const isOwnerTestModeAllowed = useMemo(() => canUseTestMode(currentUser), [currentUser]);

  const subscriptionStatus = useMemo(() => {
    // Reference subscriptionCheckTick so every route/focus check recalculates fresh local date
    void subscriptionCheckTick;
    const activeUserSub = currentUser ? subscriptions[currentUser.id] : undefined;
    return evaluateSubscriptionAccess(currentUser, activeUserSub, testModeState, new Date());
  }, [currentUser, subscriptions, testModeState, subscriptionCheckTick]);

  const refreshSubscriptionCheck = () => {
    setSubscriptionCheckTick((t) => t + 1);
  };

  const setTestModeState = (mode: TestModeState) => {
    if (!canUseTestMode(currentUser)) return;
    setTestModeStateInternal(mode);
  };

  // Owner/Admin-only UPI ID & Payee Name configuration (global across app; empty UPI ID shows pending message)
  const saveUpiId = (
    rawUpiId: string,
    rawPayeeName?: string
  ): { success: boolean; message: string } => {
    if (!isPrivilegedOwnerAdmin(currentUser)) {
      const msg = 'केवल मालिक/एडमिन ही UPI सेटिंग्स बदल सकते हैं।';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
    const trimmedUpi = String(rawUpiId ?? '').trim();
    const cleanedPayee =
      rawPayeeName !== undefined
        ? String(rawPayeeName).trim() || DEFAULT_UPI_PAYEE_NAME
        : globalUpiConfig.payeeName || DEFAULT_UPI_PAYEE_NAME;

    if (!trimmedUpi) {
      setGlobalUpiConfig({ upiId: '', payeeName: cleanedPayee });
      const msg = 'UPI ID हटा दी गई है (अब UPI ID Setup Baaki Hai दिखेगा)।';
      showToast(msg, 'info');
      return { success: true, message: msg };
    }

    const validation = validateUpiId(trimmedUpi);
    if (!validation.valid) {
      const msg = validation.error || 'अमान्य UPI ID';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
    setGlobalUpiConfig({ upiId: validation.cleaned, payeeName: cleanedPayee });
    const msg = 'UPI ID व प्राप्तकर्ता नाम सुरक्षित रूप से सेव हो गए हैं।';
    showToast(msg);
    return { success: true, message: msg };
  };

  // User submits UPI transaction/UTR number (creates PENDING verification request only — does NOT activate plan)
  const submitPaymentRequest = async (
    planOptionId: PaidPlanOptionId,
    utrNumber: string
  ): Promise<{ success: boolean; message: string }> => {
    if (!currentUser) {
      return { success: false, message: 'कृपया पहले लॉगिन करें।' };
    }
    const effectiveUpi = resolveEffectiveUpiConfig(settings);
    const upiCheck = validateUpiId(effectiveUpi.upiId);
    if (!upiCheck.valid) {
      const msg = 'UPI ID Setup Baaki Hai — कृपया एडमिन से सेटिंग्स में UPI ID जोड़ने को कहें।';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
    const planOption = PAID_PLAN_OPTIONS[planOptionId];
    if (!planOption) {
      return { success: false, message: 'अमान्य प्लान चुना गया।' };
    }
    const utrCheck = validateUtrNumber(utrNumber);
    if (!utrCheck.valid) {
      const msg = utrCheck.error || 'अमान्य UTR नंबर';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }

    // Prevent duplicate pending/approved UTR submission
    const duplicate = paymentRequests.find(
      (r) => r.utrNumber.toUpperCase() === utrCheck.cleaned && r.status !== 'rejected'
    );
    if (duplicate) {
      const msg = 'यह UTR नंबर पहले ही सबमिट किया जा चुका है।';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }

    const newReq: PaymentRequest = {
      id: `pay-${Date.now()}`,
      userId: currentUser.id,
      userName: currentUser.name,
      username: currentUser.username,
      userEmail: currentUser.email,
      plan: planOption.plan,
      billingCycle: planOption.billingCycle,
      planOptionId,
      amount: planOption.amount,
      utrNumber: utrCheck.cleaned,
      status: 'pending',
      submittedAt: new Date().toISOString(),
    };

    setPaymentRequests((prev) => [newReq, ...prev]);
    await syncPaymentRequestOptional(newReq);

    const msg =
      'UTR नंबर सत्यापन के लिए सबमिट किया गया है (Pending Verification)। एडमिन स्वीकृति के बाद ही प्लान सक्रिय होगा।';
    showToast(msg, 'info');
    return { success: true, message: msg };
  };

  // Owner/Admin approves a pending UTR request and activates the user's plan
  const approvePaymentRequest = async (
    requestId: string
  ): Promise<{ success: boolean; message: string }> => {
    if (!isPrivilegedOwnerAdmin(currentUser)) {
      const msg = 'केवल मालिक/एडमिन ही भुगतान सत्यापित कर सकते हैं।';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
    const req = paymentRequests.find((r) => r.id === requestId);
    if (!req) {
      return { success: false, message: 'अनुरोध नहीं मिला।' };
    }
    if (req.status !== 'pending') {
      return { success: false, message: 'यह अनुरोध पहले ही प्रोसेस हो चुका है।' };
    }

    const now = new Date();
    const activatedSub = createActivatedSubscription(
      req.userId,
      req.plan,
      req.billingCycle,
      req.utrNumber,
      now
    );

    const updatedRequest: PaymentRequest = {
      ...req,
      status: 'approved',
      reviewedAt: now.toISOString(),
      reviewedBy: currentUser?.email || currentUser?.username || 'owner',
    };

    setSubscriptions((prev) => ({
      ...prev,
      [req.userId]: activatedSub,
    }));
    setPaymentRequests((prev) => prev.map((r) => (r.id === requestId ? updatedRequest : r)));

    await syncSubscriptionApprovalOptional(req.userId, activatedSub, updatedRequest);

    const msg = `${req.userName} का ${req.plan.toUpperCase()} प्लान सक्रिय कर दिया गया (समाप्ति: ${activatedSub.planExpiry})।`;
    showToast(msg);
    return { success: true, message: msg };
  };

  // Owner/Admin rejects a pending UTR request (plan does NOT activate)
  const rejectPaymentRequest = async (
    requestId: string,
    reason?: string
  ): Promise<{ success: boolean; message: string }> => {
    if (!isPrivilegedOwnerAdmin(currentUser)) {
      const msg = 'केवल मालिक/एडमिन ही अनुरोध अस्वीकार कर सकते हैं।';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
    const req = paymentRequests.find((r) => r.id === requestId);
    if (!req) {
      return { success: false, message: 'अनुरोध नहीं मिला।' };
    }
    if (req.status !== 'pending') {
      return { success: false, message: 'यह अनुरोध पहले ही प्रोसेस हो चुका है।' };
    }

    const updatedRequest: PaymentRequest = {
      ...req,
      status: 'rejected',
      reviewedAt: new Date().toISOString(),
      reviewedBy: currentUser?.email || currentUser?.username || 'owner',
      rejectionReason: (reason || '').trim() || 'UTR सत्यापन विफल — कृपया सही विवरण के साथ पुनः सबमिट करें।',
    };

    setPaymentRequests((prev) => prev.map((r) => (r.id === requestId ? updatedRequest : r)));
    await syncPaymentRejectionOptional(updatedRequest);

    const msg = `${req.userName} का भुगतान अनुरोध अस्वीकार किया गया।`;
    showToast(msg, 'info');
    return { success: true, message: msg };
  };

  // Role Checker
  const can = (action: 'billing' | 'stock' | 'customers' | 'expenses' | 'reports' | 'users' | 'settings') => {
    if (isPrivilegedOwnerAdmin(currentUser)) return true;
    return hasPermission(currentUser?.role, action);
  };

  // Auth Handlers
  const clearTransientShopSession = () => {
    setCart([]);
    setDiscount(0);
    setSelectedCustomerId('');
    setPaymentMode('नकद');
    setPaidAmount(0);
    setPaidAmountTouched(false);
    setLastReceipt(null);
  };

  const login = async (username: string, pin: string) => {
    const cleanUser = username.trim().toLowerCase();
    const hash = await hashPin(pin);
    const user = users.find((u) => u.username.toLowerCase() === cleanUser && u.pinHash === hash && u.active);
    if (!user) {
      return { success: false, message: 'यूज़रनेम या PIN गलत है।' };
    }
    // Ensure user always has a subscription record (safe migration if missing)
    setSubscriptions((prev) => {
      if (prev[user.id]) return prev;
      return { ...prev, [user.id]: createDefaultTrialSubscription(user.id, new Date()) };
    });
    clearTransientShopSession();
    setTestModeStateInternal(null);
    setCurrentUser(user);
    setSubscriptionCheckTick((t) => t + 1);
    showToast(`नमस्ते, ${user.name}! स्वागत है।`);
    return { success: true, message: 'सफल' };
  };

  const logout = () => {
    sessionStorage.removeItem(SESSION_USER_KEY);
    clearTransientShopSession();
    setTestModeStateInternal(null);
    setCurrentUser(null);
    showToast('लॉगआउट सफल', 'info');
  };

  const registerCustomerShop = async (
    shopName: string,
    name: string,
    username: string,
    pin: string,
    email?: string
  ): Promise<{ success: boolean; message: string }> => {
    const cleanShop = shopName.trim();
    const cleanName = name.trim();
    const cleanUsername = username.trim().toLowerCase();
    const cleanEmail = email?.trim().toLowerCase() || undefined;
    const cleanPin = String(pin || '').trim();

    if (!cleanShop) {
      return { success: false, message: 'कृपया दुकान का नाम लिखें!' };
    }
    if (!cleanName) {
      return { success: false, message: 'कृपया मालिक का नाम लिखें!' };
    }
    if (!cleanUsername || cleanUsername.length < 2) {
      return { success: false, message: 'कृपया मान्य यूज़रनेम लिखें (कम से कम 2 अक्षर)!' };
    }
    if (/\s/.test(cleanUsername)) {
      return { success: false, message: 'यूज़रनेम में खाली स्थान (space) नहीं होना चाहिए।' };
    }
    if (users.some((u) => u.username.toLowerCase() === cleanUsername)) {
      return { success: false, message: 'यह यूज़रनेम पहले से मौजूद है। कृपया दूसरा यूज़रनेम चुनें।' };
    }
    if (!cleanPin || cleanPin.length < 4) {
      return { success: false, message: 'PIN कम से कम 4 अंकों का होना चाहिए!' };
    }

    const hash = await hashPin(cleanPin);
    const now = new Date();
    const isInitialEmptyApp = users.length === 0;
    const newShopId = isInitialEmptyApp ? DEFAULT_SHOP_ID : `shop-${Date.now()}`;
    const candidateUser: User = {
      id: `usr-${Date.now()}`,
      shopId: newShopId,
      name: cleanName,
      username: cleanUsername,
      email: cleanEmail,
      role: 'owner',
      pinHash: hash,
      active: true,
      createdAt: now.toISOString(),
    };
    const isPlatformOwner = isOwnerEmail(candidateUser);
    const newUser: User = {
      ...candidateUser,
      // New customer registrations run a real 7-day FREE TRIAL (never platform-admin bypass)
      isCustomerAccount: !isPlatformOwner,
    };

    const initialTrial = createDefaultTrialSubscription(newUser.id, now);
    const blankSettings = createBlankShopSettings(cleanShop);

    setSettingsByShop((prev) => ({
      ...prev,
      [newShopId]: blankSettings,
    }));
    setCategoriesByShop((prev) => ({
      ...prev,
      [newShopId]: [],
    }));
    setExpenseCategoriesByShop((prev) => ({
      ...prev,
      [newShopId]: [],
    }));
    // Append new customer user; NEVER delete or overwrite existing users/shops
    setUsers((prev) => [...prev, newUser]);
    setSubscriptions((prev) => ({
      ...prev,
      [newUser.id]: initialTrial,
    }));

    clearTransientShopSession();
    setTestModeStateInternal(null);
    setCurrentUser(newUser);
    setSubscriptionCheckTick((t) => t + 1);
    const msg = 'नई दुकान सफलतापूर्वक रजिस्टर हो गई! 7 दिन का फ्री ट्रायल शुरू हो गया है।';
    showToast(msg);
    return { success: true, message: msg };
  };

  const setupOwner = async (
    shopName: string,
    name: string,
    username: string,
    pin: string,
    email?: string
  ) => {
    const res = await registerCustomerShop(shopName, name, username, pin, email);
    return res.success;
  };

  const addUser = async (data: Omit<User, 'id' | 'createdAt' | 'pinHash'> & { pin: string }) => {
    if (!can('users')) {
      showToast('आपको यूज़र जोड़ने की अनुमति नहीं है।', 'error');
      return false;
    }
    const cleanUser = data.username.trim().toLowerCase();
    if (users.some((u) => u.username.toLowerCase() === cleanUser)) {
      showToast('यह यूज़रनेम पहले से मौजूद है।', 'error');
      return false;
    }
    const hash = await hashPin(data.pin);
    const now = new Date();
    const newUser: User = {
      id: `usr-${Date.now()}`,
      shopId: activeShopId,
      isCustomerAccount: currentUser?.isCustomerAccount ? true : undefined,
      name: data.name.trim(),
      username: cleanUser,
      email: data.email?.trim().toLowerCase() || undefined,
      role: data.role,
      pinHash: hash,
      active: data.active,
      createdAt: now.toISOString(),
    };
    setUsers((prev) => [...prev, newUser]);
    // Auto-start 7-day FREE TRIAL for new user
    setSubscriptions((prev) => ({
      ...prev,
      [newUser.id]: createDefaultTrialSubscription(newUser.id, now),
    }));
    showToast('नया यूज़र जोड़ा गया (7 दिन का फ्री ट्रायल शुरू)!');
    return true;
  };

  const updateUser = async (id: string, data: Partial<Omit<User, 'id' | 'pinHash'>> & { pin?: string }) => {
    if (!can('users')) return false;
    const target = users.find((u) => u.id === id);
    if (!target || (target.shopId || DEFAULT_SHOP_ID) !== activeShopId) {
      showToast('केवल अपनी दुकान के यूज़र ही बदले जा सकते हैं।', 'error');
      return false;
    }
    let newHash: string | undefined = undefined;
    if (data.pin && data.pin.trim()) {
      newHash = await hashPin(data.pin.trim());
    }
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== id) return u;
        return {
          ...u,
          name: data.name !== undefined ? data.name.trim() : u.name,
          username: data.username !== undefined ? data.username.trim().toLowerCase() : u.username,
          email: data.email !== undefined ? data.email.trim().toLowerCase() || undefined : u.email,
          role: data.role !== undefined ? data.role : u.role,
          active: data.active !== undefined ? data.active : u.active,
          pinHash: newHash || u.pinHash,
        };
      })
    );
    showToast('यूज़र जानकारी अपडेट हो गई।');
    return true;
  };

  const deleteUser = (id: string) => {
    if (!can('users')) return false;
    const target = users.find((u) => u.id === id);
    if (!target || (target.shopId || DEFAULT_SHOP_ID) !== activeShopId) {
      showToast('केवल अपनी दुकान के यूज़र ही हटाए जा सकते हैं।', 'error');
      return false;
    }
    if (target.role === 'owner') {
      showToast('मालिक का खाता नहीं हटाया जा सकता।', 'error');
      return false;
    }
    setUsers((prev) => prev.filter((u) => u.id !== id));
    showToast('यूज़र खाता हटा दिया गया।');
    return true;
  };

  // Settings (per active shop)
  const updateSettings = (newSettings: ShopSettings) => {
    setSettingsByShop((prev) => ({
      ...prev,
      [activeShopId]: {
        ...(prev[activeShopId] || createBlankShopSettings()),
        shopName: newSettings.shopName,
        phone: newSettings.phone,
        address: newSettings.address,
        gst: newSettings.gst,
        prefix: newSettings.prefix,
        invoiceStartNumber: Math.max(1, Math.floor(Number(newSettings.invoiceStartNumber) || 1)),
        billSlogan: resolveBillSlogan(newSettings.billSlogan),
      },
    }));
    showToast('दुकान की सेटिंग्स सुरक्षित हो गईं!');
  };

  // Product Category Management (per active shop, starts empty [])
  const addCategory = (rawName: string): { success: boolean; message: string } => {
    if (!subscriptionStatus.canAccessFeature('stock').allowed) {
      const msg = 'प्लान समाप्त हो गया है। कैटेगरी जोड़ने के लिए प्लान चुनें।';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
    if (!can('stock') && !can('settings')) {
      return { success: false, message: 'अनुमति नहीं है' };
    }
    const clean = rawName.trim();
    if (!clean) {
      const msg = 'कृपया कैटेगरी का नाम लिखें।';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
    if (categories.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      const msg = `“${clean}” कैटेगरी पहले से मौजूद है।`;
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
    setCategoriesByShop((prev) => ({
      ...prev,
      [activeShopId]: [...(prev[activeShopId] || []), clean],
    }));
    const msg = `कैटेगरी “${clean}” जोड़ी गई।`;
    showToast(msg);
    return { success: true, message: msg };
  };

  const renameCategory = (oldName: string, rawNewName: string): { success: boolean; message: string } => {
    if (!subscriptionStatus.canAccessFeature('stock').allowed) {
      const msg = 'प्लान समाप्त हो गया है।';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
    if (!can('stock') && !can('settings')) {
      return { success: false, message: 'अनुमति नहीं है' };
    }
    const cleanOld = oldName.trim();
    const cleanNew = rawNewName.trim();
    if (!cleanNew) {
      const msg = 'कृपया नया कैटेगरी नाम लिखें।';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
    if (
      cleanOld.toLowerCase() !== cleanNew.toLowerCase() &&
      categories.some((c) => c.toLowerCase() === cleanNew.toLowerCase())
    ) {
      const msg = `“${cleanNew}” कैटेगरी पहले से मौजूद है।`;
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
    setCategoriesByShop((prev) => ({
      ...prev,
      [activeShopId]: (prev[activeShopId] || []).map((c) => (c === cleanOld ? cleanNew : c)),
    }));
    // Update all products in the active shop that used the old category name
    setAllProducts((prev) =>
      prev.map((p) => {
        if ((p.shopId || DEFAULT_SHOP_ID) !== activeShopId) return p;
        if (p.category !== cleanOld) return p;
        return { ...p, category: cleanNew, updatedAt: new Date().toISOString() };
      })
    );
    const msg = `कैटेगरी “${cleanOld}” बदलकर “${cleanNew}” कर दी गई।`;
    showToast(msg);
    return { success: true, message: msg };
  };

  const deleteCategory = (
    name: string,
    options?: { unassignProducts?: boolean }
  ): { success: boolean; message: string; usedByCount?: number } => {
    if (!subscriptionStatus.canAccessFeature('stock').allowed) {
      const msg = 'प्लान समाप्त हो गया है।';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
    if (!can('stock') && !can('settings')) {
      return { success: false, message: 'अनुमति नहीं है' };
    }
    const clean = name.trim();
    const usedByCount = products.filter((p) => p.category === clean).length;
    if (usedByCount > 0 && !options?.unassignProducts) {
      const msg = `इस कैटेगरी में ${usedByCount} सामान मौजूद हैं। कृपया पहले पुष्टि करें।`;
      return { success: false, message: msg, usedByCount };
    }
    setCategoriesByShop((prev) => ({
      ...prev,
      [activeShopId]: (prev[activeShopId] || []).filter((c) => c !== clean),
    }));
    if (usedByCount > 0 && options?.unassignProducts) {
      setAllProducts((prev) =>
        prev.map((p) => {
          if ((p.shopId || DEFAULT_SHOP_ID) !== activeShopId) return p;
          if (p.category !== clean) return p;
          return { ...p, category: '', updatedAt: new Date().toISOString() };
        })
      );
      const msg = `कैटेगरी “${clean}” हटाई गई (${usedByCount} सामान बिना श्रेणी में सुरक्षित रखे गए)।`;
      showToast(msg, 'info');
      return { success: true, message: msg, usedByCount };
    }
    const msg = `कैटेगरी “${clean}” हटा दी गई।`;
    showToast(msg);
    return { success: true, message: msg, usedByCount: 0 };
  };

  // Expense Category Management (per active shop, starts empty [])
  const addExpenseCategory = (rawName: string): { success: boolean; message: string } => {
    const clean = rawName.trim();
    if (!clean) {
      const msg = 'कृपया खर्च कैटेगरी का नाम लिखें।';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
    if (expenseCategories.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      const msg = `“${clean}” खर्च कैटेगरी पहले से मौजूद है।`;
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
    setExpenseCategoriesByShop((prev) => ({
      ...prev,
      [activeShopId]: [...(prev[activeShopId] || []), clean],
    }));
    const msg = `खर्च कैटेगरी “${clean}” जोड़ी गई।`;
    showToast(msg);
    return { success: true, message: msg };
  };

  const renameExpenseCategory = (
    oldName: string,
    rawNewName: string
  ): { success: boolean; message: string } => {
    const cleanOld = oldName.trim();
    const cleanNew = rawNewName.trim();
    if (!cleanNew) {
      return { success: false, message: 'कृपया नया नाम लिखें।' };
    }
    if (
      cleanOld.toLowerCase() !== cleanNew.toLowerCase() &&
      expenseCategories.some((c) => c.toLowerCase() === cleanNew.toLowerCase())
    ) {
      return { success: false, message: `“${cleanNew}” पहले से मौजूद है।` };
    }
    setExpenseCategoriesByShop((prev) => ({
      ...prev,
      [activeShopId]: (prev[activeShopId] || []).map((c) => (c === cleanOld ? cleanNew : c)),
    }));
    setAllExpenses((prev) =>
      prev.map((e) => {
        if ((e.shopId || DEFAULT_SHOP_ID) !== activeShopId) return e;
        if (e.category !== cleanOld) return e;
        return { ...e, category: cleanNew };
      })
    );
    const msg = `खर्च कैटेगरी बदलकर “${cleanNew}” कर दी गई।`;
    showToast(msg);
    return { success: true, message: msg };
  };

  const deleteExpenseCategory = (
    name: string,
    options?: { unassignExpenses?: boolean }
  ): { success: boolean; message: string; usedByCount?: number } => {
    const clean = name.trim();
    const usedByCount = expenses.filter((e) => e.category === clean).length;
    if (usedByCount > 0 && !options?.unassignExpenses) {
      return {
        success: false,
        message: `इस श्रेणी में ${usedByCount} खर्च दर्ज हैं।`,
        usedByCount,
      };
    }
    setExpenseCategoriesByShop((prev) => ({
      ...prev,
      [activeShopId]: (prev[activeShopId] || []).filter((c) => c !== clean),
    }));
    if (usedByCount > 0 && options?.unassignExpenses) {
      setAllExpenses((prev) =>
        prev.map((e) => {
          if ((e.shopId || DEFAULT_SHOP_ID) !== activeShopId) return e;
          if (e.category !== clean) return e;
          return { ...e, category: '' };
        })
      );
    }
    const msg = `खर्च कैटेगरी “${clean}” हटा दी गई।`;
    showToast(msg);
    return { success: true, message: msg, usedByCount };
  };

  // Products (scoped strictly to activeShopId, NEVER forces a hardcoded/seeded category)
  const addProduct = (productData: Omit<Product, 'id' | 'updatedAt'>) => {
    if (!subscriptionStatus.canAccessFeature('stock').allowed) {
      showToast('प्लान समाप्त हो गया है। स्टॉक उपयोग करने के लिए प्लान चुनें।', 'error');
      return { success: false, message: 'प्लान समाप्त' };
    }
    if (!can('stock')) return { success: false, message: 'अनुमति नहीं है' };
    const sku = productData.sku.trim().toUpperCase();
    if (sku && products.some((p) => p.sku.toUpperCase() === sku)) {
      showToast('यह SKU कोड पहले से किसी सामान में है!', 'error');
      return { success: false, message: 'SKU मौजूद है' };
    }
    const cleanCategory = (productData.category || '').trim();
    const newProduct: Product = {
      ...productData,
      id: `p-${Date.now()}`,
      shopId: activeShopId,
      sku,
      name: productData.name.trim(),
      category: cleanCategory,
      updatedAt: new Date().toISOString(),
    };
    setAllProducts((prev) => [newProduct, ...prev]);
    if (cleanCategory && !categories.some((c) => c.toLowerCase() === cleanCategory.toLowerCase())) {
      setCategoriesByShop((prev) => ({
        ...prev,
        [activeShopId]: [...(prev[activeShopId] || []), cleanCategory],
      }));
    }
    showToast(`“${newProduct.name}” स्टॉक में जोड़ा गया`);
    return { success: true };
  };

  const updateProduct = (id: string, productData: Partial<Omit<Product, 'id'>>) => {
    if (!subscriptionStatus.canAccessFeature('stock').allowed) {
      showToast('प्लान समाप्त हो गया है। स्टॉक उपयोग करने के लिए प्लान चुनें।', 'error');
      return { success: false, message: 'प्लान समाप्त' };
    }
    if (!can('stock')) return { success: false, message: 'अनुमति नहीं है' };
    if (productData.sku) {
      const sku = productData.sku.trim().toUpperCase();
      if (products.some((p) => p.id !== id && p.sku.toUpperCase() === sku)) {
        showToast('यह SKU कोड पहले से किसी सामान में है!', 'error');
        return { success: false, message: 'SKU मौजूद है' };
      }
    }
    const nextCat = productData.category !== undefined ? productData.category.trim() : undefined;
    setAllProducts((prev) =>
      prev.map((p) => {
        if (p.id !== id || (p.shopId || DEFAULT_SHOP_ID) !== activeShopId) return p;
        return {
          ...p,
          ...productData,
          sku: productData.sku !== undefined ? productData.sku.trim().toUpperCase() : p.sku,
          name: productData.name !== undefined ? productData.name.trim() : p.name,
          category: nextCat !== undefined ? nextCat : p.category,
          updatedAt: new Date().toISOString(),
        };
      })
    );
    if (nextCat && !categories.some((c) => c.toLowerCase() === nextCat.toLowerCase())) {
      setCategoriesByShop((prev) => ({
        ...prev,
        [activeShopId]: [...(prev[activeShopId] || []), nextCat],
      }));
    }
    showToast('सामान की जानकारी अपडेट की गई');
    return { success: true };
  };

  const deleteProduct = (id: string) => {
    if (!subscriptionStatus.canAccessFeature('stock').allowed) {
      showToast('प्लान समाप्त हो गया है। स्टॉक उपयोग करने के लिए प्लान चुनें।', 'error');
      return { success: false, message: 'प्लान समाप्त' };
    }
    if (!can('stock')) return { success: false, message: 'अनुमति नहीं है' };
    setAllProducts((prev) =>
      prev.filter((p) => !(p.id === id && (p.shopId || DEFAULT_SHOP_ID) === activeShopId))
    );
    showToast('सामान स्टॉक से हटा दिया गया');
    return { success: true };
  };

  // Cart & Billing
  const addToCart = (product: Product, qtyToAdd: number = 1) => {
    if (!subscriptionStatus.canAccessFeature('billing').allowed) {
      showToast('प्लान समाप्त हो गया है। बिलिंग के लिए प्लान चुनें।', 'error');
      return false;
    }
    if (product.qty <= 0) {
      showToast('यह सामान स्टॉक में नहीं है!', 'error');
      return false;
    }
    const existing = cart.find((i) => i.productId === product.id);
    const currentQty = existing ? existing.qty : 0;
    if (currentQty + qtyToAdd > product.qty) {
      showToast(`केवल ${product.qty} ${product.unit} उपलब्ध है!`, 'error');
      return false;
    }

    if (existing) {
      setCart((prev) =>
        prev.map((item) =>
          item.productId === product.id ? { ...item, qty: Number((item.qty + qtyToAdd).toFixed(2)) } : item
        )
      );
    } else {
      setCart((prev) => [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          price: product.salePrice,
          cost: product.purchasePrice,
          qty: qtyToAdd,
          unit: product.unit,
        },
      ]);
    }
    showToast(`${product.name} बिल में जोड़ा`);
    return true;
  };

  const updateCartQty = (productId: string, newQty: number) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;
    if (newQty <= 0) {
      removeFromCart(productId);
      return;
    }
    if (newQty > prod.qty) {
      showToast(`अधिकतम उपलब्ध: ${prod.qty} ${prod.unit}`, 'error');
      newQty = prod.qty;
    }
    setCart((prev) =>
      prev.map((item) => (item.productId === productId ? { ...item, qty: Number(newQty.toFixed(2)) } : item))
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  };

  const clearCart = () => {
    setCart([]);
    setDiscount(0);
    setSelectedCustomerId('');
    setPaymentMode('नकद');
    setPaidAmount(0);
    setPaidAmountTouched(false);
  };

  const completeSale = () => {
    if (!subscriptionStatus.canAccessFeature('billing').allowed) {
      showToast('प्लान समाप्त हो गया है। बिलिंग के लिए प्लान चुनें।', 'error');
      return { success: false, message: 'प्लान समाप्त' };
    }
    if (!can('billing')) {
      showToast('आपको बिलिंग की अनुमति नहीं है।', 'error');
      return { success: false, message: 'अनुमति नहीं है' };
    }
    if (cart.length === 0) {
      showToast('बिल में कम से कम 1 सामान जोड़ें!', 'error');
      return { success: false, message: 'कार्ट खाली है' };
    }

    // Verify stock availability
    for (const item of cart) {
      const prod = products.find((p) => p.id === item.productId);
      if (!prod || prod.qty < item.qty) {
        showToast(`“${item.name}” का पर्याप्त स्टॉक नहीं है!`, 'error');
        return { success: false, message: 'अपर्याप्त स्टॉक' };
      }
    }

    const totals = calculateCartTotals(cart, discount);
    const customer = customers.find((c) => c.id === selectedCustomerId);
    const effectivePaid = Math.min(paidAmount, totals.total);
    const due = Math.max(0, totals.total - effectivePaid);

    if (due > 0 && !customer) {
      showToast('उधार के लिए ग्राहक चुनना अनिवार्य है!', 'error');
      return { success: false, message: 'ग्राहक आवश्यक है' };
    }

    // Generate fresh shop-scoped invoice number in local timezone (always starts at shop's start number, default 1)
    const now = new Date();
    const todayLocal = formatLocalDate(now);
    const todayShopSales = sales.filter((s) => {
      const parsed = new Date(s.date);
      return !Number.isNaN(parsed.getTime()) && formatLocalDate(parsed) === todayLocal;
    });
    const startSeq = Math.max(1, Math.floor(Number(settings.invoiceStartNumber) || 1));
    const nextSeq = startSeq + todayShopSales.length;
    const invNo = generateInvoiceNumber(settings.prefix, now, nextSeq);

    const newSale: Sale = {
      id: `sale-${Date.now()}`,
      shopId: activeShopId,
      invoiceNo: invNo,
      date: now.toISOString(),
      customerId: customer?.id || '',
      customerName: customer ? customer.name : 'नकद ग्राहक',
      customerPhone: customer?.phone || '',
      customerAddress: customer?.address || '',
      items: [...cart],
      subtotal: totals.subtotal,
      discount: totals.discount,
      total: totals.total,
      paid: Number(effectivePaid.toFixed(2)),
      due: Number(due.toFixed(2)),
      paymentMode,
      profit: totals.estimatedProfit,
      userId: currentUser?.id || 'admin',
      userName: currentUser?.name || 'मालिक',
    };

    // Deduct stock safely for active shop only
    setAllProducts((prev) =>
      prev.map((prod) => {
        if ((prod.shopId || DEFAULT_SHOP_ID) !== activeShopId) return prod;
        const sold = cart.find((i) => i.productId === prod.id);
        if (!sold) return prod;
        const newQty = Math.max(0, prod.qty - sold.qty);
        return { ...prod, qty: Number(newQty.toFixed(2)), updatedAt: now.toISOString() };
      })
    );

    // Update customer balance & ledger if due > 0
    if (customer && due > 0) {
      setAllCustomers((prev) =>
        prev.map((c) => {
          if (c.id !== customer.id || (c.shopId || DEFAULT_SHOP_ID) !== activeShopId) return c;
          const newBalance = Number((c.balance + due).toFixed(2));
          const newTx = {
            id: `tx-${Date.now()}`,
            date: newSale.date,
            type: 'sale' as const,
            amount: due,
            note: `बिल #${invNo}`,
          };
          return {
            ...c,
            balance: newBalance,
            transactions: [newTx, ...(c.transactions || [])],
            updatedAt: now.toISOString(),
          };
        })
      );
    }

    setAllSales((prev) => [newSale, ...prev]);
    setLastReceipt(newSale);
    clearCart();
    showToast(`बिल #${invNo} सुरक्षित हो गया!`);
    return { success: true, sale: newSale };
  };

  // Customer Management (Khata — scoped to activeShopId)
  const addCustomer = (data: { name: string; phone: string; address: string; initialBalance?: number }) => {
    if (!subscriptionStatus.canAccessFeature('customers').allowed) {
      showToast('उधार खाता के लिए PRO प्लान आवश्यक है।', 'error');
      return false;
    }
    if (!can('customers')) return false;
    const balance = Number(data.initialBalance) || 0;
    const newCust: Customer = {
      id: `cust-${Date.now()}`,
      shopId: activeShopId,
      name: data.name.trim(),
      phone: data.phone.trim(),
      address: data.address.trim(),
      balance,
      transactions:
        balance > 0
          ? [
              {
                id: `tx-${Date.now()}`,
                date: new Date().toISOString(),
                type: 'opening',
                amount: balance,
                note: 'प्रारंभिक उधार',
              },
            ]
          : [],
      updatedAt: new Date().toISOString(),
    };
    setAllCustomers((prev) => [newCust, ...prev]);
    showToast(`ग्राहक “${newCust.name}” जोड़ा गया`);
    return true;
  };

  const updateCustomer = (id: string, data: Partial<Omit<Customer, 'id' | 'transactions'>>) => {
    if (!subscriptionStatus.canAccessFeature('customers').allowed) return false;
    if (!can('customers')) return false;
    setAllCustomers((prev) =>
      prev.map((c) =>
        c.id === id && (c.shopId || DEFAULT_SHOP_ID) === activeShopId
          ? { ...c, ...data, updatedAt: new Date().toISOString() }
          : c
      )
    );
    showToast('ग्राहक जानकारी सुरक्षित हो गई');
    return true;
  };

  const deleteCustomer = (id: string) => {
    if (!subscriptionStatus.canAccessFeature('customers').allowed) {
      return { success: false, message: 'PRO प्लान आवश्यक है' };
    }
    if (!can('customers')) return { success: false, message: 'अनुमति नहीं है' };
    const cust = customers.find((c) => c.id === id);
    if (!cust) return { success: false };
    if (cust.balance > 0) {
      showToast(`उधार ₹${cust.balance} बकाया है! पहले भुगतान दर्ज करें।`, 'error');
      return { success: false, message: 'बकाया उधार है' };
    }
    setAllCustomers((prev) =>
      prev.filter((c) => !(c.id === id && (c.shopId || DEFAULT_SHOP_ID) === activeShopId))
    );
    showToast('ग्राहक हटाया गया');
    return { success: true };
  };

  const recordCustomerPayment = (customerId: string, amount: number, note: string = 'उधार भुगतान') => {
    if (!subscriptionStatus.canAccessFeature('customers').allowed) return false;
    if (!can('customers')) return false;
    const cust = customers.find((c) => c.id === customerId);
    if (!cust) return false;
    const payAmt = Number(amount) || 0;
    if (payAmt <= 0) {
      showToast('वैध भुगतान राशि डालें!', 'error');
      return false;
    }
    if (payAmt > cust.balance) {
      showToast(`अधिकतम बकाया राशि ₹${cust.balance} है।`, 'error');
      return false;
    }

    setAllCustomers((prev) =>
      prev.map((c) => {
        if (c.id !== customerId || (c.shopId || DEFAULT_SHOP_ID) !== activeShopId) return c;
        const newBal = Math.max(0, Number((c.balance - payAmt).toFixed(2)));
        const tx = {
          id: `tx-${Date.now()}`,
          date: new Date().toISOString(),
          type: 'payment' as const,
          amount: payAmt,
          note: note.trim() || 'उधार भुगतान',
        };
        return {
          ...c,
          balance: newBal,
          transactions: [tx, ...(c.transactions || [])],
          updatedAt: new Date().toISOString(),
        };
      })
    );
    showToast(`₹${payAmt} भुगतान दर्ज हुआ! बकाया: ₹${Math.max(0, cust.balance - payAmt)}`);
    return true;
  };

  // Expenses (scoped to activeShopId)
  const addExpense = (expenseData: Omit<Expense, 'id' | 'createdAt' | 'createdBy'>) => {
    const cleanCategory = (expenseData.category || '').trim();
    const newExp: Expense = {
      ...expenseData,
      category: cleanCategory,
      id: `exp-${Date.now()}`,
      shopId: activeShopId,
      createdBy: currentUser?.name || 'मालिक',
      createdAt: new Date().toISOString(),
    };
    setAllExpenses((prev) => [newExp, ...prev]);
    if (cleanCategory && !expenseCategories.some((c) => c.toLowerCase() === cleanCategory.toLowerCase())) {
      setExpenseCategoriesByShop((prev) => ({
        ...prev,
        [activeShopId]: [...(prev[activeShopId] || []), cleanCategory],
      }));
    }
    showToast(`खर्च ₹${newExp.amount} दर्ज हुआ`);
    return true;
  };

  const deleteExpense = (id: string) => {
    setAllExpenses((prev) =>
      prev.filter((e) => !(e.id === id && (e.shopId || DEFAULT_SHOP_ID) === activeShopId))
    );
    showToast('खर्च हटाया गया');
    return true;
  };

  // Backup & Restore (scoped to active shop; preserves other shops)
  const exportBackup = () => {
    const payload = {
      version: 4,
      shopId: activeShopId,
      exportDate: new Date().toISOString(),
      appName: 'मेरी दुकान (Meri Dukaan)',
      settings,
      categories,
      expenseCategories,
      products,
      customers,
      sales,
      expenses,
      users: shopUsers,
      subscriptions,
      paymentRequests: isOwnerAdmin
        ? paymentRequests
        : paymentRequests.filter((r) => r.userId === currentUser?.id),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meri-dukaan-backup-${formatLocalDate(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('बैकअप JSON फाइल डाउनलोड हो गई!');
  };

  const importBackup = async (file: File): Promise<{ success: boolean; message: string }> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const content = e.target?.result as string;
          const parsed = JSON.parse(content);
          const integrityCheck = validateDatabaseIntegrity(parsed);
          if (!integrityCheck.valid) {
            showToast(`बैकअप अमान्य: ${integrityCheck.reason}`, 'error');
            return resolve({ success: false, message: integrityCheck.reason || 'अमान्य बैकअप' });
          }

          const importedProducts: Product[] = (parsed.products || []).map((p: Product) => ({
            ...p,
            shopId: activeShopId,
          }));
          const importedCustomers: Customer[] = (parsed.customers || []).map((c: Customer) => ({
            ...c,
            shopId: activeShopId,
          }));
          const importedSales: Sale[] = (parsed.sales || []).map((s: Sale) => ({
            ...s,
            shopId: activeShopId,
          }));
          const importedExpenses: Expense[] = (parsed.expenses || []).map((ex: Expense) => ({
            ...ex,
            shopId: activeShopId,
          }));

          const importedCats: string[] = Array.isArray(parsed.categories)
            ? parsed.categories
            : Array.from(new Set(importedProducts.map((p) => (p.category || '').trim()).filter(Boolean)));
          const importedExpCats: string[] = Array.isArray(parsed.expenseCategories)
            ? parsed.expenseCategories
            : Array.from(new Set(importedExpenses.map((ex) => (ex.category || '').trim()).filter(Boolean)));

          if (parsed.settings) {
            setSettingsByShop((prev) => ({
              ...prev,
              [activeShopId]: {
                ...createBlankShopSettings(),
                ...parsed.settings,
              },
            }));
          }
          setCategoriesByShop((prev) => ({ ...prev, [activeShopId]: importedCats }));
          setExpenseCategoriesByShop((prev) => ({ ...prev, [activeShopId]: importedExpCats }));
          setAllProducts((prev) => [
            ...prev.filter((p) => (p.shopId || DEFAULT_SHOP_ID) !== activeShopId),
            ...importedProducts,
          ]);
          setAllCustomers((prev) => [
            ...prev.filter((c) => (c.shopId || DEFAULT_SHOP_ID) !== activeShopId),
            ...importedCustomers,
          ]);
          setAllSales((prev) => [
            ...prev.filter((s) => (s.shopId || DEFAULT_SHOP_ID) !== activeShopId),
            ...importedSales,
          ]);
          setAllExpenses((prev) => [
            ...prev.filter((ex) => (ex.shopId || DEFAULT_SHOP_ID) !== activeShopId),
            ...importedExpenses,
          ]);

          showToast('इस दुकान का डेटाबेस सुरक्षित रूप से रीस्टोर हुआ!');
          resolve({ success: true, message: 'सफल' });
        } catch {
          showToast('बैकअप लोड करने में त्रुटि!', 'error');
          resolve({ success: false, message: 'पार्सिंग त्रुटि' });
        }
      };
      reader.readAsText(file);
    });
  };

  // Resets ONLY the active shop's business records (never deletes owner account or other shops)
  const resetAllData = () => {
    setAllProducts((prev) => prev.filter((p) => (p.shopId || DEFAULT_SHOP_ID) !== activeShopId));
    setAllCustomers((prev) => prev.filter((c) => (c.shopId || DEFAULT_SHOP_ID) !== activeShopId));
    setAllSales((prev) => prev.filter((s) => (s.shopId || DEFAULT_SHOP_ID) !== activeShopId));
    setAllExpenses((prev) => prev.filter((e) => (e.shopId || DEFAULT_SHOP_ID) !== activeShopId));
    setCategoriesByShop((prev) => ({ ...prev, [activeShopId]: [] }));
    setExpenseCategoriesByShop((prev) => ({ ...prev, [activeShopId]: [] }));
    clearTransientShopSession();
    showToast('इस दुकान का स्टॉक, ग्राहक, बिल, खर्च व कैटेगरी डेटा साफ कर दिया गया।', 'info');
  };

  return (
    <AppContext.Provider
      value={{
        isLoaded,
        currentVersion: APP_CURRENT_VERSION,
        currentVersionCode: APP_CURRENT_VERSION_CODE,
        remoteReleaseInfo,
        remoteFeatureFlags,
        isCheckingUpdates,
        updateCheckError,
        lastUpdateCheckTime,
        hasUpdateAvailable,
        isMandatoryUpdate,
        showUpdateBanner,
        dismissUpdateBanner: () => setShowUpdateBanner(false),
        checkForUpdates,
        toggleRemoteFeature,
        resetRemoteFeatures,
        isFeatureEnabled,
        subscriptions,
        paymentRequests,
        subscriptionStatus,
        refreshSubscriptionCheck,
        isOwnerAdmin,
        isOwnerTestModeAllowed,
        testModeState,
        setTestModeState,
        saveUpiId,
        submitPaymentRequest,
        approvePaymentRequest,
        rejectPaymentRequest,
        activeShopId,
        shopNamesById,
        currentUser,
        users,
        shopUsers,
        login,
        logout,
        setupOwner,
        registerCustomerShop,
        addUser,
        updateUser,
        deleteUser,
        can,
        settings,
        updateSettings,
        categories,
        addCategory,
        renameCategory,
        deleteCategory,
        expenseCategories,
        addExpenseCategory,
        renameExpenseCategory,
        deleteExpenseCategory,
        products,
        addProduct,
        updateProduct,
        deleteProduct,
        cart,
        discount,
        selectedCustomerId,
        paymentMode,
        paidAmount,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        setDiscount,
        setSelectedCustomerId,
        setPaymentMode,
        setPaidAmount: (v) => {
          setPaidAmount(v);
          setPaidAmountTouched(true);
        },
        completeSale,
        sales,
        lastReceipt,
        setLastReceipt,
        customers,
        addCustomer,
        updateCustomer,
        deleteCustomer,
        recordCustomerPayment,
        expenses,
        addExpense,
        deleteExpense,
        exportBackup,
        importBackup,
        resetAllData,
        toast: showToast,
        activeToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
}
