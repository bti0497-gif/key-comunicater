// Generates docs/homepage-release/ pages & RELEASE_MANIFEST.json with real file sizes and SHA-256 hashes.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const root = process.cwd();
const outDir = path.resolve(root, 'docs/homepage-release');
fs.mkdirSync(outDir, { recursive: true });

function statHash(relPath) {
  const full = path.resolve(root, relPath);
  if (!fs.existsSync(full)) {
    throw new Error(`Missing release artifact: ${relPath}`);
  }
  const bytes = fs.readFileSync(full);
  return {
    path: relPath,
    filename: path.basename(relPath),
    bytes: bytes.length,
    mb: (bytes.length / (1024 * 1024)).toFixed(2),
    sha256: createHash('sha256').update(bytes).digest('hex'),
  };
}

// The signer and permission review applies only to these exact released bytes.
const apk = statHash('mobile-flutter/release/KeyComunicater-0.1.3-android.apk');
if (apk.sha256 !== '2028e2f4b4243b919ab82dd7a78b63ea0cb8b2eaa793f3bbbdd8e4e7b1978735') {
  throw new Error('Android APK differs from the verified release');
}

const migration = JSON.parse(fs.readFileSync(new URL('../website/src/lib/androidMigration.json', import.meta.url), 'utf8'));
const migrationGuide = [
  '#### ' + migration.ko.title,
  '',
  ...migration.ko.steps.map((step, index) => (index + 1) + '. ' + step),
  '',
  migration.ko.update,
].join('\n');

const artifacts = {
  androidApk: { ...apk,
    version: "0.1.3+4",
    signerSha256: "1f90a055ee95ebfe7000cf35d37339000890a540981e227917d0ecf0bebe4621",
    upgradeFrom0_1_0: migration.en.steps.join(' '),
    signing: "Release Keystore PKCS12 (CN=Antigravity Soft, v2 scheme)",
    internetPermissions: 1,
    telemetryPolicy: "Opt-in only zero-text numeric session counters (0% typed characters/chat/passwords); local offline conversion by default.",
  },
  simulatorMsi: statHash('desktop/release/KeyComunicater-0.2.1-win-x64.msi'),
  imeMsi: statHash('ime-win/release/Hangeul2SetIME-0.1.1-win-x64.msi'),
  paperPdf: statHash('docs/paper/PAPER_KR.pdf'),
  paperHtml: statHash('docs/paper/PAPER_KR.html'),
  paperMarkdown: statHash('docs/paper/PAPER_KR.md'),
  paperTex: statHash('docs/paper/paper.tex'),
  benchmarkCsv: statHash('docs/paper/data/benchmark_results.csv'),
  benchmarkSummaryJson: statHash('docs/paper/data/benchmark_summary.json'),
};

const summary = JSON.parse(fs.readFileSync(path.resolve(root, 'docs/paper/data/benchmark_summary.json'), 'utf8'));
const fmt2 = (v) => (Math.round((v + Number.EPSILON) * 100) / 100).toFixed(2);
const fmtComma1 = (v) => {
  const n = Math.round((v + Number.EPSILON) * 10) / 10;
  return n.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
};
const findAgg = (platform, lang, cond, kb) =>
  summary.aggregates.find((x) => x.platform === platform && x.language === lang && x.genre === 'all' && x.condition === cond && x.keyboard.includes(kb));

const jaB0 = findAgg('mobile', 'japanese', 'B0 기본', '천지인');
const jaB1 = findAgg('mobile', 'japanese', 'B1 단어추천', '천지인');
const jaB2 = findAgg('mobile', 'japanese', 'B2 초성축약', '천지인');
const flB0 = findAgg('mobile', 'japanese', 'B0 기본', '플릭');
const zhOmit = findAgg('mobile', 'chinese', '성조생략(B0)', '천지인');
const zhT1 = findAgg('mobile', 'chinese', 'T1성조순환(B0)', '천지인');
const zhB1 = findAgg('mobile', 'chinese', 'T1성조+추천(B1)', '천지인');
const pcZhOmit2 = findAgg('pc', 'chinese', 'PC 성조생략', '2벌식');
const pcZhOmitQ = findAgg('pc', 'chinese', 'PC 성조생략', '병음');
const pcZhTone2 = findAgg('pc', 'chinese', 'PC 성조지정', '2벌식');
const pcZhToneQ = findAgg('pc', 'chinese', 'PC 성조지정', '병음');
const mnB0 = findAgg('mobile', 'mongolian', 'B0 기본(모음조화)', '천지인');
const mnB1 = findAgg('mobile', 'mongolian', 'B1 단어추천', '천지인');
const mn35B0 = findAgg('mobile', 'mongolian', 'B0 기본', '35키');
const mn35B1 = findAgg('mobile', 'mongolian', 'B1 단어추천', '35키');

const manifest = {
  generatedAt: new Date().toISOString(),
  project: 'Key Comunicater',
  targetSite: 'https://sites.google.com/view/antigravity-soft',
  status: 'research_preview_release_signed_apk_and_unsigned_msi',
  honestDisclosure: [
    'Windows binaries (.msi) are unsigned personal research previews (not EV-signed or Microsoft Store reviewed). Android APK v0.1.3+4 is signed with the dedicated project Release Keystore (CN=Antigravity Soft) and declares INTERNET solely for optional opt-in zero-text research telemetry (pure numeric KSPC/CPM counters, 0% typed text or chat content, skipped in password fields).',
    'Quantitative metrics derive from deterministic state-transition + KLM/Fitts Law physical geometry models across 27 corpus scripts (207 runs, 100% exact match); human subject trials (M7) remain future work and field opt-in stats are aggregated separately.',
  ],
  artifacts,
};

fs.writeFileSync(path.join(outDir, 'RELEASE_MANIFEST.json'), JSON.stringify(manifest, null, 2), 'utf8');

const page1 = `# 키보드커뮤니케이터 (Key Comunicater) — 프로젝트 소개

> **게시 대상**: \`https://sites.google.com/view/antigravity-soft\` → **[키보드커뮤니케이터]** 메뉴  
> **프로젝트 상태**: 공개 연구용 시험판 (서명 Android APK + 모바일 PWA + Windows x64 연구 앱 + Windows 2벌식 다국어 IME)

---

## 1. 한눈에 보는 프로젝트 목적
**Key Comunicater**는 사용자가 별도의 외국어 자판 배열(일본어 12키 플릭, 중국어 9키 병음, 몽골어 35키 키릴 등)을 새로 암기하지 않고도, 익숙한 **한글 천지인(모바일)** 및 **한글 2벌식(PC)** 자판만으로 **일본어·중국어·몽골어**를 채팅하고 문서를 작성할 수 있도록 설계·구현·계측하는 학술 연구 및 소프트웨어 프로젝트입니다.

## 2. 실제 구현된 핵심 기능 (검증 완료 범위)
1. **일본어 (천지인 12키 vs 일본어 12키 플릭 / PC 2벌식 vs 로마자)**
   - 청·탁음 분리(\`ㄱ→が행\`, \`ㅋ→か행\`), 조기 모음 매핑, 받침 규약(\`ㅇ→ん\`, \`ㅅ→っ\`), 주제 조사 분리(\`/wa/→は\`)
   - \`B0 기본\` · \`B1 단어추천\` · \`B2 초성축약\` 모드 및 채팅/문서작성 뷰 전환
2. **중국어 (천지인 + T1 성조 순환키 vs 중국 표준 9키 T9 / PC 2벌식 vs QWERTY 병음)**
   - 성조 생략 입력 및 우하단 \`성조\` 키(\`1→2→3→4→1\` 순환, 경성/미지정 분리) 지원
   - 동일 병음 동음이의어 후보 순위 단축 비교
3. **몽골어 (천지인 모음조화 12키 vs 몽골 표준 35키 키릴 / PC 2벌식 vs MNS 4334)**
   - 천(ㆍ)·지(ㅡ)·인(ㅣ) 3모음으로 몽골어 13개 모음(양성/음성/중성 모음조화)과 22개 자음·부호(총 35자)를 충돌 없이 1:1 전단사 매핑
4. **독립 실행형 Windows 한글 2벌식 다국어 IME (\`Hangeul2SetIME\`)**
   - 메모장, MS Word, 카카오톡, 웹 브라우저 등 Windows의 일반 응용 프로그램에서 한글 2벌식으로 일본어·중국어·몽골어를 직접 입력
   - \`Ctrl+Alt+Space\`(켜기/끄기), \`Ctrl+Alt+1/2/3\`(일/중/몽 전환), 플로팅 후보창 제공
5. **무결성 연구 기록 저장**
   - 브라우저 IndexedDB 실시간 자동 저널링, 원시 입력 로그 100% 재생 검증, JSON/CSV/LaTeX 내보내기

## 3. 지원 환경 및 유의사항
- **지원 OS**: Windows 10/11 x64 (WebView2 런타임 필요), 최신 모바일/데스크톱 웹 브라우저(PWA 오프라인 지원)
- **연구 범위 안내**: 본 배포본은 학술 연구 및 기술 시연용 **시험판**(Android APK는 프로젝트 서명, Windows MSI는 미서명)이며, 현재 공개된 수치는 결정론적 상태 전이 + Fitts의 법칙 모델 시뮬레이션 결과입니다. 실제 인간 피험자 대조 실험(M7) 및 정식 Windows TSF 드라이버 통합은 후속 연구 단계입니다.
`;

const page2 = `# 연구·자료 — 학술 논문 및 벤치마크 데이터셋

> **게시 대상**: \`https://sites.google.com/view/antigravity-soft\` → **[연구·자료]** 메뉴  
> **문서 상태**: 연구 초안 및 시뮬레이션 완료 보고본 (학술지 투고/심사 진행 전)

---

## 논문 제목
**한글 천지인·두벌식 기반 다국어(일본어·중국어·몽골어) 입력 체계 설계 및 채팅·문서작성 환경에서의 정량적 효율성 비교 연구**  
*저자: Key Comunicater 연구팀 (AntigravitySoft) · 작성일: 2026-11-20*

## 주요 시뮬레이션 발견 (${summary.totalScripts}종 대본 · ${summary.totalRuns}회 실행 · 100% 원문 일치)
1. **일본어 (모바일)**: 순수 조합(\`B0\`: ${fmt2(jaB0.avgKspc)} KSPC)에서는 플릭(${fmt2(flB0.avgKspc)} KSPC)이 유리하나, 단어 추천(\`B1\`: ${fmt2(jaB1.avgKspc)} KSPC)과 **실제 초성 색인 경쟁 기반 초성 축약(\`B2\`)** 결합 시 천지인이 **${fmt2(jaB2.avgKspc)} KSPC · 엄지 이동거리 ${fmtComma1(jaB2.avgDistanceMm)} mm · Fitts 예측 ${fmt2(jaB2.avgFittsTimeMs / 1000)}초**로 단축되어 플릭 기본(${fmtComma1(flB0.avgDistanceMm)} mm · ${fmt2(flB0.avgFittsTimeMs / 1000)}초)과의 차이를 ${fmt2(Math.abs(jaB2.avgFittsTimeMs - flB0.avgFittsTimeMs) / 1000)}초까지 해소함.
2. **중국어 (모바일 T1+추천 및 PC 2벌식 vs QWERTY 병음)**: 모바일 T1 성조 순환키는 매 음절 순환 시 평균 +${fmt2(zhT1.avgKspc - zhOmit.avgKspc)} KSPC가 추가되나(\`${fmt2(zhT1.avgKspc)}\` vs \`${fmt2(zhOmit.avgKspc)}\`), \`B1\` 접두 추천 결합 시 **${fmt2(zhB1.avgKspc)} KSPC · ${fmt2(zhB1.avgFittsTimeMs / 1000)}초**로 성조 부담을 대폭 상쇄함. PC에서는 한글 2벌식 IME가 **성조 생략(${fmt2(pcZhOmit2.avgKspc)} vs ${fmt2(pcZhOmitQ.avgKspc)} KSPC)** 및 **\`Shift+1~5\` 성조 지정(${fmt2(pcZhTone2.avgKspc)} vs ${fmt2(pcZhToneQ.avgKspc)} KSPC, ${fmt2(pcZhTone2.avgFittsTimeMs / 1000)}s vs ${fmt2(pcZhToneQ.avgFittsTimeMs / 1000)}s)** 모두에서 중국 표준 QWERTY 병음을 앞섬.
3. **몽골어 (모음조화 12키 vs 35키 키릴)**: 35키 배열은 ${fmt2(mn35B0.avgKspc)} KSPC이나 문자 키 폭이 5.0 mm로 좁아 Fitts 난이도가 상승한 반면, 천지인 12키(${fmt2(mnB0.avgKspc)} KSPC)는 **3배 넓은 15.0 mm 타겟 폭**을 확보하면서도 \`B1\` 단어 추천 시 **${fmt2(mnB1.avgFittsTimeMs / 1000)}초(${fmt2(mnB1.avgKspc)} KSPC) vs ${fmt2(mn35B1.avgFittsTimeMs / 1000)}초(${fmt2(mn35B1.avgKspc)} KSPC)**로 대등한 속도를 달성함.

> **학술 고지**: 모든 정량 지표는 내장 사전 기반의 결정론적 KLM/Fitts 물리 모델 시뮬레이션(사전 내 어휘 상한 평가)이며, 인간 피험자 대조 실험(M7)은 후속 단계입니다.

## 다운로드 가능한 연구 자료 (SHA-256 무결성 검증)
| 자료 | 파일명 | 크기 | SHA-256 |
|---|---|---:|---|
| 논문 최종 인쇄용 PDF | \`${artifacts.paperPdf.filename}\` | ${artifacts.paperPdf.bytes.toLocaleString()} B | \`${artifacts.paperPdf.sha256}\` |
| 논문 웹 뷰어 (SVG 차트 포함) | \`${artifacts.paperHtml.filename}\` | ${artifacts.paperHtml.bytes.toLocaleString()} B | \`${artifacts.paperHtml.sha256}\` |
| 논문 원문 Markdown | \`${artifacts.paperMarkdown.filename}\` | ${artifacts.paperMarkdown.bytes.toLocaleString()} B | \`${artifacts.paperMarkdown.sha256}\` |
| 논문 LaTeX 소스 | \`${artifacts.paperTex.filename}\` | ${artifacts.paperTex.bytes.toLocaleString()} B | \`${artifacts.paperTex.sha256}\` |
| 전체 207회 벤치마크 CSV | \`${artifacts.benchmarkCsv.filename}\` | ${artifacts.benchmarkCsv.bytes.toLocaleString()} B | \`${artifacts.benchmarkCsv.sha256}\` |
| 요약 집계 JSON | \`${artifacts.benchmarkSummaryJson.filename}\` | ${artifacts.benchmarkSummaryJson.bytes.toLocaleString()} B | \`${artifacts.benchmarkSummaryJson.sha256}\` |
`;

const page3 = `# 다운로드 — 연구용 앱 및 한글 2벌식 다국어 IME 배포 안내

> **게시 대상**: \`https://sites.google.com/view/antigravity-soft\` → **[다운로드]** 메뉴

---

## 배포 소프트웨어 목록

### 1. Key Comunicater PC 시뮬레이터 및 연구 실험실 (\`v0.2.1\`)
- **파일명**: \`${artifacts.simulatorMsi.filename}\`
- **용량**: ${artifacts.simulatorMsi.mb} MB (${artifacts.simulatorMsi.bytes.toLocaleString()} bytes)
- **SHA-256**: \`${artifacts.simulatorMsi.sha256}\`
- **대상 환경**: Windows 10 / 11 (64비트, x64) · Microsoft Edge WebView2 런타임 필요 (.NET 9 자체 포함)
- **주요 기능**: 일본어·중국어·몽골어 천지인/현지 자판 비교 시뮬레이터, 채팅/문서 뷰 전환, PC 2벌식 비교 실험, 27종 논문 벤치마크 대시보드, IndexedDB 자동 보존 및 JSON/CSV 내보내기
- **설치 위치**: 사용자 로컬 경로(\`%LOCALAPPDATA%\\Programs\\KeyComunicater\`, 관리자 권한 불필요)

### 2. 한글 2벌식 다국어 Windows IME (\`v0.1.1\`)
- **파일명**: \`${artifacts.imeMsi.filename}\`
- **용량**: ${artifacts.imeMsi.mb} MB (${artifacts.imeMsi.bytes.toLocaleString()} bytes)
- **SHA-256**: \`${artifacts.imeMsi.sha256}\`
- **대상 환경**: Windows 10 / 11 (64비트, x64 · .NET 9 자체 포함)
- **주요 기능**:
  - 한글 2벌식 키 입력으로 **일본어(가나·한자)**, **중국어(병음·성조·한자)**, **몽골어(키릴 35자)** 실시간 변환
  - 내장 테스트창 및 **전역 Windows 후킹 모드**(메모장·MS Word·카카오톡·Chrome 직접 입력)
  - 단축키: \`Ctrl+Alt+Space\` (IME 켜기/끄기), \`Ctrl+Alt+1/2/3\` (일·중·몽 전환), \`1~9\` (후보 선택)

### Android 시스템 키보드 및 Flutter 앱
- [Android APK ${artifacts.androidApk.version}](https://github.com/bti0497-gif/key-comunicater-releases/releases/download/v0.2.1/${apk.filename}) · ${apk.mb} MiB
- 파일 SHA-256 · ${apk.sha256}
- 서명 인증서 SHA-256 · ${artifacts.androidApk.signerSha256}

Android 자판 왼쪽 위 언어 표시를 누른 뒤 ‘버그 제보·개선 제안’을 선택하면 피드백 게시판이 열립니다. 메뉴는 기기 표시 언어(한국어·영어·일본어·중국어·몽골어)를 따르며, 게시판에는 Android 앱·자판이 미리 선택됩니다. 입력 중인 글은 전달되지 않습니다.

${migrationGuide}

### 3. 스마트폰 모바일 체험용 PWA 웹앱
- **이용 방법**: 배포된 웹앱(\`build/\` 정적 호스팅, 예: Firebase Hosting / Netlify / Cloudflare Pages)에 모바일 Chrome 또는 Safari로 접속 후 **"홈 화면에 추가"** 선택 시 오프라인 설치형 앱으로 동작합니다.

---

## 설치 전 필수 확인 사항 (SmartScreen 및 게시 체크리스트)
- 두 설치 파일(\`.msi\`)은 개인 연구 및 기술 공개를 위한 **공인 코드 서명이 없는 미서명 시험판**입니다.
- Windows 설치 시 Microsoft Defender SmartScreen 경고가 표시될 수 있으며, 위의 **SHA-256 체크섬**을 대조한 뒤 **[추가 정보] → [실행]**을 통해 설치할 수 있습니다.
- 연구용 웹앱 및 Windows 시뮬레이터에서 생성한 기록은 사용자 PC 로컬 프로필(IndexedDB)에만 저장되며, 사용자가 상단/팝업 **동의(Opt-in)** 를 켠 경우에만 입력 문장·단어가 0% 제외된 순수 숫자 통계(타수·걸린 시간·백스페이스 수)만 익명 연구 큐로 전송됩니다.
- **공개 홈페이지 게시 직전 확인(\`WEBSITE_REDESIGN_PLAN.md\` §4.4·§4.6)**: Google Sites 다운로드 버튼을 활성화하기 전에 실제 외부 호스팅 URL(GitHub Releases 또는 Google Drive 공개 링크)을 연결하고, 대표가 확인한 실제 문의·오류 신고 수신처(이메일 또는 폼)를 함께 게시해야 합니다.
`;

fs.writeFileSync(path.join(outDir, 'PAGE_1_PROJECT_INTRO.md'), page1, 'utf8');
fs.writeFileSync(path.join(outDir, 'PAGE_2_RESEARCH_PAPER.md'), page2, 'utf8');
fs.writeFileSync(path.join(outDir, 'PAGE_3_DOWNLOADS.md'), page3, 'utf8');

const releaseNotes = `# v0.2.1 릴리스 노트

| 파일 | 크기 (MiB) | SHA-256 |
| --- | ---: | --- |
${[apk, artifacts.simulatorMsi, artifacts.imeMsi, artifacts.paperPdf].map(a => `| ${a.filename} | ${a.mb} | ${a.sha256} |`).join('\n')}

Android ${artifacts.androidApk.version} · 서명 인증서 SHA-256 ${artifacts.androidApk.signerSha256}

Android 자판 왼쪽 위 언어 표시를 누른 뒤 ‘버그 제보·개선 제안’을 선택하면 피드백 게시판이 열립니다. 메뉴는 기기 표시 언어(한국어·영어·일본어·중국어·몽골어)를 따르며, 게시판에는 Android 앱·자판이 미리 선택됩니다. 입력 중인 글은 전달되지 않습니다.

${migrationGuide}

Windows MSI 두 파일은 미서명 연구용 시험판입니다.
`;
fs.writeFileSync(path.join(outDir, 'GITHUB_RELEASE_NOTES.md'), releaseNotes, 'utf8');

console.log(JSON.stringify({ homepageBundleReady: true, artifacts }, null, 2));
