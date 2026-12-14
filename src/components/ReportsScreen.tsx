import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { formatCurrency, calculateReportMetrics, Sale } from '../utils/billing';
import {
  BarChart3,
  Calendar,
  Download,
  TrendingUp,
  Receipt,
  Wallet,
  Coins,
  Eye,
  CheckCircle,
} from 'lucide-react';

interface ReportsScreenProps {
  onViewReceipt: (sale: Sale) => void;
}

function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function toLocalDateKey(dateValue: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
    return dateValue;
  }
  const parsed = new Date(dateValue);
  if (!Number.isNaN(parsed.getTime())) {
    return formatLocalDate(parsed);
  }
  return dateValue.slice(0, 10);
}

export const ReportsScreen: React.FC<ReportsScreenProps> = ({ onViewReceipt }) => {
  const { sales, expenses } = useApp();

  const now = new Date();
  const todayStr = formatLocalDate(now);
  const firstOfMonth = formatLocalDate(new Date(now.getFullYear(), now.getMonth(), 1));

  const [startDate, setStartDate] = useState(firstOfMonth);
  const [endDate, setEndDate] = useState(todayStr);

  // Quick preset handlers (using local timezone dates)
  const setToday = () => {
    const localToday = formatLocalDate(new Date());
    setStartDate(localToday);
    setEndDate(localToday);
  };

  const setThisWeek = () => {
    const current = new Date();
    const day = current.getDay();
    const diff = current.getDate() - day + (day === 0 ? -6 : 1); // Monday
    const monday = new Date(current.getFullYear(), current.getMonth(), diff);
    setStartDate(formatLocalDate(monday));
    setEndDate(formatLocalDate(current));
  };

  const setThisMonth = () => {
    const current = new Date();
    const monthStart = new Date(current.getFullYear(), current.getMonth(), 1);
    setStartDate(formatLocalDate(monthStart));
    setEndDate(formatLocalDate(current));
  };

  const filteredSales = useMemo(() => {
    return sales.filter((s) => {
      const d = toLocalDateKey(s.date);
      return d >= startDate && d <= endDate;
    });
  }, [sales, startDate, endDate]);

  const filteredExpenses = useMemo(() => {
    return expenses.filter((e) => {
      const d = toLocalDateKey(e.date);
      return d >= startDate && d <= endDate;
    });
  }, [expenses, startDate, endDate]);

  const metrics = useMemo(() => {
    return calculateReportMetrics(filteredSales, filteredExpenses);
  }, [filteredSales, filteredExpenses]);

  // Export CSV with UTF-8 BOM for accurate Devanagari display in Microsoft Excel
  const exportCSV = () => {
    const headers = [
      'दिनांक व समय',
      'बिल नंबर',
      'ग्राहक का नाम',
      'मोबाइल',
      'सामान संख्या',
      'उप-योग (₹)',
      'छूट (₹)',
      'कुल बिक्री (₹)',
      'प्राप्त राशि (₹)',
      'बकाया उधार (₹)',
      'भुगतान तरीका',
      'अनुमानित मुनाफा (₹)',
      'कैशियर',
    ];

    const rows = filteredSales.map((s) => [
      new Date(s.date).toLocaleString('hi-IN'),
      s.invoiceNo,
      s.customerName,
      s.customerPhone || '',
      s.items.reduce((acc, i) => acc + i.qty, 0),
      s.subtotal,
      s.discount,
      s.total,
      s.paid,
      s.due,
      s.paymentMode,
      s.profit,
      s.userName,
    ]);

    const csvContent =
      '\uFEFF' +
      [headers, ...rows]
        .map((row) =>
          row
            .map((val) => `"${String(val ?? '').replace(/"/g, '""')}"`)
            .join(',')
        )
        .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meri-dukaan-sales-report-${startDate}-to-${endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-150">
      {/* Header Card */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-emerald-700" />
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">बिक्री व मुनाफा रिपोर्ट्स (Reports)</h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            तारीख के अनुसार बिक्री, शुद्ध मुनाफा, प्राप्त राशि और खर्च का पूर्ण विश्लेषण।
          </p>
        </div>

        <button
          onClick={exportCSV}
          disabled={filteredSales.length === 0}
          className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-xs transition active:scale-95 ${
            filteredSales.length === 0
              ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
              : 'bg-emerald-700 hover:bg-emerald-800 text-white'
          }`}
        >
          <Download className="w-4 h-4" />
          <span>Excel (CSV) डाउनलोड करें</span>
        </button>
      </div>

      {/* Date Range Picker & Quick Presets */}
      <div className="bg-white rounded-2xl p-3 sm:p-4 border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <div className="flex items-center gap-1.5 text-xs text-slate-700 font-bold">
            <Calendar className="w-4 h-4 text-emerald-600" />
            <span>शुरू:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold focus:bg-white"
            />
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-700 font-bold">
            <span>अंत:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold focus:bg-white"
            />
          </div>
        </div>

        {/* Quick Filter Buttons */}
        <div className="flex gap-1.5 text-xs font-bold">
          <button
            onClick={setToday}
            className={`px-3 py-1.5 rounded-lg border transition ${
              startDate === todayStr && endDate === todayStr
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            आज
          </button>
          <button
            onClick={setThisWeek}
            className="px-3 py-1.5 rounded-lg border bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 transition"
          >
            इस सप्ताह
          </button>
          <button
            onClick={setThisMonth}
            className={`px-3 py-1.5 rounded-lg border transition ${
              startDate === firstOfMonth && endDate === todayStr
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            इस महीने
          </button>
        </div>
      </div>

      {/* 6 Metric Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Total Sales */}
        <div className="bg-white rounded-2xl p-3 sm:p-4 border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">कुल बिक्री</div>
          <div className="text-lg sm:text-xl font-black text-slate-900 mt-1">
            {formatCurrency(metrics.totalSales)}
          </div>
          <div className="text-[10px] text-emerald-700 font-bold mt-0.5">{metrics.salesCount} बिल</div>
        </div>

        {/* Total Collected */}
        <div className="bg-white rounded-2xl p-3 sm:p-4 border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">प्राप्त राशि</div>
          <div className="text-lg sm:text-xl font-black text-emerald-700 mt-1">
            {formatCurrency(metrics.totalPaid)}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">नकद / ऑनलाइन</div>
        </div>

        {/* New Dues */}
        <div className="bg-white rounded-2xl p-3 sm:p-4 border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">नया उधार</div>
          <div className="text-lg sm:text-xl font-black text-rose-600 mt-1">
            {formatCurrency(metrics.totalDues)}
          </div>
          <div className="text-[10px] text-rose-500 mt-0.5">बकाया जोड़ा गया</div>
        </div>

        {/* Gross Profit */}
        <div className="bg-white rounded-2xl p-3 sm:p-4 border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">सकल मुनाफ़ा</div>
          <div className="text-lg sm:text-xl font-black text-green-700 mt-1">
            {formatCurrency(metrics.grossProfit)}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">बिक्री − खरीद लागत</div>
        </div>

        {/* Total Expenses */}
        <div className="bg-white rounded-2xl p-3 sm:p-4 border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">कुल खर्च</div>
          <div className="text-lg sm:text-xl font-black text-amber-600 mt-1">
            {formatCurrency(metrics.totalExpenses)}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">{filteredExpenses.length} प्रविष्टियाँ</div>
        </div>

        {/* Net Result / Pure Profit */}
        <div
          className={`rounded-2xl p-3 sm:p-4 border shadow-xs ${
            metrics.netResult >= 0
              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
              : 'bg-rose-50 border-rose-200 text-rose-950'
          }`}
        >
          <div className="text-[11px] font-bold uppercase tracking-tight">शुद्ध परिणाम (Net)</div>
          <div
            className={`text-lg sm:text-xl font-black mt-1 ${
              metrics.netResult >= 0 ? 'text-emerald-800' : 'text-rose-700'
            }`}
          >
            {formatCurrency(metrics.netResult)}
          </div>
          <div className="text-[10px] text-slate-600 font-semibold mt-0.5">मुनाफा − खर्च</div>
        </div>
      </div>

      {/* Sales Table Breakdown */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">बिक्री विवरण (Sales Ledger)</h3>
          <span className="text-xs text-slate-500">
            {filteredSales.length} बिल प्रदर्शित
          </span>
        </div>

        {filteredSales.length === 0 ? (
          <div className="py-16 text-center text-slate-400 text-sm">
            चुनी गई समयावधि में कोई बिक्री नहीं मिली।
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase text-[11px]">
                <tr>
                  <th className="py-3 px-3 sm:px-4">दिनांक</th>
                  <th className="py-3 px-3">बिल नंबर</th>
                  <th className="py-3 px-3">ग्राहक</th>
                  <th className="py-3 px-3">भुगतान</th>
                  <th className="py-3 px-3 text-right">कुल राशि</th>
                  <th className="py-3 px-3 text-right">प्राप्त</th>
                  <th className="py-3 px-3 text-right">उधार</th>
                  <th className="py-3 px-3 text-right">मुनाफा</th>
                  <th className="py-3 px-3 sm:px-4 text-center">रसीद</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSales.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3 px-3 sm:px-4 text-slate-600 font-medium whitespace-nowrap">
                      {new Date(s.date).toLocaleDateString('hi-IN')}
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-slate-800">{s.invoiceNo}</td>
                    <td className="py-3 px-3">
                      <span className="font-bold text-slate-900">{s.customerName}</span>
                      {s.customerPhone && <span className="block text-[11px] text-slate-400">{s.customerPhone}</span>}
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-block bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[11px]">
                        {s.paymentMode}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-extrabold text-slate-900">
                      {formatCurrency(s.total)}
                    </td>
                    <td className="py-3 px-3 text-right font-medium text-emerald-700">
                      {formatCurrency(s.paid)}
                    </td>
                    <td className="py-3 px-3 text-right font-medium">
                      {s.due > 0 ? (
                        <span className="text-rose-600 font-bold">{formatCurrency(s.due)}</span>
                      ) : (
                        <span className="text-slate-400">₹0</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-green-700">
                      +{formatCurrency(s.profit)}
                    </td>
                    <td className="py-3 px-3 sm:px-4 text-center">
                      <button
                        onClick={() => onViewReceipt(s)}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                        title="रसीद देखें"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
