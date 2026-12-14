import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { Product, formatCurrency, checkStockAlert } from '../utils/billing';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  Package,
  Tags,
  Check,
  AlertTriangle,
  X,
} from 'lucide-react';

export const StockScreen: React.FC = () => {
  const {
    products,
    categories,
    addCategory,
    renameCategory,
    deleteCategory,
    addProduct,
    updateProduct,
    deleteProduct,
    can,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterState, setFilterState] = useState<'all' | 'low' | 'out'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [pendingDeleteProduct, setPendingDeleteProduct] = useState<Product | null>(null);

  // Category manager state
  const [showCategoryManager, setShowCategoryManager] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCategoryName, setEditingCategoryName] = useState<string | null>(null);
  const [editCategoryDraft, setEditCategoryDraft] = useState('');
  const [categoryDeleteConfirm, setCategoryDeleteConfirm] = useState<{
    name: string;
    usedByCount: number;
  } | null>(null);

  // Inline quick-add category inside Add/Edit Product modal
  const [inlineCategoryName, setInlineCategoryName] = useState('');
  const [showInlineCategoryInput, setShowInlineCategoryInput] = useState(false);
  const [formError, setFormError] = useState('');

  // Product Form states (NEVER pre-fill any seeded category or dummy quantity)
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState('');
  const [category, setCategory] = useState('');
  const [purchasePrice, setPurchasePrice] = useState<number | ''>('');
  const [salePrice, setSalePrice] = useState<number | ''>('');
  const [qty, setQty] = useState<number | ''>('');
  const [minStock, setMinStock] = useState<number | ''>(5);
  const [unit, setUnit] = useState('पीस');

  // Categories shown in filter bar come strictly from the shop's own saved categories
  const filterCategories = useMemo(() => {
    return ['all', ...categories];
  }, [categories]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return products.filter((p) => {
      const status = checkStockAlert(p.qty, p.minStock);
      if (filterState === 'low' && status !== 'low') return false;
      if (filterState === 'out' && status !== 'out') return false;
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;

      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, filterState, selectedCategory]);

  const openAddModal = () => {
    setEditingProduct(null);
    setName('');
    setSku('');
    setBarcode('');
    setCategory('');
    setPurchasePrice('');
    setSalePrice('');
    setQty('');
    setMinStock(5);
    setUnit('पीस');
    setInlineCategoryName('');
    setShowInlineCategoryInput(false);
    setFormError('');
    setShowModal(true);
  };

  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setName(p.name);
    setSku(p.sku);
    setBarcode(p.barcode || '');
    setCategory(p.category || '');
    setPurchasePrice(p.purchasePrice);
    setSalePrice(p.salePrice);
    setQty(p.qty);
    setMinStock(p.minStock);
    setUnit(p.unit);
    setInlineCategoryName('');
    setShowInlineCategoryInput(false);
    setFormError('');
    setShowModal(true);
  };

  const handleAddCategorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addCategory(newCategoryName);
    if (res.success) {
      setNewCategoryName('');
    }
  };

  const handleRenameCategorySubmit = (oldName: string) => {
    const res = renameCategory(oldName, editCategoryDraft);
    if (res.success) {
      if (selectedCategory === oldName) {
        setSelectedCategory(editCategoryDraft.trim());
      }
      setEditingCategoryName(null);
      setEditCategoryDraft('');
    }
  };

  const handleRequestDeleteCategory = (catName: string) => {
    const res = deleteCategory(catName);
    if (res.success) {
      if (selectedCategory === catName) setSelectedCategory('all');
      return;
    }
    if (res.usedByCount && res.usedByCount > 0) {
      setCategoryDeleteConfirm({ name: catName, usedByCount: res.usedByCount });
    }
  };

  const handleConfirmUnassignDeleteCategory = () => {
    if (!categoryDeleteConfirm) return;
    const res = deleteCategory(categoryDeleteConfirm.name, { unassignProducts: true });
    if (res.success) {
      if (selectedCategory === categoryDeleteConfirm.name) setSelectedCategory('all');
      setCategoryDeleteConfirm(null);
    }
  };

  const handleInlineAddCategory = () => {
    const clean = inlineCategoryName.trim();
    if (!clean) return;
    const res = addCategory(clean);
    if (res.success) {
      setCategory(clean);
      setInlineCategoryName('');
      setShowInlineCategoryInput(false);
      setFormError('');
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!name.trim() || Number(salePrice) <= 0) return;

    if (categories.length === 0 && !category.trim()) {
      setFormError('कृपया पहले ऊपर अपनी एक कैटेगरी जोड़ें और चुनें।');
      return;
    }

    if (editingProduct) {
      updateProduct(editingProduct.id, {
        name,
        sku,
        barcode: barcode.trim() || undefined,
        category,
        purchasePrice: Number(purchasePrice) || 0,
        salePrice: Number(salePrice) || 0,
        qty: Number(qty) || 0,
        minStock: Number(minStock) || 0,
        unit,
      });
    } else {
      addProduct({
        name,
        sku,
        barcode: barcode.trim() || undefined,
        category,
        purchasePrice: Number(purchasePrice) || 0,
        salePrice: Number(salePrice) || 0,
        qty: Number(qty) || 0,
        minStock: Number(minStock) || 0,
        unit,
      });
    }
    setShowModal(false);
  };

  const confirmDeleteProduct = () => {
    if (!pendingDeleteProduct) return;
    deleteProduct(pendingDeleteProduct.id);
    setPendingDeleteProduct(null);
  };

  const totalStockValue = products.reduce((acc, p) => acc + p.qty * p.purchasePrice, 0);

  return (
    <div className="space-y-4 animate-in fade-in duration-150">
      {/* Top Header Card */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-emerald-700" />
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">स्टॉक व सामान प्रबंधन</h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            कुल सामान: <b className="text-slate-800">{products.length}</b> · कैटेगरी:{' '}
            <b className="text-slate-800">{categories.length}</b> · कुल स्टॉक लागत:{' '}
            <b className="text-emerald-700">{formatCurrency(totalStockValue)}</b>
          </p>
        </div>

        {can('stock') && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCategoryManager((v) => !v)}
              className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 px-3.5 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition active:scale-95"
            >
              <Tags className="w-4 h-4 text-emerald-700" />
              <span>कैटेगरी प्रबंधन ({categories.length})</span>
            </button>
            <button
              type="button"
              onClick={openAddModal}
              className="flex items-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-md transition active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>+ नया सामान जोड़ें</span>
            </button>
          </div>
        )}
      </div>

      {/* Category Management Panel (Empty by default; Add / Rename / Safe Delete) */}
      {can('stock') && showCategoryManager && (
        <div className="bg-white rounded-2xl p-4 border border-emerald-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Tags className="w-4 h-4 text-emerald-700" />
              <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
                कैटेगरी प्रबंधन (जोड़ें / बदलें / हटाएँ)
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowCategoryManager(false)}
              className="p-1 rounded-lg hover:bg-slate-100 text-slate-400"
              aria-label="कैटेगरी पैनल बंद करें"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleAddCategorySubmit} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="नई कैटेगरी का नाम लिखें..."
              className="grow px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs sm:text-sm rounded-xl shrink-0 transition"
            >
              + कैटेगरी जोड़ें
            </button>
          </form>

          {categories.length === 0 ? (
            <p className="text-xs text-slate-500 bg-slate-50 border border-dashed border-slate-200 rounded-xl p-3 text-center">
              अभी कोई कैटेगरी नहीं जोड़ी गई है। ऊपर नाम लिखकर अपनी पहली कैटेगरी बनाएँ।
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {categories.map((cat) => {
                const count = products.filter((p) => p.category === cat).length;
                const isEditing = editingCategoryName === cat;
                return (
                  <div
                    key={cat}
                    className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2"
                  >
                    {isEditing ? (
                      <div className="flex items-center gap-1.5 grow">
                        <input
                          type="text"
                          value={editCategoryDraft}
                          onChange={(e) => setEditCategoryDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleRenameCategorySubmit(cat);
                            } else if (e.key === 'Escape') {
                              setEditingCategoryName(null);
                              setEditCategoryDraft('');
                            }
                          }}
                          autoFocus
                          aria-label="कैटेगरी का नया नाम"
                          className="grow min-w-0 px-2 py-1 bg-white border border-emerald-400 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                        <button
                          type="button"
                          onClick={() => handleRenameCategorySubmit(cat)}
                          className="p-1.5 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 shrink-0"
                          title="नाम सेव करें"
                          aria-label="नाम सेव करें"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCategoryName(null);
                            setEditCategoryDraft('');
                          }}
                          className="p-1.5 rounded-lg bg-slate-200 text-slate-600 hover:bg-slate-300 shrink-0"
                          title="रद्द करें"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 text-xs sm:text-sm truncate">{cat}</p>
                          <p className="text-[11px] text-slate-500">{count} सामान</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCategoryName(cat);
                              setEditCategoryDraft(cat);
                            }}
                            className="p-1.5 rounded-lg text-slate-600 hover:bg-white hover:text-emerald-700 transition"
                            title="कैटेगरी नाम बदलें"
                            aria-label={`कैटेगरी बदलें ${cat}`}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRequestDeleteCategory(cat)}
                            className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                            title="कैटेगरी हटाएँ"
                            aria-label={`कैटेगरी हटाएँ ${cat}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Safe Delete Warning when products use the category */}
          {categoryDeleteConfirm && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 space-y-2">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-extrabold">
                    कैटेगरी “{categoryDeleteConfirm.name}” में {categoryDeleteConfirm.usedByCount} सामान मौजूद हैं!
                  </p>
                  <p className="text-amber-900 mt-0.5">
                    कोई भी सामान हटाया नहीं जाएगा। यदि आप आगे बढ़ते हैं तो इन {categoryDeleteConfirm.usedByCount} सामानों को सुरक्षित रखते हुए “बिना श्रेणी” कर दिया जाएगा।
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCategoryDeleteConfirm(null)}
                  className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-bold"
                >
                  रद्द करें
                </button>
                <button
                  type="button"
                  onClick={handleConfirmUnassignDeleteCategory}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold"
                >
                  सामान सुरक्षित रखते हुए कैटेगरी हटाएँ
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl p-3 sm:p-4 border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative grow">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="सामान का नाम, SKU या श्रेणी खोजें..."
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
            />
          </div>

          {/* Status Tabs */}
          <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold shrink-0">
            <button
              onClick={() => setFilterState('all')}
              className={`px-3 py-1.5 rounded-lg transition ${
                filterState === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              सभी ({products.length})
            </button>
            <button
              onClick={() => setFilterState('low')}
              className={`px-3 py-1.5 rounded-lg transition ${
                filterState === 'low' ? 'bg-white text-amber-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              कम स्टॉक ({products.filter((p) => p.qty > 0 && p.qty <= p.minStock).length})
            </button>
            <button
              onClick={() => setFilterState('out')}
              className={`px-3 py-1.5 rounded-lg transition ${
                filterState === 'out' ? 'bg-white text-rose-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              खत्म ({products.filter((p) => p.qty <= 0).length})
            </button>
          </div>
        </div>

        {/* Category Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          {filterCategories.map((c) => (
            <button
              key={c}
              onClick={() => setSelectedCategory(c)}
              className={`px-3 py-1 rounded-full font-bold whitespace-nowrap transition ${
                selectedCategory === c
                  ? 'bg-emerald-800 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {c === 'all' ? 'सभी श्रेणियाँ' : c}
            </button>
          ))}
          {categories.length === 0 && (
            <span className="text-[11px] text-slate-400 px-2">
              कोई कैटेगरी नहीं है — ऊपर “कैटेगरी प्रबंधन” से जोड़ें
            </span>
          )}
        </div>
      </div>

      {/* Stock Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {filteredProducts.length === 0 ? (
          <div className="py-16 text-center text-slate-400 text-sm">
            कोई सामान उपलब्ध नहीं है।
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase text-[11px] tracking-wider">
                <tr>
                  <th className="py-3 px-3 sm:px-4">सामान का विवरण</th>
                  <th className="py-3 px-3">श्रेणी</th>
                  <th className="py-3 px-3 text-right">खरीद मूल्य</th>
                  <th className="py-3 px-3 text-right">बिक्री मूल्य</th>
                  <th className="py-3 px-3 text-center">स्टॉक</th>
                  <th className="py-3 px-3 text-center">स्थिति</th>
                  {can('stock') && <th className="py-3 px-3 sm:px-4 text-right">कार्रवाई</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((p) => {
                  const status = checkStockAlert(p.qty, p.minStock);
                  const marginPct =
                    p.salePrice > 0 ? Math.round(((p.salePrice - p.purchasePrice) / p.salePrice) * 100) : 0;

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-3 sm:px-4">
                        <div className="font-bold text-slate-900">{p.name}</div>
                        <div className="text-[11px] font-mono text-slate-400">SKU: {p.sku || '—'}</div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="inline-block bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[11px]">
                          {p.category || 'बिना श्रेणी'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right text-slate-600 font-medium">
                        {formatCurrency(p.purchasePrice)}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <span className="font-bold text-emerald-700">{formatCurrency(p.salePrice)}</span>
                        {marginPct > 0 && (
                          <span className="block text-[10px] text-emerald-600 font-semibold">
                            +{marginPct}% मार्जिन
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="font-bold text-slate-800">
                          {p.qty} {p.unit}
                        </span>
                        <span className="block text-[10px] text-slate-400">न्यूनतम: {p.minStock}</span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            status === 'out'
                              ? 'bg-rose-100 text-rose-700'
                              : status === 'low'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {status === 'out' ? 'खत्म' : status === 'low' ? 'कम' : 'ठीक'}
                        </span>
                      </td>
                      {can('stock') && (
                        <td className="py-3 px-3 sm:px-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => openEditModal(p)}
                              className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-emerald-700 transition"
                              title="बदलें"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setPendingDeleteProduct(p)}
                              className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                              title="हटाएँ"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Product Delete Confirmation Modal */}
      {pendingDeleteProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl space-y-3">
            <h3 className="font-bold text-slate-900 text-base">सामान हटाएँ?</h3>
            <p className="text-xs text-slate-600">
              क्या आप “<strong>{pendingDeleteProduct.name}</strong>” को स्टॉक से हटाना चाहते हैं?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingDeleteProduct(null)}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700"
              >
                रद्द करें
              </button>
              <button
                type="button"
                onClick={confirmDeleteProduct}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white"
              >
                हटाएँ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Product Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-2xl animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">
                {editingProduct ? 'सामान संपादित करें (Edit)' : 'नया सामान जोड़ें (Add Product)'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3 pt-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">सामान का नाम *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="सामान का नाम लिखें"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">SKU कोड</label>
                  <input
                    type="text"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="उदा. ITEM-001"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm uppercase font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">बारकोड (EAN / QR)</label>
                  <input
                    type="text"
                    value={barcode}
                    onChange={(e) => setBarcode(e.target.value)}
                    placeholder="बारकोड नंबर (वैकल्पिक)"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Category Selection (Empty by default; prompts inline creation when no categories exist) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-700">कैटेगरी / श्रेणी</label>
                  {categories.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowInlineCategoryInput((v) => !v)}
                      className="text-[11px] font-bold text-emerald-700 hover:underline"
                    >
                      {showInlineCategoryInput ? 'बंद करें' : '+ नई कैटेगरी जोड़ें'}
                    </button>
                  )}
                </div>

                {categories.length === 0 ? (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
                    <p className="text-xs font-semibold text-amber-900">
                      अभी कोई कैटेगरी नहीं है। पहले अपनी खुद की कैटेगरी जोड़ें:
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={inlineCategoryName}
                        onChange={(e) => setInlineCategoryName(e.target.value)}
                        placeholder="नई कैटेगरी का नाम लिखें"
                        className="grow px-3 py-1.5 bg-white border border-amber-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={handleInlineAddCategory}
                        className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold shrink-0"
                      >
                        + जोड़ें
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <select
                      value={category}
                      onChange={(e) => {
                        setCategory(e.target.value);
                        setFormError('');
                      }}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="">-- कैटेगरी चुनें (या बिना श्रेणी) --</option>
                      {categories.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>

                    {showInlineCategoryInput && (
                      <div className="flex gap-2 pt-1">
                        <input
                          type="text"
                          value={inlineCategoryName}
                          onChange={(e) => setInlineCategoryName(e.target.value)}
                          placeholder="नई कैटेगरी का नाम लिखें"
                          className="grow px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                        <button
                          type="button"
                          onClick={handleInlineAddCategory}
                          className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold shrink-0"
                        >
                          + जोड़ें
                        </button>
                      </div>
                    )}
                  </>
                )}

                {formError && (
                  <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">
                    {formError}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">खरीद मूल्य (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={purchasePrice}
                    onChange={(e) => setPurchasePrice(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="0"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">बिक्री मूल्य (₹) *</label>
                  <input
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    value={salePrice}
                    onChange={(e) => setSalePrice(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="बिक्री मूल्य"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">मात्रा (Qty) *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={qty}
                    onChange={(e) => setQty(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="0"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">कम स्टॉक सीमा</label>
                  <input
                    type="number"
                    min="0"
                    value={minStock}
                    onChange={(e) => setMinStock(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">इकाई (Unit)</label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option>पीस</option>
                    <option>kg</option>
                    <option>g</option>
                    <option>L</option>
                    <option>ml</option>
                    <option>पैकेट</option>
                    <option>डिब्बा</option>
                    <option>दर्जन</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs"
                >
                  {editingProduct ? 'बदलाव सुरक्षित करें' : 'स्टॉक में जोड़ें'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
