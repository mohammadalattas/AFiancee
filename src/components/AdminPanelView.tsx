import { useCallback, useEffect, useState } from 'react';
import { CreditCard, ShieldAlert, ShieldCheck, Trash2, UserPlus, Users } from 'lucide-react';
import type {
  AdminEntry,
  Language,
  MemberProfile,
  PayPalConfig,
  ReportRecord,
  SponsoredAd,
} from '../types';
import {
  addAdminByEmail,
  adminDeleteAdPermanently,
  adminModerateUser,
  adminUpdateAdStatus,
  DEFAULT_PAYPAL_CONFIG,
  fetchAdminAllAds,
  fetchAdminList,
  fetchAdminReports,
  fetchAdminUsers,
  removeAdminByEmail,
  savePayPalConfig,
  timestampToMs,
} from '../firebase.js';
import {
  formatPayPalPart1Snippet,
  formatPayPalPart2Snippet,
  parsePayPalEmbedCode,
} from '../utils/paypal';
import { VideoEmbed } from './VideoEmbed';

interface AdminPanelViewProps {
  lang: Language;
  isAdmin: boolean;
  paypalConfig: PayPalConfig;
  onDataUpdated: () => void;
}

export function AdminPanelView({
  lang,
  isAdmin,
  paypalConfig,
  onDataUpdated,
}: AdminPanelViewProps) {
  const [section, setSection] = useState<'paypal' | 'admins' | 'moderation'>('paypal');

  // PayPal form state
  const [part1Code, setPart1Code] = useState(() =>
    formatPayPalPart1Snippet(paypalConfig.sdkClientId, paypalConfig.currency)
  );
  const [part2Code, setPart2Code] = useState(() =>
    formatPayPalPart2Snippet(paypalConfig.hostedButtonId)
  );
  const [hostedButtonId, setHostedButtonId] = useState(paypalConfig.hostedButtonId);
  const [sdkClientId, setSdkClientId] = useState(paypalConfig.sdkClientId);
  const [currency, setCurrency] = useState(paypalConfig.currency);
  const [amountUsd, setAmountUsd] = useState(String(paypalConfig.amountUsd));
  const [fallbackCheckoutUrl, setFallbackCheckoutUrl] = useState(
    paypalConfig.fallbackCheckoutUrl
  );

  // Admins state
  const [admins, setAdmins] = useState<AdminEntry[]>([]);
  const [newAdminEmail, setNewAdminEmail] = useState('');

  // Moderation state
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [allAds, setAllAds] = useState<SponsoredAd[]>([]);
  const [adFilter, setAdFilter] = useState<'all' | 'reported' | 'active'>('all');
  const [confirmDeleteAdId, setConfirmDeleteAdId] = useState<string | null>(null);
  const [users, setUsers] = useState<MemberProfile[]>([]);
  const [userSearch, setUserSearch] = useState('');

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setHostedButtonId(paypalConfig.hostedButtonId);
    setSdkClientId(paypalConfig.sdkClientId);
    setCurrency(paypalConfig.currency);
    setAmountUsd(String(paypalConfig.amountUsd));
    setFallbackCheckoutUrl(paypalConfig.fallbackCheckoutUrl);
    setPart1Code(formatPayPalPart1Snippet(paypalConfig.sdkClientId, paypalConfig.currency));
    setPart2Code(formatPayPalPart2Snippet(paypalConfig.hostedButtonId));
  }, [paypalConfig]);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const [admList, repList, adList, usrList] = await Promise.all([
        fetchAdminList(),
        fetchAdminReports(),
        fetchAdminAllAds(),
        fetchAdminUsers(),
      ]);
      setAdmins(admList);
      setReports(repList);
      setAllAds(adList);
      setUsers(usrList);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to load admin records.',
      });
    }
  }, [isAdmin]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  if (!isAdmin) {
    return (
      <div className="max-w-lg rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] p-8 space-y-3">
        <h1 className="font-display text-2xl font-semibold">
          {lang === 'ar' ? 'وصول مقيد للإدارة' : 'Administrator Access Required'}
        </h1>
        <p className="text-sm text-stone-600 dark:text-zinc-400">
          {lang === 'ar'
            ? 'هذه اللوحة مخصصة للمسؤولين المعتمدين فقط.'
            : 'This console is strictly restricted to verified platform administrators.'}
        </p>
      </div>
    );
  }

  const handlePart1Change = (val: string) => {
    setPart1Code(val);
    const parsed = parsePayPalEmbedCode(val, part2Code);
    if (parsed.sdkClientId) setSdkClientId(parsed.sdkClientId);
    if (parsed.currency) setCurrency(parsed.currency);
  };

  const handlePart2Change = (val: string) => {
    setPart2Code(val);
    const parsed = parsePayPalEmbedCode(part1Code, val);
    if (parsed.hostedButtonId) {
      setHostedButtonId(parsed.hostedButtonId);
      setFallbackCheckoutUrl(
        parsed.fallbackCheckoutUrl ||
          `https://www.paypal.com/ncp/payment/${encodeURIComponent(parsed.hostedButtonId)}`
      );
    }
  };

  const handleHostedButtonIdChange = (val: string) => {
    setHostedButtonId(val);
    const cleanId = val.trim();
    if (cleanId) {
      setPart2Code(formatPayPalPart2Snippet(cleanId));
      if (!fallbackCheckoutUrl || /\/ncp\/payment\//i.test(fallbackCheckoutUrl)) {
        setFallbackCheckoutUrl(`https://www.paypal.com/ncp/payment/${encodeURIComponent(cleanId)}`);
      }
    }
  };

  const handleSdkClientIdChange = (val: string) => {
    setSdkClientId(val);
    const cleanClient = val.trim();
    if (cleanClient) {
      setPart1Code(formatPayPalPart1Snippet(cleanClient, currency || 'USD'));
    }
  };

  const handleCurrencyChange = (val: string) => {
    const cleanCurrency = val.toUpperCase();
    setCurrency(cleanCurrency);
    if (sdkClientId.trim()) {
      setPart1Code(formatPayPalPart1Snippet(sdkClientId.trim(), cleanCurrency || 'USD'));
    }
  };

  const handleSavePayPal = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const finalButtonId = hostedButtonId.trim();
      const finalClientId = sdkClientId.trim();
      const finalCurrency = (currency || 'USD').trim().toUpperCase();
      const cleanFallback = fallbackCheckoutUrl.trim();
      const ncpMatch = cleanFallback.match(/\/ncp\/payment\/([A-Za-z0-9_-]+)/i);
      const finalFallback =
        !cleanFallback || (ncpMatch && ncpMatch[1] !== finalButtonId)
          ? `https://www.paypal.com/ncp/payment/${encodeURIComponent(finalButtonId)}`
          : cleanFallback;

      await savePayPalConfig({
        hostedButtonId: finalButtonId,
        sdkClientId: finalClientId,
        currency: finalCurrency,
        amountUsd: Number(amountUsd) || 20,
        fallbackCheckoutUrl: finalFallback,
      });
      setPart1Code(formatPayPalPart1Snippet(finalClientId, finalCurrency));
      setPart2Code(formatPayPalPart2Snippet(finalButtonId));
      setFallbackCheckoutUrl(finalFallback);
      setFeedback({
        type: 'ok',
        text:
          lang === 'ar'
            ? 'تم حفظ أكواد وإعدادات زر PayPal وتطبيقها فوراً على صفحة الرعاية.'
            : 'PayPal Button code and settings saved and applied live to the Sponsorship view.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save PayPal configuration.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleResetPayPalDefaults = () => {
    if (!DEFAULT_PAYPAL_CONFIG.hostedButtonId || !DEFAULT_PAYPAL_CONFIG.sdkClientId) {
      setFeedback({
        type: 'err',
        text:
          lang === 'ar'
            ? 'متغيرات البيئة الافتراضية لـ PayPal غير مضبوطة بعد. أدخل كود PayPal الجديد مباشرة أعلاه ثم احفظ.'
            : 'Environment PayPal defaults (VITE_PAYPAL_*) are not set yet. Paste your new Part 1 & Part 2 codes or Hosted Button ID above and click Save.',
      });
      return;
    }
    setHostedButtonId(DEFAULT_PAYPAL_CONFIG.hostedButtonId);
    setSdkClientId(DEFAULT_PAYPAL_CONFIG.sdkClientId);
    setCurrency(DEFAULT_PAYPAL_CONFIG.currency);
    setAmountUsd(String(DEFAULT_PAYPAL_CONFIG.amountUsd));
    setFallbackCheckoutUrl(DEFAULT_PAYPAL_CONFIG.fallbackCheckoutUrl);
    setPart1Code(
      formatPayPalPart1Snippet(DEFAULT_PAYPAL_CONFIG.sdkClientId, DEFAULT_PAYPAL_CONFIG.currency)
    );
    setPart2Code(formatPayPalPart2Snippet(DEFAULT_PAYPAL_CONFIG.hostedButtonId));
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      await addAdminByEmail(newAdminEmail);
      setNewAdminEmail('');
      await loadAdminData();
      setFeedback({
        type: 'ok',
        text:
          lang === 'ar'
            ? 'تمت إضافة المسؤول بنجاح.'
            : 'Administrator added by email successfully.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to add administrator.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveAdmin = async (email: string) => {
    setBusy(true);
    setFeedback(null);
    try {
      await removeAdminByEmail(email);
      await loadAdminData();
      setFeedback({
        type: 'ok',
        text: lang === 'ar' ? 'تمت إزالة صلاحية المسؤول.' : 'Admin access removed.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to remove admin.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleAdStatus = async (
    adId: string,
    status: 'Active' | 'Expired' | 'Reported_Removed'
  ) => {
    setBusy(true);
    setFeedback(null);
    try {
      await adminUpdateAdStatus(adId, status);
      await loadAdminData();
      onDataUpdated();
      setFeedback({
        type: 'ok',
        text:
          status === 'Active'
            ? lang === 'ar'
              ? 'تمت إعادة الإعلان حتى نهاية شهره الأصلي.'
              : 'Advertisement restored until its month-end expiration date.'
            : lang === 'ar'
            ? `تم تحديث حالة الإعلان إلى ${status}.`
            : `Advertisement status updated to ${status}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update ad status.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAdPermanently = async (adId: string) => {
    setBusy(true);
    setFeedback(null);
    try {
      await adminDeleteAdPermanently(adId);
      setConfirmDeleteAdId(null);
      await loadAdminData();
      onDataUpdated();
      setFeedback({
        type: 'ok',
        text:
          lang === 'ar'
            ? 'تم حذف الإعلان نهائياً من النظام.'
            : 'Advertisement permanently deleted.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to delete advertisement permanently.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleUserAction = async (uid: string, action: 'suspend' | 'hide' | 'restore') => {
    setBusy(true);
    setFeedback(null);
    try {
      await adminModerateUser(uid, action);
      await loadAdminData();
      onDataUpdated();
      setFeedback({
        type: 'ok',
        text:
          lang === 'ar'
            ? 'تم تنفيذ إجراء الإشراف على حساب العضو.'
            : `User moderation action (${action}) completed.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to moderate user.',
      });
    } finally {
      setBusy(false);
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.Full_Name.toLowerCase().includes(q) ||
      u.Marital_Status_ID.toLowerCase().includes(q) ||
      u.uid.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-8 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-stone-200 dark:border-zinc-800 pb-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#8B5E2A] dark:text-[#D8B882]">
            <ShieldCheck className="w-4 h-4" />
            <span>{lang === 'ar' ? 'لوحة تحكم المسؤولين' : 'Administrator Console'}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
            {lang === 'ar' ? 'إدارة المنصة والإشراف' : 'Platform Administration'}
          </h1>
        </div>

        <div className="inline-flex items-center p-1 rounded-lg bg-[#F4F0E8] dark:bg-[#1B1E25] border border-stone-200 dark:border-zinc-800 self-start">
          <button
            type="button"
            onClick={() => setSection('paypal')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              section === 'paypal'
                ? 'bg-white dark:bg-[#14161B] text-[#1C1917] dark:text-[#F4F1EA] shadow-sm'
                : 'text-stone-600 dark:text-zinc-400'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'زر PayPal' : 'PayPal Button'}</span>
          </button>
          <button
            type="button"
            onClick={() => setSection('admins')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              section === 'admins'
                ? 'bg-white dark:bg-[#14161B] text-[#1C1917] dark:text-[#F4F1EA] shadow-sm'
                : 'text-stone-600 dark:text-zinc-400'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'المسؤولون' : 'Admins'}</span>
          </button>
          <button
            type="button"
            onClick={() => setSection('moderation')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              section === 'moderation'
                ? 'bg-white dark:bg-[#14161B] text-[#1C1917] dark:text-[#F4F1EA] shadow-sm'
                : 'text-stone-600 dark:text-zinc-400'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'البلاغات والأعضاء' : 'Reports & Users'}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`text-xs px-4 py-3 rounded-lg border ${
            feedback.type === 'ok'
              ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
              : 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-300'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {section === 'paypal' && (
        <form
          onSubmit={handleSavePayPal}
          className="rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] p-6 sm:p-8 space-y-5"
        >
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold">
              {lang === 'ar' ? 'أكواد زر الدفع PayPal للرعاية' : 'PayPal Hosted Button Codes & Trigger Setup'}
            </h2>
            <p className="text-xs text-stone-500 dark:text-zinc-400">
              {lang === 'ar'
                ? 'الصق كود الجزء الأول والجزء الثاني من PayPal هنا لاستخراج المعرّفات تلقائياً وتطبيقها فوراً على صفحة الرعاية.'
                : 'Paste your PayPal Part 1 (<script>) and Part 2 (HostedButtons <div>) HTML snippets below—Client ID, Currency, and Button ID update automatically.'}
            </p>
          </div>

          {paypalConfig.hostedButtonId === 'HZV945S8NXFGU' && (
            <div className="text-xs px-4 py-3 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200">
              {lang === 'ar'
                ? 'تنبيه: ما زال معرف الزر القديم ($100 — HZV945S8NXFGU) محفوظاً في قاعدة البيانات. استبدل Part 2 أو Hosted Button ID أدناه بمعرف زر الـ 20 دولار الجديد ثم اضغط حفظ وتطبيق.'
                : 'Notice: The old $100 Hosted Button ID (HZV945S8NXFGU) is currently saved in Firestore. Paste your new $20 Part 2 snippet or replace Hosted Button ID below and click "Save & Apply PayPal Codes".'}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 p-4 rounded-xl border border-stone-200 dark:border-zinc-800 bg-[#FBF9F5] dark:bg-[#0D0E11]">
            <label className="block space-y-1.5 text-xs font-medium">
              <span>{lang === 'ar' ? 'كود PayPal — الجزء 1 (<head> SDK)' : 'PayPal Part 1 Code (<head> SDK <script>)'}</span>
              <textarea
                rows={4}
                value={part1Code}
                onChange={(e) => handlePart1Change(e.target.value)}
                spellCheck={false}
                placeholder='<script src="https://www.paypal.com/sdk/js?client-id=..."></script>'
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-stone-300 dark:border-zinc-700 bg-white dark:bg-[#14161B]"
              />
            </label>

            <label className="block space-y-1.5 text-xs font-medium">
              <span>{lang === 'ar' ? 'كود PayPal — الجزء 2 (<body> Button)' : 'PayPal Part 2 Code (<body> Container & HostedButtons)'}</span>
              <textarea
                rows={4}
                value={part2Code}
                onChange={(e) => handlePart2Change(e.target.value)}
                spellCheck={false}
                placeholder='<div id="paypal-container-..."></div><script>paypal.HostedButtons({ hostedButtonId: "..." })...</script>'
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-stone-300 dark:border-zinc-700 bg-white dark:bg-[#14161B]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block space-y-1 text-xs font-medium">
              <span>Hosted Button ID</span>
              <input
                type="text"
                required
                value={hostedButtonId}
                onChange={(e) => handleHostedButtonIdChange(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11] font-mono"
              />
            </label>
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'ar' ? 'سعر الإعلان الواحد (USD)' : 'Price per 1 Ad (USD)'}</span>
              <input
                type="number"
                min={1}
                required
                value={amountUsd}
                onChange={(e) => setAmountUsd(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11] tabular-nums"
              />
            </label>
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'ar' ? 'العملة' : 'Currency'}</span>
              <input
                type="text"
                required
                maxLength={10}
                value={currency}
                onChange={(e) => handleCurrencyChange(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
              />
            </label>
          </div>

          <label className="block space-y-1 text-xs font-medium">
            <span>PayPal SDK Client ID</span>
            <input
              type="text"
              required
              value={sdkClientId}
              onChange={(e) => handleSdkClientIdChange(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11] font-mono"
            />
          </label>

          <label className="block space-y-1 text-xs font-medium">
            <span>{lang === 'ar' ? 'رابط الدفع المباشر' : 'Direct PayPal Checkout URL'}</span>
            <input
              type="url"
              value={fallbackCheckoutUrl}
              onChange={(e) => setFallbackCheckoutUrl(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
            />
          </label>

          <div className="p-3.5 rounded-lg border border-stone-200 dark:border-zinc-800 bg-[#FBF9F5] dark:bg-[#0D0E11] text-xs space-y-1">
            <div className="font-medium text-stone-700 dark:text-zinc-300">
              {lang === 'ar'
                ? 'رابط العودة التلقائي لنشر الإعلان بعد الدفع (ضعه في إعدادات Return URL في PayPal):'
                : 'Auto-Publish Return URL (set in PayPal Hosted Button Thank-You / Return URL):'}
            </div>
            <div className="font-mono text-[#8B5E2A] dark:text-[#D8B882] select-all break-all">
              https://afiancee.com/?paypal_paid=1
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2.5 text-xs font-medium rounded-lg bg-[#1C1917] text-[#FBF9F5] dark:bg-[#E7D8B9] dark:text-[#14161B] hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {lang === 'ar' ? 'حفظ وتطبيق أكواد PayPal' : 'Save & Apply PayPal Codes'}
            </button>
            <button
              type="button"
              onClick={handleResetPayPalDefaults}
              className="px-4 py-2.5 text-xs font-medium rounded-lg border border-stone-300 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors"
            >
              {lang === 'ar' ? 'استعادة الزر الافتراضي' : 'Restore Default Button'}
            </button>
          </div>
        </form>
      )}

      {section === 'admins' && (
        <div className="space-y-6">
          <form
            onSubmit={handleAddAdmin}
            className="rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-semibold">
              {lang === 'ar' ? 'إضافة مسؤول جديد بالبريد الإلكتروني' : 'Add Administrator by Email'}
            </h2>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                required
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                placeholder="colleague@example.com"
                className="flex-1 px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
              />
              <button
                type="submit"
                disabled={busy}
                className="px-5 py-2 text-xs font-medium rounded-lg bg-[#1C1917] text-[#FBF9F5] dark:bg-[#E7D8B9] dark:text-[#14161B] hover:opacity-90 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {lang === 'ar' ? 'إضافة مسؤول' : 'Grant Admin Access'}
              </button>
            </div>
          </form>

          <div className="rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] divide-y divide-stone-200 dark:divide-zinc-800">
            {admins.map((adm) => (
              <div
                key={adm.email}
                className="p-4 sm:p-5 flex items-center justify-between gap-4"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="text-sm font-medium truncate">{adm.email}</div>
                  <div className="text-xs text-stone-500 dark:text-zinc-400">
                    {adm.isPrimary
                      ? lang === 'ar'
                        ? 'المسؤول الرئيسي الدائم'
                        : 'Primary Bootstrapped Admin'
                      : `${lang === 'ar' ? 'أضيف بواسطة' : 'Added by'} ${adm.addedBy}`}
                  </div>
                </div>
                {!adm.isPrimary && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleRemoveAdmin(adm.email)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'إزالة' : 'Remove'}</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'moderation' && (() => {
        const reportedAds = allAds.filter((a) => a.Ad_Status === 'Reported_Removed');
        const activeAdsCount = allAds.filter((a) => a.Ad_Status === 'Active').length;
        const displayedAds =
          adFilter === 'reported'
            ? reportedAds
            : adFilter === 'active'
            ? allAds.filter((a) => a.Ad_Status === 'Active')
            : allAds;

        return (
        <div className="space-y-8">
          {/* Reported Ads & Sponsored Queue */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <h2 className="font-display text-xl font-semibold">
                {lang === 'ar'
                  ? `البلاغات والإعلانات المزالة والنشطة (${allAds.length})`
                  : `Reported, Removed & Sponsored Ads (${allAds.length})`}
              </h2>
              <div className="inline-flex items-center p-1 rounded-lg bg-[#F4F0E8] dark:bg-[#1B1E25] border border-stone-200 dark:border-zinc-800 self-start">
                <button
                  type="button"
                  onClick={() => setAdFilter('all')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                    adFilter === 'all'
                      ? 'bg-white dark:bg-[#14161B] text-[#1C1917] dark:text-[#F4F1EA] shadow-sm'
                      : 'text-stone-600 dark:text-zinc-400'
                  }`}
                >
                  {lang === 'ar' ? `الكل (${allAds.length})` : `All (${allAds.length})`}
                </button>
                <button
                  type="button"
                  onClick={() => setAdFilter('reported')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                    adFilter === 'reported'
                      ? 'bg-white dark:bg-[#14161B] text-rose-700 dark:text-rose-400 shadow-sm'
                      : 'text-stone-600 dark:text-zinc-400'
                  }`}
                >
                  {lang === 'ar'
                    ? `المزالة / المبلّغ عنها (${reportedAds.length})`
                    : `Removed / Reported (${reportedAds.length})`}
                </button>
                <button
                  type="button"
                  onClick={() => setAdFilter('active')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                    adFilter === 'active'
                      ? 'bg-white dark:bg-[#14161B] text-emerald-700 dark:text-emerald-400 shadow-sm'
                      : 'text-stone-600 dark:text-zinc-400'
                  }`}
                >
                  {lang === 'ar' ? `النشطة (${activeAdsCount})` : `Active (${activeAdsCount})`}
                </button>
              </div>
            </div>

            {reports.length > 0 && (
              <div className="rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] divide-y divide-stone-200 dark:divide-zinc-800">
                {reports.map((rep) => (
                  <div key={rep.reportId} className="p-4 text-xs space-y-1">
                    <div className="font-semibold text-rose-700 dark:text-rose-400">
                      {rep.reason} · Ad: {rep.adId}
                    </div>
                    <div className="text-stone-500 dark:text-zinc-400 tabular-nums">
                      Reporter UID: {rep.reporterUid}
                      {rep.createdAt &&
                        ` · ${new Date(timestampToMs(rep.createdAt)).toLocaleString()}`}
                    </div>
                    {rep.details && <p className="text-stone-700 dark:text-zinc-300">{rep.details}</p>}
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-4">
              {displayedAds.length === 0 ? (
                <div className="p-6 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] text-xs text-stone-500 dark:text-zinc-400">
                  {lang === 'ar' ? 'لا توجد إعلانات في هذا التصنيف.' : 'No advertisements in this view.'}
                </div>
              ) : (
                displayedAds.map((ad) => {
                  const endMs = timestampToMs(ad.End_Date);
                  const endDateStr = endMs
                    ? new Date(endMs).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })
                    : '';
                  const withinMonth = endMs === 0 || Date.now() <= endMs;
                  const targetMember = users.find((u) => u.uid === ad.targetProfileUid);
                  const adReports = reports.filter((r) => r.adId === ad.adId);

                  return (
                    <div
                      key={ad.adId}
                      className={`p-5 rounded-xl border bg-white dark:bg-[#14161B] space-y-4 ${
                        ad.Ad_Status === 'Reported_Removed'
                          ? 'border-rose-300 dark:border-rose-900/70'
                          : 'border-stone-200 dark:border-zinc-800'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                        <div className="space-y-1.5 min-w-0">
                          <div className="font-semibold text-sm">{ad.title}</div>
                          <div className="text-xs text-stone-500 dark:text-zinc-400 tabular-nums flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span>
                              {lang === 'ar' ? 'الراعي: ' : 'Sponsor: '}
                              {ad.advertiserName} ({ad.advertiserMaritalId})
                            </span>
                            {targetMember && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>
                                  {lang === 'ar' ? 'على بطاقة: ' : 'Target Card: '}
                                  {targetMember.Full_Name} ({targetMember.Marital_Status_ID})
                                </span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                ad.Ad_Status === 'Reported_Removed'
                                  ? 'text-rose-700 dark:text-rose-400 font-semibold'
                                  : ad.Ad_Status === 'Active'
                                  ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                                  : ''
                              }
                            >
                              {ad.Ad_Status}
                            </span>
                            {endDateStr && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>
                                  {lang === 'ar'
                                    ? `نهاية الشهر: ${endDateStr}`
                                    : `Month ends: ${endDateStr}`}
                                </span>
                              </>
                            )}
                            {ad.reportReason && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-rose-700 dark:text-rose-400 font-medium">
                                  {ad.reportReason}
                                </span>
                              </>
                            )}
                          </div>
                          <p className="text-xs text-stone-600 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
                            {ad.note}
                          </p>
                          {adReports.length > 0 && (
                            <div className="text-[11px] text-rose-700 dark:text-rose-400 space-y-0.5">
                              {adReports.map((r) => (
                                <div key={r.reportId}>
                                  {r.reason}
                                  {r.details ? ` — ${r.details}` : ''}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {ad.Ad_Status !== 'Active' && (
                            <button
                              type="button"
                              disabled={busy || !withinMonth}
                              title={
                                withinMonth
                                  ? lang === 'ar'
                                    ? `استعادة حتى ${endDateStr}`
                                    : `Restore active until ${endDateStr}`
                                  : lang === 'ar'
                                  ? 'انتهت مدة الـ 30 يوماً'
                                  : '30-day period has expired'
                              }
                              onClick={() => handleAdStatus(ad.adId, 'Active')}
                              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
                            >
                              {withinMonth
                                ? lang === 'ar'
                                  ? `إرجاع حتى ${endDateStr || 'نهاية الشهر'}`
                                  : `Restore Until ${endDateStr || 'Month End'}`
                                : lang === 'ar'
                                ? 'انتهى الشهر'
                                : 'Month Expired'}
                            </button>
                          )}
                          {ad.Ad_Status === 'Active' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleAdStatus(ad.adId, 'Reported_Removed')}
                              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30 whitespace-nowrap"
                            >
                              {lang === 'ar' ? 'إخفاء / إزالة مؤقتة' : 'Suspend / Remove'}
                            </button>
                          )}
                          {confirmDeleteAdId === ad.adId ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleDeleteAdPermanently(ad.adId)}
                                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-rose-700 text-white hover:bg-rose-800 whitespace-nowrap"
                              >
                                {lang === 'ar' ? 'تأكيد الحذف النهائي' : 'Confirm Permanent Delete'}
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => setConfirmDeleteAdId(null)}
                                className="px-2.5 py-1.5 text-xs rounded-lg border border-stone-300 dark:border-zinc-700"
                              >
                                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setConfirmDeleteAdId(ad.adId)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 whitespace-nowrap"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>{lang === 'ar' ? 'حذف نهائي' : 'Remove Permanently'}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {ad.mediaUrl && (
                        <div className="max-w-md pt-2 border-t border-stone-200 dark:border-zinc-800">
                          <VideoEmbed
                            url={ad.mediaUrl}
                            mediaType={ad.mediaType}
                            title={ad.title}
                          />
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Users Moderation */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#8B5E2A] dark:text-[#D8B882]" />
                <h2 className="font-display text-xl font-semibold">
                  {lang === 'ar' ? `إدارة الأعضاء (${filteredUsers.length})` : `Member Moderation (${filteredUsers.length})`}
                </h2>
              </div>
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder={lang === 'ar' ? 'بحث بالاسم أو AF-ID...' : 'Filter by name or AF-ID...'}
                className="px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-white dark:bg-[#14161B]"
              />
            </div>

            <div className="space-y-3">
              {filteredUsers.map((u) => (
                <div
                  key={u.uid}
                  className="p-5 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="font-semibold text-sm">{u.Full_Name}</div>
                    <div className="text-xs text-stone-500 dark:text-zinc-400 tabular-nums">
                      <span>{u.Marital_Status_ID}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{u.Account_Status}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{u.Search_Visible ? 'Visible' : 'Hidden'}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>
                        {u.City}, {u.Country}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {u.Search_Visible && u.Account_Status === 'Active' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleUserAction(u.uid, 'hide')}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-300 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800"
                      >
                        {lang === 'ar' ? 'إخفاء من البحث' : 'Hide from Search'}
                      </button>
                    )}
                    {(!u.Search_Visible || u.Account_Status === 'Deleted') && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleUserAction(u.uid, 'restore')}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                      >
                        {lang === 'ar' ? 'استعادة الظهور' : 'Restore Member'}
                      </button>
                    )}
                    {u.Account_Status === 'Active' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleUserAction(u.uid, 'suspend')}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg bg-rose-700 text-white hover:bg-rose-800"
                      >
                        {lang === 'ar' ? 'إيقاف وحظر البريد' : 'Suspend & Block'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
        );
      })()}
    </div>
  );
}
