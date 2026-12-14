import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { DEFAULT_SHOP_ID } from '../utils/billing';
import { Store, KeyRound, ArrowRight, UserPlus, LogIn } from 'lucide-react';

export const LoginModal: React.FC = () => {
  const { users, shopNamesById, login, registerCustomerShop, settings } = useApp();

  const hasExistingUsers = users.length > 0;
  const activeUsers = users.filter((u) => u.active);
  const selectableUsers = activeUsers.length > 0 ? activeUsers : users;

  // 'register' when no users exist yet; 'login' when users exist, with a clear button to register a new shop/customer
  const [mode, setMode] = useState<'login' | 'register'>(() => (users.length === 0 ? 'register' : 'login'));

  const [username, setUsername] = useState(selectableUsers[0]?.username || '');
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (users.length === 0) {
      setMode('register');
    }
  }, [users.length]);

  useEffect(() => {
    if (selectableUsers.length > 0 && !selectableUsers.some((u) => u.username === username)) {
      setUsername(selectableUsers[0].username);
    }
  }, [selectableUsers, username]);

  // Registration form fields (always blank for a new customer shop)
  const [regShopName, setRegShopName] = useState('');
  const [regOwnerName, setRegOwnerName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPin, setRegPin] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);
    const targetUsername = username || selectableUsers[0]?.username || '';
    const res = await login(targetUsername, pin);
    setIsSubmitting(false);
    if (!res.success) {
      setErrorMsg(res.message);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!regShopName.trim()) {
      setErrorMsg('कृपया दुकान का नाम लिखें!');
      return;
    }
    if (!regOwnerName.trim()) {
      setErrorMsg('कृपया मालिक का नाम लिखें!');
      return;
    }
    if (!regUsername.trim()) {
      setErrorMsg('कृपया यूज़रनेम लिखें!');
      return;
    }
    if (!regPin || regPin.length < 4) {
      setErrorMsg('PIN कम से कम 4 अंकों का होना चाहिए!');
      return;
    }
    setIsSubmitting(true);
    const res = await registerCustomerShop(regShopName, regOwnerName, regUsername, regPin, regEmail);
    setIsSubmitting(false);
    if (!res.success) {
      setErrorMsg(res.message);
    }
  };

  const openRegisterMode = () => {
    setErrorMsg('');
    setRegShopName('');
    setRegOwnerName('');
    setRegUsername('');
    setRegEmail('');
    setRegPin('');
    setMode('register');
  };

  const openLoginMode = () => {
    setErrorMsg('');
    setPin('');
    setMode('login');
  };

  const distinctShopCount = new Set(users.map((u) => u.shopId || DEFAULT_SHOP_ID)).size;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-100 flex flex-col items-center text-center my-auto">
        {/* App Logo */}
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-emerald-800 to-green-600 text-white flex items-center justify-center shadow-lg shadow-emerald-700/20 mb-4">
          <Store className="w-8 h-8" />
        </div>

        <h2 className="text-xl font-black text-slate-900">
          {mode === 'register'
            ? hasExistingUsers
              ? 'नई दुकान / नया ग्राहक रजिस्ट्रेशन'
              : 'दुकान का पहला सेटअप'
            : settings.shopName || 'मेरी दुकान'}
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          {mode === 'register'
            ? 'अपनी नई खाली दुकान बनाएँ — 7 दिन का फ्री ट्रायल स्वतः शुरू होगा'
            : 'सुरक्षित लॉगिन के लिए अपना PIN दर्ज करें'}
        </p>

        {errorMsg && (
          <div className="w-full mt-3 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 text-left">
            {errorMsg}
          </div>
        )}

        {mode === 'register' ? (
          <form onSubmit={handleRegister} className="w-full mt-4 space-y-3 text-left">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">दुकान का नाम *</label>
              <input
                type="text"
                required
                value={regShopName}
                onChange={(e) => setRegShopName(e.target.value)}
                placeholder="अपनी दुकान का नाम लिखें"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">मालिक का नाम *</label>
              <input
                type="text"
                required
                value={regOwnerName}
                onChange={(e) => setRegOwnerName(e.target.value)}
                placeholder="अपना पूरा नाम लिखें"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">यूज़रनेम *</label>
              <input
                type="text"
                required
                value={regUsername}
                onChange={(e) => setRegUsername(e.target.value.toLowerCase().trim())}
                placeholder="अपना यूज़रनेम चुनें"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">ईमेल (वैकल्पिक)</label>
              <input
                type="email"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value.toLowerCase().trim())}
                placeholder="name@example.com"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">नया 4-अंकों का PIN *</label>
              <input
                type="password"
                inputMode="numeric"
                required
                value={regPin}
                onChange={(e) => setRegPin(e.target.value)}
                placeholder="कम से कम 4 अंकों का PIN"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 mt-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm rounded-xl shadow-md transition"
            >
              {hasExistingUsers
                ? 'नई दुकान रजिस्टर करें व ट्रायल शुरू करें'
                : 'सेटअप पूरा करें व दुकान खोलें'}
            </button>

            {hasExistingUsers && (
              <button
                type="button"
                onClick={openLoginMode}
                className="w-full py-2 mt-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>पहले से खाता है? लॉगिन पर वापस जाएँ</span>
              </button>
            )}
          </form>
        ) : (
          <div className="w-full mt-4 space-y-4">
            <form onSubmit={handleLogin} className="w-full space-y-3 text-left">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">यूज़र चुनें</label>
                <select
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {selectableUsers.map((u) => {
                    const shopLabel = shopNamesById[u.shopId || DEFAULT_SHOP_ID];
                    return (
                      <option key={u.id} value={u.username}>
                        {u.name} (@{u.username})
                        {distinctShopCount > 1 && shopLabel ? ` — ${shopLabel}` : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
                  <span>सुरक्षित PIN</span>
                  <KeyRound className="w-3.5 h-3.5 text-slate-400" />
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  required
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="4 अंकों का PIN डालें"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-black tracking-widest text-center focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 mt-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm rounded-xl shadow-md flex items-center justify-center gap-2 transition active:scale-98"
              >
                <span>लॉगिन करें</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Clear New Customer Registration CTA even when other local users exist */}
            <div className="pt-3 border-t border-slate-100 space-y-1.5">
              <button
                type="button"
                onClick={openRegisterMode}
                className="w-full py-2.5 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 transition"
              >
                <UserPlus className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>नई दुकान / नया ग्राहक — सेटअप करें</span>
              </button>
              <p className="text-[11px] text-slate-400">
                नए ग्राहक के लिए बिल्कुल खाली दुकान व 7 दिन का फ्री ट्रायल
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
