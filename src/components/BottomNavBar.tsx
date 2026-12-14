import React from 'react';
import { useApp } from '../context/AppContext';
import {
  LayoutDashboard,
  ReceiptText,
  Package,
  Users,
  Wallet,
  BarChart3,
  Settings,
  Sparkles,
  Crown,
  Lock,
} from 'lucide-react';

export type NavTab =
  | 'dashboard'
  | 'billing'
  | 'stock'
  | 'customers'
  | 'expenses'
  | 'reports'
  | 'updates'
  | 'settings'
  | 'my_plan'
  | 'pricing';

interface BottomNavBarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({ currentTab, onSelectTab }) => {
  const { products, customers, cart, can, subscriptionStatus, paymentRequests, isOwnerAdmin } = useApp();

  // Badges
  const lowStockCount = products.filter((p) => p.qty <= p.minStock).length;
  const duesCount = customers.filter((c) => c.balance > 0).length;
  const cartCount = cart.reduce((acc, i) => acc + i.qty, 0);
  const pendingUtrCount = isOwnerAdmin
    ? paymentRequests.filter((r) => r.status === 'pending').length
    : 0;

  const tabs: {
    id: NavTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    perm?: boolean;
    locked?: boolean;
  }[] = [
    {
      id: 'dashboard',
      label: 'डैशबोर्ड',
      icon: <LayoutDashboard className="w-5 h-5" />,
      locked: !subscriptionStatus.canAccessFeature('dashboard').allowed,
    },
    {
      id: 'billing',
      label: 'बिलिंग',
      icon: <ReceiptText className="w-5 h-5" />,
      badge: cartCount > 0 ? cartCount : undefined,
      locked: !subscriptionStatus.canAccessFeature('billing').allowed,
    },
    {
      id: 'stock',
      label: 'स्टॉक',
      icon: <Package className="w-5 h-5" />,
      badge: lowStockCount > 0 ? lowStockCount : undefined,
      locked: !subscriptionStatus.canAccessFeature('stock').allowed,
    },
    {
      id: 'customers',
      label: 'ग्राहक',
      icon: <Users className="w-5 h-5" />,
      badge: duesCount > 0 ? duesCount : undefined,
      locked: !subscriptionStatus.canAccessFeature('customers').allowed,
    },
    {
      id: 'expenses',
      label: 'खर्च',
      icon: <Wallet className="w-5 h-5" />,
      locked: !subscriptionStatus.canAccessFeature('expenses').allowed,
    },
    {
      id: 'reports',
      label: 'रिपोर्ट',
      icon: <BarChart3 className="w-5 h-5" />,
      locked: !subscriptionStatus.canAccessFeature('reports').allowed,
    },
    {
      id: 'my_plan',
      label: 'मेरा प्लान',
      icon: <Crown className="w-5 h-5" />,
      badge: pendingUtrCount > 0 ? pendingUtrCount : undefined,
    },
    {
      id: 'updates',
      label: 'अपडेट्स',
      icon: <Sparkles className="w-5 h-5" />,
      locked: !subscriptionStatus.canAccessFeature('updates').allowed,
    },
    {
      id: 'settings',
      label: 'सेटिंग्स',
      icon: <Settings className="w-5 h-5" />,
      perm: can('settings'),
      locked: !subscriptionStatus.canAccessFeature('settings').allowed,
    },
  ];

  const visibleTabs = tabs.filter((t) => t.perm === undefined || t.perm);

  return (
    <nav
      aria-label="मुख्य नेविगेशन"
      className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200/80 shadow-[0_-4px_20px_rgba(0,0,0,0.05)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="max-w-5xl mx-auto flex items-center justify-between sm:justify-around px-1 py-1 sm:py-1.5 overflow-x-auto no-scrollbar">
        {visibleTabs.map((tab) => {
          const isActive =
            currentTab === tab.id || (tab.id === 'my_plan' && currentTab === 'pricing');
          return (
            <button
              key={tab.id}
              aria-label={tab.label}
              onClick={() => onSelectTab(tab.id)}
              className={`relative flex flex-col items-center justify-center min-w-[54px] flex-1 py-1 px-1 transition-all group shrink-0 ${
                isActive ? 'text-emerald-700 font-bold' : 'text-slate-500 hover:text-slate-800 font-medium'
              }`}
            >
              {/* Material 3 active pill background */}
              <div
                className={`relative flex items-center justify-center w-11 h-7 rounded-full transition-all ${
                  isActive ? 'bg-emerald-100 text-emerald-800 shadow-xs' : 'group-hover:bg-slate-100'
                }`}
              >
                {tab.icon}
                {/* Lock indicator when blocked by plan */}
                {tab.locked && (
                  <span
                    className="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-amber-500 text-white flex items-center justify-center shadow-xs"
                    title="लॉक है"
                  >
                    <Lock className="w-2.5 h-2.5" />
                  </span>
                )}
                {/* Badge */}
                {!tab.locked && tab.badge !== undefined && tab.badge > 0 && (
                  <span
                    className={`absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 text-[10px] font-extrabold flex items-center justify-center rounded-full text-white shadow-xs ${
                      tab.id === 'stock'
                        ? 'bg-amber-600'
                        : tab.id === 'billing'
                        ? 'bg-emerald-600'
                        : tab.id === 'my_plan'
                        ? 'bg-amber-600'
                        : 'bg-rose-600'
                    }`}
                  >
                    {tab.badge > 99 ? '99+' : tab.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] sm:text-[11px] mt-0.5 tracking-tight truncate max-w-[58px] text-center">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
