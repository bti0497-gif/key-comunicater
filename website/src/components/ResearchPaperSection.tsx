import { BarChart3, Check, Copy, ExternalLink, FileText } from 'lucide-react';
import { useState } from 'react';
import { SITE_COPY, type SiteLang } from '../lib/i18n';
import { PAPER_CHARTS, RESEARCH_FILES } from '../lib/releaseData';

interface ResearchPaperSectionProps {
  lang: SiteLang;
}

export function ResearchPaperSection({ lang }: ResearchPaperSectionProps) {
  const [copiedSha, setCopiedSha] = useState<string | null>(null);
  const t = SITE_COPY[lang].paper;

  const copySha = async (sha: string) => {
    await navigator.clipboard.writeText(sha);
    setCopiedSha(sha);
    setTimeout(() => setCopiedSha((prev) => (prev === sha ? null : prev)), 2000);
  };

  return (
    <section id="paper" className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-medium text-amber-300">
              {t.statusBadge}
            </span>
            <h2 className="mt-3 text-xl font-bold text-white sm:text-2xl">{t.title}</h2>
            <p className="mt-1 text-sm text-slate-400">{t.authors}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href="/paper/PAPER_KR.html"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-500 sm:text-sm"
            >
              {t.openHtmlBtn}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <a
              href="/paper/PAPER_KR.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-700 sm:text-sm"
            >
              <FileText className="h-4 w-4 text-rose-400" />
              {t.downloadPdfBtn}
            </a>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {t.highlights.map((card) => (
            <div
              key={card.badge}
              className="rounded-xl border border-slate-800 bg-slate-950/70 p-4"
            >
              <span className="text-xs font-semibold text-emerald-400">{card.badge}</span>
              <h3 className="mt-1.5 text-sm font-bold text-white">{card.headline}</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">{card.body}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <div className="mb-4 flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-sky-400" />
          <h3 className="text-lg font-bold text-white">{t.chartsSectionTitle}</h3>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {PAPER_CHARTS.map((chart, idx) => {
            const chartTitle = t.chartTitles[idx] ?? chart.title;
            return (
              <div
                key={chart.src}
                className="overflow-hidden rounded-xl border border-slate-800 bg-white p-3"
              >
                <div className="mb-2 flex items-center justify-between gap-2 text-xs font-semibold text-slate-800">
                  <span>{chartTitle}</span>
                  <a
                    href={chart.src}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sky-700 hover:underline"
                  >
                    {t.openOriginalLabel}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <img
                  src={chart.src}
                  alt={chartTitle}
                  loading="lazy"
                  className="h-auto w-full rounded"
                />
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <h3 className="text-lg font-bold text-white">{t.datasetSectionTitle}</h3>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2 pr-4">{t.tableHeaders.resource}</th>
                <th className="py-2 pr-4">{t.tableHeaders.filename}</th>
                <th className="py-2 pr-4">{t.tableHeaders.size}</th>
                <th className="py-2 pr-4">{t.tableHeaders.sha256}</th>
                <th className="py-2 text-right">{t.tableHeaders.link}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {RESEARCH_FILES.map((file, idx) => (
                <tr key={file.filename} className="hover:bg-slate-800/30">
                  <td className="py-2.5 pr-4 font-medium text-slate-200">
                    {t.researchFileLabels[idx] ?? file.label}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-xs text-emerald-300">{file.filename}</td>
                  <td className="py-2.5 pr-4 text-slate-400">{file.bytesLabel}</td>
                  <td className="py-2.5 pr-4">
                    <button
                      type="button"
                      onClick={() => void copySha(file.sha256)}
                      className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-1 font-mono text-[11px] text-slate-300 hover:bg-slate-700"
                      title="Copy full SHA-256"
                    >
                      {file.sha256.slice(0, 12)}…
                      {copiedSha === file.sha256 ? (
                        <Check className="h-3 w-3 text-emerald-400" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                  </td>
                  <td className="py-2.5 text-right whitespace-nowrap">
                    <a
                      href={file.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-sky-400 hover:underline"
                    >
                      {t.openLinkLabel}
                    </a>
                    {file.mirrorHref && (
                      <>
                        <span className="mx-1.5 text-slate-600">|</span>
                        <a
                          href={file.mirrorHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-slate-400 hover:text-slate-200 hover:underline"
                        >
                          {t.mirrorLinkLabel}
                        </a>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
