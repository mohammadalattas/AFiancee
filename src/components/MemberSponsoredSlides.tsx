import { useState } from 'react';
import { ChevronLeft, ChevronRight, Flag, Megaphone } from 'lucide-react';
import type { Language, ReportReason, SponsoredAd } from '../types';
import { reportAdvertisement, timestampToMs } from '../firebase.js';
import { UI_TEXT } from '../content/i18n';
import { VideoEmbed } from './VideoEmbed';

interface MemberSponsoredSlidesProps {
  memberUid: string;
  ads: SponsoredAd[];
  lang: Language;
  currentUid?: string | null;
  compact?: boolean;
  onRequireSignIn: () => void;
  onAdRemoved: (adId: string) => void;
}

const REPORT_REASONS: ReportReason[] = [
  'Nudity',
  'Sexual Content',
  'Profanity / Bad Language',
];

export function MemberSponsoredSlides({
  memberUid,
  ads,
  lang,
  currentUid,
  compact = true,
  onRequireSignIn,
  onAdRemoved,
}: MemberSponsoredSlidesProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [reportingAdId, setReportingAdId] = useState<string | null>(null);
  const [reason, setReason] = useState<ReportReason>('Nudity');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const t = UI_TEXT[lang];
  const now = Date.now();
  const memberAds = ads.filter((ad) => {
    if (ad.targetProfileUid !== memberUid) return false;
    if (ad.Ad_Status !== 'Active') return false;
    const endMs = timestampToMs(ad.End_Date);
    return endMs === 0 || now <= endMs;
  });

  if (memberAds.length === 0) {
    return null;
  }

  const safeIndex = slideIndex >= memberAds.length ? 0 : slideIndex;
  const activeAd = memberAds[safeIndex];
  const endDateStr = activeAd.End_Date
    ? new Date(timestampToMs(activeAd.End_Date)).toLocaleDateString(
        lang === 'ar' ? 'ar-EG' : 'en-US',
        { month: 'short', day: 'numeric', year: 'numeric' }
      )
    : '';

  const handlePrev = () => {
    setSlideIndex((prev) => (prev - 1 + memberAds.length) % memberAds.length);
  };

  const handleNext = () => {
    setSlideIndex((prev) => (prev + 1) % memberAds.length);
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUid) {
      onRequireSignIn();
      return;
    }
    if (!reportingAdId) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await reportAdvertisement(reportingAdId, reason, details);
      onAdRemoved(reportingAdId);
      setReportingAdId(null);
      setDetails('');
      setSlideIndex(0);
      setFeedback(
        lang === 'ar'
          ? 'تم الإبلاغ عن البطاقة وإزالتها فوراً.'
          : 'Sponsored card reported and removed immediately.'
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-lg border border-[#D8B882]/50 dark:border-[#8B5E2A]/60 bg-[#FBF9F5] dark:bg-[#0D0E11] p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#8B5E2A] dark:text-[#D8B882]">
          <Megaphone className="w-3.5 h-3.5 shrink-0" />
          <span>
            {lang === 'ar' ? 'بطاقة ممولة' : 'Sponsored Card'}
            {memberAds.length > 1 ? ` · ${safeIndex + 1}/${memberAds.length}` : ''}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {memberAds.length > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrev}
                aria-label={t.sponsoredPrev}
                className="p-1 rounded border border-stone-200 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label={t.sponsoredNext}
                className="p-1 rounded border border-stone-200 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              if (!currentUid) {
                onRequireSignIn();
                return;
              }
              setReportingAdId((prev) => (prev === activeAd.adId ? null : activeAd.adId));
            }}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border border-stone-200 dark:border-zinc-700 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
          >
            <Flag className="w-3 h-3" />
            <span>{t.reportAd}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="text-[11px] px-2.5 py-1.5 rounded bg-stone-100 dark:bg-zinc-900 text-stone-700 dark:text-zinc-300">
          {feedback}
        </div>
      )}

      <div className="space-y-2">
        <div className="text-xs font-semibold text-[#1C1917] dark:text-[#F4F1EA]">
          {activeAd.title}
        </div>
        <p
          className={`text-xs text-stone-600 dark:text-zinc-300 leading-relaxed whitespace-pre-line ${
            compact ? 'line-clamp-3' : ''
          }`}
        >
          {activeAd.note}
        </p>

        {activeAd.mediaUrl && (
          <VideoEmbed
            key={activeAd.adId}
            url={activeAd.mediaUrl}
            mediaType={activeAd.mediaType}
            title={activeAd.title}
          />
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-zinc-400 tabular-nums pt-1">
          <span>
            {lang === 'ar'
              ? `بواسطة ${activeAd.advertiserName} (${activeAd.advertiserMaritalId})`
              : `By ${activeAd.advertiserName} (${activeAd.advertiserMaritalId})`}
          </span>
          {endDateStr && (
            <span>
              {lang === 'ar' ? `حتى ${endDateStr}` : `Until ${endDateStr}`}
            </span>
          )}
        </div>
      </div>

      {reportingAdId === activeAd.adId && (
        <form
          onSubmit={handleReportSubmit}
          className="pt-2.5 border-t border-stone-200 dark:border-zinc-800 space-y-2.5"
        >
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value as ReportReason)}
            className="w-full px-2.5 py-1.5 text-xs rounded border border-stone-300 dark:border-zinc-700 bg-white dark:bg-[#14161B]"
          >
            {REPORT_REASONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            maxLength={500}
            placeholder={lang === 'ar' ? 'تفاصيل البلاغ (اختياري)' : 'Optional report details'}
            className="w-full px-2.5 py-1.5 text-xs rounded border border-stone-300 dark:border-zinc-700 bg-white dark:bg-[#14161B]"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="px-3 py-1.5 text-[11px] font-medium rounded bg-rose-700 text-white hover:bg-rose-800 disabled:opacity-50"
            >
              {submitting
                ? lang === 'ar'
                  ? 'جارٍ الإزالة...'
                  : 'Removing...'
                : lang === 'ar'
                ? 'تأكيد وإزالة البطاقة'
                : 'Confirm & Remove'}
            </button>
            <button
              type="button"
              onClick={() => setReportingAdId(null)}
              className="px-2.5 py-1.5 text-[11px] rounded border border-stone-200 dark:border-zinc-700"
            >
              {lang === 'ar' ? 'إلغاء' : 'Cancel'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
