import manifest from '../../../docs/homepage-release/RELEASE_MANIFEST.json';

const releaseBase = 'https://github.com/bti0497-gif/key-comunicater-releases/releases/download/v0.2.1';

function downloadFile(artifact: { filename: string; bytes: number; sha256: string }) {
  const { filename, bytes, sha256 } = artifact;
  return {
    filename, bytes, sha256,
    sizeLabel: `${(bytes / 1048576).toFixed(2)} MiB (${bytes.toLocaleString('en-US')} B)`,
    downloadUrl: `${releaseBase}/${filename}`,
    verifyCommand: `Get-FileHash .\\${filename} -Algorithm SHA256`,
  };
}

export interface ReleaseArtifact {
  id: string;
  name: string;
  version: string;
  filename: string;
  sizeLabel: string;
  bytes: number;
  sha256: string;
  downloadUrl: string;
  verifyCommand: string;
  summary: string;
  highlights: string[];
  requirements: string;
}

export interface ResearchFileItem {
  label: string;
  filename: string;
  bytesLabel: string;
  sha256: string;
  href: string;
  mirrorHref?: string;
}

export const GITHUB_RELEASES_REPO_URL =
  'https://github.com/bti0497-gif/key-comunicater-releases';

export const GITHUB_RELEASE_TAG_URL =
  'https://github.com/bti0497-gif/key-comunicater-releases/releases/tag/v0.2.1';

export const LEGACY_GOOGLE_SITES_URL =
  'https://sites.google.com/view/antigravity-soft';

export const ANDROID_APK_ARTIFACT: ReleaseArtifact = {
  id: 'android-v0.1.3',
  name: 'Key Comunicater Android 모바일 앱 + 시스템 키보드 (Flutter APK)',
  version: 'v0.1.3',
  ...downloadFile(manifest.artifacts.androidApk),
  summary:
    '스마트폰에 직접 설치해 사용하는 다국어 천지인 체험실 및 Android 시스템 키보드(InputMethodService) 포함 APK입니다.',
  highlights: [],
  requirements: 'Android 7.0+ (오프라인 로컬 변환 · 동의 시 무텍스트 숫자 통계만 전송)',
};

export const RELEASE_ARTIFACTS: ReleaseArtifact[] = [
  {
    id: 'desktop-v0.2.1',
    name: 'Key Comunicater PC 시뮬레이터 · 연구 실험실',
    version: 'v0.2.1',
    ...downloadFile(manifest.artifacts.simulatorMsi),
    summary:
      '일본어·중국어·몽골어 천지인/현지 자판 비교 시뮬레이터, 채팅/문서 뷰 전환, PC 2벌식 비교 실험, 27종 논문 벤치마크 대시보드를 포함한 Windows 데스크톱 설치 파일입니다.',
    highlights: [
      '일본어(플릭 vs 천지인 B0/B1/B2)·중국어(9키 T9 vs 천지인+T1 성조)·몽골어(35키 vs 12키 모음조화)',
      '일상회화 채팅창(말풍선) / 산문·학술 문서작성(메모장) 뷰 전환 및 180/300/480 CPM 프리셋',
      '브라우저 IndexedDB 실시간 자동 저널링, 100% 원시 로그 재생 검증, JSON/CSV 내보내기',
      '사용자 로컬 폴더(%LOCALAPPDATA%\\Programs\\KeyComunicater) 설치 — 관리자 권한 불필요',
    ],
    requirements: 'Windows 10 / 11 x64 · Microsoft Edge WebView2 런타임 (.NET 9 자체 포함)',
  },
  {
    id: 'ime-v0.1.1',
    name: '한글 2벌식 다국어 Windows IME',
    version: 'v0.1.1',
    ...downloadFile(manifest.artifacts.imeMsi),
    summary:
      '메모장, MS Word, 카카오톡, Chrome 등 일반 Windows 프로그램에서 익숙한 한글 2벌식 타건으로 일본어·중국어·몽골어를 직접 입력하는 독립 실행형 유틸리티입니다.',
    highlights: [
      '한글 2벌식 입력 → 일본어(가나·한자 471엔트리)·중국어(병음·Shift+1~5 성조·한자 842엔트리)·몽골어 키릴 35자 즉시 변환',
      '내장 테스트 입력창 및 전역 WH_KEYBOARD_LL 후킹 모드(포커스 비탈취 플로팅 후보창) 지원',
      '단축키: Ctrl+Alt+Space(IME 켜기/끄기), Ctrl+Alt+1/2/3(일/중/몽 전환), 숫자키 1~9(후보 선택)',
      '전역 후킹에 GetAsyncKeyState 및 비동기 SendInput 디스패치를 적용해 일반 Win32/웹 앱에서 안정 동작',
    ],
    requirements: 'Windows 10 / 11 x64 (.NET 9 자체 포함 · 별도 런타임 설치 불필요)',
  },
];

export const RESEARCH_FILES: ResearchFileItem[] = [
  {
    label: '국문 학술 논문 PDF (인쇄용)',
    filename: 'PAPER_KR.pdf',
    bytesLabel: '446,273 B',
    sha256: 'e183f8b9e1d5dbcb96d91c32b81f82deb219ecef7886e32367225306d7144a89',
    href: '/paper/PAPER_KR.pdf',
  },
  {
    label: '국문 학술 논문 웹 뷰어 (SVG 차트 포함)',
    filename: 'PAPER_KR.html',
    bytesLabel: '33,293 B',
    sha256: 'd4c9c4d305063a2f862638c500323dbd1518f6b593de83442fc7190683e01f88',
    href: '/paper/PAPER_KR.html',
  },
  {
    label: '논문 원문 Markdown',
    filename: 'PAPER_KR.md',
    bytesLabel: '25,016 B',
    sha256: 'fe8870236851bef11c8645b61f1e359f1863b8ad8b05b51bf95d82fb662c8b77',
    href: '/paper/PAPER_KR.md',
  },
  {
    label: '논문 LaTeX 소스',
    filename: 'paper.tex',
    bytesLabel: '9,109 B',
    sha256: 'd87f051dfb3335f72862b26635eca9e9b12e3777176983a05b957c5f046ae2ed',
    href: '/paper/paper.tex',
  },
  {
    label: '207회 전체 벤치마크 원시 CSV',
    filename: 'benchmark_results.csv',
    bytesLabel: '23,900 B',
    sha256: 'db9c1a064444a78277c658812e39d3da4de76c97d9b62f85990f871fb4b7d19c',
    href: '/paper/data/benchmark_results.csv',
  },
  {
    label: '언어·장르별 요약 집계 JSON',
    filename: 'benchmark_summary.json',
    bytesLabel: '34,995 B',
    sha256: 'c88c5907b6667681f6d07a9de23cefee0dcb027b8ad82ed8b13d8727024f8ff1',
    href: '/paper/data/benchmark_summary.json',
  },
];

export const PAPER_HIGHLIGHTS = [
  {
    badge: '일본어 (모바일)',
    headline: '2.82 KSPC · Fitts 22.29초 (플릭 21.92초와 0.37초 차)',
    body: '순수 조합(B0 5.64 KSPC)에서는 플릭(2.08 KSPC)이 유리하나, 단어 추천(B1 3.47 KSPC)과 실제 초성 색인 경쟁 기반 초성 축약(B2) 결합 시 엄지 이동거리 2,158.3 mm, 예측 시간 22.29초로 플릭 기본(2,037.3 mm · 21.92초)과 대등한 효율을 보였습니다.',
  },
  {
    badge: '중국어 (모바일 T1 + PC 2벌식)',
    headline: '모바일 T1+추천 5.30 KSPC · PC 2벌식 3.02 vs 3.31 KSPC',
    body: '모바일 우하단 T1 성조 순환키는 매 음절 순환 시 평균 +2.32 KSPC가 추가되지만(7.30 vs 4.98), B1 접두 추천 결합 시 5.30 KSPC(32.73초)로 단축됩니다. PC에서는 한글 2벌식이 성조 생략(3.02 vs 3.31)과 Shift+1~5 성조 지정(3.93 vs 4.22, 48.78s vs 50.31s) 모두 QWERTY 병음을 앞섰습니다.',
  },
  {
    badge: '몽골어 (모음조화 12키)',
    headline: '15.0 mm (3배 넓은 키폭) · B1 14.43초 vs 35키 14.10초',
    body: '천(ㆍ)·지(ㅡ)·인(ㅣ) 3요소 모음조화 매핑으로 키릴 35자를 12키에 충돌 없이 전단사 수용해, 35키 배열(5.0 mm) 대비 3배 넓은 15.0 mm 타겟 폭을 확보하면서도 B1 추천 시 14.43초(0.78 KSPC)로 35키(14.10초, 0.57 KSPC)에 근접했습니다.',
  },
];

export const PAPER_CHARTS = [
  {
    title: '모바일 입력 방식별 KSPC (글자당 타수)',
    src: '/paper/charts/kspc_comparison.svg',
  },
  {
    title: '스크립트 평균 엄지 이동거리 (mm)',
    src: '/paper/charts/thumb_distance_mm.svg',
  },
  {
    title: '일상 채팅 vs 산문·학술 문서 Fitts 예측 시간 (초)',
    src: '/paper/charts/genre_chat_vs_doc.svg',
  },
  {
    title: 'PC 한글 2벌식 IME vs 현지 표준 자판 KSPC',
    src: '/paper/charts/pc_2set_comparison.svg',
  },
];
