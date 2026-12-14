import React from 'react';
import { useApp } from '../context/AppContext';
import { formatCurrency, Sale } from '../utils/billing';
import { formatLocalDate } from '../utils/subscription';
import {
  TrendingUp,
  CreditCard,
  AlertTriangle,
  ReceiptText,
  Plus,
  ArrowRight,
  Eye,
  Calendar,
  Clock,
  Coins,
} from 'lucide-react';
import { NavTab } from './BottomNavBar';

interface DashboardScreenProps {
  onNavigate: (tab: NavTab) => void;
  onViewReceipt: (sale: Sale) => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({ onNavigate, onViewReceipt }) => {
  const { sales, products, customers, can } = useApp();

  const todayStr = formatLocalDate(new Date());
  const todaySales = sales.filter((s) => {
    const d = new Date(s.date);
    return !Number.isNaN(d.getTime()) && formatLocalDate(d) === todayStr;
  });

  const todayRevenue = todaySales.reduce((acc, s) => acc + (s.total || 0), 0);
  const todayProfit = todaySales.reduce((acc, s) => acc + (s.profit || 0), 0);
  const totalDues = customers.reduce((acc, c) => acc + (c.balance || 0), 0);
  const customersWithDues = customers.filter((c) => c.balance > 0);

  const lowStockProducts = products.filter((p) => p.qty <= p.minStock);
  const recentSales = [...sales].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);

  return (
    <div className="space-y-5 animate-in fade-in duration-150">
      {/* Top Banner / Greeting */}
      <div className="bg-gradient-to-r from-emerald-800 to-green-700 rounded-2xl p-4 sm:p-5 text-white shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-200 text-xs font-semibold uppercase tracking-wider">
            <Calendar className="w-3.5 h-3.5" />
            <span>{new Date().toLocaleDateString('hi-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black mt-1">दुकान डैशबोर्ड</h2>
          <p className="text-xs sm:text-sm text-emerald-100/90 mt-0.5">
            आज की बिक्री, मुनाफा, स्टॉक और उधार का ताजा हिसाब।
          </p>
        </div>

        {can('billing') && (
          <button
            onClick={() => onNavigate('billing')}
            className="flex items-center gap-2 bg-white text-emerald-900 px-4 py-2.5 rounded-xl font-extrabold text-sm shadow-md hover:bg-emerald-50 active:scale-95 transition"
          >
            <Plus className="w-4 h-4 text-emerald-700" />
            <span>+ नया बिल बनाएँ</span>
          </button>
        )}
      </div>

      {/* 4 Summary Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Today's Sales */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs relative overflow-hidden group hover:border-emerald-300 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-tight">आज की बिक्री</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <ReceiptText className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 mt-2">
            {formatCurrency(todayRevenue)}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-semibold mt-1">
            <span>{todaySales.length} बिल कटे</span>
          </div>
        </div>

        {/* Today's Profit */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs relative overflow-hidden group hover:border-green-300 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-tight">अनुमानित मुनाफा</span>
            <div className="w-8 h-8 rounded-xl bg-green-100 text-green-700 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-green-700 mt-2">
            {formatCurrency(todayProfit)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            खरीद मूल्य के आधार पर
          </div>
        </div>

        {/* Total Credit / Udhaar */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs relative overflow-hidden group hover:border-rose-300 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-tight">कुल बकाया उधार</span>
            <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-rose-600 mt-2">
            {formatCurrency(totalDues)}
          </div>
          <button
            onClick={() => onNavigate('customers')}
            className="flex items-center gap-1 text-xs text-rose-700 font-semibold mt-1 hover:underline text-left"
          >
            <span>{customersWithDues.length} ग्राहकों पर बाकी</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        {/* Low Stock Warning */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs relative overflow-hidden group hover:border-amber-300 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-tight">कम स्टॉक अलर्ट</span>
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-amber-600 mt-2">
            {lowStockProducts.length} सामान
          </div>
          <button
            onClick={() => onNavigate('stock')}
            className="flex items-center gap-1 text-xs text-amber-700 font-semibold mt-1 hover:underline text-left"
          >
            <span>तुरंत स्टॉक जाँचें</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Quick Action Buttons Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {can('billing') && (
          <button
            onClick={() => onNavigate('billing')}
            className="flex items-center justify-center gap-2 p-3 rounded-xl bg-white border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 text-slate-800 text-xs sm:text-sm font-bold shadow-2xs transition active:scale-95"
          >
            <ReceiptText className="w-4 h-4 text-emerald-600" />
            <span>बिलिंग शुरू करें</span>
          </button>
        )}
        {can('stock') && (
          <button
            onClick={() => onNavigate('stock')}
            className="flex items-center justify-center gap-2 p-3 rounded-xl bg-white border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 text-slate-800 text-xs sm:text-sm font-bold shadow-2xs transition active:scale-95"
          >
            <Plus className="w-4 h-4 text-emerald-600" />
            <span>नया सामान जोड़ें</span>
          </button>
        )}
        {can('customers') && (
          <button
            onClick={() => onNavigate('customers')}
            className="flex items-center justify-center gap-2 p-3 rounded-xl bg-white border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 text-slate-800 text-xs sm:text-sm font-bold shadow-2xs transition active:scale-95"
          >
            <Coins className="w-4 h-4 text-amber-600" />
            <span>उधार खाता देखें</span>
          </button>
        )}
        <button
          onClick={() => onNavigate('expenses')}
          className="flex items-center justify-center gap-2 p-3 rounded-xl bg-white border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 text-slate-800 text-xs sm:text-sm font-bold shadow-2xs transition active:scale-95"
        >
          <Plus className="w-4 h-4 text-rose-600" />
          <span>दुकान खर्च जोड़ें</span>
        </button>
      </div>

      {/* Two Column Layout: Low Stock & Recent Sales */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Low Stock Card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-amber-500 animate-pulse" />
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">कम स्टॉक वाले सामान</h3>
            </div>
            <button
              onClick={() => onNavigate('stock')}
              className="text-xs text-emerald-700 hover:text-emerald-800 font-bold flex items-center gap-1"
            >
              <span>सभी देखें</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="mt-3">
            {products.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs sm:text-sm">
                अभी कोई सामान नहीं जोड़ा गया है। “स्टॉक” से अपना पहला सामान जोड़ें।
              </div>
            ) : lowStockProducts.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs sm:text-sm">
                🎉 सभी सामानों का पर्याप्त स्टॉक उपलब्ध है!
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {lowStockProducts.slice(0, 6).map((prod) => (
                  <div key={prod.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 text-xs sm:text-sm truncate">{prod.name}</p>
                      <p className="text-[11px] text-slate-500">
                        {prod.category} · न्यूनतम: {prod.minStock} {prod.unit}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-xs font-black px-2 py-0.5 rounded-full ${
                          prod.qty <= 0
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {prod.qty <= 0 ? 'स्टॉक खत्म' : `${prod.qty} ${prod.unit}`}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Sales Card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-600" />
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">हाल की बिक्री (Recent Sales)</h3>
            </div>
            <button
              onClick={() => onNavigate('reports')}
              className="text-xs text-emerald-700 hover:text-emerald-800 font-bold flex items-center gap-1"
            >
              <span>रिपोर्ट देखें</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="mt-3">
            {recentSales.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs sm:text-sm">
                अभी कोई बिक्री दर्ज नहीं हुई है।
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {recentSales.map((sale) => (
                  <div key={sale.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800 text-xs sm:text-sm">{sale.customerName}</span>
                        <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded">
                          {sale.paymentMode}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        #{sale.invoiceNo} · {new Date(sale.date).toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right">
                        <p className="font-extrabold text-slate-900 text-xs sm:text-sm">{formatCurrency(sale.total)}</p>
                        {sale.due > 0 && (
                          <p className="text-[10px] text-rose-600 font-bold">उधार: {formatCurrency(sale.due)}</p>
                        )}
                      </div>
                      <button
                        onClick={() => onViewReceipt(sale)}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition"
                        title="रसीद देखें"
                        aria-label="रसीद देखें"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
