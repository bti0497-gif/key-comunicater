import {
  Check,
  Compass,
  Copy,
  Download,
  ExternalLink,
  Laptop,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { useState } from 'react';
import type { FeedbackTargetApp } from '../lib/firebase';
import migration from '../lib/androidMigration.json';
import { ONBOARDING_EXTRAS } from '../lib/guideI18n';
import { SITE_COPY, type SiteLang } from '../lib/i18n';
import {
  ANDROID_APK_ARTIFACT,
  GITHUB_RELEASE_TAG_URL,
  RELEASE_ARTIFACTS,
} from '../lib/releaseData';
import type { SectionId } from './HeaderNav';

interface DownloadsSectionProps {
  lang: SiteLang;
  onNavigateFeedback: (targetApp: FeedbackTargetApp) => void;
  onSelectSection: (section: SectionId) => void;
}

export function DownloadsSection({
  lang,
  onNavigateFeedback,
  onSelectSection,
}: DownloadsSectionProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const t = SITE_COPY[lang].downloads;
  const extras = ONBOARDING_EXTRAS[lang];

  const copyText = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
  };

  return (
    <section id="downloads" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white sm:text-2xl">{t.title}</h2>
          <p className="mt-1 text-sm text-slate-400">{t.subtitle}</p>
        </div>
        <a
          href={GITHUB_RELEASE_TAG_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
        >
          {t.releaseRepoBtn}
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {/* Featured Card 1: Real Android Phone Flutter App + System IME APK + QR Code */}
      <div className="rounded-2xl border border-emerald-500/40 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/35 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-500/40">
            <Smartphone className="h-3.5 w-3.5" />
            {t.androidBadge}
          </span>
          <span className="text-xs font-medium text-slate-300">
            {ANDROID_APK_ARTIFACT.sizeLabel}
          </span>
        </div>

        <div className="mt-4 rounded-xl border border-amber-500/35 bg-amber-950/25 p-4 text-sm leading-relaxed">
          <h4 className="font-semibold text-amber-300">{migration[lang].title}</h4>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-amber-100">
            {migration[lang].steps.map(step => <li key={step}>{step}</li>)}
          </ol>
          <p className="mt-2 text-slate-300">{migration[lang].update}</p>
        </div>

        <div className="mt-4 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-9">
            <h3 className="text-xl font-bold text-white">{t.androidName}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{t.androidSummary}</p>

            <div className="mt-4 grid gap-4 md:grid-cols-12">
              <ul className="space-y-2 text-xs text-slate-200 sm:text-sm md:col-span-7">
                {t.androidHighlights.map((line, i) => (
                  <li key={line} className="flex gap-2">
                    {i === 0 ? (
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <span className="text-emerald-400">•</span>
                    )}
                    <span>{line}</span>
                  </li>
                ))}
              </ul>

              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-4 text-xs md:col-span-5">
                <div className="font-semibold text-sky-300">{t.androidInstallTitle}</div>
                <ol className="mt-2 space-y-1.5 leading-relaxed text-slate-300">
                  {t.androidInstallSteps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center rounded-xl border border-slate-700/80 bg-slate-950/90 p-4 lg:col-span-3">
            <div className="rounded-lg bg-white p-2 shadow">
              <img
                src="/qr-android-apk.svg"
                alt="Android APK QR Code"
                className="h-36 w-36"
              />
            </div>
            <p className="mt-2.5 text-center text-xs leading-snug text-slate-300">
              {extras.qrScanCaptionApk}
            </p>
          </div>
        </div>

        {/* APK Unblocking Quick Banner */}
        <div className="mt-4 rounded-xl border border-amber-500/35 bg-amber-950/25 p-4 text-xs sm:text-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="max-w-3xl">
              <div className="flex items-center gap-1.5 font-semibold text-amber-300">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                {extras.apkBlockedTitle}
              </div>
              <p className="mt-1 leading-relaxed text-amber-100/90">
                {extras.apkBlockedSummary}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectSection('guide')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/20 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/30"
            >
              <Compass className="h-3.5 w-3.5" />
              {extras.apkBlockedBtn}
            </button>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-xs">
          <div className="text-slate-400">{t.androidReqs}</div>
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] text-slate-300 break-all">
              {t.shaLabel}: {ANDROID_APK_ARTIFACT.sha256}
            </span>
            <button
              type="button"
              onClick={() => void copyText('android-apk-sha', ANDROID_APK_ARTIFACT.sha256)}
              className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-700"
            >
              {copiedId === 'android-apk-sha' ? (
                <>
                  <Check className="h-3 w-3 text-emerald-400" />
                  {t.copiedLabel}
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  {t.copyHashLabel}
                </>
              )}
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <a
            href={ANDROID_APK_ARTIFACT.downloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-500"
          >
            <Download className="h-4 w-4" />
            {t.androidDownloadBtn}
          </a>
          <button
            type="button"
            onClick={() => {
              onNavigateFeedback('android-apk');
              onSelectSection('feedback');
            }}
            className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-xs font-semibold text-slate-200 hover:bg-slate-700 sm:text-sm"
          >
            {t.androidFeedbackBtn}
          </button>
        </div>
      </div>

      {/* Instant Browser / iOS Web PWA + QR */}
      <div className="rounded-2xl border border-sky-500/30 bg-sky-950/20 p-6">
        <div className="grid items-center gap-5 lg:grid-cols-12">
          <div className="lg:col-span-9">
            <div className="flex items-center gap-2 text-sm font-semibold text-sky-300">
              <Smartphone className="h-4 w-4" />
              {t.pwaTitle}
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{t.pwaBody}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href={`/app/?lang=${lang}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-500"
              >
                {t.pwaOpenBtn}
                <ExternalLink className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={() => {
                  onNavigateFeedback('web-pwa');
                  onSelectSection('feedback');
                }}
                className="rounded-xl border border-sky-500/40 bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-sky-200 hover:bg-slate-800"
              >
                {t.pwaFeedbackBtn}
              </button>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center rounded-xl border border-sky-500/25 bg-slate-950/80 p-3.5 lg:col-span-3">
            <div className="rounded-lg bg-white p-1.5 shadow">
              <img src="/qr-web-app.svg" alt="Web PWA QR Code" className="h-28 w-28" />
            </div>
            <p className="mt-2 text-center text-[11px] leading-snug text-slate-300">
              {extras.qrScanCaptionPwa}
            </p>
          </div>
        </div>
      </div>

      {/* Windows Desktop .msi Installers */}
      <h3 className="pt-2 text-lg font-bold text-white">{t.windowsSectionTitle}</h3>
      <div className="grid gap-5 lg:grid-cols-2">
        {RELEASE_ARTIFACTS.map((art) => {
          const localized =
            t.windowsArtifacts[art.id as 'desktop-v0.2.1' | 'ime-v0.1.1'];
          return (
            <div
              key={art.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/80 p-6"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                    <Laptop className="h-3.5 w-3.5" />
                    {localized.badge}
                  </span>
                  <span className="text-xs font-medium text-slate-400">{art.sizeLabel}</span>
                </div>

                <h4 className="mt-3 text-lg font-bold text-white">{localized.name}</h4>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{localized.summary}</p>

                <ul className="mt-4 space-y-1.5 text-xs text-slate-300 sm:text-sm">
                  {localized.highlights.map((line) => (
                    <li key={line} className="flex gap-2">
                      <span className="text-emerald-400">•</span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-xs">
                  <div className="text-slate-400">{localized.reqs}</div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-slate-300 break-all">
                      {t.shaLabel}: {art.sha256}
                    </span>
                    <button
                      type="button"
                      onClick={() => void copyText(`${art.id}-sha`, art.sha256)}
                      className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-700"
                    >
                      {copiedId === `${art.id}-sha` ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" />
                          {t.copiedLabel}
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          {t.copyHashLabel}
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2.5">
                <a
                  href={art.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500"
                >
                  <Download className="h-4 w-4" />
                  {localized.downloadLabel}
                </a>
                <button
                  type="button"
                  onClick={() => {
                    onNavigateFeedback(
                      art.id === 'desktop-v0.2.1' ? 'desktop-v0.2.1' : 'ime-v0.1.1',
                    );
                    onSelectSection('feedback');
                  }}
                  className="rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                >
                  {localized.feedbackBtn}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-5 text-xs leading-relaxed text-amber-100/90 sm:text-sm">
        <div className="flex items-center gap-2 font-semibold text-amber-300">
          <ShieldAlert className="h-4 w-4" />
          {t.securityTitle}
        </div>
        <ul className="mt-2 space-y-1">
          {t.securityBullets.map((b) => (
            <li key={b}>• {b}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
