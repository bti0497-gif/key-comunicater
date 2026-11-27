import {
  ArrowRight,
  Compass,
  ExternalLink,
  Keyboard,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { GUIDE_COPY } from '../lib/guideI18n';
import type { SiteLang } from '../lib/i18n';
import type { SectionId } from './HeaderNav';

interface UsageGuideSectionProps {
  lang: SiteLang;
  onNavigate: (section: SectionId) => void;
}

export function UsageGuideSection({ lang, onNavigate }: UsageGuideSectionProps) {
  const g = GUIDE_COPY[lang];
  const appUrl = `/app/?lang=${lang}`;

  return (
    <section id="guide" className="space-y-8">
      {/* Header Banner */}
      <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950/35 p-6 sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-300 ring-1 ring-sky-500/30">
          <Compass className="h-3.5 w-3.5" />
          Step-by-Step Guide
        </div>
        <h2 className="mt-3 text-2xl font-bold text-white sm:text-3xl">{g.pageHeading}</h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
          {g.pageLead}
        </p>
      </div>

      {/* Start Easy: Zero-install Web App vs Real Phone APK */}
      <div className="space-y-3">
        <h3 className="text-lg font-bold text-white">{g.startEasyTitle}</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col justify-between rounded-2xl border border-sky-500/35 bg-sky-950/20 p-5">
            <div>
              <span className="inline-block rounded-full bg-sky-500/20 px-2.5 py-0.5 text-xs font-semibold text-sky-300">
                {g.option1Badge}
              </span>
              <h4 className="mt-2.5 text-base font-bold text-white">{g.option1Title}</h4>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">{g.option1Body}</p>
            </div>
            <div className="mt-4">
              <a
                href={appUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-500"
              >
                {g.option1Btn}
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-emerald-500/35 bg-emerald-950/20 p-5">
            <div>
              <span className="inline-block rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                {g.option2Badge}
              </span>
              <h4 className="mt-2.5 text-base font-bold text-white">{g.option2Title}</h4>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">{g.option2Body}</p>
            </div>
            <div className="mt-4">
              <button
                type="button"
                onClick={() => onNavigate('downloads')}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"
              >
                <Smartphone className="h-4 w-4" />
                {g.option2Btn}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Play Protect / Samsung Auto Blocker / Windows SmartScreen Unblocking */}
      <div className="rounded-2xl border border-amber-500/30 bg-slate-900/80 p-6">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-amber-400" />
          <div>
            <h3 className="text-lg font-bold text-white">{g.whyBlockedTitle}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{g.whyBlockedLead}</p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {g.scenarios.map((sc) => (
            <div
              key={sc.title}
              className="rounded-xl border border-slate-800 bg-slate-950/80 p-4"
            >
              <span className="inline-block rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                {sc.badge}
              </span>
              <h4 className="mt-2 text-sm font-bold text-white">{sc.title}</h4>
              <ol className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-300 sm:text-sm">
                {sc.steps.map((step, i) => (
                  <li key={step} className="flex gap-2">
                    <span className="font-semibold text-emerald-400">{i + 1}.</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </div>

      {/* 15-Second Cheonjiin Vowel Primer */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <div className="flex items-center gap-2 text-lg font-bold text-white">
          <Sparkles className="h-5 w-5 text-emerald-400" />
          {g.primerTitle}
        </div>
        <p className="mt-1.5 text-sm text-slate-300">{g.primerLead}</p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2 pr-4">Cheonjiin Keys</th>
                <th className="py-2 pr-4">Output</th>
                <th className="py-2">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {g.vowelTable.map((row) => (
                <tr key={row.keys}>
                  <td className="py-2.5 pr-4 font-mono font-semibold text-sky-300">{row.keys}</td>
                  <td className="py-2.5 pr-4 font-bold text-emerald-300">{row.result}</td>
                  <td className="py-2.5 text-slate-300">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 1-Minute First Word Walkthrough per Language */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <div className="flex items-center gap-2 text-lg font-bold text-white">
          <Keyboard className="h-5 w-5 text-sky-400" />
          {g.firstWordTitle}
        </div>
        <p className="mt-1.5 text-sm text-slate-300">{g.firstWordLead}</p>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {g.walkthroughs.map((w) => (
            <div
              key={w.langTag}
              className="rounded-xl border border-slate-800 bg-slate-950/80 p-4"
            >
              <span className="text-xs font-semibold text-sky-300">{w.langTag}</span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-xl font-bold text-white">{w.targetWord}</span>
                <span className="text-xs text-slate-400">{w.meaning}</span>
              </div>
              <div className="mt-3 whitespace-pre-line rounded-lg border border-slate-800 bg-slate-900 p-2.5 font-mono text-xs text-emerald-300">
                {w.keySequence}
              </div>
              {w.note && <p className="mt-2 text-xs text-slate-300">{w.note}</p>}
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href={appUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-500"
          >
            {g.tryInWebBtn}
            <ExternalLink className="h-4 w-4" />
          </a>
          <button
            type="button"
            onClick={() => onNavigate('feedback')}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-sm font-semibold text-emerald-200 hover:bg-emerald-500/25"
          >
            <ShieldCheck className="h-4 w-4" />
            {g.goFeedbackBtn}
          </button>
        </div>
      </div>
    </section>
  );
}
