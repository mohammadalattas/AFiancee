import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, ExternalLink } from 'lucide-react';
import type { Language, MemberProfile, PayPalConfig, SponsoredAd } from '../types';
import {
  expireAdvertisement,
  fetchDiscoveryProfiles,
  fetchMyAdvertisements,
  publishAdvertisement,
  timestampToMs,
} from '../firebase.js';
import { UI_TEXT } from '../content/i18n';
import {
  clearPayPalReturnParams,
  detectPayPalReturnParams,
  initPayPalHostedButton,
} from '../utils/paypal';
import { SponsoredCarousel } from './SponsoredCarousel';
import { VideoEmbed } from './VideoEmbed';

interface SponsoredCardsViewProps {
  lang: Language;
  ads: SponsoredAd[];
  paypalConfig: PayPalConfig;
  currentUserProfile: MemberProfile | null;
  currentUid: string | null;
  preselectedTarget?: MemberProfile | null;
  onRequireSignIn: () => void;
  onAdsChanged: () => void;
  onAdRemoved: (adId: string) => void;
}

const DRAFT_KEY = 'af_pending_ad_draft';
const VERIFIED_PAYMENT_KEY = 'af_verified_paypal_tx';

interface PendingAdDraft {
  targetProfileUid: string;
  title: string;
  note: string;
  mediaType: 'auto' | 'youtube' | 'youtube_short' | 'video' | 'image';
  mediaUrl: string;
}

function readDraft(): PendingAdDraft {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        targetProfileUid: typeof parsed.targetProfileUid === 'string' ? parsed.targetProfileUid : '',
        title: typeof parsed.title === 'string' ? parsed.title : '',
        note: typeof parsed.note === 'string' ? parsed.note : '',
        mediaType: parsed.mediaType || 'auto',
        mediaUrl: typeof parsed.mediaUrl === 'string' ? parsed.mediaUrl : '',
      };
    }
  } catch {
    // ignore storage errors
  }
  return { targetProfileUid: '', title: '', note: '', mediaType: 'auto', mediaUrl: '' };
}

function readVerifiedTx(): string {
  try {
    return sessionStorage.getItem(VERIFIED_PAYMENT_KEY) || '';
  } catch {
    return '';
  }
}

export function SponsoredCardsView({
  lang,
  ads,
  paypalConfig,
  currentUserProfile,
  currentUid,
  preselectedTarget = null,
  onRequireSignIn,
  onAdsChanged,
  onAdRemoved,
}: SponsoredCardsViewProps) {
  const initialDraft = readDraft();
  const [paypalState, setPaypalState] = useState<'loading' | 'ready' | 'blocked'>('loading');
  const [paypalMsg, setPaypalMsg] = useState('');
  const [targetProfileUid, setTargetProfileUid] = useState<string>(
    preselectedTarget?.uid || initialDraft.targetProfileUid || currentUid || ''
  );
  const [memberChoices, setMemberChoices] = useState<MemberProfile[]>([]);
  const [targetSearch, setTargetSearch] = useState('');
  const [title, setTitle] = useState(initialDraft.title);
  const [note, setNote] = useState(initialDraft.note);
  const [mediaType, setMediaType] = useState<'auto' | 'youtube' | 'youtube_short' | 'video' | 'image'>(
    initialDraft.mediaType
  );
  const [mediaUrl, setMediaUrl] = useState(initialDraft.mediaUrl);
  const [verifiedRef, setVerifiedRef] = useState<string>(() => readVerifiedTx());
  const [publishing, setPublishing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [myAds, setMyAds] = useState<SponsoredAd[]>([]);

  const autoPublishTriggeredRef = useRef(false);
  const latestFormRef = useRef({ targetProfileUid, title, note, mediaType, mediaUrl });
  latestFormRef.current = { targetProfileUid, title, note, mediaType, mediaUrl };

  const t = UI_TEXT[lang];
  const containerId = `paypal-container-${paypalConfig.hostedButtonId}`;
  const isDeprecatedButton = paypalConfig.hostedButtonId === 'HZV945S8NXFGU';
  const requestReady = title.trim().length >= 2 && note.trim().length >= 2;

  useEffect(() => {
    if (preselectedTarget?.uid) {
      setTargetProfileUid(preselectedTarget.uid);
    }
  }, [preselectedTarget]);

  useEffect(() => {
    if (!targetProfileUid && currentUid) {
      setTargetProfileUid(currentUid);
    }
  }, [currentUid, targetProfileUid]);

  useEffect(() => {
    let active = true;
    fetchDiscoveryProfiles({ pageSize: 100 })
      .then((res) => {
        if (!active) return;
        const list = [...res.items];
        if (currentUserProfile && !list.some((m) => m.uid === currentUserProfile.uid)) {
          list.unshift(currentUserProfile);
        }
        if (preselectedTarget && !list.some((m) => m.uid === preselectedTarget.uid)) {
          list.unshift(preselectedTarget);
        }
        setMemberChoices(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [currentUserProfile, preselectedTarget]);

  const saveDraft = useCallback((next: PendingAdDraft) => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }, []);

  const persistVerifiedTx = useCallback((ref: string) => {
    setVerifiedRef(ref);
    try {
      if (ref) sessionStorage.setItem(VERIFIED_PAYMENT_KEY, ref);
      else sessionStorage.removeItem(VERIFIED_PAYMENT_KEY);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    saveDraft({ targetProfileUid, title, note, mediaType, mediaUrl });
  }, [targetProfileUid, title, note, mediaType, mediaUrl, saveDraft]);

  const executePublish = useCallback(
    async (opts: {
      cardTargetUid: string;
      cardTitle: string;
      cardNote: string;
      cardMediaType: 'auto' | 'youtube' | 'youtube_short' | 'video' | 'image';
      cardMediaUrl: string;
      txRef?: string;
    }) => {
      if (!currentUid) {
        onRequireSignIn();
        return;
      }
      if (!currentUserProfile || currentUserProfile.Account_Status !== 'Active') {
        setFeedback({
          type: 'err',
          text:
            lang === 'ar'
              ? 'يرجى تسجيل ملفك النشط في الملف الشخصي قبل نشر بطاقة ممولة.'
              : 'Please complete your active profile before publishing a sponsored card.',
        });
        return;
      }

      setPublishing(true);
      setFeedback(null);
      try {
        await publishAdvertisement({
          ownerProfile: currentUserProfile,
          targetProfileUid: opts.cardTargetUid || currentUid,
          title: opts.cardTitle,
          note: opts.cardNote,
          mediaType: opts.cardMediaType,
          mediaUrl: opts.cardMediaUrl,
          paypalTransactionRef: opts.txRef || verifiedRef || undefined,
          amountUsd: paypalConfig.amountUsd,
        });
        setTitle('');
        setNote('');
        setMediaUrl('');
        persistVerifiedTx('');
        autoPublishTriggeredRef.current = false;
        try {
          localStorage.removeItem(DRAFT_KEY);
        } catch {
          // ignore
        }
        clearPayPalReturnParams();
        setFeedback({
          type: 'ok',
          text:
            lang === 'ar'
              ? 'تم التحقق من الدفع وتفعيل إعلانك وفق المواصفات التي حددتها لمدة 30 يوماً.'
              : 'Payment confirmed — your sponsored ad has been published for 30 days using your exact specifications.',
        });
        onAdsChanged();
      } catch (err) {
        setFeedback({
          type: 'err',
          text: err instanceof Error ? err.message : 'Failed to publish sponsored card.',
        });
      } finally {
        setPublishing(false);
      }
    },
    [
      currentUid,
      currentUserProfile,
      lang,
      onAdsChanged,
      onRequireSignIn,
      paypalConfig.amountUsd,
      persistVerifiedTx,
      verifiedRef,
    ]
  );

  // Trigger 1: Automatic PayPal redirect return parameters (?paypal_paid=1, ?tx=, ?PayerID=, ?token=, ?st=Completed)
  useEffect(() => {
    const returnInfo = detectPayPalReturnParams();
    if (!returnInfo.isPaidReturn) return;

    persistVerifiedTx(returnInfo.transactionRef);

    if (autoPublishTriggeredRef.current) return;
    if (!currentUid || !currentUserProfile || currentUserProfile.Account_Status !== 'Active') return;

    const current = latestFormRef.current;
    if (current.title.trim().length >= 2 && current.note.trim().length >= 2) {
      autoPublishTriggeredRef.current = true;
      executePublish({
        cardTargetUid: current.targetProfileUid || currentUid,
        cardTitle: current.title,
        cardNote: current.note,
        cardMediaType: current.mediaType,
        cardMediaUrl: current.mediaUrl,
        txRef: returnInfo.transactionRef,
      });
    } else {
      setFeedback({
        type: 'ok',
        text:
          lang === 'ar'
            ? 'تم استلام تأكيد الدفع من PayPal. أكمل عنوان الإعلان ورسالتك أدناه ليتم النشر فوراً.'
            : 'PayPal payment received. Complete your ad title and message below to publish immediately.',
      });
    }
  }, [currentUid, currentUserProfile, executePublish, lang, persistVerifiedTx]);

  // Trigger 2: Render configured PayPal Hosted Button & listen for PayPal completion signal
  useEffect(() => {
    if (isDeprecatedButton) {
      setPaypalState('blocked');
      setPaypalMsg(
        lang === 'ar'
          ? 'تم إيقاف زر الدفع القديم ($100 — HZV945S8NXFGU). يرجى من المسؤول تحديث زر PayPal بقيمة $20 من لوحة الإدارة ← زر PayPal.'
          : 'The old $100 PayPal button (HZV945S8NXFGU) is disabled. Please update the PayPal Hosted Button ID to your $20 button in Admin Panel -> PayPal Button (or set VITE_PAYPAL_HOSTED_BUTTON_ID in Secrets).'
      );
      return;
    }

    let mounted = true;
    let cleanupMsg: (() => void) | undefined;
    setPaypalState('loading');

    const timer = setTimeout(async () => {
      const res = await initPayPalHostedButton(
        containerId,
        paypalConfig.hostedButtonId,
        paypalConfig.sdkClientId,
        paypalConfig.currency,
        (autoTxRef) => {
          if (!mounted) return;
          persistVerifiedTx(autoTxRef);
          const current = latestFormRef.current;
          if (
            current.title.trim().length >= 2 &&
            current.note.trim().length >= 2 &&
            currentUid &&
            currentUserProfile?.Account_Status === 'Active'
          ) {
            executePublish({
              cardTargetUid: current.targetProfileUid || currentUid,
              cardTitle: current.title,
              cardNote: current.note,
              cardMediaType: current.mediaType,
              cardMediaUrl: current.mediaUrl,
              txRef: autoTxRef,
            });
          } else {
            setFeedback({
              type: 'ok',
              text:
                lang === 'ar'
                  ? 'تم التحقق من الدفع عبر PayPal. تأكد من تعبئة تفاصيل إعلانك أدناه واضغط تفعيل.'
                  : 'PayPal payment verified. Complete your ad request details and click Publish.',
            });
          }
        }
      );
      if (!mounted) {
        res.cleanup?.();
        return;
      }
      cleanupMsg = res.cleanup;
      if (res.rendered) {
        setPaypalState('ready');
      } else {
        setPaypalState('blocked');
        setPaypalMsg(res.reason || t.paypalBlockedFallback);
      }
    }, 250);

    return () => {
      mounted = false;
      clearTimeout(timer);
      cleanupMsg?.();
    };
  }, [
    containerId,
    isDeprecatedButton,
    paypalConfig.hostedButtonId,
    paypalConfig.sdkClientId,
    paypalConfig.currency,
    t.paypalBlockedFallback,
    currentUid,
    currentUserProfile,
    executePublish,
    lang,
    persistVerifiedTx,
  ]);

  useEffect(() => {
    if (!currentUid) {
      setMyAds([]);
      return;
    }
    fetchMyAdvertisements(currentUid)
      .then((list) => setMyAds(list))
      .catch(() => {});
  }, [currentUid, ads]);

  const handleConfirmPublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifiedRef) {
      setFeedback({
        type: 'err',
        text:
          lang === 'ar'
            ? 'يرجى إتمام الدفع عبر زر PayPal لنشر إعلانك تلقائياً.'
            : 'Complete your PayPal payment above to trigger automatic publishing.',
      });
      return;
    }
    await executePublish({
      cardTargetUid: targetProfileUid || currentUid || '',
      cardTitle: title,
      cardNote: note,
      cardMediaType: mediaType,
      cardMediaUrl: mediaUrl,
      txRef: verifiedRef,
    });
  };

  const handleExpireMine = async (adId: string) => {
    await expireAdvertisement(adId);
    onAdsChanged();
  };

  const filteredMemberChoices = memberChoices.filter((m) => {
    const q = targetSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      m.Full_Name.toLowerCase().includes(q) ||
      m.Marital_Status_ID.toLowerCase().includes(q) ||
      m.City.toLowerCase().includes(q)
    );
  });

  const selectedTargetMember = memberChoices.find((m) => m.uid === targetProfileUid);

  return (
    <div className="space-y-10 max-w-5xl">
      <div className="space-y-2 border-b border-stone-200 dark:border-zinc-800 pb-5">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
          {t.sponsoredSectionTitle}
        </h1>
        <p className="text-sm text-stone-600 dark:text-zinc-400 leading-relaxed max-w-2xl">
          {lang === 'ar'
            ? `حدد تفاصيل إعلانك أولاً ثم ادفع عبر PayPal ($${paypalConfig.amountUsd} ${paypalConfig.currency} لإعلان واحد لمدة 30 يوماً) ليتم تفعيل إعلانك ونشره تلقائياً حسب طلبك.`
            : `Specify your ad request details first, then complete PayPal payment ($${paypalConfig.amountUsd} ${paypalConfig.currency} for 1 ad, active 30 days) to trigger automatic publishing.`}
        </p>
      </div>

      {/* Live Carousel */}
      <SponsoredCarousel
        ads={ads}
        lang={lang}
        currentUid={currentUid}
        onRequireSignIn={onRequireSignIn}
        onAdRemoved={onAdRemoved}
      />

      {/* Step 1: Specified Ad Request + Step 2: PayPal Payment Trigger */}
      <section className="rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5">
          <h2 className="font-display text-xl font-semibold">{t.publishAdTitle}</h2>
          <p className="text-sm text-stone-600 dark:text-zinc-400">
            {lang === 'ar'
              ? '1) أدخل مواصفات إعلانك بدقة أدناه. 2) ادفع عبر زر PayPal ليتم نشر إعلانك حسب طلبك المحدد.'
              : 'Step 1: Enter your exact ad request below. Step 2: Pay via the PayPal button to trigger publishing of your request.'}
          </p>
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

        <form onSubmit={handleConfirmPublish} className="space-y-5">
          {/* Target Member Card Selector */}
          <div className="p-4 rounded-xl border border-stone-200 dark:border-zinc-800 bg-[#FBF9F5] dark:bg-[#0D0E11] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold">
                {lang === 'ar'
                  ? 'اختر بطاقة العضو في صفحة البحث لإضافة الإعلان تحتها (يدعم شرائح متعددة)'
                  : 'Choose Member Card in Look for Match (supports multiple card slides per user)'}
              </span>
              {selectedTargetMember && (
                <span className="text-[11px] font-medium text-[#8B5E2A] dark:text-[#D8B882]">
                  {selectedTargetMember.Full_Name} · {selectedTargetMember.Marital_Status_ID}
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={targetSearch}
                onChange={(e) => setTargetSearch(e.target.value)}
                placeholder={
                  lang === 'ar'
                    ? 'ابحث باسم العضو أو AF-1001...'
                    : 'Filter members by name, AF-ID, or city...'
                }
                className="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 dark:border-zinc-700 bg-white dark:bg-[#14161B]"
              />
              <select
                value={targetProfileUid}
                onChange={(e) => setTargetProfileUid(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 dark:border-zinc-700 bg-white dark:bg-[#14161B]"
              >
                {filteredMemberChoices.length === 0 ? (
                  <option value={targetProfileUid || currentUid || ''}>
                    {currentUserProfile
                      ? `${currentUserProfile.Full_Name} (${currentUserProfile.Marital_Status_ID})`
                      : lang === 'ar'
                      ? 'ملفك الشخصي'
                      : 'Your Own Card'}
                  </option>
                ) : (
                  filteredMemberChoices.map((m) => (
                    <option key={m.uid} value={m.uid}>
                      {m.Full_Name} · {m.Marital_Status_ID} ({m.City}, {m.Country})
                      {m.uid === currentUid ? (lang === 'ar' ? ' [أنت]' : ' [You]') : ''}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'ar' ? 'عنوان البطاقة الممولة' : 'Sponsored Card Title'}</span>
              <input
                type="text"
                required
                minLength={2}
                maxLength={160}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  lang === 'ar'
                    ? 'مثال: باحث جاد عن زواج كريم'
                    : 'e.g. Serious Professional Seeking Lawful Marriage'
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
              />
            </label>

            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'ar' ? 'نوع الوسائط' : 'Media Type'}</span>
              <select
                value={mediaType}
                onChange={(e) => setMediaType(e.target.value as any)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
              >
                <option value="auto">Auto Detect</option>
                <option value="youtube">YouTube</option>
                <option value="youtube_short">YouTube Short</option>
                <option value="video">Direct Video Link</option>
                <option value="image">Image Link</option>
              </select>
            </label>
          </div>

          <label className="block space-y-1 text-xs font-medium">
            <span>{lang === 'ar' ? 'رابط الصورة أو الفيديو (اختياري)' : 'Image or Video URL (Optional)'}</span>
            <input
              type="text"
              inputMode="url"
              maxLength={1000}
              value={mediaUrl}
              onChange={(e) => setMediaUrl(e.target.value)}
              placeholder="https://i.imgur.com/... or https://youtube.com/watch?v=... or https://.../video.mp4"
              className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
            />
          </label>

          {mediaUrl.trim() && (
            <div className="p-4 rounded-lg border border-stone-200 dark:border-zinc-800 bg-[#FBF9F5] dark:bg-[#0D0E11] space-y-2">
              <div className="text-xs font-medium text-stone-500 dark:text-zinc-400">
                {lang === 'ar' ? 'معاينة الوسائط المباشرة' : 'Live Media Preview'}
              </div>
              <VideoEmbed
                url={mediaUrl}
                mediaType={mediaType}
                title={title || 'Sponsored card preview'}
              />
            </div>
          )}

          <label className="block space-y-1 text-xs font-medium">
            <span>{lang === 'ar' ? 'نص البطاقة والمواصفات المطلوبة' : 'Sponsored Message & Request Details'}</span>
            <textarea
              rows={3}
              required
              minLength={2}
              maxLength={1000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                lang === 'ar'
                  ? 'عرّف بنفسك وبنيتك ومواصفاتك المطلوبة بوضوح...'
                  : 'Specify your introduction, lawful marriage/right-owned expectations, and preferred contact details...'
              }
              className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
            />
          </label>

          {/* Step 2: Isolated PayPal Hosted Button Trigger */}
          <div className="relative z-0 overflow-hidden p-5 rounded-xl border border-stone-200 dark:border-zinc-800 bg-[#FBF9F5] dark:bg-[#0D0E11] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#1C1917] dark:text-[#F4F1EA]">
                {lang === 'ar'
                  ? 'الخطوة 2: إتمام الدفع عبر PayPal لتشغيل النشر التلقائي'
                  : `Step 2: Complete PayPal Payment ($${paypalConfig.amountUsd} ${paypalConfig.currency})`}
              </span>
              <span
                className={
                  verifiedRef
                    ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                    : requestReady
                    ? 'text-[#8B5E2A] dark:text-[#D8B882] font-medium'
                    : 'text-stone-500 dark:text-zinc-400'
                }
              >
                {verifiedRef
                  ? lang === 'ar'
                    ? 'تم التحقق من الدفع'
                    : 'Payment Verified'
                  : requestReady
                  ? lang === 'ar'
                    ? 'الطلب جاهز — أكمل الدفع أدناه'
                    : 'Request Locked — Pay Below'
                  : lang === 'ar'
                  ? 'أكمل العنوان والرسالة أعلاه أولاً'
                  : 'Fill title & message above first'}
              </span>
            </div>

            {verifiedRef && (
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'تم التحقق من دفعة PayPal بنجاح — جاهز للنشر الفوري وفق طلبك.'
                    : 'PayPal payment verified — ready to publish your specified ad request.'}
                </span>
              </div>
            )}

            {!isDeprecatedButton && <div id={containerId} className="relative z-0 min-h-[48px]" />}

            {paypalState === 'blocked' && (
              <div className="space-y-2 text-xs text-stone-600 dark:text-zinc-400">
                {!isDeprecatedButton && <p>{t.paypalBlockedFallback}</p>}
                {paypalMsg && (
                  <p className={isDeprecatedButton ? 'text-amber-700 dark:text-amber-300 font-medium' : 'text-stone-500 dark:text-zinc-500'}>
                    {paypalMsg}
                  </p>
                )}
                {!isDeprecatedButton && paypalConfig.fallbackCheckoutUrl && (
                  <a
                    href={paypalConfig.fallbackCheckoutUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      saveDraft({ targetProfileUid, title, note, mediaType, mediaUrl });
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8B5E2A] dark:text-[#D8B882] hover:underline"
                  >
                    <span>
                      {lang === 'ar'
                        ? `الدفع الآن عبر PayPal ($${paypalConfig.amountUsd})`
                        : `Pay $${paypalConfig.amountUsd} via PayPal Checkout`}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            )}
          </div>

          {verifiedRef && (
            <div className="flex flex-wrap items-center justify-end gap-3">
              <button
                type="submit"
                disabled={publishing || !requestReady}
                className="px-5 py-2.5 text-xs font-medium rounded-lg bg-[#1C1917] text-[#FBF9F5] dark:bg-[#E7D8B9] dark:text-[#14161B] hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed transition-opacity whitespace-nowrap shrink-0"
              >
                {publishing
                  ? lang === 'ar'
                    ? 'جارٍ التفعيل والنشر...'
                    : 'Publishing Your Ad Request...'
                  : !currentUid
                  ? lang === 'ar'
                    ? 'سجّل الدخول للنشر'
                    : 'Sign In to Publish'
                  : lang === 'ar'
                  ? `نشر الإعلان الممول لمدة 30 يوماً ($${paypalConfig.amountUsd})`
                  : `Publish Verified 30-Day Ad ($${paypalConfig.amountUsd})`}
              </button>
            </div>
          )}
        </form>
      </section>

      {/* My Advertisements History */}
      {currentUid && myAds.length > 0 && (
        <section className="space-y-4">
          <h3 className="font-display text-lg font-semibold">
            {lang === 'ar' ? 'بطاقاتي الممولة' : 'My Sponsored Advertisements'}
          </h3>
          <div className="space-y-3">
            {myAds.map((ad) => {
              const startStr = new Date(timestampToMs(ad.Start_Date)).toLocaleDateString();
              const endStr = new Date(timestampToMs(ad.End_Date)).toLocaleDateString();
              const targetMember = memberChoices.find((m) => m.uid === ad.targetProfileUid);
              return (
                <div
                  key={ad.adId}
                  className="p-5 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="font-semibold text-sm">{ad.title}</div>
                    <div className="text-xs text-stone-500 dark:text-zinc-400 tabular-nums">
                      <span>{ad.Ad_Status}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>
                        {startStr} – {endStr}
                      </span>
                      {targetMember && (
                        <>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span>
                            {lang === 'ar' ? 'على بطاقة: ' : 'On card: '}
                            {targetMember.Full_Name} ({targetMember.Marital_Status_ID})
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  {ad.Ad_Status === 'Active' && (
                    <button
                      type="button"
                      onClick={() => handleExpireMine(ad.adId)}
                      className="px-3.5 py-2 text-xs font-medium rounded-lg border border-stone-200 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors self-start sm:self-center whitespace-nowrap shrink-0"
                    >
                      {lang === 'ar' ? 'إيقاف مبكر' : 'Deactivate Ad'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
