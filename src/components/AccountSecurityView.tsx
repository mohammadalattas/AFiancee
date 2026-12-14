import { useEffect, useState } from 'react';
import { KeyRound, Lock, ShieldCheck, Trash2 } from 'lucide-react';
import type {
  Gender,
  Language,
  MemberProfile,
  ProfileIntention,
  UserPrivateAccount,
  VideoType,
} from '../types';
import {
  changeSignedInPassword,
  deleteUserAccount,
  getMyPrivateAccount,
  getProfileContact,
  getRecoveryQuestionByEmail,
  registerAccountAndProfile,
  signInWithEmail,
  signInWithGoogle,
  signOutAccount,
  updateProfileDetails,
  updateSecurityQuestionAndAnswer,
  verifySecurityAnswerAndSendReset,
} from '../firebase.js';
import { UI_TEXT } from '../content/i18n';
import { ProfileAvatar, ProfilePhotoFrame } from './ProfileAvatar';
import { VideoEmbed } from './VideoEmbed';

interface AccountSecurityViewProps {
  lang: Language;
  authUser: any;
  currentUserProfile: MemberProfile | null;
  onProfileUpdated: () => Promise<void>;
}

export function AccountSecurityView({
  lang,
  authUser,
  currentUserProfile,
  onProfileUpdated,
}: AccountSecurityViewProps) {
  const t = UI_TEXT[lang];
  const [authMode, setAuthMode] = useState<'signin' | 'register' | 'recover'>('signin');

  // Sign-in form
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Recovery form
  const [recEmail, setRecEmail] = useState('');
  const [recQuestion, setRecQuestion] = useState('');
  const [recAnswer, setRecAnswer] = useState('');

  // Registration / Edit form fields
  const [gender, setGender] = useState<Gender>('Male');
  const [intention, setIntention] = useState<ProfileIntention>('Seeking Marriage');
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('26');
  const [nationality, setNationality] = useState('');
  const [belief, setBelief] = useState('');
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [password, setPassword] = useState('');
  const [secQuestion, setSecQuestion] = useState('');
  const [secAnswer, setSecAnswer] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [contactProcess, setContactProcess] = useState('');
  const [whoTheyAre, setWhoTheyAre] = useState('');
  const [pastLife, setPastLife] = useState('');
  const [lookingFor, setLookingFor] = useState('');
  const [marriageCondition, setMarriageCondition] = useState('');
  const [pictureLink, setPictureLink] = useState('');
  const [videoLink, setVideoLink] = useState('');
  const [videoType, setVideoType] = useState<VideoType>('auto');

  // Signed-in security settings
  const [privateAcc, setPrivateAcc] = useState<UserPrivateAccount | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [newSecQuestion, setNewSecQuestion] = useState('');
  const [newSecAnswer, setNewSecAnswer] = useState('');
  const [confirmDeleteText, setConfirmDeleteText] = useState('');

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (authUser?.email && !registeredEmail) {
      setRegisteredEmail(authUser.email);
    }
  }, [authUser, registeredEmail]);

  useEffect(() => {
    if (!authUser || !currentUserProfile) {
      setPrivateAcc(null);
      return;
    }

    setGender(currentUserProfile.Gender);
    setIntention(currentUserProfile.Profile_Intention);
    setFullName(currentUserProfile.Full_Name);
    setAge(String(currentUserProfile.Age));
    setNationality(currentUserProfile.Nationality);
    setBelief(currentUserProfile.Belief);
    setCountry(currentUserProfile.Country);
    setCity(currentUserProfile.City);
    setContactProcess(currentUserProfile.Contact_Process);
    setWhoTheyAre(currentUserProfile.Who_They_Are);
    setPastLife(currentUserProfile.Past_Life);
    setLookingFor(currentUserProfile.Looking_For);
    setMarriageCondition(currentUserProfile.Marriage_Condition);
    setPictureLink(currentUserProfile.Picture_Link);
    setVideoLink(currentUserProfile.Video_Link);
    setVideoType(currentUserProfile.Video_Type || 'auto');

    getProfileContact(authUser.uid)
      .then((c) => setContactInfo(c || ''))
      .catch(() => {});

    getMyPrivateAccount(authUser.uid)
      .then((priv) => {
        if (priv) {
          setPrivateAcc(priv);
          setRegisteredEmail(priv.Registered_Email);
          setNewSecQuestion(priv.Security_Question);
        }
      })
      .catch(() => {});
  }, [authUser, currentUserProfile]);

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      await signInWithGoogle();
      await onProfileUpdated();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Google sign-in failed.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      await signInWithEmail(loginEmail, loginPassword);
      await onProfileUpdated();
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setFeedback({
          type: 'err',
          text: 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method). You can sign in immediately with Google below.',
        });
      } else {
        setFeedback({
          type: 'err',
          text: err instanceof Error ? err.message : 'Sign-in failed.',
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const usingExistingGoogleAuth = Boolean(authUser && !currentUserProfile);
      await registerAccountAndProfile(
        {
          Gender: gender,
          Profile_Intention: intention,
          Full_Name: fullName,
          Age: Number(age),
          Nationality: nationality,
          Belief: belief,
          Country: country,
          City: city,
          Registered_Email: authUser?.email || registeredEmail,
          Password: password,
          Security_Question: secQuestion,
          Security_Answer: secAnswer,
          Contact_Info: contactInfo,
          Contact_Process: contactProcess,
          Who_They_Are: whoTheyAre,
          Past_Life: pastLife,
          Looking_For: lookingFor,
          Marriage_Condition: marriageCondition,
          Picture_Link: pictureLink,
          Video_Link: videoLink,
          Video_Type: videoLink ? videoType : '',
        },
        usingExistingGoogleAuth
      );
      await onProfileUpdated();
      setFeedback({
        type: 'ok',
        text:
          lang === 'ar'
            ? 'تم إنشاء ملفك وتخصيص رقم الحالة بنجاح.'
            : 'Your profile has been registered and assigned a sequential Marital Status ID.',
      });
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setFeedback({
          type: 'err',
          text: 'Email/Password provider is not enabled in Firebase Console (Authentication → Sign-in method). Click Continue with Google first, then submit your profile details.',
        });
      } else {
        setFeedback({
          type: 'err',
          text: err instanceof Error ? err.message : 'Registration failed.',
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleFetchRecoveryQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const q = await getRecoveryQuestionByEmail(recEmail);
      setRecQuestion(q);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to locate recovery record.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      await verifySecurityAnswerAndSendReset(recEmail, recAnswer);
      setFeedback({
        type: 'ok',
        text:
          lang === 'ar'
            ? 'تم التحقق من الجواب الأمني وإرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.'
            : 'Security answer verified! A password reset email has been dispatched to your registered email address.',
      });
      setRecAnswer('');
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Verification failed.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProfileUpdates = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUser) return;
    setBusy(true);
    setFeedback(null);
    try {
      await updateProfileDetails(authUser.uid, {
        Gender: gender,
        Profile_Intention: intention,
        Age: Number(age),
        Nationality: nationality,
        Belief: belief,
        Country: country,
        Contact_Info: contactInfo,
        Contact_Process: contactProcess,
        Who_They_Are: whoTheyAre,
        Past_Life: pastLife,
        Looking_For: lookingFor,
        Marriage_Condition: marriageCondition,
        Picture_Link: pictureLink,
        Video_Link: videoLink,
        Video_Type: videoLink ? videoType : '',
      });
      await onProfileUpdated();
      setFeedback({
        type: 'ok',
        text:
          lang === 'ar'
            ? 'تم تحديث بيانات ملفك بنجاح مع إبقاء حقول الهوية مقفلة.'
            : 'Profile updated successfully. Locked identity fields remain unchanged.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Profile update failed.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      await changeSignedInPassword(newPassword);
      setNewPassword('');
      setFeedback({
        type: 'ok',
        text: lang === 'ar' ? 'تم تحديث كلمة المرور بنجاح.' : 'Password updated successfully.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Password update requires recent sign-in.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateSecurityQa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUser || !privateAcc) return;
    setBusy(true);
    setFeedback(null);
    try {
      await updateSecurityQuestionAndAnswer(
        authUser.uid,
        privateAcc.Registered_Email,
        newSecQuestion,
        newSecAnswer
      );
      setNewSecAnswer('');
      setFeedback({
        type: 'ok',
        text:
          lang === 'ar'
            ? 'تم تحديث السؤال والجواب الأمني بنجاح.'
            : 'Security question and answer updated.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update security question.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUser) return;
    if (confirmDeleteText.trim().toUpperCase() !== 'DELETE') {
      setFeedback({
        type: 'err',
        text:
          lang === 'ar'
            ? 'اكتب DELETE لتأكيد حذف الحساب نهائياً.'
            : 'Type DELETE to confirm permanent account deletion.',
      });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      await deleteUserAccount(authUser.uid);
      setConfirmDeleteText('');
      await onProfileUpdated();
      setFeedback({ type: 'ok', text: t.accountDeletedMsg });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to delete account.',
      });
    } finally {
      setBusy(false);
    }
  };

  // Deleted account notice
  if (authUser && currentUserProfile && currentUserProfile.Account_Status === 'Deleted') {
    return (
      <div className="max-w-xl rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] p-8 space-y-4">
        <h1 className="font-display text-2xl font-semibold">
          {lang === 'ar' ? 'الحساب محذوف' : 'Account Deleted'}
        </h1>
        <p className="text-sm text-stone-600 dark:text-zinc-400 leading-relaxed">
          {t.accountDeletedMsg}
        </p>
        <button
          type="button"
          onClick={() => signOutAccount()}
          className="px-4 py-2 text-xs font-medium rounded-lg border border-stone-300 dark:border-zinc-700"
        >
          {t.signOut}
        </button>
      </div>
    );
  }

  // Signed in with active profile: Show Profile Editor + Security + Account Deletion
  if (authUser && currentUserProfile) {
    return (
      <div className="space-y-10 max-w-4xl">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-stone-200 dark:border-zinc-800 pb-5">
          <div className="flex items-center gap-4">
            <ProfileAvatar
              name={currentUserProfile.Full_Name}
              pictureUrl={currentUserProfile.Picture_Link}
              sizeClass="w-16 h-16 text-lg"
            />
            <div className="space-y-1">
              <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
                {currentUserProfile.Full_Name}
              </h1>
              <div className="text-xs text-stone-500 dark:text-zinc-400 tabular-nums">
                <span>{currentUserProfile.Marital_Status_ID}</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>{privateAcc?.Registered_Email || authUser.email}</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>
                  {currentUserProfile.Active_Commitments}/{currentUserProfile.Max_Commitments}{' '}
                  {lang === 'ar' ? 'ارتباطات نشطة' : 'active commitments'}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => signOutAccount()}
            className="px-4 py-2 text-xs font-medium rounded-lg border border-stone-200 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors self-start sm:self-center whitespace-nowrap shrink-0"
          >
            {t.signOut}
          </button>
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

        {/* Profile Edit Form (with Locked Identity Fields) */}
        <form
          onSubmit={handleSaveProfileUpdates}
          className="rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-semibold">
              {lang === 'ar' ? 'تعديل الملف الشخصي' : 'Edit Member Profile'}
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs text-stone-500 dark:text-zinc-400">
              <Lock className="w-3.5 h-3.5" />
              <span>{t.lockedFieldNote}</span>
            </span>
          </div>

          {/* Locked Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-lg bg-[#FBF9F5] dark:bg-[#0D0E11] border border-stone-200 dark:border-zinc-800">
            <label className="block space-y-1 text-xs font-medium text-stone-500 dark:text-zinc-400">
              <span>{lang === 'ar' ? 'الاسم الكامل (مقفل)' : 'Full Name (Locked)'}</span>
              <input
                type="text"
                value={fullName}
                readOnly
                disabled
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-zinc-800 bg-stone-100 dark:bg-zinc-900 opacity-80 cursor-not-allowed"
              />
            </label>
            <label className="block space-y-1 text-xs font-medium text-stone-500 dark:text-zinc-400">
              <span>{lang === 'ar' ? 'المدينة (مقفلة)' : 'City (Locked)'}</span>
              <input
                type="text"
                value={city}
                readOnly
                disabled
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-zinc-800 bg-stone-100 dark:bg-zinc-900 opacity-80 cursor-not-allowed"
              />
            </label>
            <label className="block space-y-1 text-xs font-medium text-stone-500 dark:text-zinc-400">
              <span>{lang === 'ar' ? 'البريد المسجل (مقفل)' : 'Registered Email (Locked)'}</span>
              <input
                type="email"
                value={registeredEmail}
                readOnly
                disabled
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-zinc-800 bg-stone-100 dark:bg-zinc-900 opacity-80 cursor-not-allowed"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block space-y-1 text-xs font-medium">
              <span>{t.filterGender}</span>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
              >
                <option value="Male">Male (Max 4 commitments)</option>
                <option value="Female">Female (Max 1 commitment)</option>
              </select>
            </label>

            <label className="block space-y-1 text-xs font-medium">
              <span>{t.filterIntention}</span>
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

            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'ar' ? 'العمر' : 'Age'}</span>
              <input
                type="number"
                min={18}
                max={120}
                required
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11] tabular-nums"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block space-y-1 text-xs font-medium">
              <span>{t.filterNationality}</span>
              <input
                type="text"
                required
                value={nationality}
                onChange={(e) => setNationality(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
              />
            </label>
            <label className="block space-y-1 text-xs font-medium">
              <span>{t.filterBelief}</span>
              <input
                type="text"
                required
                value={belief}
                onChange={(e) => setBelief(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
              />
            </label>
            <label className="block space-y-1 text-xs font-medium">
              <span>{t.filterCountry}</span>
              <input
                type="text"
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'ar' ? 'معلومات التواصل المباشر' : 'Contact Info'}</span>
              <input
                type="text"
                required
                value={contactInfo}
                onChange={(e) => setContactInfo(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
              />
            </label>
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'ar' ? 'آلية التواصل' : 'Contact Process'}</span>
              <input
                type="text"
                required
                value={contactProcess}
                onChange={(e) => setContactProcess(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'ar' ? 'من أنا' : 'Who They Are'}</span>
              <textarea
                rows={3}
                required
                value={whoTheyAre}
                onChange={(e) => setWhoTheyAre(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
              />
            </label>
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'ar' ? 'الحياة السابقة' : 'Past Life'}</span>
              <textarea
                rows={3}
                value={pastLife}
                onChange={(e) => setPastLife(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
              />
            </label>
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'ar' ? 'ما أبحث عنه' : 'Looking For'}</span>
              <textarea
                rows={3}
                required
                value={lookingFor}
                onChange={(e) => setLookingFor(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
              />
            </label>
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'ar' ? 'شروط الزواج' : 'Marriage Condition'}</span>
              <textarea
                rows={3}
                value={marriageCondition}
                onChange={(e) => setMarriageCondition(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'ar' ? 'رابط الصورة' : 'Picture Link (URL)'}</span>
              <input
                type="text"
                inputMode="url"
                value={pictureLink}
                onChange={(e) => setPictureLink(e.target.value)}
                placeholder="https://i.imgur.com/... or Google Drive link"
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
              />
            </label>
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'ar' ? 'رابط فيديو اختياري' : 'Optional Video Link'}</span>
              <input
                type="text"
                inputMode="url"
                value={videoLink}
                onChange={(e) => setVideoLink(e.target.value)}
                placeholder="YouTube, Shorts, Vimeo, Drive, or MP4/WebM/MOV"
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
              />
            </label>
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'ar' ? 'نوع الفيديو' : 'Video Type'}</span>
              <select
                value={videoType}
                onChange={(e) => setVideoType(e.target.value as VideoType)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
              >
                <option value="auto">Auto Detect</option>
                <option value="youtube">YouTube</option>
                <option value="youtube_short">YouTube Short</option>
                <option value="video">Direct Video</option>
              </select>
            </label>
          </div>

          {(pictureLink.trim() || videoLink.trim()) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-lg border border-stone-200 dark:border-zinc-800 bg-[#FBF9F5] dark:bg-[#0D0E11]">
              {pictureLink.trim() && (
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-stone-500 dark:text-zinc-400">
                    {lang === 'ar' ? 'معاينة الصورة' : 'Photo Preview'}
                  </div>
                  <ProfilePhotoFrame
                    name={fullName || 'Profile preview'}
                    pictureUrl={pictureLink}
                    imgClassName="w-full max-h-64 object-contain mx-auto"
                    hideOnError={false}
                  />
                </div>
              )}
              {videoLink.trim() && (
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-stone-500 dark:text-zinc-400">
                    {lang === 'ar' ? 'معاينة الفيديو' : 'Video Preview'}
                  </div>
                  <VideoEmbed
                    url={videoLink}
                    mediaType={videoType}
                    title={fullName || 'Video preview'}
                  />
                </div>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="px-5 py-2.5 text-xs font-medium rounded-lg bg-[#1C1917] text-[#FBF9F5] dark:bg-[#E7D8B9] dark:text-[#14161B] hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            {busy ? t.loading : lang === 'ar' ? 'حفظ التغييرات' : 'Save Profile Changes'}
          </button>
        </form>

        {/* Password & Security Question Settings */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <form
            onSubmit={handleUpdatePassword}
            className="rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] p-6 space-y-4"
          >
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#8B5E2A] dark:text-[#D8B882]" />
              <h3 className="font-display text-base font-semibold">
                {lang === 'ar' ? 'تغيير كلمة المرور' : 'Change Password'}
              </h3>
            </div>
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'ar' ? 'كلمة المرور الجديدة' : 'New Password (min 6 chars)'}</span>
              <input
                type="password"
                minLength={6}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-stone-300 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors"
            >
              {lang === 'ar' ? 'تحديث كلمة المرور' : 'Update Password'}
            </button>
          </form>

          <form
            onSubmit={handleUpdateSecurityQa}
            className="rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] p-6 space-y-4"
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#8B5E2A] dark:text-[#D8B882]" />
              <h3 className="font-display text-base font-semibold">
                {lang === 'ar' ? 'السؤال والجواب الأمني' : 'Personal Security Question'}
              </h3>
            </div>
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'ar' ? 'السؤال الأمني' : 'Security Question'}</span>
              <input
                type="text"
                minLength={3}
                required
                value={newSecQuestion}
                onChange={(e) => setNewSecQuestion(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
              />
            </label>
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'ar' ? 'الجواب الأمني الجديد' : 'New Security Answer'}</span>
              <input
                type="password"
                required
                value={newSecAnswer}
                onChange={(e) => setNewSecAnswer(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-stone-300 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors"
            >
              {lang === 'ar' ? 'تحديث سؤال الأمان' : 'Save Security Question'}
            </button>
          </form>
        </div>

        {/* Account Deletion Policy */}
        <form
          onSubmit={handleDeleteAccount}
          className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-[#14161B] p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-rose-700 dark:text-rose-400">
            <Trash2 className="w-4 h-4" />
            <h3 className="font-display text-base font-semibold">
              {lang === 'ar' ? 'حذف الحساب نهائياً' : 'Delete Account Permanently'}
            </h3>
          </div>
          <p className="text-xs text-stone-600 dark:text-zinc-400 leading-relaxed">
            {lang === 'ar'
              ? 'سيتم تعليم حسابك كمحذوف، وإخفاؤه من البحث، وإخفاء بياناتك الشخصية، وإيقاف إعلاناتك، وحظر بريدك المسجل من التسجيل مستقبلاً مع حفظ سجل الطلبات والارتباطات.'
              : 'Deleting your account sets status to Deleted, hides your profile from search, anonymizes personal details, deactivates your active ads, preserves historical commitments and proposals, and permanently blocks your registered email from future registration.'}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
            <input
              type="text"
              value={confirmDeleteText}
              onChange={(e) => setConfirmDeleteText(e.target.value)}
              placeholder={lang === 'ar' ? 'اكتب DELETE للتأكيد' : 'Type DELETE to confirm'}
              className="px-3 py-2 text-sm rounded-lg border border-rose-300 dark:border-rose-800 bg-[#FBF9F5] dark:bg-[#0D0E11]"
            />
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-rose-700 text-white hover:bg-rose-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              {lang === 'ar' ? 'تأكيد حذف الحساب' : 'Delete Account'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  // Signed in with Google but no Firestore profile yet -> Complete Profile Registration!
  const effectiveMode = authUser && !currentUserProfile ? 'register' : authMode;

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-stone-200 dark:border-zinc-800 pb-5">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
            {effectiveMode === 'register'
              ? lang === 'ar'
                ? 'تسجيل ملف عضو جديد'
                : 'Register Member Profile'
              : effectiveMode === 'recover'
              ? lang === 'ar'
                ? 'استعادة الوصول عبر السؤال الأمني'
                : 'Security Question Recovery'
              : t.signIn}
          </h1>
          <p className="text-sm text-stone-600 dark:text-zinc-400">
            {authUser
              ? `${lang === 'ar' ? 'مسجل الدخول باسم' : 'Signed in as'} ${authUser.email} — ${
                  lang === 'ar' ? 'أكمل ملفك للحصول على رقم الحالة.' : 'complete your profile to receive your AF-ID.'
                }`
              : lang === 'ar'
              ? 'سجّل الدخول بحسابك أو أنشئ ملفاً جديداً للبحث وإرسال الطلبات ونشر البطاقات.'
              : 'Sign in or create a member profile to send private proposals, manage commitments, and sponsor cards.'}
          </p>
        </div>

        {!authUser && (
          <div className="inline-flex items-center p-1 rounded-lg bg-[#F4F0E8] dark:bg-[#1B1E25] border border-stone-200 dark:border-zinc-800 self-start">
            <button
              type="button"
              onClick={() => setAuthMode('signin')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                effectiveMode === 'signin'
                  ? 'bg-white dark:bg-[#14161B] text-[#1C1917] dark:text-[#F4F1EA] shadow-sm'
                  : 'text-stone-600 dark:text-zinc-400'
              }`}
            >
              {lang === 'ar' ? 'دخول' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('register')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                effectiveMode === 'register'
                  ? 'bg-white dark:bg-[#14161B] text-[#1C1917] dark:text-[#F4F1EA] shadow-sm'
                  : 'text-stone-600 dark:text-zinc-400'
              }`}
            >
              {lang === 'ar' ? 'تسجيل' : 'Register'}
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('recover')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                effectiveMode === 'recover'
                  ? 'bg-white dark:bg-[#14161B] text-[#1C1917] dark:text-[#F4F1EA] shadow-sm'
                  : 'text-stone-600 dark:text-zinc-400'
              }`}
            >
              {lang === 'ar' ? 'استعادة' : 'Recover'}
            </button>
          </div>
        )}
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

      {effectiveMode === 'signin' && !authUser && (
        <div className="max-w-md rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] p-6 sm:p-8 space-y-6">
          <button
            type="button"
            disabled={busy}
            onClick={handleGoogleSignIn}
            className="w-full px-4 py-2.5 text-xs font-medium rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11] hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors"
          >
            {lang === 'ar' ? 'المتابعة عبر Google' : 'Continue with Google'}
          </button>

          <div className="border-t border-stone-200 dark:border-zinc-800 pt-5">
            <form onSubmit={handleEmailSignIn} className="space-y-4">
              <label className="block space-y-1 text-xs font-medium">
                <span>{lang === 'ar' ? 'البريد الإلكتروني المسجل' : 'Registered Email'}</span>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
                />
              </label>
              <label className="block space-y-1 text-xs font-medium">
                <span>{lang === 'ar' ? 'كلمة المرور' : 'Password'}</span>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
                />
              </label>
              <button
                type="submit"
                disabled={busy}
                className="w-full px-4 py-2.5 text-xs font-medium rounded-lg bg-[#1C1917] text-[#FBF9F5] dark:bg-[#E7D8B9] dark:text-[#14161B] hover:opacity-90 disabled:opacity-50 transition-opacity"
              >
                {busy ? t.loading : lang === 'ar' ? 'تسجيل الدخول' : 'Sign In with Email'}
              </button>
            </form>
          </div>
        </div>
      )}

      {effectiveMode === 'recover' && !authUser && (
        <div className="max-w-md rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] p-6 sm:p-8 space-y-5">
          <form onSubmit={handleFetchRecoveryQuestion} className="space-y-3">
            <label className="block space-y-1 text-xs font-medium">
              <span>{lang === 'ar' ? 'البريد الإلكتروني المسجل' : 'Registered Email'}</span>
              <input
                type="email"
                required
                value={recEmail}
                onChange={(e) => setRecEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-stone-300 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800"
            >
              {lang === 'ar' ? 'عرض السؤال الأمني' : 'Load Security Question'}
            </button>
          </form>

          {recQuestion && (
            <form
              onSubmit={handleVerifyAnswer}
              className="pt-4 border-t border-stone-200 dark:border-zinc-800 space-y-3"
            >
              <div className="text-xs font-semibold text-[#8B5E2A] dark:text-[#D8B882]">
                {recQuestion}
              </div>
              <label className="block space-y-1 text-xs font-medium">
                <span>{lang === 'ar' ? 'إجابتك' : 'Your Answer'}</span>
                <input
                  type="password"
                  required
                  value={recAnswer}
                  onChange={(e) => setRecAnswer(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
                />
              </label>
              <button
                type="submit"
                disabled={busy}
                className="w-full px-4 py-2.5 text-xs font-medium rounded-lg bg-[#1C1917] text-[#FBF9F5] dark:bg-[#E7D8B9] dark:text-[#14161B]"
              >
                {lang === 'ar'
                  ? 'التحقق وإرسال رابط استعادة كلمة المرور'
                  : 'Verify & Send Password Reset Email'}
              </button>
            </form>
          )}
        </div>
      )}

      {effectiveMode === 'register' && (
        <div className="space-y-6">
          {!authUser && (
            <div className="rounded-xl border border-stone-200 dark:border-zinc-800 bg-[#F4F0E8]/60 dark:bg-[#14161B] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <p className="text-xs text-stone-700 dark:text-zinc-300">
                {lang === 'ar'
                  ? 'يمكنك ربط حساب Google فوراً أو التسجيل بالبريد وكلمة المرور أدناه.'
                  : 'You can link with Google immediately, or register with Email & Password below.'}
              </p>
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-stone-300 dark:border-zinc-700 bg-white dark:bg-[#0D0E11] whitespace-nowrap shrink-0"
              >
                {lang === 'ar' ? 'المتابعة عبر Google' : 'Continue with Google'}
              </button>
            </div>
          )}

          <form
            onSubmit={handleRegister}
            className="rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] p-6 sm:p-8 space-y-6"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block space-y-1 text-xs font-medium">
                <span>{lang === 'ar' ? 'الاسم الكامل (يُقفل بعد التسجيل)' : 'Full Name (Locked after signup)'}</span>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
                />
              </label>

              <label className="block space-y-1 text-xs font-medium">
                <span>{t.filterGender}</span>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as Gender)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </label>

              <label className="block space-y-1 text-xs font-medium">
                <span>{t.filterIntention}</span>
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

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <label className="block space-y-1 text-xs font-medium">
                <span>{lang === 'ar' ? 'العمر' : 'Age'}</span>
                <input
                  type="number"
                  min={18}
                  max={120}
                  required
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11] tabular-nums"
                />
              </label>
              <label className="block space-y-1 text-xs font-medium">
                <span>{t.filterNationality}</span>
                <input
                  type="text"
                  required
                  value={nationality}
                  onChange={(e) => setNationality(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
                />
              </label>
              <label className="block space-y-1 text-xs font-medium">
                <span>{t.filterBelief}</span>
                <input
                  type="text"
                  required
                  value={belief}
                  onChange={(e) => setBelief(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
                />
              </label>
              <label className="block space-y-1 text-xs font-medium">
                <span>{t.filterCountry}</span>
                <input
                  type="text"
                  required
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block space-y-1 text-xs font-medium">
                <span>{lang === 'ar' ? 'المدينة (تُقفل بعد التسجيل)' : 'City (Locked after signup)'}</span>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
                />
              </label>
              <label className="block space-y-1 text-xs font-medium">
                <span>{lang === 'ar' ? 'البريد المسجل (يُقفل)' : 'Registered Email (Locked)'}</span>
                <input
                  type="email"
                  required
                  value={authUser?.email || registeredEmail}
                  readOnly={Boolean(authUser?.email)}
                  onChange={(e) => setRegisteredEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
                />
              </label>
              {!authUser && (
                <label className="block space-y-1 text-xs font-medium">
                  <span>{lang === 'ar' ? 'كلمة المرور' : 'Password'}</span>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
                  />
                </label>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1 text-xs font-medium">
                <span>{lang === 'ar' ? 'سؤال الأمان الشخصي' : 'Personal Security Question'}</span>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={secQuestion}
                  onChange={(e) => setSecQuestion(e.target.value)}
                  placeholder="e.g. City of maternal grandfather?"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
                />
              </label>
              <label className="block space-y-1 text-xs font-medium">
                <span>{lang === 'ar' ? 'جواب الأمان' : 'Security Answer'}</span>
                <input
                  type="password"
                  required
                  value={secAnswer}
                  onChange={(e) => setSecAnswer(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1 text-xs font-medium">
                <span>{lang === 'ar' ? 'معلومات التواصل' : 'Contact Info'}</span>
                <input
                  type="text"
                  required
                  value={contactInfo}
                  onChange={(e) => setContactInfo(e.target.value)}
                  placeholder="e.g. Guardian phone / verified messaging handle"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
                />
              </label>
              <label className="block space-y-1 text-xs font-medium">
                <span>{lang === 'ar' ? 'آلية التواصل' : 'Contact Process'}</span>
                <input
                  type="text"
                  required
                  value={contactProcess}
                  onChange={(e) => setContactProcess(e.target.value)}
                  placeholder="e.g. Send proposal first, then guardian introduction"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1 text-xs font-medium">
                <span>{lang === 'ar' ? 'من أنا' : 'Who They Are'}</span>
                <textarea
                  rows={3}
                  required
                  value={whoTheyAre}
                  onChange={(e) => setWhoTheyAre(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
                />
              </label>
              <label className="block space-y-1 text-xs font-medium">
                <span>{lang === 'ar' ? 'الحياة السابقة' : 'Past Life'}</span>
                <textarea
                  rows={3}
                  value={pastLife}
                  onChange={(e) => setPastLife(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
                />
              </label>
              <label className="block space-y-1 text-xs font-medium">
                <span>{lang === 'ar' ? 'ما أبحث عنه' : 'Looking For'}</span>
                <textarea
                  rows={3}
                  required
                  value={lookingFor}
                  onChange={(e) => setLookingFor(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
                />
              </label>
              <label className="block space-y-1 text-xs font-medium">
                <span>{lang === 'ar' ? 'شروط الزواج' : 'Marriage Condition'}</span>
                <textarea
                  rows={3}
                  value={marriageCondition}
                  onChange={(e) => setMarriageCondition(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block space-y-1 text-xs font-medium">
                <span>{lang === 'ar' ? 'رابط الصورة (اختياري)' : 'Picture Link (Optional URL)'}</span>
                <input
                  type="text"
                  inputMode="url"
                  value={pictureLink}
                  onChange={(e) => setPictureLink(e.target.value)}
                  placeholder="https://i.imgur.com/... or Google Drive link"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
                />
              </label>
              <label className="block space-y-1 text-xs font-medium">
                <span>{lang === 'ar' ? 'رابط الفيديو (اختياري)' : 'Optional Video Link'}</span>
                <input
                  type="text"
                  inputMode="url"
                  value={videoLink}
                  onChange={(e) => setVideoLink(e.target.value)}
                  placeholder="YouTube, Shorts, Vimeo, Drive, or MP4/WebM/MOV"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
                />
              </label>
              <label className="block space-y-1 text-xs font-medium">
                <span>{lang === 'ar' ? 'نوع الفيديو' : 'Video Type'}</span>
                <select
                  value={videoType}
                  onChange={(e) => setVideoType(e.target.value as VideoType)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-[#FBF9F5] dark:bg-[#0D0E11]"
                >
                  <option value="auto">Auto Detect</option>
                  <option value="youtube">YouTube</option>
                  <option value="youtube_short">YouTube Short</option>
                  <option value="video">Direct Video</option>
                </select>
              </label>
            </div>

            {(pictureLink.trim() || videoLink.trim()) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-lg border border-stone-200 dark:border-zinc-800 bg-[#FBF9F5] dark:bg-[#0D0E11]">
                {pictureLink.trim() && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-medium text-stone-500 dark:text-zinc-400">
                      {lang === 'ar' ? 'معاينة الصورة' : 'Photo Preview'}
                    </div>
                    <ProfilePhotoFrame
                      name={fullName || 'Profile preview'}
                      pictureUrl={pictureLink}
                      imgClassName="w-full max-h-64 object-contain mx-auto"
                      hideOnError={false}
                    />
                  </div>
                )}
                {videoLink.trim() && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-medium text-stone-500 dark:text-zinc-400">
                      {lang === 'ar' ? 'معاينة الفيديو' : 'Video Preview'}
                    </div>
                    <VideoEmbed
                      url={videoLink}
                      mediaType={videoType}
                      title={fullName || 'Video preview'}
                    />
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="px-6 py-3 text-xs font-medium rounded-lg bg-[#1C1917] text-[#FBF9F5] dark:bg-[#E7D8B9] dark:text-[#14161B] hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {busy
                ? t.loading
                : lang === 'ar'
                ? 'إتمام التسجيل والحصول على رقم AF'
                : 'Complete Registration & Assign Marital ID'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
