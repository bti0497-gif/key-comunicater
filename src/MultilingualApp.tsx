// Top-level Multilingual Shell (Stage 3) wrapping the preserved Japanese ExperimentApp
// so scratch/test_storage.ts and all 16 legacy checks on ExperimentApp remain 100% intact.

import React, { useEffect, useState } from 'react';
import ExperimentApp from './ExperimentApp';
import { MultilingualLab } from './components/MultilingualLab';
import { PcDubeolsikLab } from './components/PcDubeolsikLab';
import { AcademicBenchmarkPanel } from './components/AcademicBenchmarkPanel';
import {
  dismissTelemetryPrompt,
  flushTelemetryQueue,
  getTelemetryStatus,
  setTelemetryOptIn,
  type TelemetryStatusSnapshot,
} from './research/telemetryClient';

type AppTab = 'japanese' | 'chinese' | 'mongolian' | 'pc_2set' | 'benchmark';
type ShellLang = 'ko' | 'en' | 'ja' | 'zh' | 'mn';

const SHELL_COPY: Record<
  ShellLang,
  {
    subtitle: string;
    tabs: Record<AppTab, string>;
    portalBack: string;
  }
> = {
  ko: {
    subtitle: '천지인·두벌식 다국어(일·중·몽) 입력 연구 및 벤치마크 시스템',
    tabs: {
      japanese: '일본어',
      chinese: '중국어',
      mongolian: '몽골어',
      pc_2set: 'PC 2벌식 IME',
      benchmark: '논문 벤치마크',
    },
    portalBack: '포털 · 피드백',
  },
  en: {
    subtitle: 'Cheonjiin & Hangul 2-Set Multilingual Input Lab & Benchmark',
    tabs: {
      japanese: 'Japanese',
      chinese: 'Chinese',
      mongolian: 'Mongolian',
      pc_2set: 'PC 2-Set IME',
      benchmark: 'Benchmarks',
    },
    portalBack: 'Portal · Feedback',
  },
  ja: {
    subtitle: 'ハングル天地人・2バル式 多言語（日・中・蒙）入力ラボ＆ベンチマーク',
    tabs: {
      japanese: '日本語',
      chinese: '中国語',
      mongolian: 'モンゴル語',
      pc_2set: 'PC 2バル式 IME',
      benchmark: '論文ベンチマーク',
    },
    portalBack: 'ポータル・ご意見',
  },
  zh: {
    subtitle: '韩文天地人 · 二拼多语言（日·中·蒙）输入实验室与基准评测',
    tabs: {
      japanese: '日语',
      chinese: '中文',
      mongolian: '蒙古语',
      pc_2set: '电脑二拼 IME',
      benchmark: '论文基准数据',
    },
    portalBack: '官网 · 反馈留言',
  },
  mn: {
    subtitle: 'Чонжи-ин · 2-бүл олон хэлний (Япон·Хятад·Монгол) гарын туршилт',
    tabs: {
      japanese: 'Япон',
      chinese: 'Хятад',
      mongolian: 'Монгол',
      pc_2set: 'PC 2-бүл IME',
      benchmark: 'Судалгаа',
    },
    portalBack: 'Вэб · Санал',
  },
};

function detectShellLang(): ShellLang {
  if (typeof window === 'undefined') return 'ko';
  const param = new URLSearchParams(window.location.search).get('lang');
  if (param === 'en' || param === 'ja' || param === 'zh' || param === 'mn' || param === 'ko') {
    return param;
  }
  return 'ko';
}

function initialTabForLang(lang: ShellLang): AppTab {
  if (lang === 'zh') return 'chinese';
  if (lang === 'mn') return 'mongolian';
  return 'japanese';
}

const navBtn = 'border border-slate-600 rounded-lg px-4 py-2 text-sm hover:bg-slate-800 transition-colors';

export default function MultilingualApp() {
  const [shellLang, setShellLang] = useState<ShellLang>(detectShellLang);
  const [activeTab, setActiveTab] = useState<AppTab>(() => initialTabForLang(detectShellLang()));
  const [telStatus, setTelStatus] = useState<TelemetryStatusSnapshot>(() => getTelemetryStatus());
  const isAutomatedEnv =
    typeof navigator !== 'undefined' && Boolean(navigator.webdriver) ||
    (typeof window !== 'undefined' && window.location.search.includes('selfTest'));
  const showTelemetryBanner = !telStatus.promptShown && !isAutomatedEnv;

  useEffect(() => {
    const sync = () => setTelStatus(getTelemetryStatus());
    const onOnline = () => { void flushTelemetryQueue().then(setTelStatus); };
    window.addEventListener('ag-telemetry-updated', sync);
    window.addEventListener('online', onOnline);
    void flushTelemetryQueue().then(setTelStatus);
    return () => {
      window.removeEventListener('ag-telemetry-updated', sync);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  const copy = SHELL_COPY[shellLang];
  const showPortalLink =
    typeof window !== 'undefined' && window.location.hostname !== 'key-comunicater.local';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-6">
      <header className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 mb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold">Key Comunicater</h1>
            <div className="inline-flex rounded-md border border-slate-700 bg-slate-900 p-0.5 text-[11px]">
              {(['ko', 'en', 'ja', 'zh', 'mn'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setShellLang(code)}
                  className={
                    shellLang === code
                      ? 'rounded bg-emerald-700 px-2 py-0.5 font-semibold text-white'
                      : 'rounded px-2 py-0.5 text-slate-300 hover:bg-slate-800'
                  }
                >
                  {code.toUpperCase()}
                </button>
              ))}
            </div>
            {showPortalLink && (
              <a
                href={`/?lang=${shellLang}#feedback`}
                className="rounded-md border border-sky-600/50 bg-sky-900/40 px-2.5 py-0.5 text-xs font-medium text-sky-200 hover:bg-sky-800/60"
              >
                ← {copy.portalBack}
              </a>
            )}
            <button
              type="button"
              onClick={() => void setTelemetryOptIn(!telStatus.optIn).then(setTelStatus)}
              className={`rounded-md border px-2.5 py-0.5 text-xs font-medium ${
                telStatus.optIn
                  ? 'border-emerald-500/60 bg-emerald-900/40 text-emerald-200'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
              title="대화 내용은 수집하지 않고 순수 타수·시간 통계만 익명 전송"
            >
              📊 연구통계 {telStatus.optIn ? `ON (${telStatus.sentCount})` : 'OFF'}
            </button>
          </div>
          <p className="text-sm text-slate-400">{copy.subtitle}</p>
        </div>
        <nav aria-label="실험 언어" className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('japanese')}
            className={activeTab === 'japanese' ? 'bg-emerald-700 rounded-lg px-4 py-2 text-sm font-semibold' : navBtn}
            aria-current={activeTab === 'japanese' ? 'page' : undefined}
          >
            {copy.tabs.japanese}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('chinese')}
            className={activeTab === 'chinese' ? 'bg-emerald-700 rounded-lg px-4 py-2 text-sm font-semibold' : navBtn}
            aria-current={activeTab === 'chinese' ? 'page' : undefined}
          >
            {copy.tabs.chinese}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('mongolian')}
            className={activeTab === 'mongolian' ? 'bg-emerald-700 rounded-lg px-4 py-2 text-sm font-semibold' : navBtn}
            aria-current={activeTab === 'mongolian' ? 'page' : undefined}
          >
            {copy.tabs.mongolian}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pc_2set')}
            className={activeTab === 'pc_2set' ? 'bg-sky-700 rounded-lg px-4 py-2 text-sm font-semibold' : navBtn}
            aria-current={activeTab === 'pc_2set' ? 'page' : undefined}
          >
            {copy.tabs.pc_2set}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('benchmark')}
            className={activeTab === 'benchmark' ? 'bg-amber-700 rounded-lg px-4 py-2 text-sm font-semibold' : navBtn}
            aria-current={activeTab === 'benchmark' ? 'page' : undefined}
          >
            {copy.tabs.benchmark}
          </button>
        </nav>
      </header>

      {showTelemetryBanner && (
        <div className="max-w-7xl mx-auto mb-4 rounded-xl border border-emerald-700/60 bg-emerald-950/35 px-4 py-3 text-xs text-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <strong className="text-emerald-300">논문 연구용 익명 타이핑 통계 참여 안내 (대화·글자 0% 수집)</strong>
            <span className="ml-2 text-slate-300">
              입력한 글자는 전송하지 않고 타수·실측 시간·오타율 숫자만 익명 제출할 수 있습니다. (공개 통계는 세션 3건 이상·서로 다른 익명 인증 토큰 3개 이상 충족 시만 공개되며, 정확도는 예문 대조 세션에만 적용됩니다.)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void setTelemetryOptIn(true).then(setTelStatus)}
              className="rounded bg-emerald-700 hover:bg-emerald-600 px-3 py-1 font-semibold text-white"
            >
              동의 (숫자 통계만 공유)
            </button>
            <button
              type="button"
              onClick={() => setTelStatus(dismissTelemetryPrompt())}
              className="rounded border border-slate-600 bg-slate-800 px-3 py-1 text-slate-300 hover:bg-slate-700"
            >
              로컬 전용
            </button>
          </div>
        </div>
      )}

      {activeTab === 'japanese' && <ExperimentApp embedded />}
      {activeTab === 'chinese' && <MultilingualLab language="chinese" />}
      {activeTab === 'mongolian' && <MultilingualLab language="mongolian" />}
      {activeTab === 'pc_2set' && <PcDubeolsikLab />}
      {activeTab === 'benchmark' && <AcademicBenchmarkPanel />}
    </div>
  );
}
