import { useCallback, useEffect, useState } from 'react';
import { Megaphone, Search, SlidersHorizontal, Video } from 'lucide-react';
import type {
  DiscoveryFilters,
  Language,
  MemberProfile,
  PlatformStats,
  SponsoredAd,
} from '../types';
import { fetchDiscoveryProfiles } from '../firebase.js';
import { UI_TEXT } from '../content/i18n';
import { MemberSponsoredSlides } from './MemberSponsoredSlides';
import { ProfileAvatar, ProfilePhotoFrame } from './ProfileAvatar';
import { ProfileModal } from './ProfileModal';
import { SponsoredCarousel } from './SponsoredCarousel';
import { VideoEmbed } from './VideoEmbed';

interface DiscoveryViewProps {
  lang: Language;
  stats: PlatformStats;
  ads: SponsoredAd[];
  currentUserProfile: MemberProfile | null;
  currentUid: string | null;
  onRequireSignIn: () => void;
  onAdRemoved: (adId: string) => void;
  onProposalSent: () => void;
  onSponsorMember?: (member: MemberProfile) => void;
}

const INITIAL_FILTERS: DiscoveryFilters = {
  searchName: '',
  intention: '',
  gender: '',
  minAge: '',
  maxAge: '',
  nationality: '',
  belief: '',
  country: '',
  city: '',
};

const PAGE_SIZE = 16;

export function DiscoveryView({
  lang,
  stats,
  ads,
  currentUserProfile,
  currentUid,
  onRequireSignIn,
  onAdRemoved,
  onProposalSent,
  onSponsorMember,
}: DiscoveryViewProps) {
  const [filters, setFilters] = useState<DiscoveryFilters>(INITIAL_FILTERS);
  const [showFilters, setShowFilters] = useState(true);
  const [profiles, setProfiles] = useState<MemberProfile[]>([]);
  const [cursor, setCursor] = useState<any>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<MemberProfile | null>(null);
  const [expandedVideoUid, setExpandedVideoUid] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const t = UI_TEXT[lang];

  const loadProfiles = useCallback(
    async (activeFilters: DiscoveryFilters, append = false, currentCursor: any = null) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetchDiscoveryProfiles({
          filters: activeFilters,
          pageSize: PAGE_SIZE,
          cursor: append ? currentCursor : null,
        });
        setProfiles((prev) => (append ? [...prev, ...res.items] : res.items));
        setCursor(res.nextCursor);
        setHasMore(res.hasMore);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to load profiles.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    []
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      loadProfiles(filters, false, null);
    }, 180);
    return () => clearTimeout(timer);
  }, [filters, loadProfiles]);

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
  };

  return (
    <div className="space-y-8">
      {/* Editorial Hero & Live Platform Statistics */}
      <section className="space-y-6 pb-6 border-b border-stone-200 dark:border-zinc-800">
        <div className="max-w-3xl space-y-2.5">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-balance">
            {t.heroTitle}
          </h1>
          <p className="text-sm sm:text-base text-stone-600 dark:text-zinc-400 leading-relaxed">
            {t.heroSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 pt-2">
          <div className="p-4 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B]">
            <div className="text-xs text-stone-500 dark:text-zinc-400">{t.statsTotalUsers}</div>
            <div className="text-xl font-semibold tabular-nums mt-1">{stats.Total_Users}</div>
          </div>
          <div className="p-4 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B]">
            <div className="text-xs text-stone-500 dark:text-zinc-400">{t.statsActiveUsers}</div>
            <div className="text-xl font-semibold tabular-nums mt-1">{stats.Active_Users}</div>
          </div>
          <div className="p-4 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B]">
            <div className="text-xs text-stone-500 dark:text-zinc-400">{t.statsActiveAds}</div>
            <div className="text-xl font-semibold tabular-nums mt-1">
              {stats.Active_Advertisements}
            </div>
          </div>
          <div className="p-4 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B]">
            <div className="text-xs text-stone-500 dark:text-zinc-400">{t.statsProposals}</div>
            <div className="text-xl font-semibold tabular-nums mt-1">{stats.Total_Proposals}</div>
          </div>
          <div className="p-4 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] col-span-2 sm:col-span-1">
            <div className="text-xs text-stone-500 dark:text-zinc-400">{t.statsCommitments}</div>
            <div className="text-xl font-semibold tabular-nums mt-1">
              {stats.Active_Commitments}
            </div>
          </div>
        </div>
      </section>

      {/* Active Sponsored Member Cards Carousel */}
      <SponsoredCarousel
        ads={ads}
        lang={lang}
        currentUid={currentUid}
        onRequireSignIn={onRequireSignIn}
        onAdRemoved={onAdRemoved}
      />

      {/* Search & Discovery Filter Controls */}
      <section className="rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
            <input
              type="text"
              value={filters.searchName}
              onChange={(e) => setFilters((f) => ({ ...f, searchName: e.target.value }))}
              placeholder={t.searchPlaceholder}
              className="w-full ps-10 pe-4 py-2.5 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11] focus:outline-none focus:ring-2 focus:ring-[#8B5E2A]/40"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFilters((s) => !s)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-lg border border-stone-200 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'تصفية متقدمة' : 'Filters'}</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2.5 text-xs font-medium rounded-lg border border-stone-200 dark:border-zinc-700 text-stone-600 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
            >
              {t.resetFilters}
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-stone-200 dark:border-zinc-800">
            <label className="block space-y-1 text-xs font-medium text-stone-600 dark:text-zinc-400">
              <span>{t.filterIntention}</span>
              <select
                value={filters.intention}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, intention: e.target.value as any }))
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11] text-[#1C1917] dark:text-[#F4F1EA]"
              >
                <option value="">{t.filterAllIntentions}</option>
                <option value="Seeking Marriage">{t.intentionMarriage}</option>
                <option value="Seeking Right Owned to be Married">
                  {t.intentionRightOwned}
                </option>
              </select>
            </label>

            <label className="block space-y-1 text-xs font-medium text-stone-600 dark:text-zinc-400">
              <span>{t.filterGender}</span>
              <select
                value={filters.gender}
                onChange={(e) => setFilters((f) => ({ ...f, gender: e.target.value as any }))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11] text-[#1C1917] dark:text-[#F4F1EA]"
              >
                <option value="">{t.filterAllGenders}</option>
                <option value="Male">{t.genderMale}</option>
                <option value="Female">{t.genderFemale}</option>
              </select>
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1 text-xs font-medium text-stone-600 dark:text-zinc-400">
                <span>{t.filterMinAge}</span>
                <input
                  type="number"
                  min={18}
                  max={120}
                  value={filters.minAge}
                  onChange={(e) => setFilters((f) => ({ ...f, minAge: e.target.value }))}
                  placeholder="18"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11] text-[#1C1917] dark:text-[#F4F1EA] tabular-nums"
                />
              </label>
              <label className="block space-y-1 text-xs font-medium text-stone-600 dark:text-zinc-400">
                <span>{t.filterMaxAge}</span>
                <input
                  type="number"
                  min={18}
                  max={120}
                  value={filters.maxAge}
                  onChange={(e) => setFilters((f) => ({ ...f, maxAge: e.target.value }))}
                  placeholder="70"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11] text-[#1C1917] dark:text-[#F4F1EA] tabular-nums"
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs font-medium text-stone-600 dark:text-zinc-400">
              <span>{t.filterNationality}</span>
              <input
                type="text"
                value={filters.nationality}
                onChange={(e) => setFilters((f) => ({ ...f, nationality: e.target.value }))}
                placeholder={lang === 'ar' ? 'مثال: مصري' : 'e.g. Jordanian'}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11] text-[#1C1917] dark:text-[#F4F1EA]"
              />
            </label>

            <label className="block space-y-1 text-xs font-medium text-stone-600 dark:text-zinc-400">
              <span>{t.filterBelief}</span>
              <input
                type="text"
                value={filters.belief}
                onChange={(e) => setFilters((f) => ({ ...f, belief: e.target.value }))}
                placeholder={lang === 'ar' ? 'مثال: مسلم' : 'e.g. Muslim'}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11] text-[#1C1917] dark:text-[#F4F1EA]"
              />
            </label>

            <label className="block space-y-1 text-xs font-medium text-stone-600 dark:text-zinc-400">
              <span>{t.filterCountry}</span>
              <input
                type="text"
                value={filters.country}
                onChange={(e) => setFilters((f) => ({ ...f, country: e.target.value }))}
                placeholder={lang === 'ar' ? 'مثال: السعودية' : 'e.g. United Kingdom'}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11] text-[#1C1917] dark:text-[#F4F1EA]"
              />
            </label>

            <label className="block space-y-1 text-xs font-medium text-stone-600 dark:text-zinc-400">
              <span>{t.filterCity}</span>
              <input
                type="text"
                value={filters.city}
                onChange={(e) => setFilters((f) => ({ ...f, city: e.target.value }))}
                placeholder={lang === 'ar' ? 'مثال: جدة' : 'e.g. London'}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11] text-[#1C1917] dark:text-[#F4F1EA]"
              />
            </label>
          </div>
        )}
      </section>

      {/* Member Directory Grid (Paginated 16 per page) */}
      {errorMsg && (
        <div className="p-4 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-800 dark:text-rose-300">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-52 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] p-6 animate-pulse"
            />
          ))}
        </div>
      ) : profiles.length === 0 ? (
        <div className="p-12 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] text-center space-y-3">
          <p className="text-sm text-stone-600 dark:text-zinc-400">{t.noProfiles}</p>
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2 text-xs font-medium rounded-lg border border-stone-200 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors"
          >
            {t.resetFilters}
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {profiles.map((member) => (
              <article
                key={member.uid}
                className="rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] p-6 flex flex-col justify-between gap-5 transition-colors hover:border-stone-300 dark:hover:border-zinc-700"
              >
                <div className="space-y-4">
                  <div className="flex items-start gap-4">
                    <ProfileAvatar name={member.Full_Name} pictureUrl={member.Picture_Link} />
                    <div className="min-w-0 flex-1 space-y-1">
                      <h3 className="font-display text-base font-semibold truncate">
                        {member.Full_Name}
                      </h3>
                      <div className="text-xs text-stone-500 dark:text-zinc-400 tabular-nums">
                        <span>{member.Marital_Status_ID}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{member.Gender}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{member.Age}</span>
                      </div>
                      <div className="text-xs text-stone-500 dark:text-zinc-400 truncate">
                        {member.City}, {member.Country}
                      </div>
                    </div>
                  </div>

                  {member.Picture_Link && (
                    <ProfilePhotoFrame
                      name={member.Full_Name}
                      pictureUrl={member.Picture_Link}
                      imgClassName="w-full h-44 object-cover"
                    />
                  )}

                  {expandedVideoUid === member.uid && member.Video_Link && (
                    <VideoEmbed
                      url={member.Video_Link}
                      mediaType={member.Video_Type || 'auto'}
                      title={member.Full_Name}
                    />
                  )}

                  <div className="text-xs font-medium text-[#8B5E2A] dark:text-[#D8B882]">
                    {member.Profile_Intention}
                  </div>

                  <p className="text-sm text-stone-600 dark:text-zinc-300 leading-relaxed line-clamp-3">
                    {member.Who_They_Are}
                  </p>

                  <MemberSponsoredSlides
                    memberUid={member.uid}
                    ads={ads}
                    lang={lang}
                    currentUid={currentUid}
                    compact={true}
                    onRequireSignIn={onRequireSignIn}
                    onAdRemoved={onAdRemoved}
                  />
                </div>

                <div className="pt-4 border-t border-stone-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-zinc-400 tabular-nums">
                    <span>
                      {member.Active_Commitments}/{member.Max_Commitments}{' '}
                      {lang === 'ar' ? 'ارتباط' : 'active'}
                    </span>
                    {member.Video_Link && (
                      <>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedVideoUid((prev) => (prev === member.uid ? null : member.uid))
                          }
                          className="inline-flex items-center gap-1 text-[#8B5E2A] dark:text-[#D8B882] hover:underline font-medium"
                        >
                          <Video className="w-3.5 h-3.5" />
                          <span>
                            {expandedVideoUid === member.uid
                              ? lang === 'ar'
                                ? 'إخفاء الفيديو'
                                : 'Hide Video'
                              : lang === 'ar'
                              ? 'تشغيل الفيديو'
                              : 'Watch Video'}
                          </span>
                        </button>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {onSponsorMember && (
                      <button
                        type="button"
                        onClick={() => onSponsorMember(member)}
                        title={
                          lang === 'ar'
                            ? 'إضافة بطاقة ممولة على ملف هذا العضو'
                            : 'Add sponsored card to this user card'
                        }
                        className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-lg border border-stone-200 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
                      >
                        <Megaphone className="w-3.5 h-3.5 text-[#8B5E2A] dark:text-[#D8B882]" />
                        <span>{lang === 'ar' ? '+ بطاقة' : '+ Card'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedProfile(member)}
                      className="px-4 py-2 text-xs font-medium rounded-lg bg-[#1C1917] text-[#FBF9F5] dark:bg-[#E7D8B9] dark:text-[#14161B] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                    >
                      {t.viewProfile}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {hasMore && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => loadProfiles(filters, true, cursor)}
                className="px-6 py-2.5 text-xs font-medium rounded-lg border border-stone-300 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
              >
                {loadingMore ? t.loading : t.loadMore}
              </button>
            </div>
          )}
        </div>
      )}

      {selectedProfile && (
        <ProfileModal
          profile={selectedProfile}
          currentUserProfile={currentUserProfile}
          currentUid={currentUid}
          lang={lang}
          ads={ads}
          onAdRemoved={onAdRemoved}
          onSponsorMember={(m) => {
            setSelectedProfile(null);
            onSponsorMember?.(m);
          }}
          onClose={() => setSelectedProfile(null)}
          onRequireSignIn={() => {
            setSelectedProfile(null);
            onRequireSignIn();
          }}
          onProposalSent={onProposalSent}
        />
      )}
    </div>
  );
}
