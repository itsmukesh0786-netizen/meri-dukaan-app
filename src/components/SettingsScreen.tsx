import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  User,
  UserRole,
  DEFAULT_BILL_SLOGAN,
  BILL_FOOTER_SUBLINE,
  resolveBillSlogan,
} from '../utils/billing';
import {
  Settings,
  Store,
  Users,
  Database,
  Download,
  Upload,
  AlertOctagon,
  Plus,
  Edit2,
  Trash2,
  X,
  CheckCircle,
  KeyRound,
  ShieldCheck,
  QrCode,
  AlertTriangle,
  Tags,
  Check,
} from 'lucide-react';
import { PaymentVerificationPanel } from './PaymentVerificationPanel';
import { resolveEffectiveUpiConfig, validateUpiId } from '../utils/subscription';

export const SettingsScreen: React.FC = () => {
  const {
    settings,
    updateSettings,
    shopUsers,
    addUser,
    updateUser,
    deleteUser,
    currentUser,
    exportBackup,
    importBackup,
    resetAllData,
    isOwnerAdmin,
    saveUpiId,
    categories,
    products,
    addCategory,
    renameCategory,
    deleteCategory,
  } = useApp();

  // Settings form
  const [shopName, setShopName] = useState(settings.shopName || '');
  const [phone, setPhone] = useState(settings.phone || '');
  const [address, setAddress] = useState(settings.address || '');
  const [gst, setGst] = useState(settings.gst || '');
  const [prefix, setPrefix] = useState(settings.prefix || 'MD');
  const [invoiceStartNumber, setInvoiceStartNumber] = useState<number>(settings.invoiceStartNumber || 1);
  const [billSlogan, setBillSlogan] = useState(resolveBillSlogan(settings.billSlogan));

  // Sync shop profile inputs when active shop/settings change
  useEffect(() => {
    setShopName(settings.shopName || '');
    setPhone(settings.phone || '');
    setAddress(settings.address || '');
    setGst(settings.gst || '');
    setPrefix(settings.prefix || 'MD');
    setInvoiceStartNumber(settings.invoiceStartNumber || 1);
    setBillSlogan(resolveBillSlogan(settings.billSlogan));
  }, [
    settings.shopName,
    settings.phone,
    settings.address,
    settings.gst,
    settings.prefix,
    settings.invoiceStartNumber,
    settings.billSlogan,
  ]);

  // Owner/Admin UPI ID & Payee Name settings (pre-filled with default owner values)
  const effectiveUpi = resolveEffectiveUpiConfig(settings);
  const [upiIdInput, setUpiIdInput] = useState(effectiveUpi.upiId);
  const [upiPayeeNameInput, setUpiPayeeNameInput] = useState(effectiveUpi.payeeName);
  const [upiError, setUpiError] = useState('');

  useEffect(() => {
    const resolved = resolveEffectiveUpiConfig(settings);
    setUpiIdInput(resolved.upiId);
    setUpiPayeeNameInput(resolved.payeeName);
  }, [settings.upiId, settings.upiPayeeName]);

  // Category management states
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCat, setEditingCat] = useState<string | null>(null);
  const [editingCatValue, setEditingCatValue] = useState('');
  const [pendingDeleteCat, setPendingDeleteCat] = useState<{ name: string; count: number } | null>(null);

  // User modal states
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [uName, setUName] = useState('');
  const [uUsername, setUUsername] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uRole, setURole] = useState<UserRole>('cashier');
  const [uPin, setUPin] = useState('');
  const [uActive, setUActive] = useState(true);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const safeStart = Math.max(1, Math.floor(Number(invoiceStartNumber) || 1));
    const resolvedSlogan = resolveBillSlogan(billSlogan);
    setBillSlogan(resolvedSlogan);
    updateSettings({
      ...settings,
      shopName: shopName.trim() || 'मेरी दुकान',
      phone: phone.trim(),
      address: address.trim(),
      gst: gst.trim(),
      prefix: prefix.trim().toUpperCase() || 'MD',
      invoiceStartNumber: safeStart,
      billSlogan: resolvedSlogan,
    });
  };

  const handleAddCategorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    if (addCategory(trimmed).success) {
      setNewCategoryName('');
    }
  };

  const handleRenameCategorySave = (oldName: string) => {
    const trimmed = editingCatValue.trim();
    if (!trimmed || trimmed === oldName) {
      setEditingCat(null);
      return;
    }
    if (renameCategory(oldName, trimmed).success) {
      setEditingCat(null);
    }
  };

  const handleRequestDeleteCategory = (catName: string) => {
    const res = deleteCategory(catName, { unassignProducts: false });
    if (!res.success && (res.usedByCount || 0) > 0) {
      setPendingDeleteCat({ name: catName, count: res.usedByCount || 0 });
    }
  };

  const handleSaveUpiId = (e: React.FormEvent) => {
    e.preventDefault();
    setUpiError('');
    const res = saveUpiId(upiIdInput, upiPayeeNameInput);
    if (!res.success) {
      setUpiError(res.message);
    }
  };

  const openAddUser = () => {
    setEditingUser(null);
    setUName('');
    setUUsername('');
    setUEmail('');
    setURole('cashier');
    setUPin('');
    setUActive(true);
    setShowUserModal(true);
  };

  const openEditUser = (u: User) => {
    setEditingUser(u);
    setUName(u.name);
    setUUsername(u.username);
    setUEmail(u.email || '');
    setURole(u.role);
    setUPin('');
    setUActive(u.active);
    setShowUserModal(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uName.trim() || !uUsername.trim()) return;

    if (editingUser) {
      await updateUser(editingUser.id, {
        name: uName,
        username: uUsername,
        email: uEmail,
        role: uRole,
        active: uActive,
        pin: uPin || undefined,
      });
    } else {
      if (!uPin || uPin.length < 4) {
        return;
      }
      await addUser({
        name: uName,
        username: uUsername,
        email: uEmail,
        role: uRole,
        active: uActive,
        pin: uPin,
      });
    }
    setShowUserModal(false);
  };

  // Reset confirmation modal state
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetInput, setResetInput] = useState('');

  const handleDeleteUser = (u: User) => {
    deleteUser(u.id);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      importBackup(file);
    }
  };

  const confirmReset = () => {
    if (resetInput.trim() === 'DELETE') {
      resetAllData();
    }
  };

  const roleText = (r: UserRole) => {
    switch (r) {
      case 'owner':
        return 'मालिक (पूर्ण अधिकार)';
      case 'admin':
        return 'एडमिन';
      case 'cashier':
        return 'कैशियर (बिलिंग व ग्राहक)';
      case 'inventory':
        return 'स्टॉक मैनेजर (केवल स्टॉक)';
    }
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-150 pb-4">
      {/* Settings Header */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center gap-2">
        <Settings className="w-5 h-5 text-emerald-700" />
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">दुकान सेटिंग्स व डेटा प्रबंधन</h2>
          <p className="text-xs text-slate-500">दुकान का विवरण, कर्मचारी खाते और बैकअप नियंत्रण।</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* SHOP PROFILE SETTINGS */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <Store className="w-5 h-5 text-emerald-700" />
            <h3 className="font-extrabold text-slate-900 text-base">दुकान प्रोफाइल (Shop Info)</h3>
          </div>

          <form onSubmit={handleSaveSettings} className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">दुकान का नाम *</label>
              <input
                type="text"
                required
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">मोबाइल / WhatsApp नंबर</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">दुकान का पता (रसीद पर छपेगा)</label>
              <textarea
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">GSTIN (वैकल्पिक)</label>
                <input
                  type="text"
                  value={gst}
                  onChange={(e) => setGst(e.target.value)}
                  placeholder="उदा. 08AAAAA0000A1Z5"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">बिल नंबर प्रीफिक्स</label>
                <input
                  type="text"
                  maxLength={6}
                  value={prefix}
                  onChange={(e) => setPrefix(e.target.value.toUpperCase())}
                  placeholder="उदा. MD"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-bold uppercase focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">प्रारंभिक बिल नंबर</label>
                <input
                  type="number"
                  min={1}
                  value={invoiceStartNumber}
                  onChange={(e) => setInvoiceStartNumber(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-bold focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="pt-1">
              <label htmlFor="billSloganInput" className="block text-xs font-bold text-slate-700 mb-1">
                बिल फुटर स्लोगन (लाइन 1 — खाली छोड़ने पर डिफ़ॉल्ट स्लोगन दिखेगा)
              </label>
              <input
                id="billSloganInput"
                type="text"
                value={billSlogan}
                onChange={(e) => setBillSlogan(e.target.value)}
                placeholder={DEFAULT_BILL_SLOGAN}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <p className="mt-1 text-[11px] text-slate-500 leading-snug">
                बिल पर इसके नीचे स्थायी लाइन छपेगी: <span className="font-medium text-slate-700">“{BILL_FOOTER_SUBLINE}”</span>
              </p>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs transition"
            >
              सेटिंग्स सुरक्षित करें
            </button>
          </form>
        </div>

        {/* BACKUP & RESTORE */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <Database className="w-5 h-5 text-emerald-700" />
            <h3 className="font-extrabold text-slate-900 text-base">डेटा बैकअप व सुरक्षा</h3>
          </div>

          <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl text-xs text-emerald-900 space-y-1">
            <p className="font-bold flex items-center gap-1">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              100% ऑफलाइन लोकल डेटाबेस
            </p>
            <p className="text-[11px] text-emerald-800">
              ऐप का सारा डेटा (स्टॉक, ग्राहक, बिल व खर्च) इसी डिवाइस के स्टोरेज में सुरक्षित रहता है। इंटरनेट के बिना
              भी पूरा काम करता है।
            </p>
          </div>

          <div className="space-y-3 pt-1">
            <div>
              <p className="text-xs text-slate-600 mb-2">
                दुकान के पूरे डेटा का बैकअप JSON फाइल के रूप में अपने फोन या कंप्यूटर में डाउनलोड करें:
              </p>
              <button
                onClick={exportBackup}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-emerald-600 text-emerald-800 hover:bg-emerald-50 font-bold text-xs sm:text-sm transition"
              >
                <Download className="w-4 h-4" />
                <span>JSON बैकअप डाउनलोड करें</span>
              </button>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <p className="text-xs text-slate-600 mb-2">
                पुराने बैकअप फाइल से डेटा वापस लाएँ (Restore from Backup):
              </p>
              <label className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs sm:text-sm cursor-pointer transition">
                <Upload className="w-4 h-4" />
                <span>बैकअप फाइल चुनें (.json)</span>
                <input type="file" accept="application/json" onChange={handleFileChange} className="hidden" />
              </label>
            </div>

            <div className="pt-3 border-t border-slate-100">
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs space-y-2">
                <p className="font-bold text-rose-800 flex items-center gap-1">
                  <AlertOctagon className="w-4 h-4 text-rose-600" />
                  डेटा रीसेट (Factory Reset)
                </p>
                <p className="text-[11px] text-rose-700">
                  यह सारा स्टॉक, बिक्री, ग्राहक और खर्च मिटा देगा। पहले बैकअप डाउनलोड कर लें।
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setResetInput('');
                    setShowResetModal(true);
                  }}
                  className="w-full py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-lg transition"
                >
                  सारा डेटा हमेशा के लिए मिटाएँ
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* PRODUCT CATEGORY MANAGEMENT */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <Tags className="w-5 h-5 text-emerald-700" />
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">उत्पाद कैटेगरी प्रबंधन ({categories.length})</h3>
              <p className="text-xs text-slate-500">
                अपनी दुकान की कैटेगरी जोड़ें, बदलें या हटाएँ। नई दुकान खाली कैटेगरी सूची से शुरू होती है।
              </p>
            </div>
          </div>

          <form onSubmit={handleAddCategorySubmit} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="नई कैटेगरी का नाम लिखें (उदा. किराना, कपड़ा, दवाई)..."
              className="grow px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              disabled={!newCategoryName.trim()}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>कैटेगरी जोड़ें</span>
            </button>
          </form>

          {categories.length === 0 ? (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-xs text-slate-500 text-center">
              अभी कोई कैटेगरी नहीं बनी है। ऊपर अपनी दुकान की पहली कैटेगरी जोड़ें।
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {categories.map((cat) => {
                const count = products.filter((p) => p.category === cat).length;
                const isEditing = editingCat === cat;
                return (
                  <div
                    key={cat}
                    className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2"
                  >
                    {isEditing ? (
                      <div className="flex items-center gap-1 grow min-w-0">
                        <input
                          type="text"
                          value={editingCatValue}
                          onChange={(e) => setEditingCatValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleRenameCategorySave(cat);
                            } else if (e.key === 'Escape') {
                              setEditingCat(null);
                            }
                          }}
                          autoFocus
                          className="grow min-w-0 px-2 py-1 bg-white border border-emerald-400 rounded-lg text-xs font-semibold focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleRenameCategorySave(cat)}
                          className="p-1.5 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800"
                          title="सेव करें"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCat(null)}
                          className="p-1.5 rounded-lg bg-slate-200 text-slate-700 hover:bg-slate-300"
                          title="रद्द करें"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="min-w-0">
                          <p className="font-bold text-slate-800 text-xs sm:text-sm truncate">{cat}</p>
                          <p className="text-[11px] text-slate-500">{count} उत्पाद</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCat(cat);
                              setEditingCatValue(cat);
                            }}
                            className="p-1.5 rounded-lg text-slate-600 hover:bg-white"
                            title="नाम बदलें"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRequestDeleteCategory(cat)}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                            title="कैटेगरी हटाएँ"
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
        </div>

        {/* USER MANAGEMENT */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-emerald-700" />
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">यूज़र व स्टाफ प्रबंधन (Role & PIN)</h3>
                <p className="text-xs text-slate-500">मालिक, एडमिन, कैशियर और स्टॉक मैनेजर के खाते।</p>
              </div>
            </div>

            <button
              onClick={openAddUser}
              className="flex items-center gap-1.5 px-3 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-xs transition"
            >
              <Plus className="w-4 h-4" />
              <span>+ नया यूज़र</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {shopUsers.map((u) => (
              <div
                key={u.id}
                className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 text-sm">{u.name}</span>
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                        u.role === 'owner'
                          ? 'bg-emerald-100 text-emerald-800'
                          : u.role === 'cashier'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-purple-100 text-purple-800'
                      }`}
                    >
                      {roleText(u.role).split(' ')[0]}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">@{u.username}</p>
                  {u.email && <p className="text-[11px] text-emerald-700 font-mono truncate">{u.email}</p>}
                  <p className="text-[11px] text-slate-600 mt-1">{roleText(u.role)}</p>
                </div>

                <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-xs">
                  <span
                    className={`text-[10px] font-bold ${u.active ? 'text-emerald-700' : 'text-slate-400'}`}
                  >
                    {u.active ? 'सक्रिय (Active)' : 'निष्क्रिय'}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditUser(u)}
                      className="p-1.5 rounded-lg text-slate-600 hover:bg-white"
                      title="बदलें / नया PIN"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    {u.id !== currentUser?.id && u.role !== 'owner' && (
                      <button
                        onClick={() => handleDeleteUser(u)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                        title="हटाएँ"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* OWNER/ADMIN-ONLY SUBSCRIPTION UPI ID & PAYEE NAME SETTINGS */}
        {isOwnerAdmin && (
          <div className="lg:col-span-2 bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <QrCode className="w-5 h-5 text-emerald-700" />
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">
                    UPI भुगतान सेटिंग्स (केवल मालिक/एडमिन)
                  </h3>
                  <p className="text-xs text-slate-500">
                    सब्सक्रिप्शन भुगतान प्राप्त करने के लिए UPI ID और प्राप्तकर्ता नाम देखें या बदलें। खाली छोड़ने पर भुगतान बंद दिखेगा।
                  </p>
                </div>
              </div>

              {validateUpiId(effectiveUpi.upiId).valid ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold self-start sm:self-center">
                  <CheckCircle className="w-3.5 h-3.5" />
                  सक्रिय: {effectiveUpi.upiId} ({effectiveUpi.payeeName})
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold self-start sm:self-center">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  UPI ID Setup Baaki Hai
                </span>
              )}
            </div>

            <form onSubmit={handleSaveUpiId} className="grid grid-cols-1 sm:grid-cols-3 items-end gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  प्राप्तकर्ता नाम (Payee Name)
                </label>
                <input
                  type="text"
                  value={upiPayeeNameInput}
                  onChange={(e) => {
                    setUpiPayeeNameInput(e.target.value);
                    setUpiError('');
                  }}
                  placeholder="MUKESH KUMAR"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  UPI ID (खाली छोड़ने पर Setup Baaki दिखेगा)
                </label>
                <input
                  type="text"
                  value={upiIdInput}
                  onChange={(e) => {
                    setUpiIdInput(e.target.value);
                    setUpiError('');
                  }}
                  placeholder="7050705060@kotakbank"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-mono font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs transition"
                >
                  UPI सेव करें
                </button>
                {validateUpiId(effectiveUpi.upiId).valid && (
                  <button
                    type="button"
                    onClick={() => {
                      setUpiIdInput('');
                      setUpiError('');
                      saveUpiId('', upiPayeeNameInput);
                    }}
                    className="px-3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition"
                    title="UPI ID हटाएँ"
                  >
                    हटाएँ
                  </button>
                )}
              </div>
            </form>

            {upiError && (
              <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                {upiError}
              </p>
            )}
          </div>
        )}

        {/* OWNER/ADMIN-ONLY PENDING UTR VERIFICATION PANEL */}
        {isOwnerAdmin && (
          <div className="lg:col-span-2">
            <PaymentVerificationPanel />
          </div>
        )}
      </div>

      {/* User Add / Edit Modal */}
      {showUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">
                {editingUser ? 'यूज़र संपादित करें' : 'नया यूज़र जोड़ें'}
              </h3>
              <button onClick={() => setShowUserModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="space-y-3 pt-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">पूरा नाम *</label>
                <input
                  type="text"
                  required
                  value={uName}
                  onChange={(e) => setUName(e.target.value)}
                  placeholder="उदा. राहुल शर्मा"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">यूज़रनेम *</label>
                <input
                  type="text"
                  required
                  value={uUsername}
                  onChange={(e) => setUUsername(e.target.value.toLowerCase().trim())}
                  placeholder="उदा. rahul"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ईमेल (वैकल्पिक)</label>
                <input
                  type="email"
                  value={uEmail}
                  onChange={(e) => setUEmail(e.target.value.toLowerCase().trim())}
                  placeholder="उदा. name@gmail.com"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">भूमिका (Role)</label>
                <select
                  disabled={editingUser?.role === 'owner'}
                  value={uRole}
                  onChange={(e) => setURole(e.target.value as UserRole)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="admin">एडमिन (Admin)</option>
                  <option value="cashier">कैशियर (Billing & Customers)</option>
                  <option value="inventory">स्टॉक मैनेजर (Stock Management)</option>
                  {editingUser?.role === 'owner' && <option value="owner">मालिक (Owner)</option>}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
                  <span>{editingUser ? 'नया PIN (खाली छोड़ें तो वही रहेगा)' : 'सुरक्षित PIN *'}</span>
                  <KeyRound className="w-3 h-3 text-slate-400" />
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]{4,}"
                  required={!editingUser}
                  value={uPin}
                  onChange={(e) => setUPin(e.target.value)}
                  placeholder="कम से कम 4 अंक"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="uActiveCheck"
                  checked={uActive}
                  onChange={(e) => setUActive(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <label htmlFor="uActiveCheck" className="text-xs font-medium text-slate-700">
                  खाता सक्रिय रखें (Active)
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowUserModal(false)}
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

      {/* Factory Reset Confirmation Modal */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl animate-in zoom-in-95 border border-rose-100">
            <div className="flex items-center gap-2 pb-3 border-b border-rose-100 text-rose-700">
              <AlertOctagon className="w-5 h-5 shrink-0" />
              <h3 className="font-bold text-slate-900 text-base">डेटा हमेशा के लिए मिटाएँ?</h3>
            </div>

            <div className="py-3 space-y-2 text-xs text-slate-600">
              <p className="font-semibold text-rose-700">
                चेतावनी: दुकान के सभी उत्पाद, स्टॉक, बिक्री, ग्राहक, उधार और खर्च पूरी तरह साफ हो जाएँगे।
              </p>
              <p>पुष्टि करने के लिए नीचे दिए गए बॉक्स में <strong>DELETE</strong> लिखें:</p>
              <input
                type="text"
                value={resetInput}
                onChange={(e) => setResetInput(e.target.value)}
                placeholder="DELETE"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-center font-mono font-bold tracking-widest text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700"
              >
                रद्द करें
              </button>
              <button
                type="button"
                disabled={resetInput.trim() !== 'DELETE'}
                onClick={confirmReset}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed text-white transition"
              >
                हाँ, डेटा साफ़ करें
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Safe Delete Category Confirmation Modal */}
      {pendingDeleteCat && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl animate-in zoom-in-95 border border-amber-200 space-y-3">
            <div className="flex items-center gap-2 text-amber-800">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="font-bold text-slate-900 text-base">कैटेगरी उपयोग में है</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              कैटेगरी <strong>“{pendingDeleteCat.name}”</strong> में अभी{' '}
              <strong>{pendingDeleteCat.count} उत्पाद</strong> जुड़े हैं। यदि आप इसे हटाते हैं, तो वे उत्पाद{' '}
              <strong>हटेंगे नहीं</strong> — केवल उनकी कैटेगरी खाली हो जाएगी।
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setPendingDeleteCat(null)}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700"
              >
                रद्द करें
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteCategory(pendingDeleteCat.name, { unassignProducts: true });
                  setPendingDeleteCat(null);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white"
              >
                उत्पाद सुरक्षित रखकर हटाएँ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
