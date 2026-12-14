import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { Language } from '../types';
import {
  PLATFORM_INSTRUCTIONS,
  EXPLAINER_EN,
  EXPLAINER_AR,
} from '../content/explainer';

interface GuideExplainerViewProps {
  lang: Language;
}

export function GuideExplainerView({ lang }: GuideExplainerViewProps) {
  const [explainerTab, setExplainerTab] = useState<'en' | 'ar'>(lang);
  const [copied, setCopied] = useState(false);

  const instructions = PLATFORM_INSTRUCTIONS[lang];

  const handleCopyProposal = async () => {
    try {
      await navigator.clipboard.writeText(EXPLAINER_EN.exampleProposalText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div className="space-y-12 max-w-4xl">
      {/* Platform Instructions */}
      <section className="space-y-6">
        <div className="space-y-2 border-b border-stone-200 dark:border-zinc-800 pb-5">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
            {lang === 'ar' ? 'تعليمات المنصة وضوابط العمل' : 'Platform Instructions & Covenant Rules'}
          </h2>
          <p className="text-sm text-stone-600 dark:text-zinc-400 max-w-2xl leading-relaxed">
            {lang === 'ar'
              ? 'إرشادات تشغيلية واضحة تحفظ الهوية والخصوصية والعدالة في الارتباطات والبطاقات الممولة.'
              : 'Operational guidelines designed to preserve identity integrity, privacy, and fair commitment limits across the directory.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {instructions.map((item) => (
            <article
              key={item.number}
              className="p-6 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] space-y-2.5"
            >
              <div className="text-xs font-medium tracking-widest text-[#8B5E2A] dark:text-[#D8B882] tabular-nums">
                {item.number}
              </div>
              <h3 className="text-base font-semibold">{item.title}</h3>
              <p className="text-sm text-stone-600 dark:text-zinc-400 leading-relaxed">
                {item.body}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Bilingual Explainer Header & Language Switch */}
      <section className="space-y-8 pt-4 border-t border-stone-200 dark:border-zinc-800">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
              {explainerTab === 'ar' ? EXPLAINER_AR.title : EXPLAINER_EN.title}
            </h2>
            <p className="text-sm text-[#8B5E2A] dark:text-[#D8B882] font-medium">
              {explainerTab === 'ar' ? EXPLAINER_AR.bismillah : EXPLAINER_EN.bismillah}
            </p>
          </div>

          <div className="inline-flex items-center p-1 rounded-lg bg-[#F4F0E8] dark:bg-[#1B1E25] border border-stone-200 dark:border-zinc-800 self-start">
            <button
              type="button"
              onClick={() => setExplainerTab('en')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                explainerTab === 'en'
                  ? 'bg-white dark:bg-[#14161B] text-[#1C1917] dark:text-[#F4F1EA] shadow-sm'
                  : 'text-stone-600 dark:text-zinc-400 hover:text-[#1C1917] dark:hover:text-white'
              }`}
            >
              English Text
            </button>
            <button
              type="button"
              onClick={() => setExplainerTab('ar')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                explainerTab === 'ar'
                  ? 'bg-white dark:bg-[#14161B] text-[#1C1917] dark:text-[#F4F1EA] shadow-sm'
                  : 'text-stone-600 dark:text-zinc-400 hover:text-[#1C1917] dark:hover:text-white'
              }`}
            >
              النسخة العربية
            </button>
          </div>
        </div>

        {explainerTab === 'en' ? (
          <div dir="ltr" className="space-y-10 text-left">
            {/* Important Note */}
            <div className="p-6 rounded-xl border border-stone-200 dark:border-zinc-800 bg-[#F4F0E8]/60 dark:bg-[#14161B] space-y-3">
              <h3 className="text-base font-semibold">{EXPLAINER_EN.importantNoteTitle}</h3>
              <p className="text-sm text-stone-700 dark:text-zinc-300 leading-relaxed">
                {EXPLAINER_EN.importantNoteBody}
              </p>
              <ul className="list-disc pl-5 text-sm text-stone-700 dark:text-zinc-300 space-y-1">
                {EXPLAINER_EN.importantNotePoints.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
              <p className="text-xs text-stone-500 dark:text-zinc-400">
                {EXPLAINER_EN.importantNoteFooter}
              </p>
            </div>

            {/* Steps 1-9 */}
            <div className="space-y-5">
              <h3 className="font-display text-xl font-semibold">{EXPLAINER_EN.stepsTitle}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {EXPLAINER_EN.steps.map((s) => (
                  <div
                    key={s.step}
                    className="p-5 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] space-y-2"
                  >
                    <div className="text-xs font-medium text-[#8B5E2A] dark:text-[#D8B882] tabular-nums">
                      Step {s.step}
                    </div>
                    <div className="font-semibold text-sm">{s.title}</div>
                    <p className="text-sm text-stone-600 dark:text-zinc-400 leading-relaxed">
                      {s.body}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Rejects Slavery & Main Verse */}
            <div className="space-y-6">
              <div className="space-y-2">
                <h3 className="font-display text-xl font-semibold">
                  {EXPLAINER_EN.rejectsSlaveryTitle}
                </h3>
                <p className="text-sm text-stone-600 dark:text-zinc-400 leading-relaxed max-w-2xl">
                  {EXPLAINER_EN.rejectsSlaveryIntro}
                </p>
              </div>

              <div className="space-y-5">
                {EXPLAINER_EN.evidences.map((ev) => (
                  <div
                    key={ev.heading}
                    className="p-6 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] space-y-4"
                  >
                    <h4 className="font-semibold text-base">{ev.heading}</h4>
                    <div className="space-y-3">
                      {ev.verses.map((v) => (
                        <div
                          key={v.reference}
                          className="p-4 rounded-lg bg-[#FBF9F5] dark:bg-[#0D0E11] border border-stone-200 dark:border-zinc-800 space-y-1.5"
                        >
                          <div className="text-xs font-medium tracking-wide text-[#8B5E2A] dark:text-[#D8B882]">
                            Qur’anic Verse · {v.reference}
                          </div>
                          <p className="text-sm italic text-stone-800 dark:text-zinc-200 leading-relaxed">
                            {v.text}
                          </p>
                        </div>
                      ))}
                    </div>
                    <div className="space-y-1 pt-1">
                      <div className="text-xs font-medium text-stone-500 dark:text-zinc-400">
                        Author’s Interpretation
                      </div>
                      <p className="text-sm text-stone-700 dark:text-zinc-300 leading-relaxed">
                        {ev.interpretation}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Attributes 1-6 */}
            <div className="space-y-5">
              <h3 className="font-display text-xl font-semibold">{EXPLAINER_EN.attributesTitle}</h3>
              <div className="space-y-5">
                {EXPLAINER_EN.attributes.map((attr) => (
                  <div
                    key={attr.heading}
                    className="p-6 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] space-y-4"
                  >
                    <h4 className="font-semibold text-base">{attr.heading}</h4>
                    <div className="space-y-3">
                      {attr.verses.map((v) => (
                        <div
                          key={v.reference + v.text.slice(0, 12)}
                          className="p-4 rounded-lg bg-[#FBF9F5] dark:bg-[#0D0E11] border border-stone-200 dark:border-zinc-800 space-y-1.5"
                        >
                          <div className="text-xs font-medium tracking-wide text-[#8B5E2A] dark:text-[#D8B882]">
                            Qur’anic Verse · {v.reference}
                          </div>
                          <p className="text-sm italic text-stone-800 dark:text-zinc-200 leading-relaxed">
                            {v.text}
                          </p>
                        </div>
                      ))}
                    </div>
                    <div className="space-y-1 pt-1">
                      <div className="text-xs font-medium text-stone-500 dark:text-zinc-400">
                        Author’s Interpretation
                      </div>
                      <p className="text-sm text-stone-700 dark:text-zinc-300 leading-relaxed">
                        {attr.interpretation}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Linguistic Argument */}
            <div className="p-6 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] space-y-2.5">
              <h3 className="font-display text-lg font-semibold">{EXPLAINER_EN.linguisticTitle}</h3>
              <p className="text-sm text-stone-700 dark:text-zinc-300 leading-relaxed">
                {EXPLAINER_EN.linguisticBody}
              </p>
            </div>

            {/* Example Proposal */}
            <div className="p-6 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] space-y-4">
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-display text-lg font-semibold">
                  {EXPLAINER_EN.exampleProposalTitle}
                </h3>
                <button
                  type="button"
                  onClick={handleCopyProposal}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-200 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy Template'}</span>
                </button>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-sm text-stone-700 dark:text-zinc-300 leading-relaxed bg-[#FBF9F5] dark:bg-[#0D0E11] p-5 rounded-lg border border-stone-200 dark:border-zinc-800">
                {EXPLAINER_EN.exampleProposalText}
              </pre>
            </div>

            {/* Brief Conclusion */}
            <div className="p-6 rounded-xl border border-[#8B5E2A]/30 dark:border-[#D8B882]/30 bg-[#F4F0E8]/70 dark:bg-[#1B1E25] space-y-2">
              <h3 className="font-display text-lg font-semibold">{EXPLAINER_EN.conclusionTitle}</h3>
              <p className="text-sm font-medium text-stone-800 dark:text-zinc-200 leading-relaxed">
                {EXPLAINER_EN.conclusionBody}
              </p>
            </div>
          </div>
        ) : (
          <div dir="rtl" className="space-y-10 text-right">
            <div className="p-6 rounded-xl border border-stone-200 dark:border-zinc-800 bg-[#F4F0E8]/60 dark:bg-[#14161B] space-y-2.5">
              <h3 className="text-base font-semibold">{EXPLAINER_AR.importantNoteTitle}</h3>
              <p className="text-sm text-stone-700 dark:text-zinc-300 leading-relaxed">
                {EXPLAINER_AR.importantNoteBody}
              </p>
            </div>

            <div className="space-y-5">
              <h3 className="text-xl font-bold">{EXPLAINER_AR.stepsTitle}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {EXPLAINER_AR.steps.map((s) => (
                  <div
                    key={s.step}
                    className="p-5 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] space-y-2"
                  >
                    <div className="text-xs font-semibold text-[#8B5E2A] dark:text-[#D8B882]">
                      {s.title}
                    </div>
                    <p className="text-sm text-stone-700 dark:text-zinc-300 leading-relaxed">
                      {s.body}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-6">
              <div className="space-y-2">
                <h3 className="text-xl font-bold">{EXPLAINER_AR.rejectsSlaveryTitle}</h3>
                <p className="text-sm text-stone-600 dark:text-zinc-400 leading-relaxed max-w-2xl">
                  {EXPLAINER_AR.rejectsSlaveryIntro}
                </p>
              </div>
              <div className="space-y-5">
                {EXPLAINER_AR.evidences.map((ev) => (
                  <div
                    key={ev.heading}
                    className="p-6 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] space-y-4"
                  >
                    <h4 className="font-bold text-base">{ev.heading}</h4>
                    <div className="space-y-3">
                      {ev.verses.map((v) => (
                        <div
                          key={v.reference}
                          className="p-4 rounded-lg bg-[#FBF9F5] dark:bg-[#0D0E11] border border-stone-200 dark:border-zinc-800 space-y-1.5"
                        >
                          <div className="text-xs font-semibold text-[#8B5E2A] dark:text-[#D8B882]">
                            النص القرآني · {v.reference}
                          </div>
                          <p className="text-sm font-medium text-stone-800 dark:text-zinc-200 leading-relaxed">
                            {v.text}
                          </p>
                        </div>
                      ))}
                    </div>
                    <div className="space-y-1 pt-1">
                      <div className="text-xs font-semibold text-stone-500 dark:text-zinc-400">
                        التفسير المطروح
                      </div>
                      <p className="text-sm text-stone-700 dark:text-zinc-300 leading-relaxed">
                        {ev.interpretation}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-5">
              <h3 className="text-xl font-bold">{EXPLAINER_AR.attributesTitle}</h3>
              <div className="space-y-5">
                {EXPLAINER_AR.attributes.map((attr) => (
                  <div
                    key={attr.heading}
                    className="p-6 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#14161B] space-y-4"
                  >
                    <h4 className="font-bold text-base">{attr.heading}</h4>
                    <div className="space-y-3">
                      {attr.verses.map((v) => (
                        <div
                          key={v.reference + v.text.slice(0, 12)}
                          className="p-4 rounded-lg bg-[#FBF9F5] dark:bg-[#0D0E11] border border-stone-200 dark:border-zinc-800 space-y-1.5"
                        >
                          <div className="text-xs font-semibold text-[#8B5E2A] dark:text-[#D8B882]">
                            النص القرآني · {v.reference}
                          </div>
                          <p className="text-sm font-medium text-stone-800 dark:text-zinc-200 leading-relaxed">
                            {v.text}
                          </p>
                        </div>
                      ))}
                    </div>
                    <div className="space-y-1 pt-1">
                      <div className="text-xs font-semibold text-stone-500 dark:text-zinc-400">
                        التفسير المطروح
                      </div>
                      <p className="text-sm text-stone-700 dark:text-zinc-300 leading-relaxed">
                        {attr.interpretation}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-6 rounded-xl border border-[#8B5E2A]/30 dark:border-[#D8B882]/30 bg-[#F4F0E8]/70 dark:bg-[#1B1E25] space-y-2">
              <h3 className="text-lg font-bold">{EXPLAINER_AR.conclusionTitle}</h3>
              <p className="text-sm font-medium text-stone-800 dark:text-zinc-200 leading-relaxed">
                {EXPLAINER_AR.conclusionBody}
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
