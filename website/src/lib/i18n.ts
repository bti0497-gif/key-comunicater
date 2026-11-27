import type {
  FeedbackCategory,
  FeedbackStatus,
  FeedbackTargetApp,
} from './firebase';

export type SiteLang = 'ko' | 'en' | 'ja' | 'zh' | 'mn';

export const LANG_OPTIONS: Array<{ id: SiteLang; label: string }> = [
  { id: 'ko', label: '한국어' },
  { id: 'en', label: 'English' },
  { id: 'ja', label: '日本語' },
  { id: 'zh', label: '中文' },
  { id: 'mn', label: 'Монгол' },
];

const LANG_STORAGE_KEY = 'ag_site_lang';

export function isValidLang(value: string | null | undefined): value is SiteLang {
  return value === 'ko' || value === 'en' || value === 'ja' || value === 'zh' || value === 'mn';
}

export function detectInitialLang(): SiteLang {
  if (typeof window === 'undefined') return 'ko';
  const param = new URLSearchParams(window.location.search).get('lang');
  if (isValidLang(param)) return param;
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (isValidLang(saved)) return saved;
  } catch {
    // Ignore storage restriction
  }
  const nav = (window.navigator.language || '').toLowerCase();
  if (nav.startsWith('ko')) return 'ko';
  if (nav.startsWith('ja')) return 'ja';
  if (nav.startsWith('zh')) return 'zh';
  if (nav.startsWith('mn')) return 'mn';
  return nav ? 'en' : 'ko';
}

export function persistSiteLang(lang: SiteLang): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage restriction
  }
}

export interface SiteCopy {
  pageTitle: string;
  brandSub: string;
  nav: {
    intro: string;
    paper: string;
    downloads: string;
    feedback: string;
  };
  webAppCta: string;
  hero: {
    badgePreview: string;
    badgeBenchmark: string;
    titleLine1: string;
    titleLine2: string;
    description: string;
    ctaDownloads: string;
    ctaWebApp: string;
    ctaFeedback: string;
    testerCalloutTitle: string;
    testerCalloutBody: string;
    testerCalloutBtn: string;
    capabilities: Array<{ title: string; desc: string }>;
    companyTitle: string;
    companyBody: string;
    legacySiteLabel: string;
    disclosureTitle: string;
    disclosureItems: [string, string];
  };
  paper: {
    statusBadge: string;
    title: string;
    authors: string;
    openHtmlBtn: string;
    downloadPdfBtn: string;
    highlights: Array<{ badge: string; headline: string; body: string }>;
    chartsSectionTitle: string;
    chartTitles: [string, string, string, string];
    openOriginalLabel: string;
    datasetSectionTitle: string;
    tableHeaders: {
      resource: string;
      filename: string;
      size: string;
      sha256: string;
      link: string;
    };
    openLinkLabel: string;
    mirrorLinkLabel: string;
    researchFileLabels: [string, string, string, string, string, string];
  };
  downloads: {
    title: string;
    subtitle: string;
    releaseRepoBtn: string;
    androidBadge: string;
    androidName: string;
    androidSummary: string;
    androidHighlights: string[];
    androidReqs: string;
    androidInstallTitle: string;
    androidInstallSteps: [string, string, string];
    androidDownloadBtn: string;
    androidFeedbackBtn: string;
    pwaTitle: string;
    pwaBody: string;
    pwaOpenBtn: string;
    pwaFeedbackBtn: string;
    windowsSectionTitle: string;
    windowsArtifacts: Record<
      'desktop-v0.2.1' | 'ime-v0.1.1',
      {
        badge: string;
        name: string;
        summary: string;
        highlights: string[];
        reqs: string;
        downloadLabel: string;
        feedbackBtn: string;
      }
    >;
    shaLabel: string;
    copyHashLabel: string;
    copiedLabel: string;
    securityTitle: string;
    securityBullets: [string, string, string];
  };
  feedback: {
    title: string;
    realtimeBadge: string;
    subtitle: string;
    adminSignInBtn: string;
    adminSignedInPrefix: string;
    adminSignOutBtn: string;
    notAdminError: (email: string, adminEmail: string) => string;
    notConfiguredBanner: string;
    errorPrefix: string;
    formTitle: string;
    nicknameLabel: string;
    nicknamePlaceholder: string;
    categoryLabel: string;
    targetAppLabel: string;
    titleLabel: string;
    titlePlaceholder: string;
    contentLabel: string;
    contentPlaceholder: string;
    privateContactLabel: string;
    privateContactPlaceholder: string;
    submitBtn: string;
    submittingBtn: string;
    submitSuccessNotice: string;
    filterAll: string;
    totalCount: (n: number) => string;
    loadingPosts: string;
    emptyPosts: string;
    authorPrefix: string;
    justNow: string;
    hiddenBadge: string;
    viewPrivateContactBtn: string;
    manageAdminBtn: string;
    closeManageBtn: string;
    deleteBtn: string;
    confirmDeleteMsg: (title: string) => string;
    privateContactPrefix: string;
    noPrivateContact: string;
    adminReplyTitle: string;
    statusEditLabel: string;
    visibilityEditLabel: string;
    publicLabel: string;
    hiddenLabel: string;
    adminReplyInputLabel: string;
    cancelBtn: string;
    saveAdminBtn: string;
    savingAdminBtn: string;
    categories: Record<FeedbackCategory, string>;
    targetApps: Record<FeedbackTargetApp, string>;
    statuses: Record<FeedbackStatus, string>;
  };
  footer: {
    title: string;
    subtitle: string;
    linkWebApp: string;
    linkPdf: string;
    linkReleases: string;
    linkLegacySites: string;
    linkPrivacy: string;
  };
}

export const SITE_COPY: Record<SiteLang, SiteCopy> = {
  ko: {
    pageTitle: 'AntigravitySoft · Key Comunicater 공식 포털 및 피드백 게시판',
    brandSub: '한글 천지인·두벌식 다국어 입력 연구 포털',
    nav: {
      intro: '홈 · 프로젝트 소개',
      paper: '연구 논문',
      downloads: '앱 다운로드',
      feedback: '피드백 게시판',
    },
    webAppCta: '웹 시뮬레이터 바로 체험 (/app/)',
    hero: {
      badgePreview: '공개 연구 시험판 (Research Preview)',
      badgeBenchmark: '27종 대본 · 207회 시뮬레이션 100% 원문 일치',
      titleLine1: '익숙한 한글 천지인·두벌식만으로',
      titleLine2: '일본어·중국어·몽골어를 입력하다',
      description:
        'Key Comunicater는 외국어 현지 자판(일본어 12키 플릭, 중국어 9키 병음, 몽골어 35키 키릴)을 새로 암기하지 않고도 한국어 화자가 사용하는 한글 천지인(모바일) 및 한글 2벌식(PC) 입력 체계만으로 다국어를 입력·비교할 수 있도록 설계·구현·계측하는 소프트웨어 연구 프로젝트입니다.',
      ctaDownloads: '모바일 APK · Windows 앱 다운로드',
      ctaWebApp: '브라우저 · 모바일 PWA로 바로 써보기',
      ctaFeedback: '사용 의견·오류 제보 남기기',
      testerCalloutTitle: '전세계 원어민 테스터 참여 안내 (Call for Native Speakers)',
      testerCalloutBody:
        '일본어(日本語)·중국어(中文)·몽골어(Монгол)·영어(English) 사용자분들이 자신의 폰에 Android 앱(.apk)을 설치하거나 웹 체험판을 실행한 뒤, 발음 매핑의 자연스러움과 후보 단어 순서를 자국어 게시판에 직접 피드백해 주실 수 있습니다.',
      testerCalloutBtn: '피드백 게시판으로 이동',
      capabilities: [
        {
          title: '일본어 (천지인 vs 12키 플릭 · PC 2벌식 vs 로마자)',
          desc: '청·탁음 분리(ㄱ→が행, ㅋ→か행), 조기 모음 매핑, 받침 규약(ㅇ→ん, ㅅ→っ), 주제 조사(/wa/→は) 및 B0/B1/B2(실제 초성 색인 경쟁) 모드를 지원합니다.',
        },
        {
          title: '중국어 (천지인 + T1 성조 순환키 vs 9키 T9 · PC 2벌식 vs 병음)',
          desc: '성조 생략 기본 대조군과 우하단 T1 성조 순환키(1→2→3→4→1, 무성조 음절 격리) 및 PC Shift+1~5 성조 지정을 통해 동음이의어 후보 압축 효과를 계측합니다.',
        },
        {
          title: '몽골어 (모음조화 12키 vs 35키 키릴 · PC 2벌식 vs MNS 4334)',
          desc: '천(ㆍ)·지(ㅡ)·인(ㅣ) 3모음 조화 원리로 몽골어 13개 모음과 22개 자음(총 35자)을 충돌 없이 1:1 전단사 매핑하여 3배 넓은 15.0 mm 타겟 폭을 유지합니다.',
        },
        {
          title: '실제 스마트폰 Android 키보드 & Windows 2벌식 IME',
          desc: 'Android 폰 전체(카톡·LINE·WeChat 등)에서 동작하는 Flutter 시스템 키보드(.apk)와 Windows 전역 후킹 2벌식 IME(.msi)를 함께 제공합니다.',
        },
      ],
      companyTitle: 'AntigravitySoft 개발 · 공개 현황',
      companyBody:
        '본 포털은 AntigravitySoft의 대외 연구·체험 배포 창구입니다. 어르신을 위한 가족 사진 자동 공유 플랫폼은 현재 기획 단계로 준비 중이며, 확정 조건 공개 시 별도 안내될 예정입니다.',
      legacySiteLabel: '기존 Google Sites 안내 페이지',
      disclosureTitle: '연구 범위 및 시험판 고지 (Honest Disclosure)',
      disclosureItems: [
        '공개된 정량 수치(KSPC·엄지 이동거리·Fitts 시간)는 내장 사전 기반 결정론적 KLM/Fitts 시뮬레이션(사전 내 어휘 상한) 결과이며, 전세계 원어민 대상 실사용자 실험이 진행 중입니다.',
        '모든 Windows .msi 및 Android .apk 배포본은 공인 스토어 심사/서명이 없는 연구 시험판(Research Preview)이며, 논문은 학술지 심사 전 연구 초안(Draft)입니다.',
      ],
    },
    paper: {
      statusBadge: '연구 초안 · 시뮬레이션 완료 보고본 (작성일 2026-11-20)',
      title:
        '한글 천지인·두벌식 기반 다국어(일본어·중국어·몽골어) 입력 체계 설계 및 채팅·문서작성 환경에서의 정량적 효율성 비교 연구',
      authors: '저자: Key Comunicater 연구팀 (AntigravitySoft)',
      openHtmlBtn: '웹에서 논문 전체 읽기',
      downloadPdfBtn: 'PAPER_KR.pdf (436 KB)',
      highlights: [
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
      ],
      chartsSectionTitle: '벤치마크 시각화 차트 (SVG 원본)',
      chartTitles: [
        '모바일 입력 방식별 KSPC (글자당 타수)',
        '스크립트 평균 엄지 이동거리 (mm)',
        '일상 채팅 vs 산문·학술 문서 Fitts 예측 시간 (초)',
        'PC 한글 2벌식 IME vs 현지 표준 자판 KSPC',
      ],
      openOriginalLabel: '원본 확대',
      datasetSectionTitle: '연구 자료 및 재현 데이터셋 (SHA-256 무결성 검증)',
      tableHeaders: {
        resource: '자료',
        filename: '파일명',
        size: '크기',
        sha256: 'SHA-256',
        link: '링크',
      },
      openLinkLabel: '열기/받기',
      mirrorLinkLabel: 'GitHub',
      researchFileLabels: [
        '국문 학술 논문 PDF (인쇄용)',
        '국문 학술 논문 웹 뷰어 (SVG 차트 포함)',
        '논문 원문 Markdown',
        '논문 LaTeX 소스',
        '207회 전체 벤치마크 원시 CSV',
        '언어·장르별 요약 집계 JSON',
      ],
    },
    downloads: {
      title: '모바일 · PC 시험판 앱 다운로드 및 즉시 체험',
      subtitle:
        '실제 Android 폰 설치용 APK와 Windows x64 설치 파일(.msi)을 무료·무제한 공개 릴리스로 직접 내려받을 수 있습니다.',
      releaseRepoBtn: 'GitHub Release v0.2.1 전체 보기',
      androidBadge: '실제 스마트폰 설치용 · Android System IME (v0.1.3)',
      androidName: 'Key Comunicater Android 모바일 앱 + 시스템 키보드 (Flutter APK)',
      androidSummary:
        '스마트폰에 직접 설치해 앱 내 다국어 천지인 체험실을 써보고, Android [설정 → 키보드 관리]에서 활성화하면 카카오톡·LINE·WeChat·Chrome 등 폰의 모든 앱에서 일본어·중국어·몽골어·한국어를 입력할 수 있습니다.',
      androidHighlights: [
        '100% 기기 내 오프라인 사전 변환 + 선택형 무텍스트 연구 통계(입력 글자·대화 0%, 비밀번호 자동 제외 — 동의 시 타수·시간·백스페이스 숫자만 익명 전송)',
        '앱 내 5개 국어(한국어·영어·일본어·중국어·몽골어) 전환 UI 및 실시간 KSPC/정확도 따라치기 연습 지원',
        '실제 Android InputMethodService 탑재: JA·ZH(T1 성조 순환 + 무성조 음절 격리)·MN 12키 모음조화·KO 지원',
        '설치 후 [시스템 키보드] 탭의 버튼 2번 클릭으로 즉시 키보드 활성화 및 전환 가능',
      ],
      androidReqs: 'Android 7.0 이상 스마트폰 · 태블릿 (오프라인 로컬 변환 · 동의 시 무텍스트 통계만 전송 · 약 45 MB)',
      androidInstallTitle: 'Android 스마트폰 3단계 설치 안내',
      androidInstallSteps: [
        '1) 아래 버튼으로 KeyComunicater-0.1.3-android.apk 파일을 스마트폰에 내려받습니다.',
        '2) 내려받은 APK를 눌러 실행하고, 안내가 뜨면 Chrome/파일앱의 [출처를 알 수 없는 앱 허용]을 켜서 설치합니다.',
        '3) 앱 실행 후 [시스템 키보드] 탭에서 [설정에서 켜기] → [키보드 선택]을 누르면 모든 메신저에서 바로 쓸 수 있습니다.',
      ],
      androidDownloadBtn: 'KeyComunicater-0.1.3-android.apk 내려받기',
      androidFeedbackBtn: '모바일 사용 후기 남기기',
      pwaTitle: '설치 없이 iPhone · 모바일 · PC 브라우저에서 바로 시험하기 (Web PWA)',
      pwaBody:
        'iPhone(Safari)이나 별도 APK 설치 없이 즉시 확인하고 싶다면 웹 시뮬레이터(/app/)를 실행해 보세요. 모바일 브라우저에서 “홈 화면에 추가” 선택 시 오프라인 설치형 앱처럼 동작합니다.',
      pwaOpenBtn: '웹 앱 열기 (/app/)',
      pwaFeedbackBtn: '웹 앱 의견 남기기',
      windowsSectionTitle: 'Windows 10 / 11 데스크톱 연구 앱 및 IME (.msi)',
      windowsArtifacts: {
        'desktop-v0.2.1': {
          badge: 'v0.2.1 · Windows x64 MSI',
          name: 'Key Comunicater PC 시뮬레이터 · 연구 실험실',
          summary:
            '일본어·중국어·몽골어 천지인/현지 자판 비교 시뮬레이터, 채팅/문서 뷰 전환, PC 2벌식 비교 실험, 27종 논문 벤치마크 대시보드를 포함한 Windows 데스크톱 설치 파일입니다.',
          highlights: [
            '일본어(플릭 vs 천지인 B0/B1/B2)·중국어(9키 T9 vs 천지인+T1 성조)·몽골어(35키 vs 12키 모음조화)',
            '일상회화 채팅창(말풍선) / 산문·학술 문서작성(메모장) 뷰 전환 및 180/300/480 CPM 프리셋',
            '브라우저 IndexedDB 실시간 자동 저널링, 100% 원시 로그 재생 검증, JSON/CSV 내보내기',
            '사용자 로컬 폴더(%LOCALAPPDATA%\\Programs\\KeyComunicater) 설치 — 관리자 권한 불필요',
          ],
          reqs: 'Windows 10 / 11 x64 · Microsoft Edge WebView2 런타임 (.NET 9 자체 포함)',
          downloadLabel: 'KeyComunicater-0.2.1-win-x64.msi 다운로드',
          feedbackBtn: '사용 후기·오류 제보',
        },
        'ime-v0.1.1': {
          badge: 'v0.1.1 · Windows x64 MSI',
          name: '한글 2벌식 다국어 Windows IME',
          summary:
            '메모장, MS Word, 카카오톡, Chrome 등 일반 Windows 프로그램에서 익숙한 한글 2벌식 타건으로 일본어·중국어·몽골어를 직접 입력하는 독립 실행형 유틸리티입니다.',
          highlights: [
            '한글 2벌식 입력 → 일본어(가나·한자 471엔트리)·중국어(병음·Shift+1~5 성조·한자 842엔트리)·몽골어 키릴 35자 즉시 변환',
            '내장 테스트 입력창 및 전역 WH_KEYBOARD_LL 후킹 모드(포커스 비탈취 플로팅 후보창) 지원',
            '단축키: Ctrl+Alt+Space(IME 켜기/끄기), Ctrl+Alt+1/2/3(일/중/몽 전환), 숫자키 1~9(후보 선택)',
            '전역 후킹에 GetAsyncKeyState 및 비동기 SendInput 디스패치를 적용해 일반 Win32/웹 앱에서 안정 동작',
          ],
          reqs: 'Windows 10 / 11 x64 (.NET 9 자체 포함 · 별도 런타임 설치 불필요)',
          downloadLabel: 'Hangeul2SetIME-0.1.1-win-x64.msi 다운로드',
          feedbackBtn: '사용 후기·오류 제보',
        },
      },
      shaLabel: 'SHA-256',
      copyHashLabel: '해시 복사',
      copiedLabel: '복사됨',
      securityTitle: 'Android 사이드로딩 및 Windows SmartScreen 안내',
      securityBullets: [
        'APK와 두 .msi 설치 파일은 개인 연구·공개 시험을 위한 연구용 시험판입니다. 다운로드 후 SHA-256 해시로 파일 무결성을 검증할 수 있습니다.',
        'Windows SmartScreen 경고가 뜨면 [추가 정보] → [실행]을, Android 설치 경고가 뜨면 [이 출처 허용]을 선택해 설치할 수 있습니다.',
        'Android 키보드와 웹 시뮬레이터는 사용자가 명시적으로 동의(Opt-in)한 경우에만 입력 글자·대화 내용이 0% 제외된 순수 숫자 통계(타수·시간·백스페이스 수)를 익명으로 전송하며, 비밀번호 창과 기본 모드는 로컬에만 저장됩니다.',
      ],
    },
    feedback: {
      title: '글로벌 실시간 피드백 · 오류 제보 게시판',
      realtimeBadge: 'Firestore 실시간 연동',
      subtitle:
        '전세계 원어민 및 연구자분들이 앱을 내려받아 시험하신 뒤 오류, 발음·사전 매핑 개선 의견, 연구 협업 문의를 모국어로 자유롭게 남겨 주세요.',
      adminSignInBtn: '관리자 로그인 (Google)',
      adminSignedInPrefix: '관리자 인증됨',
      adminSignOutBtn: '로그아웃',
      notAdminError: (email, adminEmail) =>
        `로그인된 계정(${email})은 관리자 계정(${adminEmail})이 아닙니다.`,
      notConfiguredBanner: 'Firebase 웹 설정이 아직 연결되지 않았습니다.',
      errorPrefix: '오류: ',
      formTitle: '새 의견 · 오류 제보 작성',
      nicknameLabel: '작성자명 (1~30자)',
      nicknamePlaceholder: '예: 홍길동 / 다나카',
      categoryLabel: '분류',
      targetAppLabel: '대상 앱 · 자료',
      titleLabel: '제목 (2~100자)',
      titlePlaceholder: '핵심 내용을 짧게 적어 주세요',
      contentLabel: '내용 (5~2000자)',
      contentPlaceholder:
        '사용 기기(Android 폰 / Windows 11 등), 입력한 단어, 기대 동작이나 개선 아이디어를 적어 주세요. 개인 민감정보는 적지 마세요.',
      privateContactLabel: '회신 연락처 (선택 · 관리자만 비공개 열람)',
      privateContactPlaceholder: '답변 알림을 원하시면 이메일을 적으세요 (공개 게시판에 미노출)',
      submitBtn: '피드백 등록하기',
      submittingBtn: '등록 중…',
      submitSuccessNotice: '피드백이 안전하게 등록되었습니다. 감사합니다!',
      filterAll: '전체',
      totalCount: (n) => `총 ${n}건`,
      loadingPosts: '피드백 목록을 불러오는 중입니다…',
      emptyPosts: '아직 등록된 글이 없습니다. 첫 번째 체험 후기를 남겨 주세요!',
      authorPrefix: '작성자',
      justNow: '방금 전',
      hiddenBadge: '숨김 처리됨',
      viewPrivateContactBtn: '비공개 연락처 확인',
      manageAdminBtn: '답변 · 상태 관리',
      closeManageBtn: '편집 닫기',
      deleteBtn: '삭제',
      confirmDeleteMsg: (t) => `"${t}" 게시글을 삭제하시겠습니까?`,
      privateContactPrefix: '비공개 회신 연락처',
      noPrivateContact: '(남겨진 연락처 없음)',
      adminReplyTitle: 'AntigravitySoft 관리자 답변',
      statusEditLabel: '처리 상태',
      visibilityEditLabel: '공개 상태',
      publicLabel: '공개 유지',
      hiddenLabel: '숨김 처리',
      adminReplyInputLabel: '관리자 공식 답변 (비우면 답변 제거)',
      cancelBtn: '취소',
      saveAdminBtn: '답변·상태 저장',
      savingAdminBtn: '저장 중…',
      categories: {
        usage: '사용 문의',
        bug: '오류 신고',
        feature: '개선 제안',
        research: '연구·협업',
      },
      targetApps: {
        'android-apk': 'Android APK · 시스템 키보드',
        'web-pwa': 'Web PWA',
        'desktop-v0.2.0': 'PC 시뮬레이터 v0.2.0 (.msi)',
        'desktop-v0.2.1': 'PC 시뮬레이터 v0.2.1 (.msi)',
        'ime-v0.1.0': '한글 2벌식 IME v0.1.0 (.msi)',
        'ime-v0.1.1': '한글 2벌식 IME v0.1.1 (.msi)',
        paper: '학술 논문 · 벤치마크',
        general: '일반 · 기타',
      },
      statuses: {
        received: '접수',
        reviewing: '검토중',
        answered: '답변완료',
        closed: '종료',
      },
    },
    footer: {
      title: 'AntigravitySoft · Key Comunicater Project',
      subtitle: '공개 연구 시험판 포털 (Android APK · Windows MSI · 결정론적 KLM/Fitts 시뮬레이션 연구)',
      linkWebApp: '웹 시뮬레이터 (/app/)',
      linkPdf: '논문 PDF',
      linkReleases: 'GitHub Releases',
      linkLegacySites: 'Google Sites 안내',
      linkPrivacy: '개인정보처리방침',
    },
  },

  en: {
    pageTitle: 'AntigravitySoft · Key Comunicater Global Portal & Feedback Board',
    brandSub: 'Multilingual Cheonjiin & Hangul 2-Set Research Portal',
    nav: {
      intro: 'Overview',
      paper: 'Research Paper',
      downloads: 'Downloads & App',
      feedback: 'Feedback Board',
    },
    webAppCta: 'Launch Web Simulator (/app/)',
    hero: {
      badgePreview: 'Public Research Preview',
      badgeBenchmark: '27 Corpus Scripts · 207 Runs · 100% Exact Match',
      titleLine1: 'Type Japanese, Chinese & Mongolian',
      titleLine2: 'Using Familiar Korean Cheonjiin & 2-Set',
      description:
        'Key Comunicater investigates how speakers familiar with Hangul Cheonjiin (12-key mobile) and Hangul 2-Set (PC keyboard) can type Japanese, Chinese, and Mongolian—and compare efficiency quantitatively against native layouts (12-key Flick, 9-key Pinyin, 35-key Cyrillic)—without memorizing foreign layouts from scratch.',
      ctaDownloads: 'Download Mobile APK & Windows Apps',
      ctaWebApp: 'Try Instant Web / Mobile PWA',
      ctaFeedback: 'Join Feedback Board',
      testerCalloutTitle: 'Call for Native Speakers Worldwide (JA · ZH · MN · EN)',
      testerCalloutBody:
        'We invite native speakers of Japanese, Chinese, Mongolian, and global researchers to install the Android APK on your own phone (or try the Web PWA) and share candid feedback on phonetic intuitiveness, candidate ranking, missing vocabulary, and bugs in your native language.',
      testerCalloutBtn: 'Post Native Feedback',
      capabilities: [
        {
          title: 'Japanese (Cheonjiin vs 12-Key Flick · PC 2-Set vs Romaji)',
          desc: 'Supports voiced/voiceless separation (ㄱ→が-row, ㅋ→か-row), eager vowel mapping, coda conventions (ㅇ→ん, ㅅ→っ), topic particle separation (/wa/→は), and B0/B1/B2 initial-consonant indexing.',
        },
        {
          title: 'Chinese (Cheonjiin + T1 Tone Cycle vs 9-Key T9 · PC 2-Set vs Pinyin)',
          desc: 'Supports tone-omitted typing plus bottom-right T1 tone cycling (1→2→3→4→1 with untoned syllable isolation) and PC Shift+1..5 tone keys to quantify homophone disambiguation.',
        },
        {
          title: 'Mongolian (Vowel-Harmony 12-Key vs 35-Key Cyrillic)',
          desc: 'Uses Hangul Heaven(ㆍ)·Earth(ㅡ)·Human(ㅣ) vowel harmony to bijectively map all 35 Cyrillic letters onto 12 large 15.0 mm keys with zero layout collisions.',
        },
        {
          title: 'Real Android System Keyboard (APK) & Windows Global IME (MSI)',
          desc: 'Install our Flutter Android APK to use Cheonjiin directly inside LINE, WeChat, Telegram, or Chrome—or try the standalone Windows x64 hook IME.',
        },
      ],
      companyTitle: 'About AntigravitySoft & Public Roadmap',
      companyBody:
        'This portal hosts AntigravitySoft’s external software previews and research publications. Our upcoming family-to-elderly automatic photo sharing platform is currently in the planning stage and will be announced separately when finalized.',
      legacySiteLabel: 'Legacy Google Sites Notice',
      disclosureTitle: 'Research Scope & Preview Disclosure',
      disclosureItems: [
        'Published quantitative metrics (KSPC, thumb distance in mm, Fitts’ Law time) come from deterministic KLM/Fitts geometric models over bundled dictionaries (in-vocabulary ceiling). Native speaker field evaluations are now open.',
        'All .apk and .msi installers are unsigned personal research previews distributed without app-store review; the Korean manuscript is an open research draft prior to journal peer review.',
      ],
    },
    paper: {
      statusBadge: 'Research Draft · Simulation Report (2026-11-20)',
      title:
        'Design and Quantitative Efficiency Comparison of Multilingual Input Systems (Japanese, Chinese, Mongolian) Based on Hangul Cheonjiin and 2-Set Keyboards in Chat and Document Contexts',
      authors: 'Authors: Key Comunicater Research Team (AntigravitySoft)',
      openHtmlBtn: 'Read Full Web Paper',
      downloadPdfBtn: 'PAPER_KR.pdf (436 KB)',
      highlights: [
        {
          badge: 'Japanese (Mobile)',
          headline: '2.82 KSPC · Fitts 22.29 s (vs Flick 21.92 s, Δ 0.37 s)',
          body: 'While raw typing favors Flick (2.08 vs 5.64 KSPC), adding word prediction (B1: 3.47 KSPC) and top-5 initial-consonant indexing (B2) cuts Cheonjiin thumb travel to 2,158.3 mm and predicted time to 22.29 s—virtually matching Flick baseline (21.92 s).',
        },
        {
          badge: 'Chinese (Mobile T1 + PC 2-Set)',
          headline: 'Mobile T1+B1 5.30 KSPC · PC 2-Set 3.02 vs 3.31 KSPC',
          body: 'Explicit T1 tone cycling adds +2.32 KSPC on average (7.30 vs 4.98), largely offset by B1 prefix selection (5.30 KSPC / 32.73 s). On PC, Hangul 2-Set beats QWERTY Pinyin in both untoned (3.02 vs 3.31) and Shift+1..5 toned modes (3.93 vs 4.22).',
        },
        {
          badge: 'Mongolian (Harmony 12-Key)',
          headline: '15.0 mm Keys (3× Wider) · B1 14.43 s vs 35-Key 14.10 s',
          body: 'Bijective 3-vowel harmony mapping puts all 35 Cyrillic characters on 15.0 mm targets—3× wider than 35-key layouts (5.0 mm)—achieving nearly identical predicted speed (14.43 s vs 14.10 s) with dramatically larger touch targets.',
        },
      ],
      chartsSectionTitle: 'Benchmark Visualization Charts (SVG)',
      chartTitles: [
        'Mobile KSPC by Input Mode',
        'Mean Thumb Travel Distance per Script (mm)',
        'Chat vs Document Fitts Predicted Time (s)',
        'PC Hangul 2-Set IME vs Native Layouts (KSPC)',
      ],
      openOriginalLabel: 'Open SVG',
      datasetSectionTitle: 'Research Manuscript & Reproducibility Dataset (SHA-256)',
      tableHeaders: {
        resource: 'Resource',
        filename: 'Filename',
        size: 'Size',
        sha256: 'SHA-256',
        link: 'Link',
      },
      openLinkLabel: 'Open/Download',
      mirrorLinkLabel: 'GitHub',
      researchFileLabels: [
        'Korean Research Paper PDF (Print Ready)',
        'Web Paper Viewer (with SVG Charts)',
        'Paper Source Markdown (KR)',
        'Paper LaTeX Source',
        'All 207 Benchmark Runs (CSV)',
        'Summary Aggregations (JSON)',
      ],
    },
    downloads: {
      title: 'Download Mobile & Desktop Research Previews',
      subtitle:
        'Download the Android phone app (.apk) or Windows x64 installers (.msi) directly from our public GitHub Releases mirror.',
      releaseRepoBtn: 'View GitHub Release v0.2.1',
      androidBadge: 'Install on Real Phone · Android System IME (v0.1.3)',
      androidName: 'Key Comunicater Android Mobile App + System Keyboard (Flutter APK)',
      androidSummary:
        'Install directly on your Android smartphone to practice inside the interactive Cheonjiin lab or enable the system-wide keyboard in Android Settings to type Japanese, Chinese, Mongolian, and Korean inside any messaging or browser app.',
      androidHighlights: [
        '100% on-device offline conversion + optional zero-text research telemetry (0% typed chars/chat, passwords skipped — sends numeric keystroke counts only when you opt in)',
        'Instant 5-language UI switcher (KO · EN · JA · ZH · MN) with real-time KSPC and practice prompts',
        'Full Android InputMethodService: supports JA, ZH (T1 tone cycling + untoned isolation), MN 12-key harmony, and KO',
        'Two-button guided activation right from the System IME tab inside the app',
      ],
      androidReqs: 'Android 7.0+ Phone or Tablet · Offline local IME (opt-in numeric telemetry only) · ~45 MB free space',
      androidInstallTitle: '3-Step Android Installation Guide',
      androidInstallSteps: [
        '1) Tap the button below on your phone to download KeyComunicater-0.1.3-android.apk.',
        '2) Open the downloaded APK and allow “Install unknown apps” for your browser/Files app if prompted.',
        '3) Launch Key Comunicater, open the “System IME” tab, tap Step 1 (Enable) then Step 2 (Select) to type in any app.',
      ],
      androidDownloadBtn: 'Download KeyComunicater-0.1.3-android.apk',
      androidFeedbackBtn: 'Report Mobile Feedback',
      pwaTitle: 'No-Install Option: Run Immediately in Any Phone or PC Browser (Web PWA)',
      pwaBody:
        'On iPhone (Safari) or desktop without installing binaries, launch the live Web Simulator (/app/). Choosing “Add to Home Screen” installs it as an offline-capable Progressive Web App.',
      pwaOpenBtn: 'Open Web App (/app/)',
      pwaFeedbackBtn: 'Send Web App Feedback',
      windowsSectionTitle: 'Windows 10 / 11 Desktop Simulator & Standalone 2-Set IME (.msi)',
      windowsArtifacts: {
        'desktop-v0.2.1': {
          badge: 'v0.2.1 · Windows x64 MSI',
          name: 'Key Comunicater PC Simulator & Research Lab',
          summary:
            'Dual-phone emulator comparing Cheonjiin vs native layouts across JA/ZH/MN, chat/document view modes, PC 2-Set lab, and interactive 27-script academic benchmark dashboard.',
          highlights: [
            'JA (Flick vs Cheonjiin B0/B1/B2), ZH (9-Key T9 vs T1 Tone), MN (35-Key vs 12-Key Harmony)',
            'Chat bubble / Prose document view modes with 180 / 300 / 480 CPM speed presets',
            'IndexedDB auto-journaling, raw log replay verification, and JSON/CSV export',
            'Per-user %LOCALAPPDATA% installation — no Administrator rights required',
          ],
          reqs: 'Windows 10 / 11 x64 · Microsoft Edge WebView2 Runtime (Self-contained .NET 9)',
          downloadLabel: 'Download KeyComunicater-0.2.1-win-x64.msi',
          feedbackBtn: 'Leave Feedback',
        },
        'ime-v0.1.1': {
          badge: 'v0.1.1 · Windows x64 MSI',
          name: 'Hangeul 2-Set Multilingual Windows IME',
          summary:
            'Standalone utility allowing Hangul 2-Set touch-typists to type Japanese, Chinese (Pinyin + Shift+1..5 tones), and Mongolian Cyrillic in Notepad, MS Word, KakaoTalk, or Chrome.',
          highlights: [
            'Real-time conversion: JA (471 entries), ZH (842 hanzi entries + tone lock), MN (35 Cyrillic letters)',
            'Built-in sandbox editor plus global WH_KEYBOARD_LL hook with non-focus-stealing candidate window',
            'Hotkeys: Ctrl+Alt+Space (toggle IME), Ctrl+Alt+1/2/3 (JA/ZH/MN), keys 1–9 (select candidate)',
            'Async SendInput dispatch & GetAsyncKeyState handling for clean global compatibility',
          ],
          reqs: 'Windows 10 / 11 x64 (Self-contained .NET 9)',
          downloadLabel: 'Download Hangeul2SetIME-0.1.1-win-x64.msi',
          feedbackBtn: 'Leave Feedback',
        },
      },
      shaLabel: 'SHA-256',
      copyHashLabel: 'Copy SHA-256',
      copiedLabel: 'Copied',
      securityTitle: 'Android Sideloading & Windows SmartScreen Notice',
      securityBullets: [
        'Both the Android APK and Windows .msi binaries are unsigned research previews. Always verify the SHA-256 checksum after downloading.',
        'On Windows SmartScreen prompts, click [More info] → [Run anyway]. On Android, allow installation from your browser or Files app.',
        'Both the Android IME and Web Simulator work 100% locally by default; only if you explicitly opt in do they upload anonymous zero-text numeric counters (keystrokes, active ms, backspaces — 0% typed text or password fields).',
      ],
    },
    feedback: {
      title: 'Global Real-Time Feedback & Native Tester Board',
      realtimeBadge: 'Cloud Firestore Live',
      subtitle:
        'Test our Android app, Web PWA, or Windows IME and post bugs, phonetic mapping suggestions, missing words, or research questions in your native language.',
      adminSignInBtn: 'Admin Sign-In (Google)',
      adminSignedInPrefix: 'Admin Verified',
      adminSignOutBtn: 'Sign Out',
      notAdminError: (email, adminEmail) =>
        `Signed-in account (${email}) does not match the project admin (${adminEmail}).`,
      notConfiguredBanner: 'Firebase Web configuration is not connected yet.',
      errorPrefix: 'Error: ',
      formTitle: 'Submit Feedback or Bug Report',
      nicknameLabel: 'Display Name (1–30 chars)',
      nicknamePlaceholder: 'e.g., Kenji / Lin / Batbayar',
      categoryLabel: 'Category',
      targetAppLabel: 'Target App / Resource',
      titleLabel: 'Subject (2–100 chars)',
      titlePlaceholder: 'Brief summary of your observation',
      contentLabel: 'Details (5–2000 chars)',
      contentPlaceholder:
        'Include your device (e.g., Android 14 / iPhone / Windows 11), input phrase, and expected behavior or suggestion. Please avoid personal sensitive data.',
      privateContactLabel: 'Private Reply Contact (Optional · Admin-only)',
      privateContactPlaceholder: 'Optional email for follow-up (never shown publicly)',
      submitBtn: 'Submit Feedback',
      submittingBtn: 'Submitting…',
      submitSuccessNotice: 'Feedback submitted successfully. Thank you for participating!',
      filterAll: 'All',
      totalCount: (n) => `${n} posts`,
      loadingPosts: 'Loading feedback posts…',
      emptyPosts: 'No posts yet. Be the first native tester to share feedback!',
      authorPrefix: 'By',
      justNow: 'Just now',
      hiddenBadge: 'Hidden',
      viewPrivateContactBtn: 'View Private Contact',
      manageAdminBtn: 'Reply · Moderate',
      closeManageBtn: 'Close Editor',
      deleteBtn: 'Delete',
      confirmDeleteMsg: (t) => `Delete feedback post "${t}"?`,
      privateContactPrefix: 'Private reply contact',
      noPrivateContact: '(No contact provided)',
      adminReplyTitle: 'Official Reply from AntigravitySoft',
      statusEditLabel: 'Status',
      visibilityEditLabel: 'Visibility',
      publicLabel: 'Public',
      hiddenLabel: 'Hidden',
      adminReplyInputLabel: 'Official Admin Reply (clear to remove)',
      cancelBtn: 'Cancel',
      saveAdminBtn: 'Save Changes',
      savingAdminBtn: 'Saving…',
      categories: {
        usage: 'Usage Question',
        bug: 'Bug Report',
        feature: 'Mapping / Feature Idea',
        research: 'Research & Study',
      },
      targetApps: {
        'android-apk': 'Android APK · system keyboard',
        'web-pwa': 'Web PWA',
        'desktop-v0.2.0': 'PC Simulator v0.2.0 (.msi)',
        'desktop-v0.2.1': 'PC Simulator v0.2.1 (.msi)',
        'ime-v0.1.0': 'Hangeul 2-Set IME v0.1.0 (.msi)',
        'ime-v0.1.1': 'Hangeul 2-Set IME v0.1.1 (.msi)',
        paper: 'Research Paper · Benchmarks',
        general: 'General / Other',
      },
      statuses: {
        received: 'Received',
        reviewing: 'Reviewing',
        answered: 'Answered',
        closed: 'Closed',
      },
    },
    footer: {
      title: 'AntigravitySoft · Key Comunicater Project',
      subtitle: 'Public Research Preview Portal (Android APK · Windows MSI · Deterministic KLM/Fitts Study)',
      linkWebApp: 'Web Simulator (/app/)',
      linkPdf: 'Paper PDF',
      linkReleases: 'GitHub Releases',
      linkLegacySites: 'Google Sites Notice',
      linkPrivacy: 'Privacy Policy',
    },
  },

  ja: {
    pageTitle: 'AntigravitySoft · Key Comunicater 公式ポータル＆フィードバック掲示板',
    brandSub: 'ハングル天地人・2バル式 多言語入力研究ポータル',
    nav: {
      intro: 'プロジェクト概要',
      paper: '研究論文',
      downloads: 'アプリダウンロード',
      feedback: 'フィードバック掲示板',
    },
    webAppCta: 'Webシミュレータを試す (/app/)',
    hero: {
      badgePreview: '公開研究プレビュー版',
      badgeBenchmark: '27コーパス・207試行・原文100%一致検証',
      titleLine1: '韓国語「天地人・2バル式」だけで',
      titleLine2: '日本語・中国語・モンゴル語を入力する',
      description:
        'Key Comunicaterは、現地の多言語キーボード配列（日本語12キーフリック、中国語9キー、モンゴル語35キー）を新たに暗記せず、韓国語話者が慣れ親しんだ天地人12キー（モバイル）と2バル式（PC）の発音ルールだけで日本語・中国語・モンゴル語を入力・定量比較する研究ソフトウェアです。',
      ctaDownloads: 'Android APK・Windowsアプリを入手',
      ctaWebApp: 'ブラウザ / PWAで今すぐ試す',
      ctaFeedback: '日本語話者として意見を送る',
      testerCalloutTitle: '日本語ネイティブ話者の実機テスト・評価を募集しています',
      testerCalloutBody:
        'ご自身のAndroidスマートフォンにFlutterアプリ（.apk）をインストールするか、Webシミュレータをお試しの上、仮名マッピングの自然さや漢字変換候補の順位について日本語のまま掲示板へご意見をお寄せください。',
      testerCalloutBtn: 'フィードバック掲示板へ',
      capabilities: [
        {
          title: '日本語（天地人12キー vs 12キーフリック・PCローマ字）',
          desc: '清音/濁音分離（ㄱ→が行、ㅋ→か行）、終声約束（ㅇ→ん、ㅅ→っ）、主題助詞(/wa/→は)、およびB0/B1/B2初声省略予測を比較できます。',
        },
        {
          title: '中国語（天地人 + T1声調キー vs 9キーT9・PCピンイン）',
          desc: '声調省略入力に加え、右下のT1声調循環キー（1〜4声・無声調音節の隔離処理）とPC Shift+1〜5声調入力による同音語絞り込み効果を計測します。',
        },
        {
          title: 'モンゴル語（母音調和12キー vs 35キーキリル配列）',
          desc: '天地人（ㆍ・ㅡ・ㅣ）の母音調和原理でキリル文字35字を衝突なく12個の大キー（幅15.0 mm）に1対1で全単射配置します。',
        },
        {
          title: '実機スマホ用AndroidシステムIME (.apk) ＆ Windows IME (.msi)',
          desc: 'LINE・Chrome・メモ帳などでそのまま打てるAndroidシステムキーボード付きFlutterアプリ(.apk)とWindows全域フックIME(.msi)を公開しています。',
        },
      ],
      companyTitle: 'AntigravitySoft 公開状況のご案内',
      companyBody:
        '本サイトはAntigravitySoftの研究公開および試験版配布の公式ポータルです。高齢者向け家族写真共有プラットフォームは現在企画段階のため、本ページとは分けて順次ご案内いたします。',
      legacySiteLabel: '旧 Google Sites 案内ページ',
      disclosureTitle: '研究範囲と試験版に関する正直な告知',
      disclosureItems: [
        '掲載されている定量指標（KSPC・親指移動距離・Fitts時間）は、内蔵辞書を用いた決定論的KLM/Fittsモデル計算値（辞書内上限評価）であり、現在ネイティブ話者による実機試験協力を募集しています。',
        'すべてのAndroid .apkおよびWindows .msiはストア未申請の無署名研究プレビュー版であり、論文は学術誌査読前の研究ドラフトです。',
      ],
    },
    paper: {
      statusBadge: '研究ドラフト・シミュレーション完了報告 (2026-11-20)',
      title:
        'ハングル天地人・2バル式に基づく多言語（日本語・中国語・モンゴル語）入力体系の設計およびチャット・文書作成環境における定量的効率比較研究',
      authors: '著者: Key Comunicater 研究チーム (AntigravitySoft)',
      openHtmlBtn: 'Web版論文をすべて読む',
      downloadPdfBtn: 'PAPER_KR.pdf (436 KB, 韓国語)',
      highlights: [
        {
          badge: '日本語（モバイル）',
          headline: '2.82 KSPC · Fitts 22.29秒（フリック21.92秒と0.37秒差）',
          body: '単純入力（B0: 5.64 KSPC）ではフリック（2.08 KSPC）が有利ですが、単語予測（B1: 3.47 KSPC）と上位5候補初声省略（B2）を組み合わせることで親指移動距離2,158.3 mm・22.29秒となり、フリック基準（21.92秒）とほぼ同等になりました。',
        },
        {
          badge: '中国語（モバイルT1＋PC 2バル式）',
          headline: 'モバイル 5.30 KSPC · PC 3.02 vs 3.31 KSPC',
          body: 'T1声調キーは1音節あたり平均+2.32 KSPCを追加しますが、B1先頭予測により5.30 KSPC（32.73秒）まで短縮されます。PC環境では声調省略（3.02 vs 3.31）およびShift+1〜5声調指定（3.93 vs 4.22）の両方でQWERTYピンインを上回りました。',
        },
        {
          badge: 'モンゴル語（母音調和12キー）',
          headline: '15.0 mm キー幅（3倍） · B1 14.43秒 vs 35キー 14.10秒',
          body: '3母音調和マッピングにより、35キー配列（キー幅5.0 mm）の3倍となる15.0 mmの広いキー幅を確保しながら、予測あり条件で14.43秒（vs 14.10秒）という近接した速度を達成しました。',
        },
      ],
      chartsSectionTitle: 'ベンチマーク可視化チャート（SVG原本）',
      chartTitles: [
        'モバイル入力方式別 KSPC（1文字あたりの打鍵数）',
        'スクリプト平均親指移動距離 (mm)',
        'チャット vs 文書作成 Fitts予測時間 (秒)',
        'PCハングル2バル式IME vs 標準配列 KSPC',
      ],
      openOriginalLabel: '拡大表示',
      datasetSectionTitle: '研究論文ファイルおよび再現データセット（SHA-256検証済み）',
      tableHeaders: {
        resource: '資料',
        filename: 'ファイル名',
        size: 'サイズ',
        sha256: 'SHA-256',
        link: 'リンク',
      },
      openLinkLabel: '開く/保存',
      mirrorLinkLabel: 'GitHub',
      researchFileLabels: [
        '研究論文 PDF（印刷用・韓国語）',
        '論文 Webビューア（SVGチャート付き）',
        '論文 Markdown 原文',
        '論文 LaTeX ソース',
        '全207試行ベンチマーク生データ CSV',
        '言語・ジャンル別集計 JSON',
      ],
    },
    downloads: {
      title: 'スマホ実機アプリ・PC研究ツールのダウンロード',
      subtitle:
        '公開リリース（GitHub Releases）からAndroidインストール用APKおよびWindows x64インストーラ（.msi）を直接取得できます。',
      releaseRepoBtn: 'GitHub Release v0.2.1 を見る',
      androidBadge: 'スマホ実機用 · AndroidシステムIME内蔵 (v0.1.3)',
      androidName: 'Key Comunicater Androidモバイルアプリ＋システムキーボード (Flutter APK)',
      androidSummary:
        'Android端末にインストールすると、アプリ内の多言語体験ラボだけでなく、Android「設定 → キーボード」で有効化してLINE・Chrome・メモ帳など任意のアプリから日本語・中国語・モンゴル語を入力できます。',
      androidHighlights: [
        '辞書検索・文字変換は100%端末内オフライン ＋ 同意時のみ無文字の数値統計を送信（会話・パスワードは0%・完全除外）',
        'アプリ内5言語切替（韓国語・英語・日本語・中国語・モンゴル語）＆ リアルタイムKSPC計測対応',
        '実システムキーボード(InputMethodService)内蔵：JA / ZH(T1声調・無声調隔離) / MN 12キー / KO対応',
        'アプリ内「システムIME」タブの2つのボタンだけで簡単にキーボード有効化・切替',
      ],
      androidReqs: 'Android 7.0以上のスマホ・タブレット（端末内変換 · 同意時のみ数値統計送信 · 空き約45 MB）',
      androidInstallTitle: 'Androidスマートフォン 3ステップ導入手順',
      androidInstallSteps: [
        '1) 下のボタンから KeyComunicater-0.1.3-android.apk をスマートフォンにダウンロードします。',
        '2) ダウンロードしたAPKを開き、表示されたらブラウザ等の「この提供元のアプリを許可」をオンにしてインストールします。',
        '3) アプリを開き「システムIME」タブで「1. 設定で有効にする」→「2. キーボードを選択」を押すと全アプリで使えます。',
      ],
      androidDownloadBtn: 'KeyComunicater-0.1.3-android.apk をダウンロード',
      androidFeedbackBtn: 'スマホ版の感想を送る',
      pwaTitle: 'インストール不要：iPhone・ブラウザですぐ試せる Web PWA 版',
      pwaBody:
        'iPhone（Safari）やPCブラウザ上でそのまま試したい場合は、Webシミュレータ（/app/）をご利用ください。スマホブラウザの「ホーム画面に追加」でアプリのように動作します。',
      pwaOpenBtn: 'Webアプリを開く (/app/)',
      pwaFeedbackBtn: 'Web版の意見を送る',
      windowsSectionTitle: 'Windows 10 / 11 デスクトップ研究アプリ ＆ 2バル式IME (.msi)',
      windowsArtifacts: {
        'desktop-v0.2.1': {
          badge: 'v0.2.1 · Windows x64 MSI',
          name: 'Key Comunicater PC シミュレータ・研究ラボ',
          summary:
            '日本語・中国語・モンゴル語のスマホ比較シミュレータ、チャット/文書ビュー切替、PC 2バル式比較実験、27種論文ベンチマークを統合したWindowsアプリです。',
          highlights: [
            '日本語（フリック vs 天地人 B0/B1/B2）、中国語（9キー vs T1声調）、モンゴル語（35キー vs 12キー）',
            'チャット形式・長文メモ形式の切替と 180 / 300 / 480 CPM 速度プリセット',
            'IndexedDB自動保存、生ログ100%再生検証、JSON/CSVエクスポート機能',
            '%LOCALAPPDATA% ユーザー領域インストール（管理者権限不要）',
          ],
          reqs: 'Windows 10 / 11 x64 · Microsoft Edge WebView2 ランタイム',
          downloadLabel: 'KeyComunicater-0.2.1-win-x64.msi をダウンロード',
          feedbackBtn: '意見・不具合を報告',
        },
        'ime-v0.1.1': {
          badge: 'v0.1.1 · Windows x64 MSI',
          name: 'ハングル2バル式 多言語 Windows IME',
          summary:
            'メモ帳・MS Word・Chromeなど一般のWindowsソフト上で、韓国語2バル式キー入力により日本語・中国語・モンゴル語を直接入力できる実験用IMEです。',
          highlights: [
            '2バル式入力から日本語（471語）・中国語（842語+Shift声調）・モンゴル語キリル35字へ即座に変換',
            'フォーカスを奪わないフローティング変換候補ウィンドウ＆グローバルフック搭載',
            'ショートカット: Ctrl+Alt+Space (ON/OFF)、Ctrl+Alt+1/2/3 (日/中/蒙)、数字キー1〜9 (候補選択)',
            'GetAsyncKeyStateおよび非同期SendInputによる安定したWindowsアプリ互換性',
          ],
          reqs: 'Windows 10 / 11 x64 (.NET 9 内蔵・追加導入不要)',
          downloadLabel: 'Hangeul2SetIME-0.1.1-win-x64.msi をダウンロード',
          feedbackBtn: '意見・不具合を報告',
        },
      },
      shaLabel: 'SHA-256',
      copyHashLabel: 'コピー',
      copiedLabel: 'コピー完了',
      securityTitle: 'AndroidインストールおよびWindows SmartScreenについて',
      securityBullets: [
        'APKとMSIは研究公開用の無署名プレビュー版です。ダウンロード後に上記のSHA-256ハッシュで完全性を確認できます。',
        'WindowsでSmartScreen警告が出た場合は「詳細情報」→「実行」、Androidでは提供元のインストール許可をオンにして導入してください。',
        'Androidアプリ・Webシミュレータは標準では端末内のみに保存され、明示的に同意（Opt-in）した場合のみ、文字・会話内容を0%含む純粋な数値統計（打鍵数・時間・BackSpace数）を匿名送信します（パスワード欄は自動除外）。',
      ],
    },
    feedback: {
      title: '多言語リアルタイムフィードバック掲示板（日本語投稿OK）',
      realtimeBadge: 'Cloud Firestore リアルタイム連携',
      subtitle:
        '実際にスマホ版やWeb版・Windows版をお試しいただき、発音対応の違和感・変換候補の順番・バグなどをぜひ日本語でお知らせください。',
      adminSignInBtn: '管理者ログイン (Google)',
      adminSignedInPrefix: '管理者認証済み',
      adminSignOutBtn: 'ログアウト',
      notAdminError: (email, adminEmail) =>
        `現在のアカウント（${email}）は管理者（${adminEmail}）ではありません。`,
      notConfiguredBanner: 'Firebase接続設定がまだ有効になっていません。',
      errorPrefix: 'エラー: ',
      formTitle: 'ご意見・バグ報告を投稿する',
      nicknameLabel: 'お名前 / ハンドル名 (1〜30文字)',
      nicknamePlaceholder: '例：田中 / TestUser',
      categoryLabel: 'カテゴリー',
      targetAppLabel: '対象のアプリ・資料',
      titleLabel: '件名 (2〜100文字)',
      titlePlaceholder: '要点をご記入ください',
      contentLabel: '内容 (5〜2000文字)',
      contentPlaceholder:
        'ご利用端末（Androidスマホ / iPhone / Windowsなど）、入力した語句、期待する動作や改善案をご記入ください。個人情報は書かないようお願いします。',
      privateContactLabel: '返信先メール等（任意・管理者のみ非公開閲覧）',
      privateContactPlaceholder: '個別返信をご希望の場合のみ入力（一般公開されません）',
      submitBtn: 'フィードバックを送信',
      submittingBtn: '送信中…',
      submitSuccessNotice: 'ご意見を登録いたしました。ご協力ありがとうございます！',
      filterAll: 'すべて',
      totalCount: (n) => `全 ${n} 件`,
      loadingPosts: '投稿一覧を読み込み中…',
      emptyPosts: 'まだ投稿がありません。最初のご意見をお待ちしております！',
      authorPrefix: '投稿者',
      justNow: 'たった今',
      hiddenBadge: '非表示',
      viewPrivateContactBtn: '非公開連絡先を確認',
      manageAdminBtn: '返信・ステータス管理',
      closeManageBtn: '編集を閉じる',
      deleteBtn: '削除',
      confirmDeleteMsg: (t) => `投稿「${t}」を削除してもよろしいですか？`,
      privateContactPrefix: '非公開返信先',
      noPrivateContact: '（連絡先未記入）',
      adminReplyTitle: 'AntigravitySoft 管理者からの返信',
      statusEditLabel: 'ステータス',
      visibilityEditLabel: '公開設定',
      publicLabel: '公開',
      hiddenLabel: '非表示',
      adminReplyInputLabel: '公式返信（空欄で返信削除）',
      cancelBtn: 'キャンセル',
      saveAdminBtn: '保存する',
      savingAdminBtn: '保存中…',
      categories: {
        usage: '使い方の質問',
        bug: '不具合報告',
        feature: '改善・辞書提案',
        research: '研究・共同テスト',
      },
      targetApps: {
        'android-apk': 'Android APK · システムキーボード',
        'web-pwa': 'Web PWA',
        'desktop-v0.2.0': 'PCシミュレータ v0.2.0 (.msi)',
        'desktop-v0.2.1': 'PCシミュレータ v0.2.1 (.msi)',
        'ime-v0.1.0': '2バル式多言語IME v0.1.0 (.msi)',
        'ime-v0.1.1': '2バル式多言語IME v0.1.1 (.msi)',
        paper: '学術論文・ベンチマーク',
        general: '全般・その他',
      },
      statuses: {
        received: '受付済み',
        reviewing: '確認中',
        answered: '返信済み',
        closed: '完了',
      },
    },
    footer: {
      title: 'AntigravitySoft · Key Comunicater Project',
      subtitle: '公開研究プレビュー（Android APK · Windows MSI · 決定論的KLM/Fitts比較研究）',
      linkWebApp: 'Webシミュレータ (/app/)',
      linkPdf: '論文 PDF',
      linkReleases: 'GitHub Releases',
      linkLegacySites: '旧 Google Sites',
      linkPrivacy: 'プライバシーポリシー',
    },
  },

  zh: {
    pageTitle: 'AntigravitySoft · Key Comunicater 官方网站与实时反馈板',
    brandSub: '韩文天地人·二拼多语言输入研究门户',
    nav: {
      intro: '项目简介',
      paper: '研究论文',
      downloads: '应用下载',
      feedback: '反馈留言板',
    },
    webAppCta: '在线试用模拟器 (/app/)',
    hero: {
      badgePreview: '公开研究测试版 (Research Preview)',
      badgeBenchmark: '27 组语料 · 207 次仿真 · 原文 100% 匹配',
      titleLine1: '无需重新死记外国键盘布局',
      titleLine2: '用韩文天地人·二拼输入中文、日语与蒙古语',
      description:
        'Key Comunicater 研究如何让熟悉韩文天地人（12 键手机端）与二拼（电脑端）的用户，仅凭直观读音即可直接输入日语、中文与蒙古语，并与原生九宫格、滑动键盘或 35 键布局进行 KSPC 与人体工学对比评测。',
      ctaDownloads: '下载手机 APK · 电脑安装版',
      ctaWebApp: '浏览器 / 手机 PWA 直接体验',
      ctaFeedback: '提交母语测试反馈',
      testerCalloutTitle: '诚邀中文、日语、蒙古语及全球母语测试者参与',
      testerCalloutBody:
        '欢迎将 Android 应用（.apk）安装到您的手机上，或直接打开网页体验版进行实际输入测试，并在留言板用中文（或您熟悉的语言）告诉我们声调手势、候选词排序与词库体验！',
      testerCalloutBtn: '前往反馈留言板',
      capabilities: [
        {
          title: '中文（天地人 + T1 声调循环键 vs 九宫格拼音 · 电脑二拼 vs QWERTY）',
          desc: '同时支持省略声调基准输入与右下角 T1 声调循环（1→2→3→4→1 且未标调音节自动隔离防串调），以及电脑端 Shift+1~5 标调测试。',
        },
        {
          title: '日语（天地人 vs 12 键滑动 Flick · 电脑二拼 vs 罗马音）',
          desc: '清浊音直观分组（ㄱ→が行，ㅋ→か行）、鼻音与促音韵尾（ㅇ→ん，ㅅ→っ）及 B0/B1/B2 首字母联想效率对比。',
        },
        {
          title: '蒙古语（元音和谐 12 键 vs 35 键西里尔）',
          desc: '借助天(ㆍ)·地(ㅡ)·人(ㅣ) 元音和谐体系将全部 35 个西里尔字母无冲突映射至 12 个 15.0 mm 宽大按键。',
        },
        {
          title: '真机 Android 系统输入法 (.apk) 与 Windows 全局 IME (.msi)',
          desc: '提供可在微信、LINE、Telegram、浏览器等手机全应用使用的 Flutter 系统输入法 APK，以及 Windows 全局二拼多语言 IME。',
        },
      ],
      companyTitle: 'AntigravitySoft 开发与公开状态',
      companyBody:
        '本网站为 AntigravitySoft 对外发布软件试验版与学术成果的官方门户。面向家庭与长辈的自动照片共享平台目前尚处于策划阶段，正式推出前将另行公告。',
      legacySiteLabel: '原 Google Sites 引导页',
      disclosureTitle: '研究范围与测试版声明',
      disclosureItems: [
        '当前公开的 KSPC、拇指移动距离(mm)及 Fitts 预测耗时数据均来自基于内置词库的确定性 KLM/Fitts 仿真计算（词库内上限评估），目前正在征集母语用户实测。',
        '所有 .apk 与 .msi 文件均为未经应用商店上架签名的研究测试版，学术论文亦处于期刊投稿前的公开研究草稿阶段。',
      ],
    },
    paper: {
      statusBadge: '研究草稿 · 仿真评估完成版 (2026-11-20)',
      title:
        '基于韩文天地人及二拼输入法的多语言（日语、中文、蒙古语）输入体系设计与聊天/文档场景定量效率对比研究',
      authors: '作者：Key Comunicater 研究团队 (AntigravitySoft)',
      openHtmlBtn: '在线阅读全文 (HTML)',
      downloadPdfBtn: 'PAPER_KR.pdf (436 KB, 韩文)',
      highlights: [
        {
          badge: '中文（手机 T1+B1 与电脑二拼）',
          headline: '手机 T1+B1 5.30 KSPC · 电脑二拼 3.02 vs 3.31 KSPC',
          body: '手机端逐字 T1 循环标调平均增加 2.32 KSPC，但配合 B1 前缀早选可压低至 5.30 KSPC（32.73 秒）；电脑端无论是省略声调（3.02 vs 3.31）还是 Shift+1~5 标调（3.93 vs 4.22），韩文二拼均优于标准 QWERTY 拼音。',
        },
        {
          badge: '日语（手机天地人 B2 vs 12 键滑动 Flick）',
          headline: '2.82 KSPC · 22.29 秒（仅差 Flick 0.37 秒）',
          body: '引入真实前 5 候选初声索引竞争(B2)后，天地人拇指移动距离降至 2,158.3 mm，预测耗时 22.29 秒，基本追平日语原生 Flick 基线（2,037.3 mm · 21.92 秒）。',
        },
        {
          badge: '蒙古语（元音和谐 12 键）',
          headline: '15.0 mm 大按键（3 倍宽） · B1 14.43 秒 vs 35 键 14.10 秒',
          body: '通过三元音和谐双向映射，12 个按键（15.0 mm）拥有 35 键布局（5.0 mm）三倍的点击面积，同时在词库联想下取得近乎相同的输入耗时。',
        },
      ],
      chartsSectionTitle: '基准对比可视化图表 (SVG 原图)',
      chartTitles: [
        '各移动输入法 KSPC（每字按键次数）对比',
        '单篇语料平均拇指移动总距离 (mm)',
        '聊天对话 vs 长文文档 Fitts 预测耗时 (秒)',
        '电脑端韩文二拼 IME vs 当地标准键盘 KSPC',
      ],
      openOriginalLabel: '查看大图',
      datasetSectionTitle: '论文文档与可复现数据集 (SHA-256 校验)',
      tableHeaders: {
        resource: '资料名称',
        filename: '文件名',
        size: '大小',
        sha256: 'SHA-256',
        link: '链接',
      },
      openLinkLabel: '打开/下载',
      mirrorLinkLabel: 'GitHub',
      researchFileLabels: [
        '韩文研究论文 PDF（打印版）',
        '论文网页浏览版（含 SVG 图表）',
        '论文 Markdown 原文',
        '论文 LaTeX 源码',
        '全部 207 次仿真原始 CSV 数据',
        '分语言与体裁汇总指标 JSON',
      ],
    },
    downloads: {
      title: '手机真实安装版与电脑端工具下载',
      subtitle:
        '通过公开 GitHub Releases 免费下载 Android 手机安装包（.apk）及 Windows x64 安装包（.msi），无需登录或权限。',
      releaseRepoBtn: '查看 GitHub Release v0.2.1',
      androidBadge: '手机真机安装 · 内置 Android 系统输入法 (v0.1.3)',
      androidName: 'Key Comunicater Android 手机端应用 + 系统输入法 (Flutter APK)',
      androidSummary:
        '安装到您的 Android 手机后，既可在应用内直接测试天地人多语言键盘与实时 KSPC 练习，也可在系统“语言和输入法”中启用，在微信、LINE、浏览器等所有软件里直接打字！',
      androidHighlights: [
        '词库检索与输入转换 100% 本地离线 + 可选零文本科研统计（仅在用户同意后上传按键数字，绝不收集任何文字/聊天/密码）',
        '应用顶部一键切换 5 种界面语言（韩/英/日/中/蒙），方便全球母语测试者直接上手',
        '完整集成 Android 系统级 InputMethodService：支持中文（T1声调循环与未标调隔离）、日语、蒙古语 12 键与韩语',
        '应用内“系统键盘”页签提供两步引导按钮，一键跳转开启与切换',
      ],
      androidReqs: 'Android 7.0 及以上手机/平板（本地转换 · 仅同意后上传纯数字统计 · 约 45 MB）',
      androidInstallTitle: 'Android 手机 3 步安装说明',
      androidInstallSteps: [
        '1) 在手机上点击下方按钮下载 KeyComunicater-0.1.3-android.apk。',
        '2) 打开已下载的 APK 文件；若系统提示风险，请为浏览器或文件管理器开启“允许安装未知来源应用”。',
        '3) 打开应用进入“系统键盘”页签，依次点击“1. 在系统设置启用”与“2. 切换为本键盘”即可全机使用。',
      ],
      androidDownloadBtn: '下载 KeyComunicater-0.1.3-android.apk',
      androidFeedbackBtn: '提交手机端反馈',
      pwaTitle: '免安装方案：使用 iPhone / 浏览器直接打开 Web PWA 体验版',
      pwaBody:
        '若您使用 iPhone（Safari）或暂不想安装软件，可直接在浏览器运行网页模拟器（/app/）。点击“添加到主屏幕”后支持离线 PWA 启动。',
      pwaOpenBtn: '打开网页体验版 (/app/)',
      pwaFeedbackBtn: '反馈网页版意见',
      windowsSectionTitle: 'Windows 10 / 11 桌面端模拟器与二拼输入法 (.msi)',
      windowsArtifacts: {
        'desktop-v0.2.1': {
          badge: 'v0.2.1 · Windows x64 MSI',
          name: 'Key Comunicater PC 模拟器与研究实验室',
          summary:
            '集成了日/中/蒙双机对比模拟器、聊天/文档视图切换、电脑二拼对比实验及 27 组论文基准仪表板的 Windows 桌面软件。',
          highlights: [
            '对比日语（Flick vs 天地人 B0/B1/B2）、中文（9键 vs 天地人+T1声调）、蒙古语（35键 vs 12键）',
            '支持微信气泡聊天视图与纯文本笔记视图切换，以及 180 / 300 / 480 CPM 速度预设',
            '浏览器 IndexedDB 自动保存、原始日志 100% 复现校验及 JSON/CSV 导出',
            '安装在用户目录 (%LOCALAPPDATA%\\Programs\\KeyComunicater)，无需管理员权限',
          ],
          reqs: 'Windows 10 / 11 x64 · Edge WebView2 运行时（内含 .NET 9）',
          downloadLabel: '下载 KeyComunicater-0.2.1-win-x64.msi',
          feedbackBtn: '提交意见或报错',
        },
        'ime-v0.1.1': {
          badge: 'v0.1.1 · Windows x64 MSI',
          name: '韩文二拼多语言 Windows 输入法 (IME)',
          summary:
            '让习惯韩文二拼键盘的用户在记事本、Word、微信 PC 版或浏览器中直接打出日语、中文（含 Shift+1~5 声调筛选）和蒙古语西里尔字母。',
          highlights: [
            '实时本地转换：日语 471 词条、中文 842 常用词与声调锁、蒙古语 35 字母',
            '内置沙盒练习框与不抢占焦点的悬浮候选栏，支持全局 WH_KEYBOARD_LL 钩子',
            '快捷键：Ctrl+Alt+Space（开关）、Ctrl+Alt+1/2/3（切日/中/蒙）、数字键 1~9（选词）',
            '采用 GetAsyncKeyState 与异步 SendInput 分发机制，保障桌面窗口兼容性',
          ],
          reqs: 'Windows 10 / 11 x64（已内置 .NET 9 运行环境）',
          downloadLabel: '下载 Hangeul2SetIME-0.1.1-win-x64.msi',
          feedbackBtn: '提交意见或报错',
        },
      },
      shaLabel: 'SHA-256',
      copyHashLabel: '复制校验码',
      copiedLabel: '已复制',
      securityTitle: '关于 Android 未知来源安装与 Windows SmartScreen 提示',
      securityBullets: [
        'APK 与两款 .msi 安装包均为未经过商店商业签名的研究测试版，下载后建议核对上方 SHA-256 指纹。',
        '若 Windows 弹出 SmartScreen 保护提示，点击“更多信息 → 仍要运行”即可；Android 端请允许浏览器安装本地 APK。',
        'Android 输入法与网页模拟器默认完全本地运行；仅当您明确开启“科研统计同意（Opt-in）”时，才会匿名上传不含任何输入文字/聊天内容/密码的纯数字指标（按键数、耗时、退格数）。',
      ],
    },
    feedback: {
      title: '全球多语言实时反馈留言板（支持中文直接留言）',
      realtimeBadge: 'Cloud Firestore 实时同步',
      subtitle:
        '诚邀中文、日语、蒙古语用户安装手机 App 或试用网页版后在此留言！无论是声调操作、同音字排序还是词库缺失，都可以直接用中文写下来。',
      adminSignInBtn: '管理员登录 (Google)',
      adminSignedInPrefix: '管理员已验证',
      adminSignOutBtn: '退出登录',
      notAdminError: (email, adminEmail) =>
        `当前账号（${email}）不是项目管理员（${adminEmail}）。`,
      notConfiguredBanner: '尚未配置 Firebase Web 参数。',
      errorPrefix: '错误：',
      formTitle: '发布使用反馈或问题报告',
      nicknameLabel: '昵称 / 署名 (1~30字)',
      nicknamePlaceholder: '例如：小明 / Tester',
      categoryLabel: '反馈分类',
      targetAppLabel: '对应产品或资料',
      titleLabel: '标题 (2~100字)',
      titlePlaceholder: '简要描述您的发现或建议',
      contentLabel: '详细说明 (5~2000字)',
      contentPlaceholder:
        '请填写您的设备环境（如 Android 手机 / iPhone / Windows 11）、测试输入的词句、实际与预期差异。请勿填写个人敏感信息。',
      privateContactLabel: '私密回复联系方式（选填 · 仅管理员可见）',
      privateContactPlaceholder: '如需回复通知请填写邮箱（绝不会公开显示）',
      submitBtn: '发布反馈',
      submittingBtn: '提交中…',
      submitSuccessNotice: '您的反馈已成功保存，非常感谢您的参与！',
      filterAll: '全部',
      totalCount: (n) => `共 ${n} 条`,
      loadingPosts: '正在加载留言列表…',
      emptyPosts: '暂无留言，欢迎发布第一条真机体验评价！',
      authorPrefix: '来自',
      justNow: '刚刚',
      hiddenBadge: '已隐藏',
      viewPrivateContactBtn: '查看私密联系方式',
      manageAdminBtn: '回复 · 状态管理',
      closeManageBtn: '收起编辑',
      deleteBtn: '删除',
      confirmDeleteMsg: (t) => `确定要删除留言“${t}”吗？`,
      privateContactPrefix: '私密回访方式',
      noPrivateContact: '（用户未留联系方式）',
      adminReplyTitle: 'AntigravitySoft 开发者官方回复',
      statusEditLabel: '处理状态',
      visibilityEditLabel: '可见性',
      publicLabel: '公开展示',
      hiddenLabel: '隐藏',
      adminReplyInputLabel: '官方回复内容（留空则清除回复）',
      cancelBtn: '取消',
      saveAdminBtn: '保存更改',
      savingAdminBtn: '保存中…',
      categories: {
        usage: '使用咨询',
        bug: 'Bug / 异常',
        feature: '词库 / 映射建议',
        research: '学术交流',
      },
      targetApps: {
        'android-apk': 'Android APK · 系统键盘',
        'web-pwa': 'Web PWA',
        'desktop-v0.2.0': 'PC 模拟器 v0.2.0 (.msi)',
        'desktop-v0.2.1': 'PC 模拟器 v0.2.1 (.msi)',
        'ime-v0.1.0': '二拼多语言 IME v0.1.0 (.msi)',
        'ime-v0.1.1': '二拼多语言 IME v0.1.1 (.msi)',
        paper: '研究论文 · 实验数据',
        general: '综合 · 其他',
      },
      statuses: {
        received: '已接收',
        reviewing: '排查中',
        answered: '已回复',
        closed: '已完结',
      },
    },
    footer: {
      title: 'AntigravitySoft · Key Comunicater Project',
      subtitle: '公开研究试验版门户（Android APK · Windows MSI · 确定性 KLM/Fitts 对比研究）',
      linkWebApp: '网页模拟器 (/app/)',
      linkPdf: '论文 PDF',
      linkReleases: 'GitHub Releases',
      linkLegacySites: '原 Google Sites 引导',
      linkPrivacy: '隐私政策',
    },
  },

  mn: {
    pageTitle: 'AntigravitySoft · Key Comunicater Албан ёсны хуудас ба Санал хүсэлт',
    brandSub: 'Чонжи-ин · 2-бүл олон хэлний оролтын судалгааны портал',
    nav: {
      intro: 'Төслийн танилцуулга',
      paper: 'Судалгааны өгүүлэл',
      downloads: 'Апп татах',
      feedback: 'Санал хүсэлт',
    },
    webAppCta: 'Вэб симулятор нээх (/app/)',
    hero: {
      badgePreview: 'Судалгааны нээлттэй туршилтын хувилбар',
      badgeBenchmark: '27 эх · 207 туршилт · 100% эх бичвэртэй таарсан',
      titleLine1: 'Гадаад гарын байрлал шинээр цээжлэхгүйгээр',
      titleLine2: 'Монгол, Япон, Хятад хэлээр бичих шинэ арга',
      description:
        'Key Comunicater нь Хангыл Чонжи-ин (гар утасны 12 товч) болон 2-бүлийн (PC) авианы зарчим дээр тулгуурлан Монгол (35 кирилл үсгийг 3 эгшгийн зохицлоор 12 товчинд), Япон, Хятад бичвэрийг хэрхэн хурдан бөгөөд өргөн товчлуураар бичиж болохыг судалдаг программ хангамжийн төсөл юм.',
      ctaDownloads: 'Android APK · Windows апп татах',
      ctaWebApp: 'Хөтөч / Гар утасны PWA турших',
      ctaFeedback: 'Монгол хэлээр санал үлдээх',
      testerCalloutTitle: 'Монгол, Япон, Хятад унаган хэлтнүүдийг туршилтад урьж байна',
      testerCalloutBody:
        'Та Android утсандаа Flutter апп (.apk) суулгах эсвэл Вэб симуляторыг ажиллуулж үзээд, 12 товчлуурын Монгол эгшгийн зохицол хэр эвтэйхэн байгаа болон дутуу үгс, алдааны талаар Монгол хэлээрээ сэтгэгдэл бичиж үлдээгээрэй!',
      testerCalloutBtn: 'Санал хүсэлтийн самбар руу',
      capabilities: [
        {
          title: 'Монгол хэл (Эгшгийн зохицлын 12 товч vs 35 товч · PC MNS 4334)',
          desc: 'Тэнгэр(ㆍ)·Газар(ㅡ)·Хүн(ㅣ) 3 үндсэн эгшгээр Монголын 13 эгшиг ба 22 гийгүүлэгч (нийт 35 үсэг)-ийг давхцалгүй 1:1 багтааж, 3 дахин том 15.0 mm товчлууртай болгосон.',
        },
        {
          title: 'Япон хэл (Чонжи-ин vs 12 товч флик · PC Ромажи)',
          desc: 'ㄱ→が мөр, ㅋ→か мөр, дэвсгэр ㅇ→ん, ㅅ→っ, /wa/→は болон эхний гийгүүлэгчийн товчлол(B2) дэмжинэ.',
        },
        {
          title: 'Хятад хэл (Чонжи-ин + T1 хөг солих vs 9 товч · PC Пиньин)',
          desc: 'Хөг орхих болон баруун доод T1 хөг солих товчлуур (1–4 хөг), PC дээр Shift+1~5 хөг сонголтыг дэмжинэ.',
        },
        {
          title: 'Бодит Android утасны системийн гар (.apk) ба Windows IME (.msi)',
          desc: 'Messenger, Telegram, Chrome зэрэг бүх апп-д ашиглах Android системийн гартай Flutter апп болон Windows 전역 IME-г шууд татах боломжтой.',
        },
      ],
      companyTitle: 'AntigravitySoft хөгжүүлэлтийн мэдээлэл',
      companyBody:
        'Энэхүү портал нь AntigravitySoft-ийн судалгаа болон туршилтын апп түгээх албан ёсны суваг юм. Гэр бүл, ахмад настнуудад зориулсан гэрэл зураг автоматаар хуваалцах платформ одоогоор төлөвлөлтийн шатанд байна.',
      legacySiteLabel: 'Хуучин Google Sites хуудас',
      disclosureTitle: 'Судалгааны хамрах хүрээ ба анхааруулга',
      disclosureItems: [
        'Энд харуулсан KSPC, хурууны хөдөлгөөний зай (mm) ба Fitts хугацаа нь суулгасан толь бичигт суурилсан KLM/Fitts физик загварын тооцоо бөгөөд одоо бодит хэрэглэгчдийн туршилтыг хүлээн авч байна.',
        'Бүх .apk болон .msi файлууд нь албан ёсны дэлгүүрийн гарын үсэггүй нээлттэй судалгааны туршилтын хувилбар бөгөөд эрдэм шинжилгээний өгүүлэл нь сэтгүүлд илгээхийн өмнөх ноорог юм.',
      ],
    },
    paper: {
      statusBadge: 'Судалгааны ноорог · Загварчлалын тайлан (2026-11-20)',
      title:
        'Хангыл Чонжи-ин ба 2-бүл гарт тулгуурласан олон хэлний (Япон, Хятад, Монгол) оролтын систем болон чат·баримт бичгийн орчин дахь үр ашгийн харьцуулсан судалгаа',
      authors: 'Зохиогч: Key Comunicater судалгааны баг (AntigravitySoft)',
      openHtmlBtn: 'Өгүүллийг вэбээр унших (Солонгос)',
      downloadPdfBtn: 'PAPER_KR.pdf (436 KB, Солонгос)',
      highlights: [
        {
          badge: 'Монгол хэл (12 товч vs 35 товч)',
          headline: '15.0 mm (3 дахин том товч) · B1 14.43 сек vs 35 товч 14.10 сек',
          body: '35 товчны жижиг талбай (5.0 mm)-аас 3 дахин том 15.0 mm 12 товчинд 35 үсгийг давхцалгүй байрлуулснаар үг таамаглах горимд 35 товчтой ижил шахуу хурд (14.43 сек vs 14.10 сек) ба хамаагүй бага алдааны эрсдэлтэй.',
        },
        {
          badge: 'Япон хэл (Чонжи-ин B2 vs Флик)',
          headline: '2.82 KSPC · Fitts 22.29 сек (Флик 21.92 сек-тэй тэнцүү)',
          body: 'Эхний гийгүүлэгчийн бодит индекс хайлт (B2) ашигласнаар эрхий хурууны зай 2,158.3 mm болж, Япон стандартын фликтэй ердөө 0.37 секундийн зөрүүтэй болов.',
        },
        {
          badge: 'Хятад хэл (Гар утас T1+B1 ба PC)',
          headline: 'Гар утас 5.30 KSPC · PC 3.02 vs 3.31 KSPC',
          body: 'PC орчинд Хангыл 2-бүл оролт нь хөг орхисон (3.02 vs 3.31) болон Shift+1~5 хөг оруулсан (3.93 vs 4.22) аль ч тохиолдолд QWERTY пиньинээс цөөн товшилттой байв.',
        },
      ],
      chartsSectionTitle: 'Судалгааны харьцуулсан графикууд (SVG)',
      chartTitles: [
        'Гар утасны оролтын горим бүрийн KSPC',
        'Нэг эхийн эрхий хурууны нийт шилжилтийн зай (mm)',
        'Чат vs Баримт бичиг Fitts тооцоолсон хугацаа (сек)',
        'PC 2-бүл IME vs Уламжлалт стандарт гар (KSPC)',
      ],
      openOriginalLabel: 'Томруулах',
      datasetSectionTitle: 'Судалгааны баримт ба өгөгдлийн багц (SHA-256)',
      tableHeaders: {
        resource: 'Материал',
        filename: 'Файлын нэр',
        size: 'Хэмжээ',
        sha256: 'SHA-256',
        link: 'Холбоос',
      },
      openLinkLabel: 'Нээх/Татах',
      mirrorLinkLabel: 'GitHub',
      researchFileLabels: [
        'Судалгааны өгүүлэл PDF (Солонгос хэлээр)',
        'Вэб үзүүлэгч (SVG графиктай)',
        'Эх бичвэр Markdown',
        'LaTeX эх файл',
        'Нийт 207 туршилтын CSV өгөгдөл',
        'Нэгтгэсэн статистик JSON',
      ],
    },
    downloads: {
      title: 'Утасны апп болон PC туршилтын хувилбар татах',
      subtitle:
        'Бодит Android утсанд суулгах APK файл болон Windows x64 суулгагч (.msi)-ийг GitHub Releases-ээс шууд татаж авна уу.',
      releaseRepoBtn: 'GitHub Release v0.2.1 харах',
      androidBadge: 'Гар утсанд шууд суулгах · Android Системийн гар (v0.1.3)',
      androidName: 'Key Comunicater Android Гар утасны Апп + Системийн гар (Flutter APK)',
      androidSummary:
        'Утсандаа суулгаад апп доторх Чонжи-ин лабораториор дасгал хийхээс гадна Android тохиргоонд системийн гарыг асааснаар Messenger, Telegram, WhatsApp, хөтөч зэрэг бүх апп дээр Монгол, Япон, Хятад, Солонгосоор бичих боломжтой.',
      androidHighlights: [
        '100% төхөөрөмж дотор офлайн хөрвүүлэлт + зөвшөөрвөл текстгүй тоон статистик (бичвэр·чат·нууц үг 0% огт илгээхгүй)',
        'Апп дотор 5 хэл (Монгол · 한국어 · English · 日本語 · 中文) шууд солих ба бодит KSPC хэмжигчтэй',
        'Бүрэн Android InputMethodService гар: Монгол 12 товч эгшгийн зохицол, Япон, Хятад(T1), Солонгос',
        'Апп доторх «Системийн гар» хэсгийн 2 товчоор тохируулж шууд идэвхжүүлнэ',
      ],
      androidReqs: 'Android 7.0+ утас, таблет (Офлайн хөрвүүлэлт · Зөвшөөрвөл зөвхөн тоон статистик · ~45 MB)',
      androidInstallTitle: 'Android утсанд 3 алхмаар суулгах заавар',
      androidInstallSteps: [
        '1) Доорх товчийг дарж KeyComunicater-0.1.3-android.apk файлыг утсандаа татна уу.',
        '2) Татсан APK дээр дарж нээхэд “Үл мэдэгдэх апп суулгах”-ыг зөвшөөрснөөр суулгана.',
        '3) Аппаа нээгээд «Системийн гар» цэсээс 1-р товч (Тохиргоонд асаах) → 2-р товч (Гар сонгох) дарж эхлүүлнэ.',
      ],
      androidDownloadBtn: 'KeyComunicater-0.1.3-android.apk татах',
      androidFeedbackBtn: 'Гар утасны талаар санал бичих',
      pwaTitle: 'Суулгах шаардлагагүй: iPhone болон хөтөч дээр шууд турших (Web PWA)',
      pwaBody:
        'iPhone (Safari) эсвэл суулгахгүйгээр хурдан шалгах бол Вэб симулятор (/app/)-ыг нээнэ үү. “Add to Home Screen” хийвэл апп шиг ажиллана.',
      pwaOpenBtn: 'Вэб апп нээх (/app/)',
      pwaFeedbackBtn: 'Вэб апп-ийн санал өгөх',
      windowsSectionTitle: 'Windows 10 / 11 PC Симулятор болон 2-бүл IME (.msi)',
      windowsArtifacts: {
        'desktop-v0.2.1': {
          badge: 'v0.2.1 · Windows x64 MSI',
          name: 'Key Comunicater PC Симулятор ба Судалгааны Лаборатори',
          summary:
            'Япон, Хятад, Монгол гарын харьцуулсан симулятор, чат/баримт бичиг харагдац, PC 2-бүл туршилт ба 27 эхийн судалгааны самбарыг багтаасан Windows програм.',
          highlights: [
            'Монгол (35 товч vs 12 товч), Япон (Флик vs Чонжи-ин), Хятад (9 товч vs T1 хөг)',
            'Чат хэлбэр ба баримт бичгийн хэлбэр, 180 / 300 / 480 CPM хурдны тохиргоо',
            'IndexedDB автоматаар хадгалалт, 100% лог дахин шалгах ба JSON/CSV таталт',
            '%LOCALAPPDATA% хэрэглэгчийн хавтсанд сууна — Админ эрх шаардахгүй',
          ],
          reqs: 'Windows 10 / 11 x64 · Edge WebView2 (.NET 9 багтсан)',
          downloadLabel: 'KeyComunicater-0.2.1-win-x64.msi татах',
          feedbackBtn: 'Санал · Алдаа мэдээлэх',
        },
        'ime-v0.1.1': {
          badge: 'v0.1.1 · Windows x64 MSI',
          name: 'Хангыл 2-бүл олон хэлний Windows IME',
          summary:
            'Notepad, MS Word, Chrome зэрэг Windows програм дээр Солонгос 2-бүл гараар шууд Монгол кирилл, Япон, Хятад үсэг бичих тусгай IME хэрэгсэл.',
          highlights: [
            'Монгол 35 кирилл үсгийг хоцрогдолгүй шууд гаргана (ㅗ/ㅜ зөвхөн ө/ү хослуулахад 1 хүлээлт)',
            'Түлхүүр товч: Ctrl+Alt+Space (асаах/унтраах), Ctrl+Alt+1/2/3 (Япон/Хятад/Монгол)',
            'Глобал WH_KEYBOARD_LL hook болон GetAsyncKeyState хамгаалалттай',
            'Япон (471 үг) болон Хятад (842 үг + Shift хөг) хөрвүүлэлт багтсан',
          ],
          reqs: 'Windows 10 / 11 x64 (.NET 9 багтсан)',
          downloadLabel: 'Hangeul2SetIME-0.1.1-win-x64.msi татах',
          feedbackBtn: 'Санал · Алдаа мэдээлэх',
        },
      },
      shaLabel: 'SHA-256',
      copyHashLabel: 'Хуулах',
      copiedLabel: 'Хууллаа',
      securityTitle: 'Android болон Windows хамгаалалтын мэдэгдэл',
      securityBullets: [
        'APK болон .msi суулгацууд нь дэлгүүрийн гарын үсэггүй туршилтын хувилбар тул татсаны дараа SHA-256 кодыг шалгаж болно.',
        'Windows SmartScreen цонх гарвал [Дэлгэрэнгүй] → [Шууд ажиллуулах], Android дээр хөтөчийн суулгах зөвшөөрлийг асаана уу.',
        'Android гар болон Вэб симулятор үндсэндээ зөвхөн төхөөрөмж дотор хадгална; зөвхөн та зөвшөөрсөн (Opt-in) үед л бичсэн үсэг·нууц үг 0% агуулсан цэвэр тоон үзүүлэлтийг нэргүй илгээнэ.',
      ],
    },
    feedback: {
      title: 'Олон улсын санал хүсэлтийн самбар (Монголоор бичих боломжтой)',
      realtimeBadge: 'Cloud Firestore Шууд холболт',
      subtitle:
        'Гар утасны апп эсвэл вэб хувилбарыг туршиж үзээд Монгол хэлний үсэг зохицол, хурд, дутуу үг, алдааны талаар Монголоор чөлөөтэй бичиж үлдээнэ үү!',
      adminSignInBtn: 'Админ нэвтрэх (Google)',
      adminSignedInPrefix: 'Админ баталгаажсан',
      adminSignOutBtn: 'Гарах',
      notAdminError: (email, adminEmail) =>
        `Энэ бүртгэл (${email}) админ эрхтэй (${adminEmail}) биш байна.`,
      notConfiguredBanner: 'Firebase тохиргоо хараахан холбогдоогүй байна.',
      errorPrefix: 'Алдаа: ',
      formTitle: 'Санал · Алдааны мэдээ илгээх',
      nicknameLabel: 'Нэр / Хоч (1–30 тэмдэгт)',
      nicknamePlaceholder: 'Жишээ нь: Батбаяр / Төмөр',
      categoryLabel: 'Ангилал',
      targetAppLabel: 'Холбогдох апп · материал',
      titleLabel: 'Гарчиг (2–100 тэмдэгт)',
      titlePlaceholder: 'Санал хүсэлтийн товч агуулга',
      contentLabel: 'Дэлгэрэнгүй (5–2000 тэмдэгт)',
      contentPlaceholder:
        'Ашигласан утас/үйлдлийн систем (Android / iPhone / Windows), бичсэн үг, тулгарсан асуудал болон сайжруулах саналаа бичнэ үү. Хувийн нууц мэдээлэл битгий бичээрэй.',
      privateContactLabel: 'Холбоо барих имэйл (Сонголтоор · Зөвхөн админ харна)',
      privateContactPlaceholder: 'Хариу авах бол имэйл бичнэ үү (нийтэд харагдахгүй)',
      submitBtn: 'Илгээх',
      submittingBtn: 'Илгээж байна…',
      submitSuccessNotice: 'Таны санал хүсэлт амжилттай бүртгэгдлээ. Баярлалаа!',
      filterAll: 'Бүгд',
      totalCount: (n) => `Нийт ${n}`,
      loadingPosts: 'Санал хүсэлт ачаалж байна…',
      emptyPosts: 'Одоогоор бичлэг алга. Эхний туршигч болж саналаа бичээрэй!',
      authorPrefix: 'Зохиогч',
      justNow: 'Саяхан',
      hiddenBadge: 'Нууцалсан',
      viewPrivateContactBtn: 'Нууц хаяг харах',
      manageAdminBtn: 'Хариулах · Засах',
      closeManageBtn: 'Хаах',
      deleteBtn: 'Устгах',
      confirmDeleteMsg: (t) => `"${t}" бичлэгийг устгах уу?`,
      privateContactPrefix: 'Нууц холбоо барих хаяг',
      noPrivateContact: '(Холбоо барих мэдээлэл үлдээгээгүй)',
      adminReplyTitle: 'AntigravitySoft Админы хариу',
      statusEditLabel: 'Төлөв',
      visibilityEditLabel: 'Харагдац',
      publicLabel: 'Нээлттэй',
      hiddenLabel: 'Нууцлах',
      adminReplyInputLabel: 'Албан ёсны хариу (хоосон бол устгана)',
      cancelBtn: 'Цуцлах',
      saveAdminBtn: 'Хадгалах',
      savingAdminBtn: 'Хадгалж байна…',
      categories: {
        usage: 'Хэрэглээний асуулт',
        bug: 'Алдаа мэдээлэх',
        feature: 'Үсэг · Сайжруулалт',
        research: 'Судалгаа · Хамтрах',
      },
      targetApps: {
        'android-apk': 'Android APK · системийн гар',
        'web-pwa': 'Web PWA',
        'desktop-v0.2.0': 'PC Симулятор v0.2.0 (.msi)',
        'desktop-v0.2.1': 'PC Симулятор v0.2.1 (.msi)',
        'ime-v0.1.0': '2-бүл IME v0.1.0 (.msi)',
        'ime-v0.1.1': '2-бүл IME v0.1.1 (.msi)',
        paper: 'Эрдэм шинжилгээний өгүүлэл',
        general: 'Ерөнхий · Бусад',
      },
      statuses: {
        received: 'Хүлээн авсан',
        reviewing: 'Шалгаж байна',
        answered: 'Хариулсан',
        closed: 'Дууссан',
      },
    },
    footer: {
      title: 'AntigravitySoft · Key Comunicater Project',
      subtitle: 'Судалгааны нээлттэй портал (Android APK · Windows MSI · KLM/Fitts судалгаа)',
      linkWebApp: 'Вэб симулятор (/app/)',
      linkPdf: 'Өгүүлэл PDF',
      linkReleases: 'GitHub Releases',
      linkLegacySites: 'Google Sites',
      linkPrivacy: 'Нууцлалын бодлого',
    },
  },
};
