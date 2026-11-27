import migration from './androidMigration.json';

function firstWordPaths(mobile: string, web: string, ime = mobile) {
  return `Flutter · ${mobile}\nAndroid IME · ${ime}\nWeb · ${web}`;
}

export const FIRST_WORD_PATHS = {
  ja: firstWordPaths(
    'ㄱㅋ ㄱㅋ ㆍ ㅡ ㄴㄹ ␣ ㄴㄹ ㅣ ㅈㅊ ㅈㅊ ㅣ ㅇㅁ ㆍ ㅡ ㆍ ㅣ [こんにちは]',
    'ㄱㅋ ㄱㅋ ㆍ ㅡ ㅇㅁ → ㄴㄹ ㅣ → ㅈㅊ ㅈㅊ ㅣ → ㅇㅁ ㆍ ㅡ ㅣ ㆍ [こんにちは]',
  ),
  zh: firstWordPaths(
    'ㅅㅎ ㅣ ␣ ㅈㅊ ㆍ ㅣ ㅣ ㄴㄹ T1 [时间]',
    'ㅅㅎ ㅣ T1 T1 → ㅈㅊ ㆍ ㅣ ㅣ ㄴㄹ T1 [时间]',
  ),
  mn: firstWordPaths(
    'ㅅㅎ ㆍ ␣ ㅡ ㅣ ㄴㄹ [Сайн]',
    'Shift ㅅㅎ ㅣ ㆍ → ㅣ ㅣ ㄴㄹ',
    'Shift ㅅㅎ ㆍ ␣ ㅡ ㅣ ㄴㄹ',
  ),
} as const;

export type LangCode = 'ko' | 'en' | 'ja' | 'zh' | 'mn';

export interface GuideCopy {
  pageHeading: string;
  pageLead: string;
  startEasyTitle: string;
  option1Badge: string;
  option1Title: string;
  option1Body: string;
  option1Btn: string;
  option2Badge: string;
  option2Title: string;
  option2Body: string;
  option2Btn: string;
  whyBlockedTitle: string;
  whyBlockedLead: string;
  scenarios: Array<{
    badge: string;
    title: string;
    steps: string[];
  }>;
  primerTitle: string;
  primerLead: string;
  vowelTable: Array<{ keys: string; result: string; note: string }>;
  firstWordTitle: string;
  firstWordLead: string;
  walkthroughs: Array<{
    langTag: string;
    targetWord: string;
    meaning: string;
    keySequence: string;
    note?: string;
  }>;
  tryInWebBtn: string;
  goFeedbackBtn: string;
}

export interface OnboardingExtras {
  navGuide: string;
  ctaGuide: string;
  whySectionTitle: string;
  whyCards: Array<{ badge: string; title: string; body: string }>;
  qrScanCaptionApk: string;
  qrScanCaptionPwa: string;
  apkBlockedTitle: string;
  apkBlockedSummary: string;
  apkBlockedBtn: string;
}

export const ONBOARDING_EXTRAS: Record<LangCode, OnboardingExtras> = {
  ko: {
    navGuide: '이용 · 설치 가이드',
    ctaGuide: '처음 이용 · 설치 막힘 해결 가이드',
    whySectionTitle: '이 프로젝트를 왜 만들었고, 왜 전세계 여러분의 도움이 필요한가요?',
    whyCards: [
      {
        badge: '1. 문제 의식',
        title: '외국어 자판 암기의 높은 장벽',
        body: '일본어 12키 플릭, 중국어 9키, 몽골어 35키를 처음부터 외우는 일은 누구에게나 큰 부담입니다. 이미 익숙한 한국어 천지인·2벌식 자판만으로도 외국어를 칠 수 있으면 진입 장벽이 극적으로 낮아집니다.',
      },
      {
        badge: '2. 핵심 원리',
        title: '훈민정음 천지인(ㆍ·ㅡ·ㅣ)의 다국어 확장',
        body: '하늘·땅·사람 3모음 조합과 발음·모음조화 규칙을 결합해 모바일 12키의 넓은 글쇠(15mm) 위에 일본어 가나, 중국어 병음+T1 성조, 몽골어 35자를 충돌 없이 수용했습니다.',
      },
      {
        badge: '3. 원어민 참여 요청',
        title: '이제 실제 사람(원어민)의 검증이 필요합니다',
        body: '27종 대본·207회 컴퓨터 시뮬레이션은 완료되었습니다. 이제 일본·중국·몽골·한국 사용자분들이 직접 폰과 PC에 설치해 쳐보신 뒤 어색한 발음·후보 순서·불편한 점을 알려주셔야 완성됩니다.',
      },
    ],
    qrScanCaptionApk: '스마트폰 카메라로 찍으면 APK 바로 다운로드',
    qrScanCaptionPwa: '카메라로 찍으면 무설치 웹 체험판 바로 열기',
    apkBlockedTitle: '설치 버튼이 안 눌리거나 Play Protect 경고 창이 뜨나요?',
    apkBlockedSummary:
      '삼성 갤럭시는 [설정 → 보안 및 개인정보 보호 → 보안 위험 자동 차단]을 잠시 끄고, Google Play Protect 팝업은 [세부정보 더보기 → 무시하고 설치]를 누르시면 됩니다. (오프라인 로컬 변환 · 동의 시 무텍스트 숫자 통계만 전송)',
    apkBlockedBtn: '사진 없는 1분 차단 해제 · 첫 단어 따라치기 가이드 보기 →',
  },
  en: {
    navGuide: 'How to Use',
    ctaGuide: 'Install Unblocking & First-Word Guide',
    whySectionTitle: 'Why We Built This & Why We Need Your Help',
    whyCards: [
      {
        badge: '1. The Problem',
        title: 'Steep Learning Curve of Native Foreign Keyboards',
        body: 'Memorizing Japanese 12-key Flick, Chinese 9-key T9, or Mongolian 35-key layouts from scratch discourages learners and cross-language communication.',
      },
      {
        badge: '2. The Hangul Idea',
        title: 'Unlocking Multilingual Typing via 3-Vowel Harmony',
        body: 'Hangul Cheonjiin builds sounds logically from just 3 vowel strokes (ㆍ·ㅡ·ㅣ) and 7 large consonant keys—fit for JA kana, ZH pinyin+T1 tone, and all 35 Mongolian Cyrillic letters.',
      },
      {
        badge: '3. Why We Need You',
        title: 'Real Human & Native-Speaker Feedback',
        body: 'Our 207 deterministic simulations are complete. Now we genuinely need native speakers of JA, ZH, MN, and global testers to try the apps and tell us what feels unnatural or slow.',
      },
    ],
    qrScanCaptionApk: 'Scan with phone camera to download APK',
    qrScanCaptionPwa: 'Scan to launch no-install Web Simulator',
    apkBlockedTitle: 'Install Blocked by Play Protect or Samsung Auto Blocker?',
    apkBlockedSummary:
      'On Samsung Galaxy turn [Auto Blocker] briefly off in Security settings; on Google Play Protect tap [More details → Install anyway]. Conversion is 100% offline; INTERNET is used solely for optional opt-in zero-text stats.',
    apkBlockedBtn: 'Open Step-by-Step Unblocking & 1-Min Typing Guide →',
  },
  ja: {
    navGuide: '使い方ガイド',
    ctaGuide: 'インストール制限解除・1分体験ガイド',
    whySectionTitle: 'このプロジェクトの目的と、日本語話者の皆さまへのご協力のお願い',
    whyCards: [
      {
        badge: '1. 開発の背景',
        title: '新しい外国語配列をゼロから覚える負担を減らす',
        body: '日本語フリック、中国語ピンイン、モンゴル語キリル35キーを別々に習得せず、発音と天地人3母音の法則だけで複数言語を入力できる仕組みを目指しました。',
      },
      {
        badge: '2. 技術的工夫',
        title: '大きな12キーで誤タップ減＆直感的な音節合成',
        body: '韓国語天地人の「天ㆍ・地ㅡ・人ㅣ」組み合わせに清濁分離や漢字予測(B2)を組み合わせ、狭いスマホ画面でも打ちやすい配列を実現しました。',
      },
      {
        badge: '3. ご協力のお願い',
        title: 'シミュレーションの次は「日本語話者のリアルな感想」',
        body: '207回の数値比較は完了しましたが、本当に自然で使いやすいかは日本語ネイティブの体感でしか分かりません。ぜひ実機で試して率直なご意見をお聞かせください。',
      },
    ],
    qrScanCaptionApk: 'スマホのカメラで読み取りAPKを直接保存',
    qrScanCaptionPwa: 'カメラで読み取りブラウザ体験版を起動',
    apkBlockedTitle: '「安全でないアプリ」やGalaxy自動ブロックで止まっていませんか？',
    apkBlockedSummary:
      'Galaxyは[設定 → セキュリティ → 自動ブロッカー]を一時オフ、Playプロテクトは[詳細 → 無視してインストール]で解決します（端末内変換・同意時のみ無文字統計送信）。',
    apkBlockedBtn: '詳しい解除手順＆「こんにちは」1分入力ガイドを見る →',
  },
  zh: {
    navGuide: '使用与安装指南',
    ctaGuide: '查看拦截解除与 1 分钟上手指南',
    whySectionTitle: '我们为什么开发它，以及为什么急需母语测试者的帮助？',
    whyCards: [
      {
        badge: '1. 开发初衷',
        title: '打破多语言键盘布局记忆壁垒',
        body: '在日常与学术跨语言交流中，重新背诵日语九宫格、蒙古语 35 键非常耗时。我们探索能否仅凭一套简单的天(ㆍ)地(ㅡ)人(ㅣ)大键规则兼顾中·日·蒙输入。',
      },
      {
        badge: '2. 核心设计',
        title: '大按键减少误触 + T1 声调隔离不串调',
        body: '用 12 个宽大按键配合右下角 T1 声调循环和无声调音节自动隔离，既降低手机误触，又保留精准筛选同音词的能力。',
      },
      {
        badge: '3. 诚邀助力',
        title: '从软件仿真走向真人母语验证',
        body: '207 次仿真实验已完毕，接下来需要真实中文、日语、蒙古语母语者亲自试用手机 APK 或网页版，帮我们挑出词库遗漏与体验瑕疵！',
      },
    ],
    qrScanCaptionApk: '手机扫码直接下载 Android APK',
    qrScanCaptionPwa: '手机扫码打开免安装网页体验版',
    apkBlockedTitle: '遇到 Google Play Protect 或三星“自动拦截”无法安装？',
    apkBlockedSummary:
      '三星请在系统安全设置临时关闭“自动拦截程序”；Google 保护弹窗请点【更多详情 → 仍然安装】。全部转换本地完成，仅在明确同意后上传零文本统计。',
    apkBlockedBtn: '查看详细图文绕过步骤与 1 分钟打字教程 →',
  },
  mn: {
    navGuide: 'Хэрэглэх заавар',
    ctaGuide: 'Хамгаалалт тайлах · 1 минутын заавар',
    whySectionTitle: 'Энэ төслийг яагаад хийсэн бэ? Таны тусламж яагаад чухал вэ?',
    whyCards: [
      {
        badge: '1. Зорилго',
        title: '35 жижиг товчлуураас 3 дахин том 12 товчлуур руу',
        body: 'Ухаалаг утсан дээр Монгол 35 үсгийг жижиг товчлуураар дарахад алдаа их гардаг. Хангыл Чонжи-иний 3 эгшгийн зохицлоор 35 үсгийг том 12 товчинд багтаасан.',
      },
      {
        badge: '2. Санаа',
        title: 'Нэг зарчмаар олон хэл (MN · JA · ZH · KO)',
        body: 'Тэнгэр(ㆍ)·Газар(ㅡ)·Хүн(ㅣ) эгшгийн зохицлоор Монгол кирилл бүх 35 үсэг болон Япон, Хятад үеүдийг нэг л гараар бичих боломжтой болсон.',
      },
      {
        badge: '3. Таны оролцоо',
        title: 'Бодит хэрэглэгч, унаган хэлтний үнэлгээ хэрэгтэй',
        body: 'Компьютерийн 207 туршилт дууссан. Одоо Монгол хэлтнүүд утсандаа туршиж үзээд дутуу үг болон бичихэд эвгүй зүйл байвал бидэнд хэлж өгөхийг хүсэж байна.',
      },
    ],
    qrScanCaptionApk: 'Утасны камераар уншуулж APK шууд татах',
    qrScanCaptionPwa: 'Суулгалтгүй Вэб симуляторыг камераар нээх',
    apkBlockedTitle: 'Play Protect эсвэл Galaxy Auto Blocker суулгалтыг хааж байна уу?',
    apkBlockedSummary:
      'Galaxy дээр Security → Auto Blocker-ийг түр унтрааж, Play Protect цонхонд [More details → Install anyway] дарна уу (Офлайн хөрвүүлэлт · Зөвхөн зөвшөөрлөөр тоон статистик).',
    apkBlockedBtn: 'Дэлгэрэнгүй тайлах алхам ба 1 минутын заавар үзэх →',
  },
};

export const GUIDE_COPY: Record<LangCode, GuideCopy> = {
  ko: {
    pageHeading: '처음 오신 분들을 위한 이용 · 설치 완전 안내',
    pageLead:
      '앱을 만든 취지부터 Google Play 외부 APK 보안 차단 해제(갤럭시 자동 차단 · Play Protect), Windows 실행·제거, 그리고 1분 안에 첫 단어를 쳐보는 방법까지 순서대로 정리했습니다.',
    startEasyTitle: '어디서부터 시작할까요? (추천 체험 순서 2가지)',
    option1Badge: '방법 1 · 가장 쉬움 (설치 0초)',
    option1Title: '웹 브라우저 · iPhone에서 경고 창 없이 바로 쳐보기',
    option1Body:
      'APK 설치나 보안 설정 변경이 부담스럽다면 먼저 웹 체험판(/app/)을 여세요. 설치 없이 스마트폰과 PC에서 똑같은 다국어 천지인 키보드를 10초 만에 시험해 볼 수 있습니다.',
    option1Btn: '웹 체험판 바로 열기 (/app/)',
    option2Badge: '방법 2 · 실제 폰 키보드',
    option2Title: 'Android 스마트폰에 설치해 카톡·LINE에서 직접 쓰기',
    option2Body:
      '실제 메신저에서 타자감을 시험해 보시려면 Android APK를 설치한 뒤 [시스템 키보드] 탭의 버튼 2번만 누르면 됩니다.',
    option2Btn: 'APK 다운로드 & QR로 이동',
    whyBlockedTitle: '왜 Google Play에 없고, 설치할 때 보안 경고 창이 뜨나요?',
    whyBlockedLead:
      '본 앱은 대학·연구 목적의 무료 공개 시험판(Research Preview)으로 정식 스토어 등록 전 단계라 Android/Windows가 "알 수 없는 배포처"로 자동 경고할 수 있습니다. 안심하실 수 있도록 모든 키보드 변환·사전 검색은 100% 기기 내 오프라인으로 동작하며, INTERNET 권한은 사용자가 명시적으로 동의(Opt-in)한 경우에만 입력 글자·대화·비밀번호는 전혀 전송하지 않고 순수 숫자 연구 통계만 익명 전송하는 데에만 사용됩니다. 공개 통계는 세션 3건 이상·서로 다른 익명 인증 토큰 3개 이상을 모두 충족한 경우에만 반영되며(자유 입력은 정확도 미산출), 모든 파일의 SHA-256 해시도 공개합니다.',
    scenarios: [
      {
        badge: 'Android 기본',
        title: '1) "출처를 알 수 없는 앱" 경고가 뜰 때',
        steps: [
          [migration.ko.title, ...migration.ko.steps, migration.ko.update].join(' '),
          '다운로드한 KeyComunicater-0.1.3-android.apk 파일을 누릅니다.',
          '팝업에서 [설정] → [이 출처 허용] 스위치를 켭니다.',
          '뒤로 돌아와 [설치]를 누르면 완료됩니다.',
        ],
      },
      {
        badge: '삼성 갤럭시 (One UI 6+)',
        title: '2) 갤럭시에서 [설치] 버튼 자체가 막힐 때 ("보안 위험 자동 차단")',
        steps: [
          '폰 [설정] → [보안 및 개인정보 보호] → [보안 위험 자동 차단]으로 들어갑니다.',
          '스위치를 잠시 [끔]으로 전환한 뒤 APK를 설치합니다.',
          '설치가 끝나면 필요에 따라 다시 [켬]으로 복구해도 키보드는 정상 동작합니다.',
        ],
      },
      {
        badge: 'Google Play Protect',
        title: '3) "안전하지 않은 앱 차단됨" 팝업이 뜰 때',
        steps: [
          'Play Protect는 스토어에 없는 새 연구용 APK에 기본적으로 이 창을 띄웁니다.',
          '창 왼쪽 아래의 [세부정보 더보기(More details)]를 누릅니다.',
          '나타나는 [무시하고 설치(Install anyway)]를 누르면 정상 설치됩니다.',
        ],
      },
      {
        badge: 'Windows 10 / 11 (.msi)',
        title: '4) Windows SmartScreen 경고 및 설치 후 사용 · 삭제법',
        steps: [
          'SmartScreen 파란 창이 뜨면 [추가 정보] → [실행]을 누릅니다(관리자 권한 불필요).',
          'Hangeul2SetIME 실행 후 Ctrl+Alt+Space(켜기/끄기), Ctrl+Alt+1/2/3(일/중/몽)으로 메모장에 바로 입력됩니다.',
          '삭제는 [Windows 설정 → 앱 → 설치된 앱]에서 일반 프로그램과 동일하게 1초 만에 깔끔히 제거됩니다.',
        ],
      },
    ],
    primerTitle: '15초 천지인 기본 원리 (해외 테스터 공유용 요약)',
    primerLead:
      '천지인은 하늘(ㆍ)·땅(ㅡ)·사람(ㅣ) 3개 모음 글쇠와 7개 자음 버튼으로 모든 모음과 발음을 직관적으로 조합합니다.',
    vowelTable: [
      { keys: 'ㅣ + ㆍ', result: 'ㅏ (a)', note: '두 번(ㆍ) 누르면 ㅑ(ya)' },
      { keys: 'ㆍ + ㅣ', result: 'ㅓ (eo/e)', note: '일본어 え단, 몽골어 э에도 활용' },
      { keys: 'ㆍ + ㅡ', result: 'ㅗ (o)', note: '하늘이 땅 위 → ㅗ / 몽골어 о' },
      { keys: 'ㅡ + ㆍ', result: 'ㅜ (u)', note: '땅 아래 하늘 → ㅜ / 몽골어 у' },
      { keys: 'Flutter / IME: ㆍ ㅡ ㆍ ㅣ · Web: ㆍ ㅡ ㅣ ㆍ', result: 'ㅘ (wa)', note: '일본어 わ / は 조합' },
    ],
    firstWordTitle: '언어별 "첫 단어 1분 따라치기" 체험 가이드',
    firstWordLead: "사용 중인 환경의 줄을 따르세요. →는 웹의 다음 음절 키, [ ]는 표시된 후보 선택입니다. 모바일 T1은 현재 음절에서 1→2→3→4→1, 길게 누르면 미지정입니다.",
    walkthroughs: [
      {
        langTag: '🇯🇵 일본어 (こんにちは)',
        targetWord: 'こんにちは',
        meaning: '안녕하세요 (곤니찌와 / 콘니치와)',
        keySequence: FIRST_WORD_PATHS.ja,
      },
      {
        langTag: '🇨🇳 중국어 (你好 · 时间)',
        targetWord: '时间 (성조 분리 테스트)',
        meaning: '시간 (shí jiān — 2성 + 1성)',
        keySequence: FIRST_WORD_PATHS.zh,
        note: "웹은 두 음절에 성조를 지정하고 모바일 예시는 둘째 음절만 지정합니다. 같은 단어라도 후보 순위와 타수가 달라질 수 있습니다.",
      },
      {
        langTag: '🇲🇳 몽골어 (Сайн)',
        targetWord: 'Сайн (сайн)',
        meaning: '좋다 / 안녕하세요 (Sain)',
        keySequence: FIRST_WORD_PATHS.mn,
      },
    ],
    tryInWebBtn: '웹 체험판에서 지금 쳐보기 (/app/)',
    goFeedbackBtn: '쳐본 소감 · 개선점 남기기',
  },

  en: {
    pageHeading: 'Complete Onboarding, Install & Unblocking Guide',
    pageLead:
      'Everything a first-time tester needs: try instantly with zero installs, unblock Android Play Protect / Samsung Auto Blocker or Windows SmartScreen safely, and type your first word in 1 minute.',
    startEasyTitle: 'How Would You Like to Start? (2 Easy Paths)',
    option1Badge: 'Option 1 · Easiest (0-sec setup)',
    option1Title: 'Try Immediately in Any Browser or iPhone (Zero Warnings)',
    option1Body:
      'If you do not want to install an APK yet, open the Web Simulator (/app/). It runs the exact same multilingual Cheonjiin keypad directly in Chrome or Safari in seconds.',
    option1Btn: 'Launch Web Simulator (/app/)',
    option2Badge: 'Option 2 · Real Android Phone',
    option2Title: 'Install APK to Use Inside LINE, WeChat, Telegram & Chrome',
    option2Body:
      'To feel real thumb ergonomics inside everyday chats on Android, install the offline-converting APK (INTERNET used only for optional opt-in zero-text stats) and activate it with 2 taps inside the app.',
    option2Btn: 'Jump to APK Download & QR',
    whyBlockedTitle: 'Why Does Android/Windows Warn on Install, and How Do I Unblock It?',
    whyBlockedLead:
      'Because this is an independent open academic research preview not yet submitted to the Google Play Store or Microsoft Store, Android and Windows automatically display an "Unknown source" warning. All dictionary and keyboard conversion runs 100% offline on-device; INTERNET is declared solely for optional opt-in zero-text numeric statistics (0% typed chars/chat/passwords), public aggregates require >= 3 sessions and >= 3 distinct anonymous auth tokens (exact-match applies only to prompt runs), and SHA-256 checksums are published.',
    scenarios: [
      {
        badge: 'Standard Android',
        title: '1) "Install unknown apps" prompt appears',
        steps: [
          [migration.en.title, ...migration.en.steps, migration.en.update].join(' '),
          'Tap the downloaded KeyComunicater-0.1.3-android.apk file.',
          'Tap [Settings] → enable [Allow from this source] for your browser/Files app.',
          'Go back and tap [Install].',
        ],
      },
      {
        badge: 'Samsung Galaxy (One UI 6+)',
        title: '2) "Install" button is blocked or greyed out (Auto Blocker)',
        steps: [
          'Open phone [Settings] → [Security and privacy] → [Auto Blocker].',
          'Temporarily toggle [Auto Blocker] OFF and install the APK.',
          'You may turn Auto Blocker back ON after installation—the keyboard keeps working.',
        ],
      },
      {
        badge: 'Google Play Protect',
        title: '3) "Blocked by Play Protect / Unsafe app blocked" popup',
        steps: [
          'Play Protect flags newly compiled research APKs that are not yet on Google Play.',
          'Tap [More details] near the bottom of the dialog.',
          'Tap [Install anyway] to proceed safely (100% local conversion · opt-in zero-text stats only).',
        ],
      },
      {
        badge: 'Windows 10 / 11 (.msi)',
        title: '4) Windows SmartScreen, Usage & Clean Uninstall',
        steps: [
          'Click [More info] → [Run anyway] (installs per-user, no Admin rights needed).',
          'Launch Hangeul2SetIME from Start Menu, press Ctrl+Alt+Space (toggle) and Ctrl+Alt+1/2/3 (JA/ZH/MN) in Notepad.',
          'Uninstall anytime via Windows [Settings → Apps → Installed apps].',
        ],
      },
    ],
    primerTitle: '15-Second Hangul Cheonjiin Vowel Primer',
    primerLead:
      'Cheonjiin builds all vowels from just three keys—Heaven(ㆍ), Earth(ㅡ), Human(ㅣ)—paired with 7 intuitive consonant cycle keys.',
    vowelTable: [
      { keys: 'ㅣ + ㆍ', result: 'ㅏ (a)', note: 'Tap ㆍ twice for ㅑ (ya)' },
      { keys: 'ㆍ + ㅣ', result: 'ㅓ (eo / e)', note: 'Used for Japanese e-row & Mongolian э' },
      { keys: 'ㆍ + ㅡ', result: 'ㅗ (o)', note: 'Heaven above Earth → ㅗ / MN о' },
      { keys: 'ㅡ + ㆍ', result: 'ㅜ (u)', note: 'Heaven below Earth → ㅜ / MN у' },
      { keys: 'Flutter / IME: ㆍ ㅡ ㆍ ㅣ · Web: ㆍ ㅡ ㅣ ㆍ', result: 'ㅘ (wa)', note: 'Used for Japanese わ / は' },
    ],
    firstWordTitle: '1-Minute "Type Your First Word" Walkthrough',
    firstWordLead: "Follow your platform’s row. → means the web next-syllable key. Brackets mark a candidate to select. On mobile, T1 cycles 1→2→3→4→1 on the current syllable. Hold to clear.",
    walkthroughs: [
      {
        langTag: '🇯🇵 Japanese (こんにちは)',
        targetWord: 'こんにちは',
        meaning: 'Hello (konnichiwa)',
        keySequence: FIRST_WORD_PATHS.ja,
      },
      {
        langTag: '🇨🇳 Chinese (你好 · 时间)',
        targetWord: '时间 (Untoned Isolation Demo)',
        meaning: 'Time (shí jiān — tone 2 + tone 1)',
        keySequence: FIRST_WORD_PATHS.zh,
        note: "The web example marks both tones. The mobile example marks only the second. Candidate rank and key count can differ.",
      },
      {
        langTag: '🇲🇳 Mongolian (Сайн)',
        targetWord: 'Сайн (сайн)',
        meaning: 'Good / Hello (Sain)',
        keySequence: FIRST_WORD_PATHS.mn,
      },
    ],
    tryInWebBtn: 'Try This Now in Web Simulator',
    goFeedbackBtn: 'Share How It Felt on Feedback Board',
  },

  ja: {
    pageHeading: 'はじめての方へ：目的・ブロック解除・使い方完全ガイド',
    pageLead:
      'なぜこのキーボードを作ったのか、Playストア外APKのセキュリティ警告を安全に解除してスマホに入れる手順、そして1分で最初の日本語を入力する方法をまとめました。',
    startEasyTitle: 'まずはお好きな方法でお試しください（おすすめ2通り）',
    option1Badge: '方法 1 · いちばん簡単（インストール不要）',
    option1Title: 'スマホ・iPhone・PCのブラウザで警告なしに今すぐ体験',
    option1Body:
      'APKのインストールや設定変更が不安な場合は、まずWeb体験版（/app/）をお試しください。警告画面なしでそのまま日本語天地人入力を試せます。',
    option1Btn: 'Webシミュレータを開く (/app/)',
    option2Badge: '方法 2 · スマホ実機キーボード',
    option2Title: 'AndroidにインストールしてLINEやChromeで直接打つ',
    option2Body:
      '実際の親指の動線や打鍵感を試す場合はAndroid APKを入れ、アプリ内「システムIME」タブのボタンを2回押すだけで切り替えできます。',
    option2Btn: 'APKダウンロード・QRコードへ',
    whyBlockedTitle: 'なぜPlayストアになく、インストール時に警告が出るのですか？',
    whyBlockedLead:
      '個人・学術研究用の無署名プレビュー版（Google Play審査前）のため、AndroidやWindowsが自動的に「提供元不明」の警告を表示します。辞書変換は100%端末内オフラインで動作し、INTERNET権限は明示的に同意（Opt-in）した場合のみ文字・会話・パスワードを0%含む純粋な数値統計を送信するために使用されます。公開集計は3セッション以上かつ異なる匿名トークン3件以上を満たす場合のみ掲載され（自由入力の一致率は非算出）、全ファイルのSHA-256ハッシュも公開しています。',
    scenarios: [
      {
        badge: '標準Android',
        title: '1) 「不明なアプリのインストール」が出たとき',
        steps: [
          [migration.ja.title, ...migration.ja.steps, migration.ja.update].join(' '),
          'ダウンロードした KeyComunicater-0.1.3-android.apk をタップします。',
          '「設定」を押し、「この提供元のアプリを許可」をオンにします。',
          '戻って「インストール」をタップすれば完了です。',
        ],
      },
      {
        badge: 'Samsung Galaxy (One UI 6以降)',
        title: '2) Galaxyでインストールボタンが押せないとき（自動ブロック機能）',
        steps: [
          '端末の [設定] → [セキュリティおよびプライバシー] → [自動ブロッカー] を開きます。',
          '一時的に「自動ブロッカー」をオフにしてからAPKをインストールします。',
          'インストール後は必要に応じて再びオンに戻してもキーボードは利用できます。',
        ],
      },
      {
        badge: 'Google Play プロテクト',
        title: '3) 「安全でないアプリがブロックされました」と出たとき',
        steps: [
          'Playプロテクトはストア未公開の新しい研究APKに対してこの表示を出します。',
          'ダイアログ下の [詳細（More details）] をタップします。',
          '表示される [無視してインストール（Install anyway）] を押してください。',
        ],
      },
      {
        badge: 'Windows 10 / 11 (.msi)',
        title: '4) Windows SmartScreen 解除とアンインストール方法',
        steps: [
          '青い警告が出たら [詳細情報] → [実行] を押します（管理者権限は不要です）。',
          'スタートメニューから Hangeul2SetIME を起動し、Ctrl+Alt+Space でON、Ctrl+Alt+1/2/3 で日・中・蒙を切り替えてメモ帳で試せます。',
          '不要になった場合は Windows「設定 → アプリ」から通常通り簡単にアンインストールできます。',
        ],
      },
    ],
    primerTitle: '15秒でわかる天地人（天ㆍ・地ㅡ・人ㅣ）の基本ルール',
    primerLead:
      '日本語の5母音は3つの母音キー（ㅣ・ㆍ・ㅡ）の組み合わせだけで直感的に表現できます。',
    vowelTable: [
      { keys: 'ㅣ + ㆍ', result: 'ㅏ (あ段 / a)', note: 'ㆍを2回で ㅑ (や行・拗音)' },
      { keys: 'ㆍ + ㅣ', result: 'ㅓ (え段 / e)', note: 'ㅋ+ㆍ+ㅣ で「け」に対応' },
      { keys: 'ㆍ + ㅡ', result: 'ㅗ (お段 / o)', note: '天が地の上 → ㅗ' },
      { keys: 'ㅡ + ㆍ / ㅡ単独', result: 'ㅜ / ㅡ (う段 / u)', note: 'ㅋ+ㅡ だけでも早打ちで「く」に対応' },
      { keys: 'Flutter / IME: ㆍ ㅡ ㆍ ㅣ · Web: ㆍ ㅡ ㅣ ㆍ', result: 'ㅘ (わ / は)', note: 'ㅇ+ㅘ →「わ」、助詞の「は」' },
    ],
    firstWordTitle: '1分チャレンジ：「こんにちは」などを実際に打ってみる',
    firstWordLead: "使用環境に合う行を選んでください。→ はウェブの次音節キー、[ ] は選択する候補です。 モバイルの T1 は現在の音節で 1→2→3→4→1 と循環し、長押しで指定を解除します。",
    walkthroughs: [
      {
        langTag: '🇯🇵 日本語 (こんにちは)',
        targetWord: 'こんにちは',
        meaning: 'こんにちは（標準あいさつ）',
        keySequence: FIRST_WORD_PATHS.ja,
      },
      {
        langTag: '🇨🇳 中国語 (时间)',
        targetWord: '时间',
        meaning: '時間 (shí jiān — 2声+1声)',
        keySequence: FIRST_WORD_PATHS.zh,
        note: "ウェブの例は両方の音節、モバイルの例は第2音節だけに声調を指定します。候補順位と打鍵数は変わる場合があります。",
      },
      {
        langTag: '🇲🇳 モンゴル語 (Сайн)',
        targetWord: 'Сайн (сайн)',
        meaning: 'こんにちは / 良い (Sain)',
        keySequence: FIRST_WORD_PATHS.mn,
      },
    ],
    tryInWebBtn: 'Web体験版で今すぐ打ってみる',
    goFeedbackBtn: '使ってみた感想・要望を投稿する',
  },

  zh: {
    pageHeading: '新手必看：项目初衷、安全拦截绕过与 1 分钟上手指南',
    pageLead:
      '这里为您清楚解释我们做这款软件的初衷、如何安全绕过 Android 未知来源/三星自动拦截/Play Protect 与 Windows SmartScreen 提示，以及 1 分钟打出第一句话的方法。',
    startEasyTitle: '推荐的两种开始方式',
    option1Badge: '方式一 · 最简单（0 秒免安装）',
    option1Title: '在手机浏览器或 iPhone 中直接试用（无任何拦截警告）',
    option1Body:
      '如果不想修改手机安装权限，可以直接打开网页体验版（/app/）。浏览器里即可体验完全相同的中文天地人输入与 T1 声调键盘。',
    option1Btn: '立即打开网页体验版 (/app/)',
    option2Badge: '方式二 · 手机系统输入法',
    option2Title: '安装 Android APK，在微信 / LINE / 浏览器中直接打字',
    option2Body:
      '想在真实聊天软件里测试顺手度，可下载 APK 并按下方指南完成安装，再进应用“系统键盘”页签点两次按钮即可开启。',
    option2Btn: '前往 APK 下载与扫码',
    whyBlockedTitle: '为什么安装非商店 APK 会弹出安全阻止提示？安全吗？',
    whyBlockedLead:
      '因为本项目目前处于学术研究公开预览阶段（Research Preview），尚未上架 Google Play 或微软商店，系统会对所有第三方签名安装包自动提示风险。词库索引与输入转换 100% 在本地离线完成，INTERNET 权限仅在您明确开启“同意（Opt-in）”后用于匿名上传不含任何文字/聊天/密码的纯数字指标；公开统计需同时满足 ≥3 次会话且 ≥3 个独立匿名令牌（自由输入不计入准确率），并公开全部 SHA-256 校验码。',
    scenarios: [
      {
        badge: '普通 Android 手机',
        title: '1) 弹出“不允许安装未知来源应用”时',
        steps: [
          [migration.zh.title, ...migration.zh.steps, migration.zh.update].join(' '),
          '点击下载好的 KeyComunicater-0.1.3-android.apk 文件。',
          '在弹窗点击【设置】→ 打开【允许安装来自此来源的应用】。',
          '返回点击【安装】即可。',
        ],
      },
      {
        badge: '三星 Galaxy (One UI 6 及以上)',
        title: '2) 安装按钮呈灰色无法点击（三星“安全风险自动拦截” / Auto Blocker）',
        steps: [
          '打开手机【设置】→【安全和隐私】→【自动拦截程序（Auto Blocker）】。',
          '暂时关闭该开关，然后重新点击 APK 完成安装。',
          '安装完成后可随时重新开启“自动拦截程序”，键盘功能不受影响。',
        ],
      },
      {
        badge: 'Google Play Protect',
        title: '3) 弹出“Play 保护机制已拦截不安全应用”时',
        steps: [
          '未上架 Play 商店的独立研究 APK 都会触发 Play Protect 常规提示。',
          '点击弹窗左下角的【更多详情（More details）】。',
          '点击展开后的【仍然安装（Install anyway）】即可正常完成安装。',
        ],
      },
      {
        badge: 'Windows 10 / 11 (.msi)',
        title: '4) Windows SmartScreen 解除与使用/卸载',
        steps: [
          '若出现蓝色 SmartScreen 保护弹窗，点击【更多信息】→【仍要运行】（无需管理员权限）。',
          '从开始菜单启动 Hangeul2SetIME，按 Ctrl+Alt+Space 开启，Ctrl+Alt+1/2/3 切换日/中/蒙，即可在记事本输入。',
          '卸载与普通软件完全一致：在 Windows【设置 → 应用】中一键彻底卸载。',
        ],
      },
    ],
    primerTitle: '15 秒看懂“天地人（ㆍ·ㅡ·ㅣ）”三键组合规律',
    primerLead: '韩文天地人仅用 3 个基础笔画键（天ㆍ、地ㅡ、人ㅣ）和 7 组辅音键，就能按读音拼出多国语言音节。',
    vowelTable: [
      { keys: 'ㅣ + ㆍ', result: 'ㅏ (a)', note: '连按两次 ㆍ 变成 ㅑ (ya)' },
      { keys: 'ㆍ + ㅣ', result: 'ㅓ (e/eo)', note: '例如 ㅈㆍㅣㅣㄴ → 젠 (jian)' },
      { keys: 'ㆍ + ㅡ', result: 'ㅗ (o)', note: '天在地上 → ㅗ' },
      { keys: 'ㅡ + ㆍ', result: 'ㅜ (u)', note: '天在地下 → ㅜ' },
      { keys: 'Flutter / IME: ㆍ ㅡ ㆍ ㅣ · Web: ㆍ ㅡ ㅣ ㆍ', result: 'ㅘ (wa)', note: '如 日语 わ / 中文音节拼合' },
    ],
    firstWordTitle: '1 分钟跟打体验（中文 · 日语 · 蒙古语）',
    firstWordLead: "请选择对应平台的一行。→ 表示网页的下一音节键，[ ] 表示要选的候选词。 移动端 T1 在当前音节循环 1→2→3→4→1，长按清除声调。",
    walkthroughs: [
      {
        langTag: '🇨🇳 中文 (你好 · 时间)',
        targetWord: '时间 (无声调隔离演示)',
        meaning: '时间 (shí jiān — 二声 + 一声)',
        keySequence: FIRST_WORD_PATHS.zh,
        note: "网页示例给两个音节标调，移动端示例只给第二个音节标调。候选顺序和按键数可能不同。",
      },
      {
        langTag: '🇯🇵 日语 (こんにちは)',
        targetWord: 'こんにちは',
        meaning: '你好 (konnichiwa)',
        keySequence: FIRST_WORD_PATHS.ja,
      },
      {
        langTag: '🇲🇳 蒙古语 (Сайн)',
        targetWord: 'Сайн (сайн)',
        meaning: '你好 / 好 (Sain)',
        keySequence: FIRST_WORD_PATHS.mn,
      },
    ],
    tryInWebBtn: '前往网页体验版试用 (/app/)',
    goFeedbackBtn: '去留言板告诉我们体验如何',
  },

  mn: {
    pageHeading: 'Анх удаа хэрэглэгчдэд: Зорилго, Хамгаалалт тайлах ба 1 минутын заавар',
    pageLead:
      'Яагаад энэ төслийг эхлүүлсэн бэ? Play Store-оос гадуурх APK суулгах үед гардаг анхааруулгыг хэрхэн аюулгүй давж суулгах вэ? Бас 1 минутад эхний үгээ бичих заавар энд байна.',
    startEasyTitle: 'Аль аргаар эхлэх вэ? (Хамгийн амархан 2 зам)',
    option1Badge: 'Арга 1 · Хамгийн амархан (Суулгалтгүй)',
    option1Title: 'Ямар ч анхааруулгагүйгээр Хөтөч / iPhone дээр шууд турших',
    option1Body:
      'Утасны аюулгүй байдлын тохиргоо өөрчлөхөөс эмээж байвал эхлээд Вэб симулятор (/app/)-ыг нээгээрэй. Суулгах шаардлагагүй 10 секундэд туршина.',
    option1Btn: 'Вэб симулятор нээх (/app/)',
    option2Badge: 'Арга 2 · Утасны үндсэн гар болгох',
    option2Title: 'Android APK суулгаад Messenger / Telegram дээр шууд бичих',
    option2Body:
      'Бодит утсан дээрээ Монгол 12 товч эгшгийн зохицлоор бичиж үзэхийг хүсвэл APK татаж суулгаад апп доторх 2 товчлуур дээр дарахад л хангалттай.',
    option2Btn: 'APK татах · QR код руу очих',
    whyBlockedTitle: 'Яагаад Play Store-т байхгүй тул анхааруулга гардаг вэ?',
    whyBlockedLead:
      'Энэ нь судалгаа, туршилтын зорилготой нээлттэй хувилбар (Research Preview) тул Google Play эсвэл Microsoft Store-т бүртгүүлээгүй байгаа. Бүх үсэг хөрвүүлэлт ба толь бичиг 100% төхөөрөмж дотор офлайн ажилладаг бөгөөд INTERNET эрхийг зөвхөн та зөвшөөрсөн (Opt-in) үед бичсэн үсэг·нууц үг 0% агуулсан цэвэр тоон статистик илгээхэд ашиглана (нийтийн нэгтгэлд ≥3 оролт ба ≥3 тусдаа нэргүй токен шаардлагатай ба чөлөөт бичлэгт таарцын хувь тооцохгүй). Бүх файлын SHA-256 кодыг нийтэд ил байрлуулсан.',
    scenarios: [
      {
        badge: 'Энгийн Android утас',
        title: '1) "Unknown apps / Үл мэдэгдэх апп" цонх гарвал',
        steps: [
          [migration.mn.title, ...migration.mn.steps, migration.mn.update].join(' '),
          'Татсан KeyComunicater-0.1.3-android.apk файл дээр дарна уу.',
          '[Тохиргоо / Settings] → [Энэ эх үүсвэрээс зөвшөөрөх] товчийг асаана.',
          'Буцаж ороод [Суулгах / Install] дарна.',
        ],
      },
      {
        badge: 'Samsung Galaxy (One UI 6+)',
        title: '2) Galaxy утсан дээр суулгах товч идэвхгүй байвал (Auto Blocker)',
        steps: [
          'Утасны [Settings] → [Security and privacy] → [Auto Blocker] цэс рүү орно уу.',
          '[Auto Blocker]-ийг түр унтраагаад APK файлаа суулгана.',
          'Суулгасны дараа буцаагаад асааж болно — гар хэвийн ажиллана.',
        ],
      },
      {
        badge: 'Google Play Protect',
        title: '3) "Unsafe app blocked / Play Protect" анхааруулга гарвал',
        steps: [
          'Play Store-т байхгүй шинэ судалгааны APK бүрт энэ анхааруулга гардаг.',
          'Цонхны доор байрлах [Дэлгэрэнгүй / More details] дээр дарна уу.',
          'Дараа нь гарч ирэх [Ямар ч байсан суулгах / Install anyway] дээр дарна уу.',
        ],
      },
      {
        badge: 'Windows 10 / 11 (.msi)',
        title: '4) Windows SmartScreen ба хэрэглэх · устгах заавар',
        steps: [
          'SmartScreen цонх гарвал [Дэлгэрэнгүй / More info] → [Ажиллуулах / Run anyway] дарна (Админ эрх хэрэггүй).',
          'Start цэснээс Hangeul2SetIME ажиллуулаад Ctrl+Alt+Space (асаах), Ctrl+Alt+1/2/3 (Япон/Хятад/Монгол) дарж Notepad дээр бичнэ.',
          'Устгахдаа Windows [Settings → Apps]-аас бусад программын адил устгана.',
        ],
      },
    ],
    primerTitle: 'Flutter / Android IME · 15 секундийн Чонжи-ин (ㆍ · ㅡ · ㅣ) эгшгийн зохицлын зарчим',
    primerLead:
      'Тэнгэр(ㆍ), Газар(ㅡ), Хүн(ㅣ) гурван эгшгийн товчоор Монголын бүх эгшиг ба Азийн үеүдийг зөвхөн том товчлуур дээр бүтээнэ.',
    vowelTable: [
      { keys: 'ㆍ / ㆍㆍ', result: 'а / я', note: '1 дарвал а, 2 дарвал я' },
      { keys: 'ㆍ + ㅡ / ㆍ + ㅡ + ㅣ', result: 'о / ө', note: 'Эгшиг зохицлоор о-оос ө шууд үүснэ' },
      { keys: 'ㅡ + ㆍ / ㅡ + ㆍ + ㅣ', result: 'у / ү', note: 'Эгшиг зохицлоор у-аас ү шууд үүснэ' },
      { keys: 'ㆍ + ㅣ / ㆍㆍ + ㅣ', result: 'э / е', note: 'Эм эгшиг' },
      { keys: 'ㅡ / ㅡ + ㅣ / ㅣ', result: 'ы / й / и', note: 'Харьяат болон эрс эгшиг' },
    ],
    firstWordTitle: '1 минутад эхний үгээ бичиж үзэх заавар',
    firstWordLead: "Өөрийн орчны мөрийг дагана уу. → нь вэбийн дараагийн үеийн товч, [ ] нь сонгох үг. Гар утсанд T1 нь одоогийн үед 1→2→3→4→1 гэж шилжинэ. Удаан дарвал тоныг арилгана.",
    walkthroughs: [
      {
        langTag: '🇲🇳 Монгол хэл (Сайн байна уу)',
        targetWord: 'Сайн',
        meaning: 'Сайн (Sain)',
        keySequence: FIRST_WORD_PATHS.mn,
      },
      {
        langTag: '🇯🇵 Япон хэл (こんにちは)',
        targetWord: 'こんにちは',
        meaning: 'Сайн байна уу (Konnichiwa)',
        keySequence: FIRST_WORD_PATHS.ja,
      },
      {
        langTag: '🇨🇳 Хятад хэл (时间)',
        targetWord: '时间',
        meaning: 'Цаг хугацаа (shí jiān)',
        keySequence: FIRST_WORD_PATHS.zh,
        note: "Вэб жишээнд хоёр үеийн тоныг, гар утсанд зөвхөн хоёр дахь үеийн тоныг заана. Сонголтын эрэмбэ болон даралтын тоо ялгаатай байж болно.",
      },
    ],
    tryInWebBtn: 'Вэб симулятор дээр одоо бичих',
    goFeedbackBtn: 'Туршсан сэтгэгдэл · алдаа бичих',
  },
};
