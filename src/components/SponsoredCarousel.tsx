import { useState } from 'react';
import { ChevronLeft, ChevronRight, Flag } from 'lucide-react';
import type { Language, ReportReason, SponsoredAd } from '../types';
import { reportAdvertisement, timestampToMs } from '../firebase.js';
import { UI_TEXT } from '../content/i18n';
import { VideoEmbed } from './VideoEmbed';

interface SponsoredCarouselProps {
  ads: SponsoredAd[];
  lang: Language;
  currentUid?: string | null;
  onRequireSignIn: () => void;
  onAdRemoved: (adId: string) => void;
}

const REPORT_REASONS: ReportReason[] = [
  'Nudity',
  'Sexual Content',
  'Profanity / Bad Language',
];

export function SponsoredCarousel({
  ads,
  lang,
  currentUid,
  onRequireSignIn,
  onAdRemoved,
}: SponsoredCarouselProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [reportingAdId, setReportingAdId] = useState<string | null>(null);
  const [reason, setReason] = useState<ReportReason>('Nudity');
  const [details, setDetails] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const t = UI_TEXT[lang];
  const now = Date.now();
  const visibleAds = ads.filter((ad) => {
    if (ad.Ad_Status !== 'Active') return false;
    const endMs = timestampToMs(ad.End_Date);
    return endMs === 0 || now <= endMs;
  });

  if (visibleAds.length === 0) {
    return null;
  }

  const safeIndex = slideIndex >= visibleAds.length ? 0 : slideIndex;
  const activeAd = visibleAds[safeIndex];

  const handlePrev = () => {
    setSlideIndex((prev) => (prev - 1 + visibleAds.length) % visibleAds.length);
  };

  const handleNext = () => {
    setSlideIndex((prev) => (prev + 1) % visibleAds.length);
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUid) {
      onRequireSignIn();
      return;
    }
    if (!reportingAdId) return;
    setSubmittingReport(true);
    setFeedback(null);
    try {
      await reportAdvertisement(reportingAdId, reason, details);
      onAdRemoved(reportingAdId);
      setReportingAdId(null);
      setDetails('');
      setSlideIndex(0);
      setFeedback(
        lang === 'ar'
          ? 'تم الإبلاغ عن الإعلان وإزالته فوراً.'
          : 'Advertisement reported and removed from active display immediately.'
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to submit report.');
    } finally {
      setSubmittingReport(false);
    }
  };

  const endDateStr = activeAd.End_Date
    ? new Date(timestampToMs(activeAd.End_Date)).toLocaleDateString(
        lang === 'ar' ? 'ar-EG' : 'en-US',
        { month: 'short', day: 'numeric', year: 'numeric' }
      )
    : '';

  return (
    <section className="rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 dark:border-zinc-800 pb-4">
        <div className="space-y-0.5">
          <h2 className="font-display text-lg font-semibold">{t.sponsoredSectionTitle}</h2>
          <div className="text-xs text-stone-500 dark:text-zinc-400 tabular-nums">
            <span>{activeAd.advertiserName}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{activeAd.advertiserMaritalId}</span>
            {endDateStr && (
              <>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>
                  {lang === 'ar' ? `صالح حتى ${endDateStr}` : `Active until ${endDateStr}`}
                </span>
              </>
            )}
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>
              {safeIndex + 1} / {visibleAds.length}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {visibleAds.length > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrev}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-200 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>{t.sponsoredPrev}</span>
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-200 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
              >
                <span>{t.sponsoredNext}</span>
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
              setReportingAdId(activeAd.adId);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-200 dark:border-zinc-700 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors whitespace-nowrap shrink-0"
          >
            <Flag className="w-3.5 h-3.5" />
            <span>{t.reportAd}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="text-xs px-4 py-2.5 rounded-lg bg-[#F4F0E8] dark:bg-[#1B1E25] text-stone-800 dark:text-zinc-200">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className={activeAd.mediaUrl ? 'lg:col-span-6 space-y-3' : 'lg:col-span-12 space-y-3'}>
          <h3 className="text-base font-semibold">{activeAd.title}</h3>
          <p className="text-sm text-stone-600 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
            {activeAd.note}
          </p>
        </div>

        {activeAd.mediaUrl && (
          <div className="lg:col-span-6">
            <VideoEmbed
              key={activeAd.adId}
              url={activeAd.mediaUrl}
              mediaType={activeAd.mediaType}
              title={activeAd.title}
            />
          </div>
        )}
      </div>

      {reportingAdId === activeAd.adId && (
        <form
          onSubmit={handleReportSubmit}
          className="pt-4 border-t border-stone-200 dark:border-zinc-800 space-y-4"
        >
          <div className="text-sm font-semibold">
            {lang === 'ar' ? 'الإبلاغ عن مخالفة إعلان' : 'Report Violating Advertisement'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'ar' ? 'سبب الإبلاغ' : 'Violation Category'}</span>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value as ReportReason)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
              >
                {REPORT_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'ar' ? 'ملاحظات إضافية (اختياري)' : 'Details (Optional)'}</span>
              <input
                type="text"
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                maxLength={500}
                placeholder={lang === 'ar' ? 'وصف موجز للمخالفة' : 'Brief note on the violation'}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
              />
            </label>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={submittingReport}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-rose-700 text-white hover:bg-rose-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              {submittingReport
                ? lang === 'ar'
                  ? 'جارٍ الإرسال...'
                  : 'Submitting...'
                : lang === 'ar'
                ? 'تأكيد الإبلاغ وإزالة الإعلان'
                : 'Confirm Report & Remove Ad'}
            </button>
            <button
              type="button"
              onClick={() => setReportingAdId(null)}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-stone-200 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
            >
              {lang === 'ar' ? 'إلغاء' : 'Cancel'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
