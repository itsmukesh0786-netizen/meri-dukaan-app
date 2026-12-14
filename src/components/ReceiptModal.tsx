import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Sale, formatCurrency, BILL_FOOTER_SUBLINE, resolveBillSlogan } from '../utils/billing';
import { downloadInvoiceA4Pdf, shareInvoiceA4Pdf } from '../utils/invoicePdf';
import { Printer, X, Share2, CheckCircle2, FileDown, Loader2, FileText } from 'lucide-react';

interface ReceiptModalProps {
  sale: Sale | null;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ sale, onClose }) => {
  const { settings, toast } = useApp();
  const [printMode, setPrintMode] = useState<'thermal' | 'a4'>('thermal');
  const [pdfBusyAction, setPdfBusyAction] = useState<'download' | 'share' | null>(null);
  const [pdfNotice, setPdfNotice] = useState<{ type: 'success' | 'info' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setPdfNotice(null);
    setPdfBusyAction(null);
  }, [sale?.id]);

  if (!sale) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadA4Pdf = async () => {
    if (pdfBusyAction) return;
    setPdfBusyAction('download');
    setPdfNotice(null);
    try {
      const result = await downloadInvoiceA4Pdf(sale, settings);
      const msg = `A4 PDF बिल (${result.filename}) डाउनलोड हो गया।`;
      setPdfNotice({ type: 'success', text: msg });
      toast(msg, 'success');
    } catch {
      const msg = 'A4 PDF बनाने में समस्या आई। कृपया पुनः प्रयास करें।';
      setPdfNotice({ type: 'error', text: msg });
      toast(msg, 'error');
    } finally {
      setPdfBusyAction(null);
    }
  };

  const handleShareA4Pdf = async () => {
    if (pdfBusyAction) return;
    setPdfBusyAction('share');
    setPdfNotice(null);
    try {
      const result = await shareInvoiceA4Pdf(sale, settings);
      if (result.status === 'shared') {
        setPdfNotice({ type: 'success', text: result.message });
        toast(result.message, 'success');
      } else if (result.status === 'downloaded_fallback') {
        setPdfNotice({ type: 'info', text: result.message });
        toast(result.message, 'info');
      } else {
        setPdfNotice({ type: 'info', text: result.message });
      }
    } catch {
      const msg = 'PDF शेयर तैयार करने में समस्या आई। कृपया A4 PDF डाउनलोड करें।';
      setPdfNotice({ type: 'error', text: msg });
      toast(msg, 'error');
    } finally {
      setPdfBusyAction(null);
    }
  };

  const shareOnWhatsApp = () => {
    const phone = sale.customerPhone ? sale.customerPhone.replace(/[^0-9]/g, '') : '';
    const cleanPhone = phone.length === 10 ? `91${phone}` : phone;

    const itemsSummary = sale.items
      .map((i) => `• ${i.name} (${i.qty} ${i.unit}) - ₹${i.price * i.qty}`)
      .join('\n');

    const message = `*${settings.shopName || 'मेरी दुकान'}*\n` +
      `--------------------------\n` +
      `बिल नंबर: #${sale.invoiceNo}\n` +
      `दिनांक: ${new Date(sale.date).toLocaleString('hi-IN')}\n` +
      `ग्राहक: ${sale.customerName}\n` +
      `--------------------------\n` +
      `सामान:\n${itemsSummary}\n` +
      `--------------------------\n` +
      `उप-योग: ₹${sale.subtotal}\n` +
      (sale.discount > 0 ? `छूट: -₹${sale.discount}\n` : '') +
      `*कुल राशि: ₹${sale.total}*\n` +
      `प्राप्त राशि: ₹${sale.paid}\n` +
      (sale.due > 0 ? `*बकाया (उधार): ₹${sale.due}*\n` : '') +
      `भुगतान प्रकार: ${sale.paymentMode}\n` +
      `--------------------------\n` +
      `${resolveBillSlogan(settings.billSlogan)}\n` +
      `${BILL_FOOTER_SUBLINE}`;

    const encoded = encodeURIComponent(message);
    const waUrl = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;
    window.open(waUrl, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="no-print p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-sm sm:text-base">बिल रसीद (Invoice)</h3>
              <p className="text-xs text-slate-500">बिल #{sale.invoiceNo}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Format toggle */}
            <div className="flex bg-slate-200/80 p-0.5 rounded-lg text-xs font-semibold">
              <button
                type="button"
                onClick={() => setPrintMode('thermal')}
                className={`px-2.5 py-1 rounded-md transition ${
                  printMode === 'thermal' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                थर्मल (POS)
              </button>
              <button
                type="button"
                onClick={() => setPrintMode('a4')}
                className={`px-2.5 py-1 rounded-md transition ${
                  printMode === 'a4' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                A4 शीट
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 transition"
              aria-label="बंद करें"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Receipt Body */}
        <div className="p-4 sm:p-6 overflow-y-auto grow flex justify-center bg-slate-100/60">
          <div
            id="printable-receipt"
            className={`bg-white p-5 border border-slate-200 rounded-xl shadow-xs text-slate-900 transition-all ${
              printMode === 'thermal' ? 'max-w-[340px] w-full text-xs font-mono' : 'w-full text-sm'
            }`}
          >
            {/* Shop Header */}
            <div className="text-center pb-3 border-b border-dashed border-slate-300">
              <h2 className="font-extrabold text-base sm:text-lg uppercase tracking-tight text-emerald-900">
                {settings.shopName || 'मेरी दुकान'}
              </h2>
              {settings.address && <p className="text-[11px] text-slate-600 mt-0.5">{settings.address}</p>}
              {settings.phone && <p className="text-[11px] text-slate-600">फोन: {settings.phone}</p>}
              {settings.gst && <p className="text-[11px] font-semibold text-slate-700">GSTIN: {settings.gst}</p>}
            </div>

            {/* Invoice Meta */}
            <div className="py-2.5 border-b border-dashed border-slate-300 flex flex-col gap-1 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-500">बिल संख्या:</span>
                <span className="font-bold">{sale.invoiceNo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">दिनांक व समय:</span>
                <span>{new Date(sale.date).toLocaleString('hi-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">कैशियर:</span>
                <span>{sale.userName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">ग्राहक:</span>
                <span className="font-semibold text-slate-800">{sale.customerName}</span>
              </div>
              {sale.customerPhone && (
                <div className="flex justify-between">
                  <span className="text-slate-500">मोबाइल:</span>
                  <span>{sale.customerPhone}</span>
                </div>
              )}
            </div>

            {/* Items Table */}
            <div className="py-3 border-b border-dashed border-slate-300">
              <div className="flex font-bold pb-1 text-[11px] text-slate-600 border-b border-slate-200">
                <span className="grow">विवरण</span>
                <span className="w-12 text-center">मात्रा</span>
                <span className="w-16 text-right">मूल्य</span>
                <span className="w-16 text-right">कुल</span>
              </div>
              <div className="divide-y divide-slate-100">
                {sale.items.map((item, idx) => (
                  <div key={idx} className="py-1.5 flex items-center text-[11px]">
                    <div className="grow pr-1">
                      <p className="font-medium text-slate-800">{item.name}</p>
                    </div>
                    <span className="w-12 text-center text-slate-600">
                      {item.qty} {item.unit}
                    </span>
                    <span className="w-16 text-right text-slate-600">₹{item.price}</span>
                    <span className="w-16 text-right font-bold text-slate-900">
                      ₹{item.price * item.qty}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Summary */}
            <div className="py-3 flex flex-col gap-1 text-[11px]">
              <div className="flex justify-between text-slate-600">
                <span>उप-योग (Subtotal):</span>
                <span>{formatCurrency(sale.subtotal)}</span>
              </div>
              {sale.discount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>छूट (Discount):</span>
                  <span>− {formatCurrency(sale.discount)}</span>
                </div>
              )}
              <div className="flex justify-between font-extrabold text-sm sm:text-base border-t border-slate-800 pt-2 text-slate-900 mt-1">
                <span>कुल राशि (Net Total):</span>
                <span>{formatCurrency(sale.total)}</span>
              </div>
              <div className="flex justify-between text-slate-700 pt-1">
                <span>प्राप्त राशि ({sale.paymentMode}):</span>
                <span className="font-bold text-emerald-700">{formatCurrency(sale.paid)}</span>
              </div>
              {sale.due > 0 && (
                <div className="flex justify-between text-rose-700 font-extrabold pt-0.5">
                  <span>बकाया (उधार बाकी):</span>
                  <span>{formatCurrency(sale.due)}</span>
                </div>
              )}
            </div>

            {/* Footer message */}
            <div className="pt-3 border-t border-dashed border-slate-300 text-center space-y-1">
              <p className="font-bold text-emerald-900 text-xs leading-snug">
                {resolveBillSlogan(settings.billSlogan)}
              </p>
              <p className="text-[10px] font-medium text-slate-600 leading-snug">
                {BILL_FOOTER_SUBLINE}
              </p>
              <p className="text-[9px] text-slate-400 pt-0.5">कंप्यूटर जनरेटेड रसीद · मेरी दुकान</p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="no-print p-3 sm:p-4 border-t border-slate-100 bg-slate-50 space-y-2.5">
          {pdfNotice && (
            <div
              role="status"
              className={`px-3 py-2 rounded-xl text-xs font-semibold border ${
                pdfNotice.type === 'error'
                  ? 'bg-rose-50 text-rose-800 border-rose-200'
                  : pdfNotice.type === 'info'
                  ? 'bg-amber-50 text-amber-900 border-amber-200'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200'
              }`}
            >
              {pdfNotice.text}
            </div>
          )}

          {/* Primary A4 PDF Download & Share Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              disabled={pdfBusyAction !== null}
              onClick={handleDownloadA4Pdf}
              className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs sm:text-sm font-bold shadow-xs transition active:scale-95"
              title="A4 (210×297mm) PDF फाइल डाउनलोड करें"
            >
              {pdfBusyAction === 'download' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileDown className="w-4 h-4 text-emerald-400" />
              )}
              <span>{pdfBusyAction === 'download' ? 'A4 PDF बन रहा है...' : 'A4 PDF डाउनलोड करें'}</span>
            </button>

            <button
              type="button"
              disabled={pdfBusyAction !== null}
              onClick={handleShareA4Pdf}
              className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white hover:bg-emerald-50 disabled:opacity-60 text-emerald-800 border border-emerald-300 text-xs sm:text-sm font-bold transition active:scale-95"
              title="A4 PDF फाइल शेयर करें (WhatsApp आदि पर)"
            >
              {pdfBusyAction === 'share' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileText className="w-4 h-4 text-emerald-700" />
              )}
              <span>{pdfBusyAction === 'share' ? 'तैयार हो रहा है...' : 'PDF शेयर करें'}</span>
            </button>
          </div>

          {/* Existing WhatsApp Text, Print, and Close Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/70">
            <button
              type="button"
              onClick={shareOnWhatsApp}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs sm:text-sm font-semibold transition"
            >
              <Share2 className="w-4 h-4 text-emerald-600" />
              <span>WhatsApp पर भेजें</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs sm:text-sm font-medium transition"
              >
                बंद करें
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-bold shadow-md transition active:scale-95"
              >
                <Printer className="w-4 h-4" />
                <span>प्रिंट रसीद</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
