import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { Customer, formatCurrency } from '../utils/billing';
import {
  Users,
  Search,
  Plus,
  Phone,
  MapPin,
  History,
  MessageCircle,
  CreditCard,
  Edit2,
  Trash2,
  X,
  ArrowDownLeft,
  ArrowUpRight,
} from 'lucide-react';

export const CustomersScreen: React.FC = () => {
  const {
    customers,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    recordCustomerPayment,
    settings,
    can,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'dues'>('all');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [paymentCustomer, setPaymentCustomer] = useState<Customer | null>(null);
  const [historyCustomer, setHistoryCustomer] = useState<Customer | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [initialBalance, setInitialBalance] = useState<number | ''>('');

  // Payment form state
  const [paymentAmount, setPaymentAmount] = useState<number | ''>('');
  const [paymentNote, setPaymentNote] = useState('उधार भुगतान (नकद/UPI)');

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return customers.filter((c) => {
      if (filterMode === 'dues' && c.balance <= 0) return false;
      if (!q) return true;
      return c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q) || c.address.toLowerCase().includes(q);
    });
  }, [customers, searchQuery, filterMode]);

  const totalDues = customers.reduce((acc, c) => acc + (c.balance || 0), 0);
  const duesCount = customers.filter((c) => c.balance > 0).length;

  const openAddModal = () => {
    setEditingCustomer(null);
    setName('');
    setPhone('');
    setAddress('');
    setInitialBalance('');
    setShowAddModal(true);
  };

  const openEditModal = (c: Customer) => {
    setEditingCustomer(c);
    setName(c.name);
    setPhone(c.phone);
    setAddress(c.address);
    setInitialBalance('');
    setShowAddModal(true);
  };

  const handleSaveCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (editingCustomer) {
      updateCustomer(editingCustomer.id, {
        name,
        phone,
        address,
      });
    } else {
      addCustomer({
        name,
        phone,
        address,
        initialBalance: Number(initialBalance) || 0,
      });
    }
    setShowAddModal(false);
  };

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentCustomer || Number(paymentAmount) <= 0) return;
    recordCustomerPayment(paymentCustomer.id, Number(paymentAmount), paymentNote);
    setPaymentCustomer(null);
    setPaymentAmount('');
  };

  const handleDelete = (c: Customer) => {
    if (c.balance > 0) {
      alert(`इस ग्राहक पर ₹${c.balance} उधार बाकी है! पहले भुगतान दर्ज करें।`);
      return;
    }
    if (confirm(`क्या आप “${c.name}” को ग्राहक सूची से हटाना चाहते हैं?`)) {
      deleteCustomer(c.id);
    }
  };

  const sendWhatsAppReminder = (c: Customer) => {
    const cleanPhone = c.phone.replace(/[^0-9]/g, '');
    const recipient = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    const text = `नमस्ते ${c.name} जी,\n` +
      `आपके *${settings.shopName || 'मेरी दुकान'}* पर *₹${c.balance}* का उधार बाकी है।\n` +
      `कृपया जल्द से जल्द भुगतान करने की कृपा करें।\n` +
      `धन्यवाद!`;
    const url = recipient ? `https://wa.me/${recipient}?text=${encodeURIComponent(text)}` : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-150">
      {/* Header & Stats Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2 bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-emerald-700" />
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">ग्राहक व उधार खाता बही (Khata)</h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              ग्राहकों का नाम, फोन, उधार हिसाब व लेन-देन का संपूर्ण रिकॉर्ड।
            </p>
          </div>

          {can('customers') && (
            <button
              onClick={openAddModal}
              className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-xl font-bold text-xs sm:text-sm shadow-md transition active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>+ नया ग्राहक जोड़ें</span>
            </button>
          )}
        </div>

        {/* Total Dues summary */}
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex flex-col justify-between">
          <span className="text-xs font-bold text-rose-700 uppercase tracking-tight">कुल बकाया उधार</span>
          <div className="text-2xl font-black text-rose-700 mt-1">{formatCurrency(totalDues)}</div>
          <span className="text-xs text-rose-600 font-semibold mt-1">{duesCount} ग्राहकों पर बाकी</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-3 sm:p-4 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row gap-2.5">
        <div className="relative grow">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ग्राहक का नाम, मोबाइल नंबर या पता खोजें..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
          />
        </div>

        <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold shrink-0">
          <button
            onClick={() => setFilterMode('all')}
            className={`px-3 py-1.5 rounded-lg transition ${
              filterMode === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            सभी ग्राहक ({customers.length})
          </button>
          <button
            onClick={() => setFilterMode('dues')}
            className={`px-3 py-1.5 rounded-lg transition ${
              filterMode === 'dues' ? 'bg-white text-rose-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            केवल बकाया वाले ({duesCount})
          </button>
        </div>
      </div>

      {/* Customer Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filteredCustomers.length === 0 ? (
          <div className="col-span-full py-16 text-center text-slate-400 text-sm bg-white rounded-2xl border border-slate-200/80">
            कोई ग्राहक नहीं मिला।
          </div>
        ) : (
          filteredCustomers.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs hover:border-emerald-300 transition flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-extrabold text-slate-900 text-sm sm:text-base leading-tight">
                      {c.name}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                      {c.phone ? (
                        <span className="flex items-center gap-1 font-mono">
                          <Phone className="w-3 h-3 text-slate-400" />
                          {c.phone}
                        </span>
                      ) : (
                        <span className="text-slate-400">फोन दर्ज नहीं</span>
                      )}
                    </div>
                    {c.address && (
                      <p className="flex items-center gap-1 text-[11px] text-slate-500 mt-0.5">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate">{c.address}</span>
                      </p>
                    )}
                  </div>

                  {/* Balance Badge */}
                  <div className="text-right shrink-0">
                    <span
                      className={`inline-block px-2.5 py-1 rounded-full text-xs font-black shadow-2xs ${
                        c.balance > 0
                          ? 'bg-rose-100 text-rose-700 border border-rose-200'
                          : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      }`}
                    >
                      {c.balance > 0 ? `उधार: ${formatCurrency(c.balance)}` : 'बेबाक (₹0)'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-1 text-xs">
                <div className="flex items-center gap-1">
                  {/* Ledger History Button */}
                  <button
                    onClick={() => setHistoryCustomer(c)}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold transition"
                    title="खाता विवरण देखें"
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>इतिहास</span>
                  </button>

                  {/* WhatsApp Reminder if dues > 0 */}
                  {c.balance > 0 && (
                    <button
                      onClick={() => sendWhatsAppReminder(c)}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold border border-emerald-200 transition"
                      title="WhatsApp पर तगादा भेजें"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>तगादा</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  {/* Record Payment Button */}
                  {c.balance > 0 && can('customers') && (
                    <button
                      onClick={() => {
                        setPaymentCustomer(c);
                        setPaymentAmount(c.balance);
                      }}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold transition shadow-2xs"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>जमा लें</span>
                    </button>
                  )}

                  {can('customers') && (
                    <button
                      onClick={() => openEditModal(c)}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                      title="संपादित करें"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {can('customers') && (
                    <button
                      onClick={() => handleDelete(c)}
                      className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="हटाएँ"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add / Edit Customer Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">
                {editingCustomer ? 'ग्राहक बदलें' : 'नया ग्राहक जोड़ें'}
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCustomer} className="space-y-3 pt-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ग्राहक का नाम *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="उदा. रमेश कुमार"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">मोबाइल नंबर</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10 अंकों का मोबाइल"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">पता / गाँव / गली</label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="दुकान के पास या गाँव का नाम"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {!editingCustomer && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">पुराना बकाया उधार (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={initialBalance}
                    onChange={(e) => setInitialBalance(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="यदि पहले से कोई उधार हो"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              )}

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
                  सेव करें
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {paymentCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">उधार भुगतान जमा करें</h3>
              <button onClick={() => setPaymentCustomer(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="my-3 p-3 bg-emerald-50 rounded-xl text-xs text-emerald-900">
              <p className="font-bold text-sm">{paymentCustomer.name}</p>
              <p className="mt-0.5">
                वर्तमान कुल बकाया उधार:{' '}
                <b className="text-rose-700 font-extrabold text-sm">{formatCurrency(paymentCustomer.balance)}</b>
              </p>
            </div>

            <form onSubmit={handleRecordPayment} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">जमा राशि (₹) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  max={paymentCustomer.balance}
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm font-extrabold text-emerald-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">विवरण / नोट</label>
                <input
                  type="text"
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                  placeholder="उदा. PhonePe / नकद मिला"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setPaymentCustomer(null)}
                  className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white"
                >
                  जमा दर्ज करें
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Ledger History Modal */}
      {historyCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl animate-in zoom-in-95 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-base">{historyCustomer.name} - खाता बही</h3>
                <p className="text-xs text-slate-500">
                  वर्तमान बकाया:{' '}
                  <b className={historyCustomer.balance > 0 ? 'text-rose-700' : 'text-emerald-700'}>
                    {formatCurrency(historyCustomer.balance)}
                  </b>
                </p>
              </div>
              <button onClick={() => setHistoryCustomer(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-3 grow overflow-y-auto space-y-2 pr-1">
              {!historyCustomer.transactions || historyCustomer.transactions.length === 0 ? (
                <div className="py-10 text-center text-slate-400 text-xs">कोई पुराना लेन-देन दर्ज नहीं है।</div>
              ) : (
                historyCustomer.transactions.map((tx) => (
                  <div
                    key={tx.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-2 text-xs ${
                      tx.type === 'payment'
                        ? 'bg-emerald-50/50 border-emerald-200'
                        : 'bg-rose-50/50 border-rose-200'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                          tx.type === 'payment'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {tx.type === 'payment' ? (
                          <ArrowDownLeft className="w-4 h-4" />
                        ) : (
                          <ArrowUpRight className="w-4 h-4" />
                        )}
                      </div>
                      <div>
                        <p className="font-bold text-slate-800">
                          {tx.type === 'payment'
                            ? 'जमा (भुगतान)'
                            : tx.type === 'opening'
                            ? 'प्रारंभिक उधार'
                            : 'सामान उधार'}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {new Date(tx.date).toLocaleDateString('hi-IN')} · {tx.note}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <span
                        className={`font-black text-sm ${
                          tx.type === 'payment' ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {tx.type === 'payment' ? `− ${formatCurrency(tx.amount)}` : `+ ${formatCurrency(tx.amount)}`}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setHistoryCustomer(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700"
              >
                बंद करें
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
