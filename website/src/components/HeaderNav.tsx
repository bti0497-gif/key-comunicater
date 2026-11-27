import {
  BookOpen,
  Compass,
  Download,
  ExternalLink,
  Globe,
  Keyboard,
  MessageSquareText,
  Sparkles,
} from 'lucide-react';
import { ONBOARDING_EXTRAS } from '../lib/guideI18n';
import { LANG_OPTIONS, SITE_COPY, type SiteLang } from '../lib/i18n';

export type SectionId = 'intro' | 'guide' | 'downloads' | 'paper' | 'feedback';

interface HeaderNavProps {
  lang: SiteLang;
  onChangeLang: (lang: SiteLang) => void;
  activeSection: SectionId;
  onSelectSection: (section: SectionId) => void;
}

export function HeaderNav({
  lang,
  onChangeLang,
  activeSection,
  onSelectSection,
}: HeaderNavProps) {
  const copy = SITE_COPY[lang];
  const extras = ONBOARDING_EXTRAS[lang];
  const navItems: Array<{ id: SectionId; label: string; icon: typeof Sparkles }> = [
    { id: 'intro', label: copy.nav.intro, icon: Sparkles },
    { id: 'guide', label: extras.navGuide, icon: Compass },
    { id: 'downloads', label: copy.nav.downloads, icon: Download },
    { id: 'paper', label: copy.nav.paper, icon: BookOpen },
    { id: 'feedback', label: copy.nav.feedback, icon: MessageSquareText },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/90 bg-slate-950/95 backdrop-blur">
      <div className="mx-auto max-w-6xl px-4 py-2.5 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <a
            href="#intro"
            onClick={(e) => {
              e.preventDefault();
              onSelectSection('intro');
            }}
            className="flex items-center gap-2.5 text-left"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
              <Keyboard className="h-5 w-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold tracking-tight text-white">AntigravitySoft</span>
                <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                  Key Comunicater
                </span>
              </div>
              <p className="text-xs text-slate-400">{copy.brandSub}</p>
            </div>
          </a>

          {/* 5-Language Switcher */}
          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/90 p-1">
            <Globe className="mx-1.5 h-3.5 w-3.5 text-emerald-400" />
            {LANG_OPTIONS.map((opt) => {
              const selected = lang === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeLang(opt.id)}
                  className={
                    selected
                      ? 'rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white'
                      : 'rounded-lg px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white'
                  }
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 pt-2.5">
          <nav aria-label="Main Menu" className="flex flex-wrap items-center gap-1.5">
            {navItems.map(({ id, label, icon: Icon }) => {
              const active = activeSection === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectSection(id)}
                  className={
                    active
                      ? 'inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm sm:text-sm'
                      : 'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white sm:text-sm'
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              );
            })}
          </nav>

          <a
            href={`/app/?lang=${lang}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-sky-500 sm:text-sm"
          >
            {copy.webAppCta}
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </header>
  );
}
