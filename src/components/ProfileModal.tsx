import { useEffect, useState } from 'react';
import { Megaphone, Send, X } from 'lucide-react';
import type { Language, MemberProfile, ProfileIntention, SponsoredAd } from '../types';
import { getProfileContact, sendProposal } from '../firebase.js';
import { MemberSponsoredSlides } from './MemberSponsoredSlides';
import { ProfileAvatar, ProfilePhotoFrame } from './ProfileAvatar';
import { VideoEmbed } from './VideoEmbed';

interface ProfileModalProps {
  profile: MemberProfile;
  currentUserProfile: MemberProfile | null;
  currentUid: string | null;
  lang: Language;
  ads?: SponsoredAd[];
  onAdRemoved?: (adId: string) => void;
  onSponsorMember?: (member: MemberProfile) => void;
  onClose: () => void;
  onRequireSignIn: () => void;
  onProposalSent: () => void;
}

export function ProfileModal({
  profile,
  currentUserProfile,
  currentUid,
  lang,
  ads = [],
  onAdRemoved,
  onSponsorMember,
  onClose,
  onRequireSignIn,
  onProposalSent,
}: ProfileModalProps) {
  const [contactInfo, setContactInfo] = useState<string>('');
  const [loadingContact, setLoadingContact] = useState(false);
  const [intention, setIntention] = useState<ProfileIntention>(profile.Profile_Intention);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    if (currentUid) {
      setLoadingContact(true);
      getProfileContact(profile.uid)
        .then((info) => {
          if (active) setContactInfo(info || '');
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoadingContact(false);
        });
    }
    return () => {
      active = false;
    };
  }, [profile.uid, currentUid]);

  const handleSubmitProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUid) {
      onRequireSignIn();
      return;
    }
    if (!currentUserProfile || currentUserProfile.Account_Status !== 'Active') {
      setStatusMsg({
        type: 'err',
        text:
          lang === 'ar'
            ? 'يرجى إكمال ملفك الشخصي في قسم الحساب والأمان أولاً.'
            : 'Please complete your active member profile in Account & Security first.',
      });
      return;
    }
    setSending(true);
    setStatusMsg(null);
    try {
      await sendProposal({
        senderUid: currentUid,
        receiverUid: profile.uid,
        intention,
        message,
      });
      setMessage('');
      setStatusMsg({
        type: 'ok',
        text:
          lang === 'ar'
            ? 'تم إرسال الطلب بنجاح وبخصوصية تامة.'
            : 'Your private proposal has been sent.',
      });
      onProposalSent();
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to send proposal.',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={profile.Full_Name}
    >
      <div className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] p-6 sm:p-8 space-y-6 my-auto">
        <div className="flex items-start justify-between gap-4 border-b border-stone-200 dark:border-zinc-800 pb-5">
          <div className="flex items-center gap-4">
            <ProfileAvatar
              name={profile.Full_Name}
              pictureUrl={profile.Picture_Link}
              sizeClass="w-16 h-16 text-lg"
            />
            <div className="space-y-1">
              <h2 className="font-display text-xl sm:text-2xl font-semibold">
                {profile.Full_Name}
              </h2>
              <div className="text-xs text-stone-500 dark:text-zinc-400 tabular-nums">
                <span>{profile.Marital_Status_ID}</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>{profile.Gender}</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>{profile.Age} yrs</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>{profile.Profile_Intention}</span>
              </div>
              <div className="text-xs text-stone-500 dark:text-zinc-400">
                {profile.City}, {profile.Country}
                <span className="mx-1.5" aria-hidden="true">·</span>
                {profile.Nationality}
                <span className="mx-1.5" aria-hidden="true">·</span>
                {profile.Belief}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onSponsorMember && (
              <button
                type="button"
                onClick={() => onSponsorMember(profile)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-stone-200 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Megaphone className="w-3.5 h-3.5 text-[#8B5E2A] dark:text-[#D8B882]" />
                <span>{lang === 'ar' ? '+ إضافة بطاقة ممولة' : '+ Add Sponsored Card'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-2 rounded-lg border border-stone-200 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Capacity & Stats */}
        <div className="grid grid-cols-3 gap-4 p-4 rounded-lg bg-[#FBF9F5] dark:bg-[#0D0E11] border border-stone-200 dark:border-zinc-800 text-center">
          <div>
            <div className="text-xs text-stone-500 dark:text-zinc-400">
              {lang === 'ar' ? 'الارتباطات النشطة' : 'Active Commitments'}
            </div>
            <div className="text-base font-semibold tabular-nums mt-0.5">
              {profile.Active_Commitments} / {profile.Max_Commitments}
            </div>
          </div>
          <div>
            <div className="text-xs text-stone-500 dark:text-zinc-400">
              {lang === 'ar' ? 'الارتباطات المنتهية' : 'Ended Commitments'}
            </div>
            <div className="text-base font-semibold tabular-nums mt-0.5">
              {profile.Ended_Commitments}
            </div>
          </div>
          <div>
            <div className="text-xs text-stone-500 dark:text-zinc-400">
              {lang === 'ar' ? 'الظهور في البحث' : 'Search Visibility'}
            </div>
            <div className="text-base font-semibold mt-0.5">
              {profile.Search_Visible ? (lang === 'ar' ? 'ظاهر' : 'Visible') : lang === 'ar' ? 'مخفي' : 'Hidden'}
            </div>
          </div>
        </div>

        {/* Member Photo & Optional Video */}
        {(profile.Picture_Link || profile.Video_Link) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            {profile.Picture_Link && (
              <div className={profile.Video_Link ? 'space-y-2' : 'md:col-span-2 space-y-2'}>
                <h3 className="text-sm font-semibold">
                  {lang === 'ar' ? 'الصورة الشخصية' : 'Profile Photo'}
                </h3>
                <ProfilePhotoFrame
                  name={profile.Full_Name}
                  pictureUrl={profile.Picture_Link}
                  imgClassName="w-full max-h-96 object-contain mx-auto"
                  hideOnError={false}
                />
              </div>
            )}

            {profile.Video_Link && (
              <div className={profile.Picture_Link ? 'space-y-2' : 'md:col-span-2 space-y-2'}>
                <h3 className="text-sm font-semibold">
                  {lang === 'ar' ? 'الفيديو التعريفي' : 'Introduction Video'}
                </h3>
                <VideoEmbed
                  url={profile.Video_Link}
                  mediaType={profile.Video_Type || 'auto'}
                  title={profile.Full_Name}
                />
              </div>
            )}
          </div>
        )}

        {/* Narrative Bio Sections */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold tracking-wide text-stone-500 dark:text-zinc-400">
              {lang === 'ar' ? 'من أنا' : 'Who They Are'}
            </h3>
            <p className="text-sm text-stone-700 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
              {profile.Who_They_Are}
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold tracking-wide text-stone-500 dark:text-zinc-400">
              {lang === 'ar' ? 'الحياة السابقة' : 'Past Life'}
            </h3>
            <p className="text-sm text-stone-700 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
              {profile.Past_Life || (lang === 'ar' ? 'لم تُذكر تفاصيل إضافية.' : 'Not specified.')}
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold tracking-wide text-stone-500 dark:text-zinc-400">
              {lang === 'ar' ? 'ما أبحث عنه' : 'Looking For'}
            </h3>
            <p className="text-sm text-stone-700 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
              {profile.Looking_For}
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold tracking-wide text-stone-500 dark:text-zinc-400">
              {lang === 'ar' ? 'شروط الزواج' : 'Marriage Condition'}
            </h3>
            <p className="text-sm text-stone-700 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
              {profile.Marriage_Condition || (lang === 'ar' ? 'بالتراضي والشروط المشروعة.' : 'By mutual lawful agreement.')}
            </p>
          </div>
        </div>

        {/* Contact Process & Authenticated Contact Info */}
        <div className="p-4 rounded-lg bg-[#FBF9F5] dark:bg-[#0D0E11] border border-stone-200 dark:border-zinc-800 space-y-3">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-stone-500 dark:text-zinc-400">
              {lang === 'ar' ? 'آلية التواصل' : 'Contact Process'}
            </div>
            <p className="text-sm text-stone-800 dark:text-zinc-200">{profile.Contact_Process}</p>
          </div>
          <div className="space-y-1 pt-2 border-t border-stone-200 dark:border-zinc-800">
            <div className="text-xs font-semibold text-stone-500 dark:text-zinc-400">
              {lang === 'ar' ? 'معلومات التواصل المباشر' : 'Direct Contact Info'}
            </div>
            {currentUid ? (
              <p className="text-sm text-stone-800 dark:text-zinc-200">
                {loadingContact
                  ? lang === 'ar'
                    ? 'جارٍ التحميل...'
                    : 'Loading...'
                  : contactInfo || (lang === 'ar' ? 'تواصل عبر الطلبات الخاصة.' : 'Available via private proposal.')}
              </p>
            ) : (
              <button
                type="button"
                onClick={onRequireSignIn}
                className="text-xs font-medium text-[#8B5E2A] dark:text-[#D8B882] hover:underline"
              >
                {lang === 'ar'
                  ? 'سجّل الدخول لعرض معلومات التواصل المباشر'
                  : 'Sign in to view direct contact info'}
              </button>
            )}
          </div>
        </div>

        {/* Member Sponsored Card Slides */}
        <MemberSponsoredSlides
          memberUid={profile.uid}
          ads={ads}
          lang={lang}
          currentUid={currentUid}
          compact={false}
          onRequireSignIn={onRequireSignIn}
          onAdRemoved={(adId) => onAdRemoved?.(adId)}
        />

        {/* Private Proposal Form */}
        {currentUid !== profile.uid && (
          <form
            onSubmit={handleSubmitProposal}
            className="pt-4 border-t border-stone-200 dark:border-zinc-800 space-y-4"
          >
            <h3 className="font-display text-base font-semibold">
              {lang === 'ar' ? 'إرسال طلب ارتباط خاص' : 'Send a Private Proposal'}
            </h3>

            {statusMsg && (
              <div
                className={`text-xs px-4 py-2.5 rounded-lg border ${
                  statusMsg.type === 'ok'
                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
                    : 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-300'
                }`}
              >
                {statusMsg.text}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1 text-xs font-medium">
                <span>{lang === 'ar' ? 'نية الطلب' : 'Proposal Intention'}</span>
                <select
                  value={intention}
                  onChange={(e) => setIntention(e.target.value as ProfileIntention)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
                >
                  <option value="Seeking Marriage">Seeking Marriage</option>
                  <option value="Seeking Right Owned to be Married">
                    Seeking Right Owned to be Married
                  </option>
                </select>
              </label>
            </div>

            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'ar' ? 'رسالة الطلب' : 'Proposal Message'}</span>
              <textarea
                rows={4}
                required
                minLength={5}
                maxLength={3000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  lang === 'ar'
                    ? 'اكتب رسالة محترمة توضح النية والاتفاق وإذن الأهل...'
                    : 'Write a respectful proposal stating your intention, conditions, and family permission process...'
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
              />
            </label>

            <div className="flex items-center justify-end gap-3">
              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium rounded-lg bg-[#1C1917] text-[#FBF9F5] dark:bg-[#E7D8B9] dark:text-[#14161B] hover:opacity-90 disabled:opacity-50 transition-opacity whitespace-nowrap shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {sending
                    ? lang === 'ar'
                      ? 'جارٍ الإرسال...'
                      : 'Sending...'
                    : currentUid
                    ? lang === 'ar'
                      ? 'إرسال الطلب'
                      : 'Send Private Proposal'
                    : lang === 'ar'
                    ? 'سجّل الدخول للإرسال'
                    : 'Sign In to Send Proposal'}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
