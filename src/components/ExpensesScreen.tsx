import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { Expense, formatCurrency } from '../utils/billing';
import { formatLocalDate } from '../utils/subscription';
import {
  Wallet,
  Plus,
  Trash2,
  Calendar,
  X,
  TrendingDown,
  Tag,
  Tags,
  Edit2,
  Check,
} from 'lucide-react';

export const ExpensesScreen: React.FC = () => {
  const {
    expenses,
    expenseCategories,
    addExpenseCategory,
    renameExpenseCategory,
    deleteExpenseCategory,
    addExpense,
    deleteExpense,
  } = useApp();

  const [showAddModal, setShowAddModal] = useState(false);
  const [showCatPanel, setShowCatPanel] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [date, setDate] = useState(() => formatLocalDate(new Date()));
  const [category, setCategory] = useState<string>('');
  const [inlineCategory, setInlineCategory] = useState('');
  const [amount, setAmount] = useState<number | ''>('');
  const [note, setNote] = useState('');
  const [pendingDeleteExpense, setPendingDeleteExpense] = useState<Expense | null>(null);

  // Category panel state
  const [newExpCat, setNewExpCat] = useState('');
  const [editingExpCat, setEditingExpCat] = useState<string | null>(null);
  const [editExpCatDraft, setEditExpCatDraft] = useState('');

  const todayStr = formatLocalDate(new Date());
  const currentMonth = todayStr.slice(0, 7);

  const todayTotal = expenses
    .filter((e) => e.date === todayStr)
    .reduce((acc, e) => acc + (e.amount || 0), 0);

  const monthTotal = expenses
    .filter((e) => e.date.startsWith(currentMonth))
    .reduce((acc, e) => acc + (e.amount || 0), 0);

  const totalAll = expenses.reduce((acc, e) => acc + (e.amount || 0), 0);

  const filteredExpenses = useMemo(() => {
    return expenses
      .filter((e) => selectedCategory === 'all' || e.category === selectedCategory)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [expenses, selectedCategory]);

  const handleAddInlineCategory = () => {
    const clean = inlineCategory.trim();
    if (!clean) return;
    const res = addExpenseCategory(clean);
    if (res.success) {
      setCategory(clean);
      setInlineCategory('');
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (Number(amount) <= 0) return;
    addExpense({
      date,
      category: category.trim(),
      amount: Number(amount),
      note,
    });
    setShowAddModal(false);
    setAmount('');
    setNote('');
    setCategory('');
  };

  const handleDeleteExpCategory = (catName: string) => {
    const res = deleteExpenseCategory(catName);
    if (!res.success && res.usedByCount && res.usedByCount > 0) {
      deleteExpenseCategory(catName, { unassignExpenses: true });
    }
    if (selectedCategory === catName) setSelectedCategory('all');
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-150">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Wallet className="w-5 h-5 text-emerald-700" />
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">दुकान खर्च प्रबंधन (Expenses)</h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            दुकान के सभी दैनिक खर्चों का व्यवस्थित हिसाब रखें।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCatPanel((v) => !v)}
            className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 px-3.5 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition active:scale-95"
          >
            <Tags className="w-4 h-4 text-emerald-700" />
            <span>खर्च कैटेगरी ({expenseCategories.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setDate(formatLocalDate(new Date()));
              setCategory(expenseCategories[0] || '');
              setInlineCategory('');
              setAmount('');
              setNote('');
              setShowAddModal(true);
            }}
            className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-md transition active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>+ नया खर्च जोड़ें</span>
          </button>
        </div>
      </div>

      {/* Expense Category Manager (Empty by default) */}
      {showCatPanel && (
        <div className="bg-white rounded-2xl p-4 border border-emerald-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="font-extrabold text-slate-900 text-sm">खर्च कैटेगरी प्रबंधन</h3>
            <button
              type="button"
              onClick={() => setShowCatPanel(false)}
              className="p-1 rounded-lg hover:bg-slate-100 text-slate-400"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const res = addExpenseCategory(newExpCat);
              if (res.success) setNewExpCat('');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={newExpCat}
              onChange={(e) => setNewExpCat(e.target.value)}
              placeholder="नई खर्च कैटेगरी लिखें..."
              className="grow px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shrink-0"
            >
              + जोड़ें
            </button>
          </form>
          {expenseCategories.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-2">
              अभी कोई खर्च कैटेगरी नहीं है। ऊपर अपनी कैटेगरी जोड़ें।
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {expenseCategories.map((c) => (
                <div
                  key={c}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800"
                >
                  {editingExpCat === c ? (
                    <>
                      <input
                        type="text"
                        value={editExpCatDraft}
                        onChange={(e) => setEditExpCatDraft(e.target.value)}
                        className="w-24 px-1.5 py-0.5 bg-white border border-emerald-400 rounded text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const res = renameExpenseCategory(c, editExpCatDraft);
                          if (res.success) {
                            setEditingExpCat(null);
                            setEditExpCatDraft('');
                          }
                        }}
                        className="text-emerald-700"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </>
                  ) : (
                    <>
                      <span>{c}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingExpCat(c);
                          setEditExpCatDraft(c);
                        }}
                        className="text-slate-500 hover:text-emerald-700"
                        title="बदलें"
                      >
                        <Edit2 className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteExpCategory(c)}
                        className="text-slate-400 hover:text-rose-600"
                        title="हटाएँ"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>आज का खर्च</span>
            <TrendingDown className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 mt-2">
            {formatCurrency(todayTotal)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {expenses.filter((e) => e.date === todayStr).length} एंट्री
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>इस महीने का खर्च</span>
            <Calendar className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-amber-700 mt-2">
            {formatCurrency(monthTotal)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">चालू माह का कुल खर्च</div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>कुल दर्ज खर्च</span>
            <Wallet className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-rose-600 mt-2">
            {formatCurrency(totalAll)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">सभी {expenses.length} प्रविष्टियाँ</div>
        </div>
      </div>

      {/* Category filter (only user-created expense categories) */}
      <div className="bg-white rounded-2xl p-3 border border-slate-200/80 shadow-xs flex items-center gap-1.5 overflow-x-auto text-xs">
        <button
          onClick={() => setSelectedCategory('all')}
          className={`px-3 py-1.5 rounded-full font-bold whitespace-nowrap transition ${
            selectedCategory === 'all'
              ? 'bg-emerald-800 text-white'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          सभी श्रेणियाँ ({expenses.length})
        </button>
        {expenseCategories.map((c) => (
          <button
            key={c}
            onClick={() => setSelectedCategory(c)}
            className={`px-3 py-1.5 rounded-full font-bold whitespace-nowrap transition ${
              selectedCategory === c
                ? 'bg-emerald-800 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {c} ({expenses.filter((e) => e.category === c).length})
          </button>
        ))}
      </div>

      {/* Expense Entries Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {filteredExpenses.length === 0 ? (
          <div className="py-16 text-center text-slate-400 text-sm">
            कोई खर्च दर्ज नहीं है।
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase text-[11px] tracking-wider">
                <tr>
                  <th className="py-3 px-3 sm:px-4">दिनांक</th>
                  <th className="py-3 px-3">श्रेणी</th>
                  <th className="py-3 px-3">विवरण / नोट</th>
                  <th className="py-3 px-3 text-right">राशि (Amount)</th>
                  <th className="py-3 px-3 sm:px-4 text-right">कार्रवाई</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredExpenses.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3 px-3 sm:px-4 text-slate-700 font-medium">
                      {new Date(e.date + 'T00:00:00').toLocaleDateString('hi-IN')}
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200/60 px-2 py-0.5 rounded-full text-xs font-semibold">
                        <Tag className="w-3 h-3 text-amber-600" />
                        {e.category || 'बिना श्रेणी'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-600 max-w-[200px] truncate">
                      {e.note || '—'}
                    </td>
                    <td className="py-3 px-3 text-right font-extrabold text-rose-600">
                      {formatCurrency(e.amount)}
                    </td>
                    <td className="py-3 px-3 sm:px-4 text-right">
                      <button
                        onClick={() => setPendingDeleteExpense(e)}
                        className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                        title="हटाएँ"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Expense Modal */}
      {pendingDeleteExpense && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl space-y-3">
            <h3 className="font-bold text-slate-900 text-base">खर्च हटाएँ?</h3>
            <p className="text-xs text-slate-600">
              क्या आप इस <strong>₹{pendingDeleteExpense.amount}</strong> के खर्च को हटाना चाहते हैं?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingDeleteExpense(null)}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-100 text-slate-700"
              >
                रद्द करें
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteExpense(pendingDeleteExpense.id);
                  setPendingDeleteExpense(null);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 text-white"
              >
                हटाएँ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Expense Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">नया खर्च दर्ज करें</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3 pt-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">तारीख *</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">श्रेणी (Category)</label>
                {expenseCategories.length > 0 ? (
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="">-- खर्च कैटेगरी चुनें --</option>
                    {expenseCategories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                    कोई खर्च कैटेगरी नहीं है — नीचे अपनी कैटेगरी जोड़ें:
                  </p>
                )}
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={inlineCategory}
                    onChange={(e) => setInlineCategory(e.target.value)}
                    placeholder="नई खर्च कैटेगरी जोड़ें..."
                    className="grow px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddInlineCategory}
                    className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold shrink-0"
                  >
                    + जोड़ें
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">राशि (₹) *</label>
                <input
                  type="number"
                  required
                  min="0.01"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="राशि दर्ज करें"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm font-extrabold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">विवरण / नोट</label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="खर्च का विवरण लिखें (वैकल्पिक)"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white"
                >
                  खर्च सेव करें
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
