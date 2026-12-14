import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { CheckCircle2, XCircle, Clock, ShieldCheck, IndianRupee } from 'lucide-react';
import { formatCurrency } from '../utils/billing';

export const PaymentVerificationPanel: React.FC = () => {
  const { isOwnerAdmin, paymentRequests, approvePaymentRequest, rejectPaymentRequest } = useApp();
  const [filter, setFilter] = useState<'pending' | 'all'>('pending');
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  if (!isOwnerAdmin) return null;

  const pendingCount = paymentRequests.filter((r) => r.status === 'pending').length;
  const visibleRequests =
    filter === 'pending'
      ? paymentRequests.filter((r) => r.status === 'pending')
      : paymentRequests;

  const handleApprove = async (id: string) => {
    setBusyId(id);
    await approvePaymentRequest(id);
    setBusyId(null);
  };

  const handleRejectConfirm = async (id: string) => {
    setBusyId(id);
    await rejectPaymentRequest(id, rejectReason);
    setBusyId(null);
    setRejectingId(null);
    setRejectReason('');
  };

  const statusBadge = (status: 'pending' | 'approved' | 'rejected') => {
    switch (status) {
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
            <Clock className="w-3 h-3" />
            सत्यापन लंबित
          </span>
        );
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
            <CheckCircle2 className="w-3 h-3" />
            स्वीकृत
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800">
            <XCircle className="w-3 h-3" />
            अस्वीकृत
          </span>
        );
    }
  };

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-slate-900 text-base">
                UPI / UTR भुगतान सत्यापन (Admin Only)
              </h3>
              {pendingCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[11px] font-black">
                  {pendingCount} लंबित
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              UTR नंबर की जाँच के बाद ही स्वीकृत (Approve) करें — स्वीकृति पर प्लान तुरंत सक्रिय होगा।
            </p>
          </div>
        </div>

        <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold shrink-0">
          <button
            type="button"
            onClick={() => setFilter('pending')}
            className={`px-3 py-1.5 rounded-lg transition ${
              filter === 'pending' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600'
            }`}
          >
            लंबित ({pendingCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-lg transition ${
              filter === 'all' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600'
            }`}
          >
            सभी ({paymentRequests.length})
          </button>
        </div>
      </div>

      {visibleRequests.length === 0 ? (
        <div className="py-8 text-center text-xs sm:text-sm text-slate-400">
          {filter === 'pending'
            ? 'अभी कोई लंबित UTR सत्यापन अनुरोध नहीं है।'
            : 'अभी तक कोई UPI/UTR भुगतान अनुरोध प्राप्त नहीं हुआ है।'}
        </div>
      ) : (
        <div className="space-y-3">
          {visibleRequests.map((req) => (
            <div
              key={req.id}
              className="p-3.5 sm:p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-extrabold text-slate-900 text-sm">{req.userName}</span>
                    <span className="text-xs font-mono text-slate-500">@{req.username}</span>
                    {statusBadge(req.status)}
                  </div>
                  <p className="text-xs text-slate-600">
                    प्लान:{' '}
                    <strong className="text-slate-900">
                      {req.plan.toUpperCase()} ({req.billingCycle === 'yearly' ? 'वार्षिक' : 'मासिक'})
                    </strong>{' '}
                    · राशि:{' '}
                    <strong className="text-emerald-800 inline-flex items-center">
                      <IndianRupee className="w-3 h-3" />
                      {formatCurrency(req.amount).replace('₹', '')}
                    </strong>
                  </p>
                </div>

                <div className="text-left sm:text-right text-xs">
                  <div className="font-mono font-bold text-slate-900 bg-white border border-slate-200 px-2.5 py-1 rounded-lg inline-block">
                    UTR: {req.utrNumber}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {new Date(req.submittedAt).toLocaleString('hi-IN')}
                  </p>
                </div>
              </div>

              {req.status === 'rejected' && req.rejectionReason && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-1.5">
                  अस्वीकृति कारण: {req.rejectionReason}
                </p>
              )}

              {req.status === 'pending' && (
                <div className="pt-2 border-t border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-end gap-2">
                  {rejectingId === req.id ? (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full">
                      <input
                        type="text"
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="अस्वीकार करने का कारण (वैकल्पिक)"
                        className="flex-1 px-3 py-1.5 bg-white border border-rose-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busyId === req.id}
                          onClick={() => handleRejectConfirm(req.id)}
                          className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition"
                        >
                          अस्वीकार पक्का करें
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRejectingId(null);
                            setRejectReason('');
                          }}
                          className="px-3 py-1.5 bg-slate-200 text-slate-700 rounded-lg text-xs font-bold"
                        >
                          रद्द
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => setRejectingId(req.id)}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-rose-100 hover:bg-rose-200 text-rose-800 rounded-xl text-xs font-bold transition"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>अस्वीकार करें (Reject)</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => handleApprove(req.id)}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-xs transition"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>स्वीकृत करें व प्लान चालू करें (Approve)</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
