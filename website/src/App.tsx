import { useEffect, useState } from 'react';
import { DownloadsSection } from './components/DownloadsSection';
import { FeedbackBoardSection } from './components/FeedbackBoardSection';
import { HeaderNav, type SectionId } from './components/HeaderNav';
import { HeroIntroSection } from './components/HeroIntroSection';
import { ResearchPaperSection } from './components/ResearchPaperSection';
import { UsageGuideSection } from './components/UsageGuideSection';
import { TARGET_APP_LABELS, type FeedbackTargetApp } from './lib/firebase';
import {
  detectInitialLang,
  persistSiteLang,
  SITE_COPY,
  type SiteLang,
} from './lib/i18n';
import { GITHUB_RELEASE_TAG_URL, LEGACY_GOOGLE_SITES_URL } from './lib/releaseData';

const VALID_SECTIONS: SectionId[] = ['intro', 'guide', 'downloads', 'paper', 'feedback'];

function sectionFromHash(): SectionId {
  if (typeof window === 'undefined') return 'intro';
  const raw = window.location.hash.replace(/^#/, '') as SectionId;
  return VALID_SECTIONS.includes(raw) ? raw : 'intro';
}

export default function App() {
  const [lang, setLang] = useState<SiteLang>(detectInitialLang);
  const [activeSection, setActiveSection] = useState<SectionId>(sectionFromHash);
  const [feedbackTargetApp, setFeedbackTargetApp] =
    useState<FeedbackTargetApp>(() => {
      const target = new URLSearchParams(window.location.search).get('target');
      return target && Object.prototype.hasOwnProperty.call(TARGET_APP_LABELS, target)
        ? target as FeedbackTargetApp : 'web-pwa';
    });

  const copy = SITE_COPY[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = copy.pageTitle;
    persistSiteLang(lang);
    const url = new URL(window.location.href);
    url.searchParams.set('lang', lang);
    if (activeSection === 'feedback') url.searchParams.set('target', feedbackTargetApp);
    else url.searchParams.delete('target');
    url.hash = `#${activeSection}`;
    window.history.replaceState(null, '', url.toString());
  }, [lang, activeSection, copy.pageTitle, feedbackTargetApp]);

  useEffect(() => {
    const onHashChange = () => setActiveSection(sectionFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateTo = (section: SectionId) => {
    setActiveSection(section);
    const url = new URL(window.location.href);
    url.searchParams.set('lang', lang);
    url.hash = `#${section}`;
    window.history.replaceState(null, '', url.toString());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <HeaderNav
        lang={lang}
        onChangeLang={setLang}
        activeSection={activeSection}
        onSelectSection={navigateTo}
      />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {activeSection === 'intro' && (
          <HeroIntroSection lang={lang} onNavigate={navigateTo} />
        )}
        {activeSection === 'guide' && (
          <UsageGuideSection lang={lang} onNavigate={navigateTo} />
        )}
        {activeSection === 'downloads' && (
          <DownloadsSection
            lang={lang}
            onNavigateFeedback={(target) => setFeedbackTargetApp(target)}
            onSelectSection={navigateTo}
          />
        )}
        {activeSection === 'paper' && <ResearchPaperSection lang={lang} />}
        {activeSection === 'feedback' && (
          <FeedbackBoardSection lang={lang} defaultTargetApp={feedbackTargetApp} />
        )}
      </main>

      <footer className="mt-12 border-t border-slate-800/80 bg-slate-950/80 py-8 text-xs text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <div>
            <p className="font-semibold text-slate-200">{copy.footer.title}</p>
            <p className="mt-1">{copy.footer.subtitle}</p>
          </div>
          <div className="flex flex-wrap gap-4">
            <a
              href={`/app/?lang=${lang}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white"
            >
              {copy.footer.linkWebApp}
            </a>
            <a
              href="/paper/PAPER_KR.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white"
            >
              {copy.footer.linkPdf}
            </a>
            <a
              href={GITHUB_RELEASE_TAG_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white"
            >
              {copy.footer.linkReleases}
            </a>
            <a
              href={LEGACY_GOOGLE_SITES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white"
            >
              {copy.footer.linkLegacySites}
            </a>
            <a
              href={`/privacy?lang=${lang}`}
              className="hover:text-white"
            >
              {copy.footer.linkPrivacy}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
