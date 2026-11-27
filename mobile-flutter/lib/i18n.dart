import 'package:flutter/material.dart';
import 'benchmark_card_data.dart';

enum AppLang { ko, en, ja, zh, mn }

extension AppLangMeta on AppLang {
  String get code {
    switch (this) {
      case AppLang.ko:
        return 'ko';
      case AppLang.en:
        return 'en';
      case AppLang.ja:
        return 'ja';
      case AppLang.zh:
        return 'zh';
      case AppLang.mn:
        return 'mn';
    }
  }

  String get nativeLabel {
    switch (this) {
      case AppLang.ko:
        return '한국어';
      case AppLang.en:
        return 'English';
      case AppLang.ja:
        return '日本語';
      case AppLang.zh:
        return '中文';
      case AppLang.mn:
        return 'Монгол';
    }
  }
}

AppLang detectDeviceLang(Locale? locale) {
  final code = (locale?.languageCode ?? '').toLowerCase();
  if (code.startsWith('ja')) return AppLang.ja;
  if (code.startsWith('zh')) return AppLang.zh;
  if (code.startsWith('mn')) return AppLang.mn;
  if (code.startsWith('ko')) return AppLang.ko;
  return AppLang.en;
}

class AppStrings {
  final String appTitle;
  final String appSubtitle;
  final String navLab;
  final String navIme;
  final String navBenchmark;
  final String navFeedback;

  // Lab
  final String labIntro;
  final String practiceLabel;
  final String tapHint;
  final String keystrokesLabel;
  final String kspcLabel;
  final String matchedBadge;
  final String resetBtn;
  final String outputLabel;
  final String dictLoading;
  final String toneOffLabel;
  final String tonePrefix;
  final String nextConfirmBtn;
  final String commitOrHanziBtn;

  // System IME tab
  final String imeTitle;
  final String imeDesc;
  final String imeStatusEnabled;
  final String imeStatusSelected;
  final String imeYes;
  final String imeNo;
  final String imeStep1Btn;
  final String imeStep2Btn;
  final String imeRefreshBtn;
  final String imeTestHint;
  final String imePrivacyTitle;
  final String imePrivacyBody;
  final String imeCheatsheetTitle;
  final String imeCheatsheetBody;

  // Benchmark tab
  final String benchTitle;
  final String benchSub;
  final List<({String title, String stat, String body})> benchCards;
  final String benchDisclosure;

  // Feedback tab
  final String fbTitle;
  final String fbDesc;
  final String fbBtnOpenBoard;
  final String fbBtnOpenPortal;
  final String fbBtnOpenPaper;
  final String fbNativeNote;

  // Research telemetry (Opt-in, zero text)
  final String telDialogTitle;
  final String telDialogBody;
  final String telAcceptBtn;
  final String telDeclineBtn;
  final String telCardTitle;
  final String telToggleLabel;
  final String telStatusActive;
  final String telStatusOff;
  final String telPreviewBtn;
  final String telFlushBtn;
  final String telJsonPreviewNote;
  final String telCountersLabel;

  const AppStrings({
    required this.appTitle,
    required this.appSubtitle,
    required this.navLab,
    required this.navIme,
    required this.navBenchmark,
    required this.navFeedback,
    required this.labIntro,
    required this.practiceLabel,
    required this.tapHint,
    required this.keystrokesLabel,
    required this.kspcLabel,
    required this.matchedBadge,
    required this.resetBtn,
    required this.outputLabel,
    required this.dictLoading,
    required this.toneOffLabel,
    required this.tonePrefix,
    required this.nextConfirmBtn,
    required this.commitOrHanziBtn,
    required this.imeTitle,
    required this.imeDesc,
    required this.imeStatusEnabled,
    required this.imeStatusSelected,
    required this.imeYes,
    required this.imeNo,
    required this.imeStep1Btn,
    required this.imeStep2Btn,
    required this.imeRefreshBtn,
    required this.imeTestHint,
    required this.imePrivacyTitle,
    required this.imePrivacyBody,
    required this.imeCheatsheetTitle,
    required this.imeCheatsheetBody,
    required this.benchTitle,
    required this.benchSub,
    required this.benchCards,
    required this.benchDisclosure,
    required this.fbTitle,
    required this.fbDesc,
    required this.fbBtnOpenBoard,
    required this.fbBtnOpenPortal,
    required this.fbBtnOpenPaper,
    required this.fbNativeNote,
    required this.telDialogTitle,
    required this.telDialogBody,
    required this.telAcceptBtn,
    required this.telDeclineBtn,
    required this.telCardTitle,
    required this.telToggleLabel,
    required this.telStatusActive,
    required this.telStatusOff,
    required this.telPreviewBtn,
    required this.telFlushBtn,
    required this.telJsonPreviewNote,
    required this.telCountersLabel,
  });
}

const Map<AppLang, AppStrings> APP_STRINGS = {
  AppLang.ko: AppStrings(
    appTitle: 'Key Comunicater',
    appSubtitle: '천지인 12키 다국어(일·중·몽·한) 입력 실험 & 시스템 키보드',
    navLab: '체험실',
    navIme: '시스템 키보드',
    navBenchmark: '논문 수치',
    navFeedback: '피드백',
    labIntro: '하단 4×4 천지인 자판으로 일본어·중국어·몽골어·한국어를 바로 입력해 보세요.',
    practiceLabel: '따라치기 예문',
    tapHint: '힌트',
    keystrokesLabel: '타수',
    kspcLabel: 'KSPC',
    matchedBadge: '목표 일치!',
    resetBtn: '초기화',
    outputLabel: '입력 결과 (후보 칩을 눌러 한자·단어 확정)',
    dictLoading: '사전 데이터를 불러오는 중…',
    toneOffLabel: '성조 T1',
    tonePrefix: '성조 ',
    nextConfirmBtn: '다음',
    commitOrHanziBtn: '확정',
    imeTitle: 'Android 시스템 키보드(IME)로 폰 전체에서 쓰기',
    imeDesc: '카카오톡, LINE, WeChat, Chrome 등 모든 앱에서 한글 천지인 자판으로 일본어·중국어·몽골어를 입력할 수 있습니다.',
    imeStatusEnabled: '시스템 키보드 허용됨',
    imeStatusSelected: '현재 기본 키보드 선택됨',
    imeYes: '활성',
    imeNo: '미설정',
    imeStep1Btn: '1. Android 설정에서 키보드 켜기',
    imeStep2Btn: '2. Key Comunicater 키보드 선택하기',
    imeRefreshBtn: '상태 새로고침',
    imeTestHint: '여기를 터치해 실제 시스템 키보드로 입력을 테스트하세요…',
    imePrivacyTitle: '대화 내용 0% 수집 · 동의 시 숫자 통계만 전송',
    imePrivacyBody: '모든 자모 조합·사전 변환은 100% 기기 내에서 오프라인 동작합니다. 연구 통계 공유에 동의하신 경우에만 타수·소요 시간·오타 수 등 순수 숫자 JSON을 연구 스테이징 서버로 전송하며, 입력한 글자·단어·대화·비밀번호는 단 1바이트도 수집하지 않습니다.',
    imeCheatsheetTitle: '다국어 빠른 입력 가이드',
    imeCheatsheetBody:
        '• 일본어(JA): ㄱ→が행 / ㅋ→か행 / ㅇ받침→ん / ㅅ받침→っ\n'
        '• 중국어(ZH): 발음(예: 시+다음+젠) + [성조 T1] 순환(1~4성)\n'
        '• 몽골어(MN): 천ㆍ/지ㅡ/인ㅣ 모음조화로 35자 1:1 입력 (ㆍㆍ→я, ㆍㅡ→о, ㆍㅡㅣ→ө)',
    benchTitle: '학술 벤치마크 핵심 결과',
    benchSub: '27종 대본 · 207회 시뮬레이션 · 원문 100% 일치 기준',
    benchCards: [
      (
        title: '일본어 (모바일 천지인 B2 vs 12키 플릭)',
        stat: '$jaB2Kspc KSPC · $jaB2Seconds초 (플릭 $jaFlickSeconds초, 차이 $jaTimeGap초)',
        body: '모델에서 예측한 엄지 이동거리는 B2 초성 축약이 $jaB2Distance mm, 일본어 12키 플릭이 $jaFlickDistance mm입니다.',
      ),
      (
        title: '중국어 (모바일 T1 성조 + PC 2벌식)',
        stat: '모바일 T1+B1 5.30 KSPC · PC 3.02 vs 3.31 KSPC',
        body: '모바일 T1 성조 순환키와 무성조 음절 격리로 오작동을 방지하고, PC에서는 한글 2벌식이 성조 생략·지정 모두 QWERTY 병음을 앞섰습니다.',
      ),
      (
        title: '몽골어 (모음조화 12키 vs 35키 키릴)',
        stat: '15.0 mm (3배 넓은 키폭) · B1 14.43초 vs 35키 14.10초',
        body: '작은 35키(5.0 mm) 대신 3배 넓은 15.0 mm 12키에 35자를 전단사 매핑해 오타 부담을 낮추며 대등한 입력 속도를 확보했습니다.',
      ),
    ],
    benchDisclosure: '수치는 내장 사전에 포함된 어휘를 대상으로 KLM/Fitts 모델에서 계산한 예측값입니다.',
    fbTitle: '전세계 원어민 테스터 피드백 참여',
    fbDesc: '일본어·중국어·몽골어 원어민과 연구자분들의 실제 타이핑 경험(발음 매핑의 자연스러움, 후보 순서, 누락 단어, 오작동)을 공식 포털 피드백 게시판에 남겨 주세요.',
    fbBtnOpenBoard: '5개 국어 피드백 게시판 열기',
    fbBtnOpenPortal: '공식 홈페이지 열기',
    fbBtnOpenPaper: '학술 논문 PDF 열기',
    fbNativeNote: '링크를 누르면 선택하신 언어(?lang=ko) 상태로 웹 브라우저가 열립니다.',
    telDialogTitle: '논문 연구용 익명 타이핑 통계 참여 안내',
    telDialogBody: '이 앱이 카카오톡·LINE·체험실 등에서 실제로 얼마나 빠르고 정확하게 입력되는지 학술 논문에 반영하기 위해, 입력이 끝날 때 순수 숫자 통계만 익명으로 전송할 수 있습니다.\n\n• 전송 항목: 언어(JA/ZH/MN/KO), 총 타수, 출력 글자 수(개수만), 입력 소요 시간(ms), 지우기(⌫) 횟수, 후보 선택 횟수\n• 공개·정확도 기준: 공개 집계는 세션 3건 이상 및 서로 다른 익명 인증 토큰 3개 이상을 모두 충족한 경우에만 반영되며, 자유 입력(free_typing)은 정답 대조가 없어 정확도(%)에 포함되지 않습니다\n• 절대 수집 안 함: 입력하신 글자·단어·문장·대화 내용·비밀번호(보안 규칙에서 원천 차단)',
    telAcceptBtn: '동의하고 연구에 참여',
    telDeclineBtn: '동의 안 함 (로컬만 사용)',
    telCardTitle: '논문 연구 타이핑 통계 (대화 내용 0%)',
    telToggleLabel: '순수 숫자 타이핑 통계 자동 전송',
    telStatusActive: '참여 중 (세션 종료·예문 완료 시 자동 전송)',
    telStatusOff: '꺼짐 (로컬 기기에만 머무름)',
    telPreviewBtn: '전송 JSON 보기',
    telFlushBtn: '지금 전송',
    telJsonPreviewNote: '실제로 연구 스테이징(telemetryStaging)으로 전송되는 순수 숫자 JSON 구조입니다. 자유 문자열 필드는 Firestore 보안 규칙이 차단합니다.',
    telCountersLabel: '전송 완료 / 대기',
  ),
  AppLang.en: AppStrings(
    appTitle: 'Key Comunicater',
    appSubtitle: 'Multilingual Cheonjiin (JA/ZH/MN/KO) Lab & System Keyboard',
    navLab: 'Try Lab',
    navIme: 'System IME',
    navBenchmark: 'Research',
    navFeedback: 'Feedback',
    labIntro: 'Type Japanese, Chinese, Mongolian, or Korean right here using the 12-key Cheonjiin keypad.',
    practiceLabel: 'Practice Prompt',
    tapHint: 'Hint',
    keystrokesLabel: 'Keys',
    kspcLabel: 'KSPC',
    matchedBadge: 'Matched!',
    resetBtn: 'Reset',
    outputLabel: 'Output (tap candidate chips to commit Kanji/Hanzi/words)',
    dictLoading: 'Loading offline dictionaries…',
    toneOffLabel: 'Tone T1',
    tonePrefix: 'Tone ',
    nextConfirmBtn: 'Next',
    commitOrHanziBtn: 'Select',
    imeTitle: 'Use as Your Android System Keyboard',
    imeDesc: 'Enable Key Comunicater in Android Settings to type Japanese, Chinese, Mongolian, or Korean in LINE, WeChat, KakaoTalk, or any app.',
    imeStatusEnabled: 'Enabled in Android Settings',
    imeStatusSelected: 'Selected as Active Keyboard',
    imeYes: 'Active',
    imeNo: 'Not set',
    imeStep1Btn: '1. Enable in Android Keyboard Settings',
    imeStep2Btn: '2. Switch to Key Comunicater IME',
    imeRefreshBtn: 'Refresh Status',
    imeTestHint: 'Tap here to test the active Android system keyboard…',
    imePrivacyTitle: 'Zero Text Collection · Opt-In Numeric Stats Only',
    imePrivacyBody: 'All syllable composition and dictionary lookups run 100% locally offline. Internet is used ONLY if you opt in to upload pure numeric typing counters (keystrokes, char counts, ms, backspaces). Zero typed characters, words, chats, or passwords are ever stored or sent.',
    imeCheatsheetTitle: 'Quick Multilingual Input Guide',
    imeCheatsheetBody:
        '• Japanese (JA): ㄱ→が-row / ㅋ→か-row / coda ㅇ→ん / coda ㅅ→っ\n'
        '• Chinese (ZH): Phonetic syllable + tap [Tone T1] (tones 1–4) with untoned syllable isolation\n'
        '• Mongolian (MN): 3-vowel harmony (ㆍ/ㅡ/ㅣ) bijectively covers all 35 Cyrillic letters on 12 large keys',
    benchTitle: 'Academic Benchmark Highlights',
    benchSub: '27 scripts · 207 deterministic runs · 100% exact match',
    benchCards: [
      (
        title: 'Japanese (Mobile Cheonjiin B2 vs 12-Key Flick)',
        stat: '$jaB2Kspc KSPC · $jaB2Seconds s (Flick $jaFlickSeconds s, gap $jaTimeGap s)',
        body: 'The model predicts $jaB2Distance mm of thumb travel for B2 initial-consonant input and $jaFlickDistance mm for 12-key Flick.',
      ),
      (
        title: 'Chinese (Mobile T1+B1 & PC 2-Set)',
        stat: 'Mobile T1+B1 5.30 KSPC · PC 3.02 vs 3.31 KSPC',
        body: 'Untoned chunk isolation keeps earlier syllables clean; on PC, Hangul 2-Set outperforms QWERTY Pinyin in both omitted and Shift+1..5 toned modes.',
      ),
      (
        title: 'Mongolian (Vowel-Harmony 12-Key vs 35-Key Cyrillic)',
        stat: '15.0 mm key width (3× wider) · B1 14.43 s vs 14.10 s',
        body: 'By mapping 35 Cyrillic characters cleanly across 12 large keys (15.0 mm vs 5.0 mm), accuracy target size triples with virtually equal speed.',
      ),
    ],
    benchDisclosure: 'These figures are KLM/Fitts model predictions for vocabulary in the bundled dictionaries.',
    fbTitle: 'Join Our Global Native-Speaker Study',
    fbDesc: 'Native speakers of Japanese, Chinese, Mongolian, and researchers: please test the keyboard and report phonetic mapping clarity, candidate ranking, or bugs.',
    fbBtnOpenBoard: 'Open Feedback Board',
    fbBtnOpenPortal: 'Open Global Portal',
    fbBtnOpenPaper: 'Read Research Paper PDF',
    fbNativeNote: 'Links open in your browser pre-set to English (?lang=en).',
    telDialogTitle: 'Contribute Anonymous Numeric Typing Metrics?',
    telDialogBody: 'To measure real-world typing speed and efficiency for our research paper, you can opt in to share pure numeric typing counters when finishing a prompt or app input session.\n\n• Sent: language code, keystrokes, output char count (number only), active ms, backspaces, candidate picks\n• Publication & accuracy scope: public aggregates require >= 3 sessions AND >= 3 distinct anonymous auth tokens; exact-match rate applies only to target-prompt runs (0% for ungraded free typing)\n• NEVER collected: typed characters, words, chat messages, or password fields (blocked by server schema rules)',
    telAcceptBtn: 'Opt In (Share Numeric Stats)',
    telDeclineBtn: 'No Thanks (Local Only)',
    telCardTitle: 'Research Telemetry (0% Chat Text)',
    telToggleLabel: 'Auto-send pure numeric typing counters',
    telStatusActive: 'Active (uploads cleanly on session end)',
    telStatusOff: 'Off (nothing leaves this phone)',
    telPreviewBtn: 'Preview JSON',
    telFlushBtn: 'Sync Now',
    telJsonPreviewNote: 'Exact zero-text JSON payload schema uploaded to telemetryStaging. Free-text fields are rejected by Firestore rules.',
    telCountersLabel: 'Sent / Queued',
  ),
  AppLang.ja: AppStrings(
    appTitle: 'Key Comunicater',
    appSubtitle: 'ハングル天地人12キー 多言語入力ラボ & Android IME',
    navLab: '入力実験室',
    navIme: 'システムIME',
    navBenchmark: '研究数値',
    navFeedback: 'フィードバック',
    labIntro: '下の4×4天地人キーパッドで日本語・中国語・モンゴル語・韓国語をそのまま試せます。',
    practiceLabel: '練習例文',
    tapHint: 'ヒント',
    keystrokesLabel: '打鍵数',
    kspcLabel: 'KSPC',
    matchedBadge: '一致!',
    resetBtn: 'リセット',
    outputLabel: '入力結果（候補チップをタップして漢字・語句を確定）',
    dictLoading: 'オフライン辞書を読み込み中…',
    toneOffLabel: '声調 T1',
    tonePrefix: '声調 ',
    nextConfirmBtn: '次へ',
    commitOrHanziBtn: '変換確定',
    imeTitle: 'Androidシステムキーボードとして使う',
    imeDesc: 'LINE・Chrome・メモ帳など普段お使いのアプリで、天地人配列による日本語・中国語・モンゴル語入力を試せます。',
    imeStatusEnabled: '設定でキーボード有効化済み',
    imeStatusSelected: '現在の標準キーボードに選択中',
    imeYes: '有効',
    imeNo: '未設定',
    imeStep1Btn: '1. Android設定でキーボードを有効にする',
    imeStep2Btn: '2. Key Comunicater に切り替える',
    imeRefreshBtn: '状態を更新',
    imeTestHint: 'ここをタップしてシステムIMEの動作をテストできます…',
    imePrivacyTitle: '入力内容0%収集・同意時のみ数値統計を送信',
    imePrivacyBody: 'すべての仮名・漢字変換と辞書処理は端末内で100%オフライン動作します。研究協力に同意された場合のみ、打鍵数・出力文字数(数のみ)・所要時間・削除回数など純粋な数値統計のみを匿名送信し、文章やパスワードは一切送信しません。',
    imeCheatsheetTitle: '日本語・多言語 入力ガイド',
    imeCheatsheetBody:
        '• 日本語(JA): ㄱ→が行 / ㅋ→か行 / 終声ㅇ→ん / 終声ㅅ→っ (例: コンニチワ→こんにちは)\n'
        '• 中国語(ZH): 発音＋[声調 T1]循環(1〜4声)、無声調音節は自動分離\n'
        '• モンゴル語(MN): 天ㆍ・地ㅡ・人ㅣの母音調和でキリル35文字を12キーに全単射配置',
    benchTitle: '学術ベンチマーク主要結果',
    benchSub: '27スクリプト・207試行・原文100%一致基準',
    benchCards: [
      (
        title: '日本語（天地人B2 vs 12キーフリック）',
        stat: '$jaB2Kspc KSPC · $jaB2Seconds秒（フリック$jaFlickSeconds秒、差$jaTimeGap秒）',
        body: 'モデル上の親指の移動距離はB2初声省略入力で $jaB2Distance mm、12キーフリックで $jaFlickDistance mmです。',
      ),
      (
        title: '中国語（モバイルT1+B1・PC 2バル式）',
        stat: 'モバイル 5.30 KSPC · PC 3.02 vs 3.31 KSPC',
        body: '声調省略・Shift+1〜5声調指定の双方で、PCハングル2バル式がQWERTYピンインを上回る結果を示しました。',
      ),
      (
        title: 'モンゴル語（母音調和12キー vs 35キー）',
        stat: '15.0 mm キー幅（3倍） · B1 14.43秒 vs 14.10秒',
        body: 'キリル35文字を3倍広い15.0 mmの12キーへ整理することで、同等速度のまま誤タップ負担を大きく抑えました。',
      ),
    ],
    benchDisclosure: '数値は内蔵辞書の語彙を対象にKLM/Fittsモデルで算出した予測値です。',
    fbTitle: '日本語ネイティブ話者のテスト参加・ご意見募集',
    fbDesc: '仮名マッピングの分かりやすさ、漢字変換候補の順位、誤動作や改善案などをぜひお寄せください。日本語のまま投稿できます。',
    fbBtnOpenBoard: 'フィードバック掲示板を開く',
    fbBtnOpenPortal: '公式ポータルを見る',
    fbBtnOpenPaper: '論文PDFを開く',
    fbNativeNote: 'ボタンから日本語表示（?lang=ja）のまま掲示板が開きます。',
    telDialogTitle: '研究論文用の匿名打鍵数値統計へのご協力',
    telDialogBody: 'LINEやChrome等での実利用・練習時の入力効率を論文で検証するため、純粋な数値カウンタのみを匿名送信する機能を用意しています。\n\n• 送信内容: 言語コード、打鍵数、確定文字数(件数のみ)、入力時間(ms)、バックスペース回数、候補選択回数\n• 公開・精度基準: 公開集計は3セッション以上かつ異なる匿名認証トークン3件以上を満たすグループのみ掲載し、自由入力(free_typing)は正答対照がないため一致率(%)には含めません\n• 絶対に送信しない項目: 入力した文字・単語・会話文・パスワード(サーバ側ルールでも遮断)',
    telAcceptBtn: '同意して数値統計を共有',
    telDeclineBtn: '同意しない（端末内のみ）',
    telCardTitle: '研究数値テレメトリ（文章収集0%）',
    telToggleLabel: '純粋な数値カウンタの自動送信',
    telStatusActive: '有効（入力終了・例文達成時に自動送信）',
    telStatusOff: 'オフ（端末外への送信なし）',
    telPreviewBtn: '送信JSON確認',
    telFlushBtn: '今すぐ送信',
    telJsonPreviewNote: '実際に研究ステージングへ送信される数値専用JSONです。自由文字列はFirestoreルールにより拒否されます。',
    telCountersLabel: '送信済 / 待機中',
  ),
  AppLang.zh: AppStrings(
    appTitle: 'Key Comunicater',
    appSubtitle: '天地人12键 多语言(日·中·蒙·韩)输入实验室与系统键盘',
    navLab: '输入体验',
    navIme: '系统键盘',
    navBenchmark: '论文数据',
    navFeedback: '反馈参与',
    labIntro: '使用下方 4×4 天地人键盘，直接体验日语、中文、蒙古语与韩语输入。',
    practiceLabel: '练习例句',
    tapHint: '提示',
    keystrokesLabel: '按键数',
    kspcLabel: 'KSPC',
    matchedBadge: '已匹配!',
    resetBtn: '清空',
    outputLabel: '输入结果（点击候选词确认汉字或词组）',
    dictLoading: '正在加载离线词库…',
    toneOffLabel: '声调 T1',
    tonePrefix: '声调 ',
    nextConfirmBtn: '下一音',
    commitOrHanziBtn: '确认词',
    imeTitle: '作为 Android 系统输入法在手机全应用使用',
    imeDesc: '启用后即可在微信、LINE、KakaoTalk、浏览器等任意应用中，用天地人12键输入中文、日语或蒙古语。',
    imeStatusEnabled: '已在系统设置中启用',
    imeStatusSelected: '已选为当前默认键盘',
    imeYes: '已启用',
    imeNo: '未设置',
    imeStep1Btn: '1. 打开 Android 键盘设置并启用',
    imeStep2Btn: '2. 切换为 Key Comunicater 输入法',
    imeRefreshBtn: '刷新状态',
    imeTestHint: '点击此处测试已启用的 Android 系统键盘…',
    imePrivacyTitle: '零对话采集 · 仅在同意后上传纯数字统计',
    imePrivacyBody: '所有拼音、声调和本地词库匹配均 100% 在本机离线完成。仅当您明确开启“研究统计共享”时，才在会话结束时上传按键次数、输出字数（仅数字）、耗时与退格次数；绝不收集或上传任何聊天文字、词语或密码。',
    imeCheatsheetTitle: '多语言快速上手指南',
    imeCheatsheetBody:
        '• 中文(ZH): 先打音节（如 시 + 다음 + 젠），再按 [声调 T1] 键（1~4声）过滤同音字；未标调音节自动隔离不串调\n'
        '• 日语(JA): ㄱ→が/ぎ/ぐ/げ/ご，ㅋ→か/き/く/け/こ，韵尾ㅇ→ん，ㅅ→っ\n'
        '• 蒙古语(MN): 利用天ㆍ/地ㅡ/人ㅣ元音和谐，12个大键双射对应35个西里尔字母',
    benchTitle: '学术基准测试核心数据',
    benchSub: '27 组语料 · 207 次仿真 · 原文 100% 一致',
    benchCards: [
      (
        title: '中文（手机端 T1+B1 与电脑端 2 拼比较）',
        stat: '手机端 T1+B1 5.30 KSPC · 电脑端 3.02 vs 3.31 KSPC',
        body: '手机端结合首音节预测可将声调额外按键大幅抵消；电脑端无论省略声调还是 Shift+1~5 标调，韩文二拼均少于 QWERTY 拼音按键数。',
      ),
      (
        title: '日语（天地人 B2 vs 12 键滑动 Flick）',
        stat: '$jaB2Kspc KSPC · $jaB2Seconds秒（滑行输入$jaFlickSeconds秒，相差$jaTimeGap秒）',
        body: '模型预测的拇指移动距离为：B2 声母缩写 $jaB2Distance mm，日语 12 键滑行输入 $jaFlickDistance mm。',
      ),
      (
        title: '蒙古语（元音和谐 12 键 vs 35 键西里尔）',
        stat: '15.0 mm 宽键距（3 倍） · B1 14.43秒 vs 14.10秒',
        body: '用 3 倍宽的大按键（15.0 mm 对 5.0 mm）容纳全部 35 个西里尔字母，在降低误触的同时保持相近输入速度。',
      ),
    ],
    benchDisclosure: '以上数值是 KLM/Fitts 模型对内置词库中词汇的预测值。',
    fbTitle: '诚邀母语测试者提交真实使用反馈',
    fbDesc: '欢迎中文母语用户测试声调按键顺手度、同音词排序与词库覆盖，并直接用中文在官方留言板留言！',
    fbBtnOpenBoard: '打开多语言反馈留言板',
    fbBtnOpenPortal: '访问官方网站',
    fbBtnOpenPaper: '查看研究论文 PDF',
    fbNativeNote: '链接将自动以简体中文页面 (?lang=zh) 打开。',
    telDialogTitle: '参与学术论文匿名打字统计研究',
    telDialogBody: '为了在学术论文中评估真实手机打字速度与纠错率，可在您的允许下于每次输入结束时仅上传纯数字计数统计。\n\n• 仅上传数字: 语言代码、总按键数、输出字符数量、有效耗时(ms)、退格次数、候选选词次数\n• 公开与准确率说明: 仅当分组同时满足 ≥3 次会话且 ≥3 个独立匿名令牌时才公开汇总；自由输入(free_typing)无对照原文，不计入准确率\n• 绝对不上传: 输入的文字、词句、聊天内容或密码（服务器端安全规则物理拦截）',
    telAcceptBtn: '同意并共享纯数字统计',
    telDeclineBtn: '暂不共享（仅本地使用）',
    telCardTitle: '论文打字数字统计（对话内容 0%）',
    telToggleLabel: '自动上传纯数字打字统计',
    telStatusActive: '已开启（会话结束/例句完成时自动上传）',
    telStatusOff: '已关闭（不会上传任何数据）',
    telPreviewBtn: '预览 JSON',
    telFlushBtn: '立即同步',
    telJsonPreviewNote: '实际上传至研究暂存区的纯数字 JSON 结构，服务器规则会拒绝任何自由文本字段。',
    telCountersLabel: '已上传 / 队列中',
  ),
  AppLang.mn: AppStrings(
    appTitle: 'Key Comunicater',
    appSubtitle: 'Чонжи-ин 12 товчлуурт олон хэлний (MN·JA·ZH·KO) гарын систем',
    navLab: 'Туршилт',
    navIme: 'Системийн гар',
    navBenchmark: 'Судалгаа',
    navFeedback: 'Санал хүсэлт',
    labIntro: 'Доорх 12 товчлуурт Чонжи-ин гараар Монгол, Япон, Хятад, Солонгос бичвэрийг шууд туршаарай.',
    practiceLabel: 'Дасгал өгүүлбэр',
    tapHint: 'Зөвлөгөө',
    keystrokesLabel: 'Товшилт',
    kspcLabel: 'KSPC',
    matchedBadge: 'Таарлаа!',
    resetBtn: 'Цэвэрлэх',
    outputLabel: 'Бичвэрийн үр дүн (санал болгосон үгийг дарж сонгоно уу)',
    dictLoading: 'Офлайн толь ачаалж байна…',
    toneOffLabel: 'Өргөлт T1',
    tonePrefix: 'Өргөлт ',
    nextConfirmBtn: 'Дараах',
    commitOrHanziBtn: 'Баталгаажуулах',
    imeTitle: 'Android утасны үндсэн гар болгон ашиглах',
    imeDesc: 'Тохиргоонд идэвхжүүлснээр Messenger, Telegram, WhatsApp, хөтөч зэрэг бүх апп-д 12 том товчлуураар Монгол кирилл бичих боломжтой.',
    imeStatusEnabled: 'Системийн тохиргоонд идэвхтэй',
    imeStatusSelected: 'Одоогийн идэвхтэй гар болсон',
    imeYes: 'Идэвхтэй',
    imeNo: 'Идэвхгүй',
    imeStep1Btn: '1. Android гарын тохиргоог нээх',
    imeStep2Btn: '2. Key Comunicater гар луу шилжих',
    imeRefreshBtn: 'Төлөв шинэчлэх',
    imeTestHint: 'Энд дарж системийн гарыг шууд шалгаарай…',
    imePrivacyTitle: 'Бичвэр огт авахгүй · Зөвхөн зөвшөөрлөөр тоон статистик илгээнэ',
    imePrivacyBody: 'Бүх үсэг хөрвүүлэлт ба толь бичиг 100% офлайн ажиллана. Зөвхөн та судалгаанд зөвшөөрсөн тохиолдолд товшилтын тоо, тэмдэгтийн тоо, зарцуулсан хугацаа зэрэг цэвэр тоон статистикийг илгээх ба таны бичсэн үг, өгүүлбэр, чат огт цуглуулахгүй.',
    imeCheatsheetTitle: 'Монгол 35 үсгийг 12 товчоор бичих зарчим',
    imeCheatsheetBody:
        '• Эгшгийн зохицол (ㆍ Тэнгэр / ㅡ Газар / ㅣ Хүн): ㆍ→а, ㆍㆍ→я, ㆍㅡ→о, ㆍㅡㅣ→ө, ㅡ→ы, ㅡㆍ→у, ㅡㆍㆍ→ю, ㅡㆍㅣ→ү, ㅡㅣ→й, ㅣ→и, ㆍㅣ→э, ㆍㆍㅣ→е\n'
        '• Гийгүүлэгч (7 бүлэг): ㄱㅋ→г/х/к, ㄴㄹ→н/л/р, ㄷㅌ→д/т, ㅂㅍ→б/в/п/ф, ㅅㅎ→с/ш/щ, ㅈㅊ→ж/з/ц/ч, ㅇㅁ→м/ь/ъ',
    benchTitle: 'Эрдэм шинжилгээний харьцуулалтын гол үр дүн',
    benchSub: '27 эх · 207 туршилт · 100% зөв бичвэр',
    benchCards: [
      (
        title: 'Монгол хэл (Эгшгийн зохицлын 12 товч vs 35 товч)',
        stat: '15.0 mm өргөн товч (3 дахин том) · B1 14.43 сек vs 14.10 сек',
        body: '35 товчны жижиг зайнаас (5.0 mm) 3 дахин өргөн 15.0 mm товчинд 35 үсгийг давхцалгүй багтааж, алдааг багасган ойролцоо хурд үзүүлэв.',
      ),
      (
        title: 'Япон хэл (Чонжи-ин B2 vs Флик 12 товч)',
        stat: '$jaB2Kspc KSPC · $jaB2Seconds сек (флик $jaFlickSeconds сек, зөрүү $jaTimeGap сек)',
        body: 'Загварын тооцоогоор эрхий хурууны шилжилт B2 товчлолоор $jaB2Distance мм, 12 товчтой фликээр $jaFlickDistance мм байна.',
      ),
      (
        title: 'Хятад хэл (Гар утасны T1+B1 ба PC 2-бүл)',
        stat: 'Гар утас 5.30 KSPC · PC 3.02 vs 3.31 KSPC',
        body: 'Компьютер дээр 2-бүлийн Хангыл оролт нь хөг оруулсан болон оруулаагүй аль ч горимд QWERTY пиньинээс цөөн товшилттой байв.',
      ),
    ],
    benchDisclosure: 'Эдгээр үзүүлэлт нь суулгасан толь бичгийн үгсэд зориулсан KLM/Fitts загварын тооцоо юм.',
    fbTitle: 'Монгол, Япон, Хятад унаган хэлтнүүдийг туршилтад урьж байна',
    fbDesc: '12 товчлуурт Монгол эгшгийн зохицлын бичлэг хэр эвтэйхэн байгаа, ямар үг дутуу байгаа талаар Монгол хэлээрээ сэтгэгдэл үлдээнэ үү.',
    fbBtnOpenBoard: 'Санал хүсэлтийн самбар нээх',
    fbBtnOpenPortal: 'Албан ёсны вэб хуудас нээх',
    fbBtnOpenPaper: 'Судалгааны PDF үзэх',
    fbNativeNote: 'Холбоос Монгол хэлний хуудсаар (?lang=mn) шууд нээгдэнэ.',
    telDialogTitle: 'Судалгааны нэрээ нууцалсан тоон статистикт оролцох уу?',
    telDialogBody: 'Энэ гарын бодит хэрэглээний хурд, оновчлолыг эрдэм шинжилгээний өгүүлэлд тусгахын тулд таны зөвшөөрлөөр зөвхөн тоон үзүүлэлт илгээж болно.\n\n• Илгээх зүйлс: хэлний код, нийт товшилт, гарсан үсгийн тоо, идэвхтэй хугацаа (ms), устгах тоо\n• Нийтлэх ба нарийвчлалын хязгаар: нийтийн нэгтгэлд ≥3 удаагийн оролт болон ≥3 тусдаа нэргүй токен шаардах ба чөлөөт бичлэгт (free_typing) таарцын хувь тооцохгүй\n• Огт илгээхгүй: таны бичсэн үг, чат мессеж, нууц үг (серверийн дүрмээр хаагдсан)',
    telAcceptBtn: 'Зөвшөөрөх (Тоон статистик)',
    telDeclineBtn: 'Татгалзах (Зөвхөн дотоод)',
    telCardTitle: 'Судалгааны тоон статистик (Бичвэр 0%)',
    telToggleLabel: 'Цэвэр тоон статистик автоматаар илгээх',
    telStatusActive: 'Идэвхтэй (бичиж дуусах үед илгээгдэнэ)',
    telStatusOff: 'Идэвхгүй (утсаас гадагш гарахгүй)',
    telPreviewBtn: 'JSON харах',
    telFlushBtn: 'Одоо илгээх',
    telJsonPreviewNote: 'Судалгааны түр санд илгээгдэх цэвэр тоон JSON бүтэц. Чөлөөт текст серверийн дүрмээр хориглогдсон.',
    telCountersLabel: 'Илгээсэн / Хүлээгдэж буй',
  ),
};
