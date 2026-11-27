import {
  ArrowRight,
  CheckCircle2,
  Compass,
  ExternalLink,
  FlaskConical,
  Globe2,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { ONBOARDING_EXTRAS } from '../lib/guideI18n';
import { SITE_COPY, type SiteLang } from '../lib/i18n';
import { LEGACY_GOOGLE_SITES_URL } from '../lib/releaseData';
import type { SectionId } from './HeaderNav';

interface HeroIntroSectionProps {
  lang: SiteLang;
  onNavigate: (section: SectionId) => void;
}

export function HeroIntroSection({ lang, onNavigate }: HeroIntroSectionProps) {
  const t = SITE_COPY[lang].hero;
  const extras = ONBOARDING_EXTRAS[lang];

  return (
    <section id="intro" className="space-y-8">
      <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/40 p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
          <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-emerald-300 ring-1 ring-emerald-500/30">
            {t.badgePreview}
          </span>
          <span className="rounded-full bg-slate-800 px-3 py-1 text-slate-300">
            {t.badgeBenchmark}
          </span>
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-4xl">
          {t.titleLine1}
          <br className="hidden sm:inline" /> {t.titleLine2}
        </h1>

        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
          {t.description}
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate('guide')}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-500"
          >
            <Compass className="h-4 w-4" />
            {extras.ctaGuide}
          </button>
          <a
            href={`/app/?lang=${lang}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-sky-500/40 bg-sky-500/15 px-4 py-2.5 text-sm font-semibold text-sky-200 transition hover:bg-sky-500/25"
          >
            {t.ctaWebApp}
            <ExternalLink className="h-4 w-4" />
          </a>
          <button
            type="button"
            onClick={() => onNavigate('downloads')}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-slate-700"
          >
            {t.ctaDownloads}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Why We Built This & How You Can Help */}
      <div className="space-y-3">
        <h2 className="text-lg font-bold text-white sm:text-xl">{extras.whySectionTitle}</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {extras.whyCards.map((card) => (
            <div
              key={card.badge}
              className="rounded-xl border border-slate-800 bg-slate-900/80 p-5"
            >
              <span className="inline-block rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                {card.badge}
              </span>
              <h3 className="mt-2.5 text-base font-bold text-white">{card.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
                {card.body}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Global Native Speaker Participation Banner */}
      <div className="rounded-2xl border border-sky-500/35 bg-sky-950/25 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 text-sm font-bold text-sky-300 sm:text-base">
              <Users className="h-5 w-5 shrink-0" />
              {t.testerCalloutTitle}
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">{t.testerCalloutBody}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('feedback')}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-500"
          >
            {t.testerCalloutBtn}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {t.capabilities.map((item) => (
          <div
            key={item.title}
            className="rounded-xl border border-slate-800 bg-slate-900/70 p-5"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
              <div>
                <h2 className="text-base font-semibold text-white">{item.title}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{item.desc}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-sky-300">
            <Globe2 className="h-4 w-4" />
            {t.companyTitle}
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">{t.companyBody}</p>
          <p className="mt-2 text-xs text-slate-400">
            {t.legacySiteLabel}:{' '}
            <a
              href={LEGACY_GOOGLE_SITES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sky-400 underline hover:text-sky-300"
            >
              {LEGACY_GOOGLE_SITES_URL}
            </a>
          </p>
        </div>

        <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
            <ShieldAlert className="h-4 w-4" />
            {t.disclosureTitle}
          </div>
          <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-amber-100/90 sm:text-sm">
            <li className="flex gap-2">
              <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <span>{t.disclosureItems[0]}</span>
            </li>
            <li>• {t.disclosureItems[1]}</li>
          </ul>
        </div>
      </div>
    </section>
  );
}
