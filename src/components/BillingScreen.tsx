import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { Product, formatCurrency, calculateCartTotals, PaymentMode, Sale } from '../utils/billing';
import { BarcodeScannerModal } from './BarcodeScannerModal';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  UserPlus,
  Receipt,
  Tag,
  AlertCircle,
  ShoppingBag,
  Barcode,
  Camera,
  X,
} from 'lucide-react';

interface BillingScreenProps {
  onSaleComplete: (sale: Sale) => void;
}

export const BillingScreen: React.FC<BillingScreenProps> = ({ onSaleComplete }) => {
  const {
    products,
    customers,
    cart,
    discount,
    setDiscount,
    selectedCustomerId,
    setSelectedCustomerId,
    paymentMode,
    setPaymentMode,
    paidAmount,
    setPaidAmount,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    completeSale,
    addCustomer,
    isFeatureEnabled,
    toast,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showAddCustomerModal, setShowAddCustomerModal] = useState(false);
  const [showBarcodeScanModal, setShowBarcodeScanModal] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustAddress, setNewCustAddress] = useState('');

  // Categories list
  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.category).filter(Boolean));
    return ['all', ...Array.from(set)];
  }, [products]);

  // Filtered products (only products with qty > 0 or searchable)
  const filteredProducts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return products.filter((p) => {
      const matchCat = selectedCategory === 'all' || p.category === selectedCategory;
      const matchText =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchCat && matchText;
    });
  }, [products, searchQuery, selectedCategory]);

  const totals = useMemo(() => calculateCartTotals(cart, discount), [cart, discount]);
  const dueAmount = Math.max(0, totals.total - paidAmount);

  const handleCheckout = () => {
    const result = completeSale();
    if (result.success && result.sale) {
      onSaleComplete(result.sale);
    }
  };

  const handleCreateCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustName.trim()) return;
    const ok = addCustomer({
      name: newCustName,
      phone: newCustPhone,
      address: newCustAddress,
    });
    if (ok) {
      setShowAddCustomerModal(false);
      setNewCustName('');
      setNewCustPhone('');
      setNewCustAddress('');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pb-2">
      {/* LEFT COLUMN: Product Catalog (Cols 7 on desktop) */}
      <div className="lg:col-span-7 space-y-3">
        {/* Search Bar & Category Chips */}
        <div className="bg-white rounded-2xl p-3 sm:p-4 border border-slate-200/80 shadow-xs space-y-3">
          <div className="flex items-center gap-2">
            <div className="relative grow">
              <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="सामान का नाम या SKU कोड खोजें..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition"
              />
            </div>

            {isFeatureEnabled('enable_barcode_scanner') && (
              <button
                type="button"
                onClick={() => setShowBarcodeScanModal(true)}
                className="flex items-center gap-1.5 px-3 sm:px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition active:scale-95 shadow-xs shrink-0"
                title="कैमरा से बारकोड स्कैन करें (Camera Barcode Scanner)"
              >
                <Camera className="w-4 h-4" />
                <span className="hidden sm:inline">कैमरा स्कैन</span>
                <span className="sm:hidden">स्कैन</span>
              </button>
            )}
          </div>

          {/* Category Chips Scroll */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-full font-bold whitespace-nowrap transition active:scale-95 ${
                  selectedCategory === cat
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat === 'all' ? 'सभी सामान' : cat}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid */}
        <div className="bg-white rounded-2xl p-3 sm:p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-3 text-xs text-slate-500 font-semibold">
            <span>उपलब्ध सामान ({filteredProducts.length})</span>
            <span>क्लिक करके बिल में जोड़ें</span>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs sm:text-sm">
              {products.length === 0
                ? 'अभी कोई सामान नहीं जोड़ा गया है। पहले स्टॉक सेक्शन में अपनी कैटेगरी और सामान जोड़ें।'
                : 'कोई सामान नहीं मिला। कृपया दूसरा नाम या SKU खोजें।'}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3 max-h-[58vh] overflow-y-auto pr-1">
              {filteredProducts.map((p) => {
                const inCart = cart.find((i) => i.productId === p.id);
                const isOutOfStock = p.qty <= 0;

                return (
                  <button
                    key={p.id}
                    disabled={isOutOfStock}
                    onClick={() => addToCart(p, 1)}
                    className={`text-left p-3 rounded-xl border flex flex-col justify-between transition-all relative ${
                      isOutOfStock
                        ? 'border-slate-200 bg-slate-50 opacity-60 cursor-not-allowed'
                        : inCart
                        ? 'border-emerald-500 bg-emerald-50/40 shadow-xs ring-1 ring-emerald-500'
                        : 'border-slate-200/90 hover:border-emerald-300 hover:bg-slate-50/80 active:scale-98'
                    }`}
                  >
                    {inCart && (
                      <span className="absolute -top-1.5 -right-1.5 bg-emerald-600 text-white text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center shadow-xs">
                        {inCart.qty}
                      </span>
                    )}

                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-mono text-slate-400 truncate">{p.sku || 'ITEM'}</span>
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full ${
                            p.qty <= 0
                              ? 'bg-rose-100 text-rose-700'
                              : p.qty <= p.minStock
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          स्टॉक: {p.qty} {p.unit}
                        </span>
                      </div>
                      <h4 className="font-bold text-slate-800 text-xs sm:text-sm mt-1 line-clamp-2 leading-snug">
                        {p.name}
                      </h4>
                    </div>

                    <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-emerald-700 font-extrabold text-sm sm:text-base">
                        {formatCurrency(p.salePrice)}
                      </span>
                      <span className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs font-bold">
                        +
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: Cart & Checkout (Cols 5 on desktop) */}
      <div className="lg:col-span-5 space-y-3">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-4">
          {/* Cart Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-emerald-700" />
              <h3 className="font-extrabold text-slate-900 text-base">मौजूदा बिल (Cart)</h3>
              <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-2 py-0.5 rounded-full">
                {cart.length} सामान
              </span>
            </div>

            {cart.length > 0 && (
              <button
                onClick={clearCart}
                className="text-xs text-rose-600 hover:text-rose-700 font-semibold flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>खाली करें</span>
              </button>
            )}
          </div>

          {/* Cart Items List */}
          <div className="space-y-2 max-h-[30vh] overflow-y-auto pr-1">
            {cart.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs sm:text-sm">
                कार्ट खाली है। बाईं तरफ से सामान चुनें।
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={item.productId}
                  className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 grow">
                    <p className="font-bold text-slate-800 text-xs truncate">{item.name}</p>
                    <p className="text-[11px] text-slate-500">
                      ₹{item.price} / {item.unit}
                    </p>
                  </div>

                  {/* Quantity Stepper */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => updateCartQty(item.productId, item.qty - 1)}
                      className="w-6 h-6 rounded-md bg-white border border-slate-300 flex items-center justify-center text-slate-700 hover:bg-slate-100"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={item.qty}
                      onChange={(e) => updateCartQty(item.productId, Number(e.target.value))}
                      className="w-10 text-center text-xs font-bold bg-white border border-slate-300 rounded-md py-0.5"
                    />
                    <button
                      onClick={() => updateCartQty(item.productId, item.qty + 1)}
                      className="w-6 h-6 rounded-md bg-white border border-slate-300 flex items-center justify-center text-slate-700 hover:bg-slate-100"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Total item price */}
                  <div className="text-right shrink-0 min-w-[60px]">
                    <span className="font-extrabold text-xs text-slate-900">
                      ₹{item.price * item.qty}
                    </span>
                  </div>

                  {/* Remove button */}
                  <button
                    onClick={() => removeFromCart(item.productId)}
                    className="p-1 text-slate-400 hover:text-rose-600 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Customer Selection */}
          <div className="pt-2 border-t border-slate-100 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label className="font-bold text-slate-700">ग्राहक (Customer)</label>
              <button
                type="button"
                onClick={() => setShowAddCustomerModal(true)}
                className="text-emerald-700 hover:text-emerald-800 font-bold flex items-center gap-1"
              >
                <UserPlus className="w-3 h-3" />
                <span>+ नया ग्राहक</span>
              </button>
            </div>
            <select
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">नकद ग्राहक (Cash Customer)</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.phone ? `(${c.phone})` : ''} {c.balance > 0 ? `· बकाया ₹${c.balance}` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Discount & Payment Mode */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Tag className="w-3 h-3 text-emerald-600" />
                <span>छूट (Discount ₹)</span>
              </label>
              <input
                type="number"
                min="0"
                value={discount || ''}
                placeholder="0"
                onChange={(e) => setDiscount(Math.max(0, Number(e.target.value)))}
                className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">भुगतान प्रकार</label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="नकद">नकद (Cash)</option>
                <option value="UPI">UPI (GPay/PhonePe)</option>
                <option value="कार्ड">कार्ड (Card)</option>
                <option value="उधार">उधार (Credit)</option>
                <option value="मिश्रित">मिश्रित (Split)</option>
              </select>
            </div>
          </div>

          {/* Received Paid Amount */}
          <div>
            <div className="flex justify-between items-center text-[11px] font-bold text-slate-700 mb-1">
              <span>प्राप्त राशि (Received ₹)</span>
              {dueAmount > 0 && <span className="text-rose-600 font-extrabold">उधार बाकी: ₹{dueAmount}</span>}
            </div>
            <input
              type="number"
              min="0"
              value={paidAmount}
              onChange={(e) => setPaidAmount(Number(e.target.value))}
              className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Validation Warning */}
          {dueAmount > 0 && !selectedCustomerId && (
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center gap-2 text-xs text-amber-800">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
              <span>उधार पर बिल बनाने के लिए ऊपर ग्राहक चुनना जरूरी है।</span>
            </div>
          )}

          {/* Totals Summary */}
          <div className="pt-2 border-t border-dashed border-slate-200 space-y-1 text-xs">
            <div className="flex justify-between text-slate-500">
              <span>उप-योग (Subtotal):</span>
              <span>{formatCurrency(totals.subtotal)}</span>
            </div>
            {totals.discount > 0 && (
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>छूट (Discount):</span>
                <span>− {formatCurrency(totals.discount)}</span>
              </div>
            )}

            {/* Remote Config Gated: GST Tax Breakdown */}
            {isFeatureEnabled('enable_gst_tax_breakdown') && totals.total > 0 && (
              <div className="p-2 rounded-lg bg-emerald-50/70 border border-emerald-200/70 text-[11px] text-emerald-900 space-y-0.5">
                <div className="flex justify-between font-bold">
                  <span>GST कर विवरण (18% GST सम्मिलित):</span>
                  <span>{formatCurrency((totals.total * 18) / 118)}</span>
                </div>
                <div className="flex justify-between text-[10px] text-emerald-700">
                  <span>• CGST (9%): {formatCurrency((totals.total * 9) / 118)}</span>
                  <span>• SGST (9%): {formatCurrency((totals.total * 9) / 118)}</span>
                </div>
              </div>
            )}

            <div className="flex justify-between items-baseline pt-2 border-t border-slate-800 font-extrabold text-base text-slate-900">
              <span>कुल राशि (Grand Total):</span>
              <span className="text-emerald-700 text-lg">{formatCurrency(totals.total)}</span>
            </div>
          </div>

          {/* Checkout Button */}
          <button
            disabled={cart.length === 0 || (dueAmount > 0 && !selectedCustomerId)}
            onClick={handleCheckout}
            className={`w-full py-3 rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 shadow-md transition active:scale-98 ${
              cart.length === 0 || (dueAmount > 0 && !selectedCustomerId)
                ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                : 'bg-emerald-700 hover:bg-emerald-800 text-white'
            }`}
          >
            <Receipt className="w-4 h-4" />
            <span>बिल सेव करें व प्रिंट रसीद निकालें</span>
          </button>
        </div>
      </div>

      {/* Live Device Camera Barcode Scanner Modal */}
      <BarcodeScannerModal
        isOpen={showBarcodeScanModal}
        onClose={() => setShowBarcodeScanModal(false)}
        products={products}
        onProductScanned={(scannedProduct) => {
          addToCart(scannedProduct, 1);
          toast(`“${scannedProduct.name}” कार्ट में जोड़ा गया (${formatCurrency(scannedProduct.salePrice)})`);
        }}
        onBarcodeNotFound={(code) => {
          toast(`बारकोड / SKU '${code}' वाला सामान स्टॉक में नहीं मिला!`, 'error');
        }}
      />

      {/* Quick Add Customer Dialog */}
      {showAddCustomerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl animate-in zoom-in-95">
            <h3 className="font-bold text-slate-900 text-base mb-3">नया ग्राहक जोड़ें</h3>
            <form onSubmit={handleCreateCustomer} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">नाम *</label>
                <input
                  type="text"
                  required
                  value={newCustName}
                  onChange={(e) => setNewCustName(e.target.value)}
                  placeholder="उदा. रमेश जी"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">मोबाइल नंबर</label>
                <input
                  type="tel"
                  value={newCustPhone}
                  onChange={(e) => setNewCustPhone(e.target.value)}
                  placeholder="10 अंकों का मोबाइल"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">पता / गाँव</label>
                <input
                  type="text"
                  value={newCustAddress}
                  onChange={(e) => setNewCustAddress(e.target.value)}
                  placeholder="पता या गाँव का नाम"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddCustomerModal(false)}
                  className="px-3 py-2 rounded-xl text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white"
                >
                  सेव करें
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
