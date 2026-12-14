import { useCallback, useEffect, useState } from 'react';
import type { CommitmentRecord, Language, MemberProfile, ProposalRecord } from '../types';
import {
  endCommitment,
  fetchMyCommitments,
  fetchMyProposals,
  respondToProposal,
  timestampToMs,
} from '../firebase.js';
import { UI_TEXT } from '../content/i18n';

interface ProposalsCommitmentsViewProps {
  lang: Language;
  currentUid: string | null;
  currentUserProfile: MemberProfile | null;
  onRequireSignIn: () => void;
  onStateChanged: () => void;
}

export function ProposalsCommitmentsView({
  lang,
  currentUid,
  currentUserProfile,
  onRequireSignIn,
  onStateChanged,
}: ProposalsCommitmentsViewProps) {
  const [subTab, setSubTab] = useState<'proposals' | 'commitments'>('proposals');
  const [proposals, setProposals] = useState<ProposalRecord[]>([]);
  const [propCursor, setPropCursor] = useState<any>(null);
  const [propHasMore, setPropHasMore] = useState(false);

  const [commitments, setCommitments] = useState<CommitmentRecord[]>([]);
  const [cmtCursor, setCmtCursor] = useState<any>(null);
  const [cmtHasMore, setCmtHasMore] = useState(false);

  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const t = UI_TEXT[lang];

  const loadData = useCallback(async () => {
    if (!currentUid) return;
    setLoading(true);
    try {
      const [pRes, cRes] = await Promise.all([
        fetchMyProposals(currentUid, 16, null),
        fetchMyCommitments(currentUid, 16, null),
      ]);
      setProposals(pRes.items);
      setPropCursor(pRes.nextCursor);
      setPropHasMore(pRes.hasMore);

      setCommitments(cRes.items);
      setCmtCursor(cRes.nextCursor);
      setCmtHasMore(cRes.hasMore);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to load records.',
      });
    } finally {
      setLoading(false);
    }
  }, [currentUid]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleProposalAction = async (
    proposalId: string,
    action: 'Accepted' | 'Rejected' | 'Cancelled'
  ) => {
    setBusyId(proposalId);
    setFeedback(null);
    try {
      await respondToProposal(proposalId, action);
      setFeedback({
        type: 'ok',
        text:
          action === 'Accepted'
            ? lang === 'ar'
              ? 'تم قبول الطلب وإنشاء سجل الارتباط بنجاح.'
              : 'Proposal accepted and commitment recorded.'
            : lang === 'ar'
            ? 'تم تحديث حالة الطلب.'
            : `Proposal marked ${action}.`,
      });
      await loadData();
      onStateChanged();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Action failed.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleEndCommitment = async (commitmentId: string) => {
    setBusyId(commitmentId);
    setFeedback(null);
    try {
      await endCommitment(commitmentId);
      setFeedback({
        type: 'ok',
        text:
          lang === 'ar'
            ? 'تم إنهاء الارتباط وتحديث عدادات الطرفين وإعادة الظهور عند السعة المتاحة.'
            : 'Commitment ended. Both partners’ ended counters updated and search visibility restored if below capacity.',
      });
      await loadData();
      onStateChanged();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to end commitment.',
      });
    } finally {
      setBusyId(null);
    }
  };

  if (!currentUid) {
    return (
      <div className="max-w-xl rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] p-8 space-y-4">
        <h1 className="font-display text-2xl font-semibold">
          {t.navProposals}
        </h1>
        <p className="text-sm text-stone-600 dark:text-zinc-400 leading-relaxed">
          {lang === 'ar'
            ? 'سجّل الدخول لعرض طلباتك الخاصة وسجلات الارتباط النشطة والتاريخية.'
            : 'Proposals and commitments are strictly private to involved parties. Sign in to view or respond to your records.'}
        </p>
        <button
          type="button"
          onClick={onRequireSignIn}
          className="px-5 py-2.5 text-xs font-medium rounded-lg bg-[#1C1917] text-[#FBF9F5] dark:bg-[#E7D8B9] dark:text-[#14161B] hover:opacity-90 transition-opacity"
        >
          {t.signIn}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-stone-200 dark:border-zinc-800 pb-5">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
            {t.navProposals}
          </h1>
          {currentUserProfile && (
            <p className="text-xs text-stone-500 dark:text-zinc-400 tabular-nums">
              {currentUserProfile.Marital_Status_ID}
              <span className="mx-1.5" aria-hidden="true">·</span>
              {lang === 'ar' ? 'النشطة' : 'Active'}: {currentUserProfile.Active_Commitments}/
              {currentUserProfile.Max_Commitments}
              <span className="mx-1.5" aria-hidden="true">·</span>
              {lang === 'ar' ? 'المنتهية' : 'Ended'}: {currentUserProfile.Ended_Commitments}
              <span className="mx-1.5" aria-hidden="true">·</span>
              {currentUserProfile.Search_Visible
                ? lang === 'ar'
                  ? 'ظاهر في البحث'
                  : 'Visible in Search'
                : lang === 'ar'
                ? 'مخفي من البحث'
                : 'Hidden from Search'}
            </p>
          )}
        </div>

        <div className="inline-flex items-center p-1 rounded-lg bg-[#F4F0E8] dark:bg-[#1B1E25] border border-stone-200 dark:border-zinc-800 self-start">
          <button
            type="button"
            onClick={() => setSubTab('proposals')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'proposals'
                ? 'bg-white dark:bg-[#14161B] text-[#1C1917] dark:text-[#F4F1EA] shadow-sm'
                : 'text-stone-600 dark:text-zinc-400'
            }`}
          >
            {lang === 'ar' ? `الطلبات (${proposals.length})` : `Proposals (${proposals.length})`}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('commitments')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'commitments'
                ? 'bg-white dark:bg-[#14161B] text-[#1C1917] dark:text-[#F4F1EA] shadow-sm'
                : 'text-stone-600 dark:text-zinc-400'
            }`}
          >
            {lang === 'ar'
              ? `الارتباطات (${commitments.length})`
              : `Commitments (${commitments.length})`}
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

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-32 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] animate-pulse"
            />
          ))}
        </div>
      ) : subTab === 'proposals' ? (
        <div className="space-y-4">
          {proposals.length === 0 ? (
            <div className="p-10 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] text-center text-sm text-stone-500 dark:text-zinc-400">
              {lang === 'ar'
                ? 'لا توجد طلبات واردة أو صادرة بعد.'
                : 'No sent or received proposals yet.'}
            </div>
          ) : (
            proposals.map((p) => {
              const isReceiver = p.receiverUid === currentUid;
              const dateStr = p.createdAt
                ? new Date(timestampToMs(p.createdAt)).toLocaleDateString()
                : '';

              return (
                <article
                  key={p.proposalId}
                  className="p-6 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <h3 className="text-base font-semibold">
                        {isReceiver
                          ? `${lang === 'ar' ? 'من' : 'From'}: ${p.senderName} (${p.senderMaritalId})`
                          : `${lang === 'ar' ? 'إلى' : 'To'}: ${p.receiverName} (${p.receiverMaritalId})`}
                      </h3>
                      <div className="text-xs text-stone-500 dark:text-zinc-400 tabular-nums">
                        <span>{p.intention}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{p.status}</span>
                        {dateStr && (
                          <>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span>{dateStr}</span>
                          </>
                        )}
                      </div>
                    </div>

                    {p.status === 'Pending' && (
                      <div className="flex items-center gap-2">
                        {isReceiver ? (
                          <>
                            <button
                              type="button"
                              disabled={busyId === p.proposalId}
                              onClick={() => handleProposalAction(p.proposalId, 'Accepted')}
                              className="px-4 py-2 text-xs font-medium rounded-lg bg-[#1C1917] text-[#FBF9F5] dark:bg-[#E7D8B9] dark:text-[#14161B] hover:opacity-90 disabled:opacity-50 transition-opacity whitespace-nowrap shrink-0"
                            >
                              {lang === 'ar' ? 'قبول وتوثيق الارتباط' : 'Accept Proposal'}
                            </button>
                            <button
                              type="button"
                              disabled={busyId === p.proposalId}
                              onClick={() => handleProposalAction(p.proposalId, 'Rejected')}
                              className="px-4 py-2 text-xs font-medium rounded-lg border border-stone-200 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                            >
                              {lang === 'ar' ? 'رفض' : 'Reject'}
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === p.proposalId}
                            onClick={() => handleProposalAction(p.proposalId, 'Cancelled')}
                            className="px-4 py-2 text-xs font-medium rounded-lg border border-stone-200 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                          >
                            {lang === 'ar' ? 'إلغاء الطلب' : 'Cancel Proposal'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <p className="text-sm text-stone-700 dark:text-zinc-300 leading-relaxed whitespace-pre-line bg-[#FBF9F5] dark:bg-[#0D0E11] p-4 rounded-lg border border-stone-200 dark:border-zinc-800">
                    {p.message}
                  </p>
                </article>
              );
            })
          )}

          {propHasMore && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={async () => {
                  const res = await fetchMyProposals(currentUid, 16, propCursor);
                  setProposals((prev) => [...prev, ...res.items]);
                  setPropCursor(res.nextCursor);
                  setPropHasMore(res.hasMore);
                }}
                className="px-5 py-2 text-xs font-medium rounded-lg border border-stone-300 dark:border-zinc-700"
              >
                {t.loadMore}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {commitments.length === 0 ? (
            <div className="p-10 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] text-center text-sm text-stone-500 dark:text-zinc-400">
              {lang === 'ar'
                ? 'لا توجد ارتباطات مسجلة حالياً.'
                : 'No active or historical commitments recorded yet.'}
            </div>
          ) : (
            commitments.map((c) => {
              const partnerName =
                c.partnerAUid === currentUid ? c.partnerBName : c.partnerAName;
              const partnerId =
                c.partnerAUid === currentUid ? c.partnerBMaritalId : c.partnerAMaritalId;
              const startedStr = c.startedAt
                ? new Date(timestampToMs(c.startedAt)).toLocaleDateString()
                : '';
              const endedStr = c.endedAt
                ? new Date(timestampToMs(c.endedAt)).toLocaleDateString()
                : '';

              return (
                <article
                  key={c.commitmentId}
                  className="p-6 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <h3 className="text-base font-semibold">
                      {partnerName} ({partnerId})
                    </h3>
                    <div className="text-xs text-stone-500 dark:text-zinc-400 tabular-nums">
                      <span>{c.intention}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span
                        className={
                          c.status === 'Active'
                            ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                            : 'text-stone-500 dark:text-zinc-400'
                        }
                      >
                        {c.status}
                      </span>
                      {startedStr && (
                        <>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span>
                            {lang === 'ar' ? `بدأ ${startedStr}` : `Started ${startedStr}`}
                          </span>
                        </>
                      )}
                      {endedStr && (
                        <>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span>
                            {lang === 'ar' ? `انتهى ${endedStr}` : `Ended ${endedStr}`}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {c.status === 'Active' && (
                    <button
                      type="button"
                      disabled={busyId === c.commitmentId}
                      onClick={() => handleEndCommitment(c.commitmentId)}
                      className="px-4 py-2 text-xs font-medium rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 disabled:opacity-50 transition-colors self-start sm:self-center whitespace-nowrap shrink-0"
                    >
                      {busyId === c.commitmentId
                        ? t.loading
                        : lang === 'ar'
                        ? 'لم يعد مرتبطاً'
                        : 'Not Committed Anymore'}
                    </button>
                  )}
                </article>
              );
            })
          )}

          {cmtHasMore && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={async () => {
                  const res = await fetchMyCommitments(currentUid, 16, cmtCursor);
                  setCommitments((prev) => [...prev, ...res.items]);
                  setCmtCursor(res.nextCursor);
                  setCmtHasMore(res.hasMore);
                }}
                className="px-5 py-2 text-xs font-medium rounded-lg border border-stone-300 dark:border-zinc-700"
              >
                {t.loadMore}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
