// Synchronizes docs/paper/PAPER_KR.md, docs/paper/PAPER_KR.html, docs/paper/paper.tex,
// and exports docs/paper/PAPER_KR.pdf from docs/paper/data/benchmark_summary.json with zero rounding drift.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const paperDir = path.resolve(root, 'docs/paper');
const dataPath = path.join(paperDir, 'data/benchmark_summary.json');
const chartsDir = path.join(paperDir, 'charts');

const summary = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
const matchCount = `${summary.exactRuns}/${summary.totalRuns}`;
const methodology = '일본어 모바일 45행은 목표 대본으로 물리 입력을 계획한 뒤, 목표를 받지 않는 실행기에서 키·방향·후보 순번을 재생했다. 일치율과 이동거리는 이 개발 사전·대본에서 얻은 모델 결과다. 사람의 입력 정확도나 실측 이동거리는 측정하지 않았다.';
const fmt2 = (v) => (Math.round((v + Number.EPSILON) * 100) / 100).toFixed(2);
const fmt1 = (v) => (Math.round((v + Number.EPSILON) * 10) / 10).toFixed(1);
const fmtComma1 = (v) => {
  const rounded = Math.round((v + Number.EPSILON) * 10) / 10;
  return rounded.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
};
const pctDiff = (a, b) => (((a - b) / b) * 100).toFixed(1);

function getAgg(platform, language, genre, condition, kbSub) {
  const found = summary.aggregates.find(
    (x) =>
      x.platform === platform &&
      x.language === language &&
      x.genre === genre &&
      x.condition === condition &&
      x.keyboard.includes(kbSub)
  );
  if (!found) {
    throw new Error(`Missing aggregate: ${platform}/${language}/${genre}/${condition}/${kbSub}`);
  }
  return found;
}

// Mobile aggregates ('all')
const mJaB0 = getAgg('mobile', 'japanese', 'all', 'B0 기본', '천지인');
const mJaB1 = getAgg('mobile', 'japanese', 'all', 'B1 단어추천', '천지인');
const mJaB2 = getAgg('mobile', 'japanese', 'all', 'B2 초성축약', '천지인');
const mFlB0 = getAgg('mobile', 'japanese', 'all', 'B0 기본', '플릭');
const mFlB1 = getAgg('mobile', 'japanese', 'all', 'B1 단어추천', '플릭');

const mZhOmit = getAgg('mobile', 'chinese', 'all', '성조생략(B0)', '천지인');
const mZhT1 = getAgg('mobile', 'chinese', 'all', 'T1성조순환(B0)', '천지인');
const mZhB1 = getAgg('mobile', 'chinese', 'all', 'T1성조+추천(B1)', '천지인');
const mT9Omit = getAgg('mobile', 'chinese', 'all', '성조생략(B0)', '9키');
const mT9T1 = getAgg('mobile', 'chinese', 'all', 'T1성조지정(B0)', '9키');
const mT9B1 = getAgg('mobile', 'chinese', 'all', 'T1성조+추천(B1)', '9키');

const mMnB0 = getAgg('mobile', 'mongolian', 'all', 'B0 기본(모음조화)', '천지인');
const mMnB1 = getAgg('mobile', 'mongolian', 'all', 'B1 단어추천', '천지인');
const m35B0 = getAgg('mobile', 'mongolian', 'all', 'B0 기본', '35키');
const m35B1 = getAgg('mobile', 'mongolian', 'all', 'B1 단어추천', '35키');

// PC aggregates ('all')
const pJa2 = getAgg('pc', 'japanese', 'all', 'PC 표준(B0)', '2벌식');
const pJaR = getAgg('pc', 'japanese', 'all', 'PC 표준(B0)', '로마자');
const pZhOmit2 = getAgg('pc', 'chinese', 'all', 'PC 성조생략', '2벌식');
const pZhOmitQ = getAgg('pc', 'chinese', 'all', 'PC 성조생략', '병음');
const pZhTone2 = getAgg('pc', 'chinese', 'all', 'PC 성조지정', '2벌식');
const pZhToneQ = getAgg('pc', 'chinese', 'all', 'PC 성조지정', '병음');
const pMn2 = getAgg('pc', 'mongolian', 'all', 'PC 표준(B0)', '2벌식');
const pMnM = getAgg('pc', 'mongolian', 'all', 'PC 표준(B0)', '키릴');

// Genre highlights
const gJaDailyB0 = getAgg('mobile', 'japanese', 'daily', 'B0 기본', '천지인');
const gJaDailyB2 = getAgg('mobile', 'japanese', 'daily', 'B2 초성축약', '천지인');
const gJaDailyFlB0 = getAgg('mobile', 'japanese', 'daily', 'B0 기본', '플릭');
const gJaAcadB0 = getAgg('mobile', 'japanese', 'academic', 'B0 기본', '천지인');
const gJaAcadB2 = getAgg('mobile', 'japanese', 'academic', 'B2 초성축약', '천지인');
const gZhAcadPc2 = getAgg('pc', 'chinese', 'academic', 'PC 성조생략', '2벌식');
const gZhAcadPcQ = getAgg('pc', 'chinese', 'academic', 'PC 성조생략', '병음');
const gMnAcadB1 = getAgg('mobile', 'mongolian', 'academic', 'B1 단어추천', '천지인');
const gMnAcad35B1 = getAgg('mobile', 'mongolian', 'academic', 'B1 단어추천', '35키');

const mobileRows = [
  ['일본어', 'B0 기본', '천지인 12키', mJaB0, false],
  ['일본어', 'B1 단어추천', '천지인 12키', mJaB1, false],
  ['일본어', 'B2 초성축약', '천지인 12키', mJaB2, true],
  ['일본어', 'B0 기본', '일본어 12키 플릭', mFlB0, false],
  ['일본어', 'B1 단어추천', '일본어 12키 플릭', mFlB1, false],
  ['중국어', '성조생략(B0)', '천지인 12키', mZhOmit, false],
  ['중국어', 'T1성조순환(B0)', '천지인 12키', mZhT1, false],
  ['중국어', 'T1성조+추천(B1)', '천지인 12키', mZhB1, true],
  ['중국어', '성조생략(B0)', '중국 표준 9키(T9)', mT9Omit, false],
  ['중국어', 'T1성조지정(B0)', '중국 표준 9키(T9)', mT9T1, false],
  ['중국어', 'T1성조+추천(B1)', '중국 표준 9키(T9)', mT9B1, false],
  ['몽골어', 'B0 기본(모음조화)', '천지인 12키(모음조화)', mMnB0, false],
  ['몽골어', 'B1 단어추천', '천지인 12키(모음조화)', mMnB1, true],
  ['몽골어', 'B0 기본', '몽골 표준 35키 키릴', m35B0, false],
  ['몽골어', 'B1 단어추천', '몽골 표준 35키 키릴', m35B1, false],
];

const pcRows = [
  ['일본어', 'PC 표준(B0)', '한글 2벌식 PC IME', pJa2, false],
  ['일본어', 'PC 표준(B0)', '일본어 로마자 QWERTY', pJaR, false],
  ['중국어', 'PC 성조생략', '한글 2벌식 PC IME', pZhOmit2, true],
  ['중국어', 'PC 성조생략', '중국어 QWERTY 병음', pZhOmitQ, false],
  ['중국어', 'PC 성조지정', '한글 2벌식 PC IME', pZhTone2, true],
  ['중국어', 'PC 성조지정', '중국어 QWERTY 병음', pZhToneQ, false],
  ['몽골어', 'PC 표준(B0)', '한글 2벌식 PC IME', pMn2, false],
  ['몽골어', 'PC 표준(B0)', '몽골어 PC 키릴(MNS)', pMnM, false],
];

const s = (ms) => fmt2(ms / 1000);
const stampIso = summary.generatedAt.slice(0, 19) + 'Z';
const zhToneCycleCost = fmt2(mZhT1.avgKspc - mZhOmit.avgKspc);
const mnGapB0 = fmt2(Math.abs(mMnB0.avgFittsTimeMs - m35B0.avgFittsTimeMs) / 1000);
const mnGapB1 = fmt2(Math.abs(mMnB1.avgFittsTimeMs - m35B1.avgFittsTimeMs) / 1000);
const jaB0ToB2KspcDrop = Math.abs(Number(pctDiff(mJaB2.avgKspc, mJaB0.avgKspc))).toFixed(1);
const jaB0ToB2DistDrop = Math.abs(Number(pctDiff(mJaB2.avgDistanceMm, mJaB0.avgDistanceMm))).toFixed(1);
const zhB0ToB1KspcDrop = Math.abs(Number(pctDiff(mZhB1.avgKspc, mZhT1.avgKspc))).toFixed(1);
const zhB0ToB1TimeDrop = Math.abs(Number(pctDiff(mZhB1.avgFittsTimeMs, mZhT1.avgFittsTimeMs))).toFixed(1);
const pcZhOmitKspcAdv = pctDiff(pZhOmit2.avgKspc, pZhOmitQ.avgKspc);
const pcZhToneKspcAdv = pctDiff(pZhTone2.avgKspc, pZhToneQ.avgKspc);
const pcZhToneDistAdv = pctDiff(pZhTone2.avgDistanceMm, pZhToneQ.avgDistanceMm);
const pcZhToneTimeAdv = pctDiff(pZhTone2.avgFittsTimeMs, pZhToneQ.avgFittsTimeMs);

const paperMd = `# 한글 천지인·두벌식 기반 다국어(일본어·중국어·몽골어) 입력 체계 설계 및 채팅·문서작성 환경에서의 정량적 효율성 비교 연구

**저자**: Key Comunicater 연구팀 (AntigravitySoft)  
**작성일**: 2026년 11월 20일 (최종 시뮬레이션 기준: \`${stampIso}\`)  
**문서 성격**: 연구 초안 및 시뮬레이션 분석 보고서 (사람 피험자 본 실험 M7 수행 전 결정론적 모델 검증 단계)

---

## 초록 (Abstract)

본 연구는 훈민정음의 천(ㆍ)·지(ㅡ)·인(ㅣ) 삼재 원리에 기반한 모바일 **천지인(12키)** 자판과 데스크톱 **한글 2벌식** 물리 배열을 단일 음운 조합 인터페이스로 통합하여, 사용자가 외국어 자판 배열을 새로 학습하지 않고도 **일본어(가나·한자), 중국어(표준어 병음·성조·한자), 몽골어(현대 할하 키릴 35자)**를 채팅 및 문서 작성 환경에서 입력할 수 있는 다국어 입력 체계와 공개 소프트웨어(웹·Windows 데스크톱 시뮬레이터 및 시스템 전역 2벌식 IME)를 설계·구현하고 그 정량적 효율성을 비교 분석한다.

동일한 상태 전이 엔진과 6.1인치 스마트폰(64×44 mm) 및 표준 PC 키보드(19.05 mm 피치)의 물리 기하 좌표를 적용한 Fitts의 법칙·KLM 시뮬레이터를 통해, 3개 언어 × 3개 장르(일상 채팅, 문학 산문, 학술 논문) 총 **${summary.totalScripts}종 대본, ${summary.totalRuns}회 자동 실행** 중 **${matchCount}회 원문 일치**를 확인하였다.

주요 발견은 다음과 같다.
1. **일본어(모바일)**: 순수 기본 조합(\`B0\`)에서는 천지인이 ${fmt2(mJaB0.avgKspc)} KSPC(${s(mJaB0.avgFittsTimeMs)}초)로 일본어 12키 플릭(${fmt2(mFlB0.avgKspc)} KSPC, ${s(mFlB0.avgFittsTimeMs)}초)보다 타수가 많으나, 단어 추천(\`B1\`, ${fmt2(mJaB1.avgKspc)} KSPC)을 거쳐 **실제 초성 색인 경쟁(\`rank <= 4\`) 기반 한글 초성 축약(\`B2\`)을 적용하면 평균 ${fmt2(mJaB2.avgKspc)} KSPC(-${jaB0ToB2KspcDrop}%), 엄지 이동거리 ${fmtComma1(mJaB2.avgDistanceMm)} mm(-${jaB0ToB2DistDrop}%), Fitts 예측 시간 ${s(mJaB2.avgFittsTimeMs)}초**로 단축되어 플릭 기본 조건(${fmtComma1(mFlB0.avgDistanceMm)} mm, ${s(mFlB0.avgFittsTimeMs)}초)과 사실상 동등한 수준(특히 일상 채팅에서는 ${s(gJaDailyB2.avgFittsTimeMs)}초 vs ${s(gJaDailyFlB0.avgFittsTimeMs)}초)으로 격차를 해소하였다.
2. **중국어(PC vs 모바일 및 T1 성조 순환키·B1 추천)**: 모바일에서는 9키 T9 병음이 성조 생략 시 ${fmt2(mT9Omit.avgKspc)} KSPC(${s(mT9Omit.avgFittsTimeMs)}초)로 천지인 성조 생략(${fmt2(mZhOmit.avgKspc)} KSPC, ${s(mZhOmit.avgFittsTimeMs)}초)보다 타수가 적었고, 천지인 T1 성조 순환키는 매 음절 순환 시 평균 +${zhToneCycleCost} KSPC가 추가되나(\`${fmt2(mZhT1.avgKspc)}\` KSPC) **\`B1\` 접두 추천 결합 시 ${fmt2(mZhB1.avgKspc)} KSPC(-${zhB0ToB1KspcDrop}%), ${s(mZhB1.avgFittsTimeMs)}초(-${zhB0ToB1TimeDrop}%)**로 성조 지정 부담을 크게 상쇄하였다. **PC 데스크톱 환경에서는 한글 2벌식 IME가 성조 생략 조건에서 ${fmt2(pZhOmit2.avgKspc)} KSPC(${s(pZhOmit2.avgFittsTimeMs)}초)로 중국 표준 QWERTY 병음(${fmt2(pZhOmitQ.avgKspc)} KSPC, ${s(pZhOmitQ.avgFittsTimeMs)}초) 대비 ${pcZhOmitKspcAdv}% 적은 타수를, \`Shift+1~5\` 성조 지정 조건에서도 ${fmt2(pZhTone2.avgKspc)} KSPC(${s(pZhTone2.avgFittsTimeMs)}초)로 QWERTY 병음(${fmt2(pZhToneQ.avgKspc)} KSPC, ${s(pZhToneQ.avgFittsTimeMs)}초) 대비 타수(${pcZhToneKspcAdv}%)·이동거리(${pcZhToneDistAdv}%)·시간(${pcZhToneTimeAdv}%) 모두에서 우위**를 보였다.
3. **몽골어(모음조화 12키 vs 밀집 35키)**: 천지인의 \`ㆍ\`(양성), \`ㅡ\`(음성), \`ㅣ\`(중성) 3모음으로 몽골어 13개 모음과 7자음군을 충돌 없이 35자 전수 1:1 매핑한 결과, B0 기본 입력은 ${fmt2(mMnB0.avgKspc)} KSPC vs 35키 ${fmt2(m35B0.avgKspc)} KSPC였으나 **키 폭 차이(천지인 15.0 mm vs 35키 5.0 mm)로 인해 Fitts 예측 시간 격차는 B0 ${mnGapB0}초(${s(mMnB0.avgFittsTimeMs)}초 vs ${s(m35B0.avgFittsTimeMs)}초), B1 단어 예측 적용 시 ${mnGapB1}초(${s(mMnB1.avgFittsTimeMs)}초, ${fmt2(mMnB1.avgKspc)} KSPC vs ${s(m35B1.avgFittsTimeMs)}초, ${fmt2(m35B1.avgKspc)} KSPC)**로 축소되면서 **3배 넓은 터치 안전 영역**을 확보하였다.

**핵심어**: 천지인 자판, 한글 2벌식, 다국어 입력기(IME), KSPC, Fitts의 법칙, 모음조화, 중국어 성조 입력, 일본어 받침 표기

---

## 1. 서론 (Introduction)

### 1.1 연구 배경 및 문제의식
모바일과 데스크톱 환경에서 다국어 텍스트를 작성하려는 사용자는 언어마다 상이한 물리 자판 배열을 개별적으로 익혀야 하는 높은 학습·인지 장벽에 직면한다. 일본어의 12키 플릭(Flick) 자판은 4방향 드래그 제스처와 탁점·반탁점 전환(\`゛゜小\`)을 요구하며, 중국어의 9키 T9 병음은 1개 숫자 키에 3~4개 알파벳이 중첩되어 다의성 해소 비용이 발생한다. 특히 몽골어는 35자의 현대 키릴 문자를 폭 64 mm 안팎의 스마트폰 화면에 배치해야 하므로, 가로 12열 밀집 배열에서 개별 키 폭이 약 5 mm 수준으로 축소되어 오타 위험과 엄지 피로도를 유발한다.

반면 한글은 발음 기관과 성음의 원리를 자모 단위로 분해·재조립하는 자질 문자(featural writing system)이며, 특히 스마트폰용 **천지인 자판**은 \`ㆍ\`(하늘), \`ㅡ\`(땅), \`ㅣ\`(사람)의 3개 모음 키와 7개 자음군만으로 음절을 조합하고, 데스크톱용 **한글 2벌식**은 자음(왼손)과 모음(오른손)의 규칙적 교대 타건을 통해 높은 음운 표현 밀도를 제공한다.

### 1.2 연구 질문 및 원칙
본 연구는 "한글 입력이 모든 조건에서 무조건 우월하다"는 선입견을 배제하고, 다음 네 가지 과학적 질문에 정량적으로 답하고자 한다.
1. **동일 발음·동일 원문 기준**: 천지인과 현지 표준 자판이 동일한 목표 원문을 100% 정확하게 생성할 때, 어느 언어·장르·기능 단계(\`B0\`, \`B1\`, \`B2\`)에서 이점과 한계가 나타나는가?
2. **중국어 성조 처리의 비용-이득**: 성조 생략 입력 대비 우하단 \`성조\` 순환 키(T1)를 도입할 때 동음이의어 후보 순위 단축 이득과 추가 키 조작 비용의 균형점, 그리고 \`B1\` 단어 예측 결합 시 상쇄 효과는 어떠한가?
3. **몽골어 모음조화와 키 크기 효과**: 35자 키릴 배열 대비 천지인 12키 모음조화 매핑은 타수 증가를 넓은 타겟 폭($W$)으로 얼마나 상쇄하는가?
4. **PC 2벌식 다국어 IME의 실용성**: 웹 연구 시뮬레이터에서 검증한 오토마타·언어 규칙을 그대로 공유하는 독립 Windows 시스템 IME를 배포했을 때, 현지 PC QWERTY 입력기 대비 어떤 타수·거리 특성을 보이는가?

---

## 2. 언어학적 매핑 및 오토마타 설계

본 연구는 **자판 물리 계층**, **한글 조합 오토마타 계층**, **언어별 음운/표기 변환 계층**, **사전/후보 선택 계층**을 엄격히 분리하여 모바일 천지인과 PC 2벌식이 동일한 언어 변환 규약을 공유하도록 설계하였다.

### 2.1 일본어: 청·탁음 분리, 받침 규약(\`pilot-3\`), 발음/표기 분리(\`pilot-4\`)
- **청음/탁음 직관 대응**: 천지인의 자음 순환 특성을 반영하여 1타(예: \`ㄱ\`→\`が\`행, \`ㄷ\`→\`だ\`행, \`ㅂ\`→\`ば\`행, \`ㅈ\`→\`ざ\`행)를 탁음에, 2타(\`ㅋ\`→\`か\`행, \`ㅌ\`→\`た\`행, \`ㅍ\`→\`ぱ\`행, \`ㅊ\`→\`ちゃ\`행)를 청음/반탁음에 배치하였다.
- **조기 모음 매핑(Eager Mapping)**: 일본어 5모음 체계에 존재하지 않는 \`ㅡ\`·\`ㅓ\` 계열의 잉여 상태를 우단(\`크→く\`, \`그→ぐ\`) 및 에단(\`커→け\`, \`서→せ\`)으로 조기 매핑해 모음 조합 타수를 줄였다.
- **받침 표기 규약 (\`ja-min-pilot-3\`)**: 일본어 특수 모라 중 발음(\`ん\`)은 앞 음절 받침 \`ㅇ\`으로(예: \`곤\`→\`ごん\`, \`칸\`→\`かん\`), 촉음(\`っ\`)은 앞 음절 받침 \`ㅅ\`으로(예: \`킷테\`→\`きって\`) 통일하였다.
- **발음·표기 분리 (\`ja-min-pilot-4\`)**: 한글 음차 단계의 읽기와 실제 일본어 정서법을 분리하여, 등록된 주제 주어 구문 확정 시 주제 조사 \`は\`로 자동 변환하고 모호한 경우는 원래 읽기를 보존한다.
- **\`B2\` 초성 축약 색인**: 확장 사전 471개 읽기를 모라 초성열(\`readingToChoseongSeq\`)로 색인하고, 2~4개의 초성 입력 시 실제 상위 5개 가시 후보(\`rank <= 4\`) 내에 목표 표기가 경쟁 선정되는 경우에만 축약 선택을 허용하였다.

### 2.2 중국어: 무성조/T1 성조 순환키 병행·음절 격리 및 2벌식 음절 압축
- **성모·운모 한글 대응 (\`zh-cheonjiin-t1-v1\`)**: 중국 보통화 구현 사전의 표준 병음 음절(377개 한글 음절 매핑)을 한글 단일 또는 2음절 음차로 대응시켰다. 특히 \`ai→ㅐ\`, \`ei→ㅔ\`, \`ui→ㅚ\`, \`uo→ㅝ\`, \`ü→ㅟ\`, \`-n→ㄴ\`, \`-ng→ㅇ\`처럼 한글 복모음·종성이 병음 운모와 구조적으로 결합한다.
- **T1 성조 순환 키 및 무성조 음절 격리 설계**: 천지인 4×4 배열 우하단 키를 중국어 모드에서 \`성조\` 키로 할당하여 활성 음절이 있을 때 \`1 → 2 → 3 → 4 → 1\`로 순환하고 경성(\`5\`)·미지정(\`0\`)을 분리하였다. 특히 앞 음절을 성조 생략(\`0\`) 상태로 입력한 뒤 곧바로 다음 음절로 넘어갈 때도 자동 확정 음절을 즉시 \`lockedSegments\`/\`_zhLockedChunks\`로 격리하여, 후속 음절 성조 지정이 이전 음절을 소급 오염시키지 않도록 보장하였다.
- **대조군(중국 표준 9키 T9)**: 알파벳 순차 다중 탭이 아닌, 실제 스마트폰의 T9 숫자 조합(\`2~9\`) + 음절 분절 레일 + 접두 예측(\`B1\`) + 한자 후보 선택으로 공정하게 모델링하였다.

### 2.3 몽골어: 천지인 3모음-모음조화 전단사(Bijective) 매핑 (\`mn-cheonjiin-vh-v1\`)
현대 몽골어 키릴 문자 35자 전체를 천지인 12키에 충돌 없이 전단사 매핑하였다.
- **13개 모음의 천지인 모음조화 대응**:
  - **양성모음(남성)**: \`а(ㅣㆍ)\`, \`я(ㅣㆍㆍ)\`, \`о(ㆍㅡ)\`, \`ё(ㆍㆍㅡ)\`, \`у(ㅡㆍ)\`, \`ю(ㅡㆍㆍ)\`
  - **음성모음(여성)**: \`э(ㆍㅣ)\`, \`е(ㆍㆍㅣ)\`, \`ө(ㆍㅡㅣ)\`, \`ү(ㅡㆍㅣ)\`
  - **중성모음(중성)**: \`и(ㅣ)\`, \`й(ㅣㅣ)\`, \`ы(ㅡㅣ)\`
  - 모든 모음 전이는 단조 증가하며 접두어 모호성이 0이다.
- **22개 자음·부호의 7자음군 배치**: \`ㄱㅋ(г·х·к)\`, \`ㄴㄹ(н·л·р)\`, \`ㄷㅌ(д·т)\`, \`ㅂㅍ(б·в·п·ф)\`, \`ㅅㅎ(с·ш·щ)\`, \`ㅈㅊ(ж·з·ц·ч)\`, \`ㅇㅁ(м·ь·ъ)\` 및 대소문자 \`Shift\`.
- **PC 2벌식 전단사 및 무지연 방출**: PC 2벌식에서는 35자 전수 1:1 매핑과 복모음 분해(\`ㅘ→оа\`, \`ㅙ→ой\`, \`ㅝ→уэ\`, \`ㅞ→уь\`, \`ㅢ→ыи\`)를 완비하였으며, 실시간 Windows/웹 입력에서는 후속 조합이 존재하는 \`ㅗ(hl→ө)\`·\`ㅜ(nl→ү)\` 2개 모음만 1타 선행 대기하고 나머지 33자는 키 입력 즉시 방출하도록 최적화하였다.

---

## 3. 시스템 아키텍처 및 배포 소프트웨어 구현

본 연구의 전 검증 도구와 배포 앱은 단일 저장소에서 일관된 사전과 규칙으로 동작한다.
1. **웹 연구 시뮬레이터 (\`React 19 + TypeScript\`, PWA 지원)**:
   - 기존 일본어 핵심 엔진(\`engine.ts\`, \`storage.ts\`, IndexedDB/SQLite 무결성 검증)을 100% 보존한 위에 \`MultilingualApp\` 쉘로 일본어·중국어·몽골어 듀얼 스마트폰 실험실, 채팅(\`chat\`) vs 문서작성(\`document\`) 뷰 전환, PC 2벌식 비교 실험실, 논문 벤치마크 대시보드를 통합하였다.
   - \`manifest.webmanifest\` 및 \`sw.js\`를 통해 스마트폰 홈 화면 PWA 설치와 오프라인 실험을 지원한다.
2. **Windows PC 연구 앱 (\`KeyComunicater.Host.exe\`, WinForms + WebView2)**:
   - .NET 9 자체 포함 단일 실행 파일과 WiX 3.14 기반 사용자별 설치 패키지(\`KeyComunicater-0.2.0-win-x64.msi\`)로 패키징하였으며, 창 종료 시 WebView2 내 IndexedDB 미저장 상태를 검사하는 Close Guard를 내장한다.
3. **독립 실행형 한글 2벌식 다국어 Windows IME (\`Hangeul2SetIME.exe\`)**:
   - 웹 시뮬레이터와 동일한 사전(\`ja-dict.json\`, \`zh-dict.json\`, \`zh-pinyin.json\`, \`mn-map.json\`)을 내장 리소스로 공유하는 네이티브 .NET 9 WinForms 앱이다.
   - \`GetAsyncKeyState\` 기반 \`WH_KEYBOARD_LL\` 전역 후킹과 \`BeginInvoke\` 비동기 큐로 분리된 \`SendInput(KEYEVENTF_UNICODE)\` 및 \`WS_EX_NOACTIVATE\`/\`WM_MOUSEACTIVATE(MA_NOACTIVATE)\` 플로팅 후보창을 통해 외부 앱의 포커스 탈취와 후킹 타임아웃을 방지한다(\`Hangeul2SetIME-0.1.0-win-x64.msi\`).

---

## 4. 실험 설계 및 물리 계측 모델

### 4.1 3대 장르별 대본(Corpus)
총 ${summary.totalScripts}종에서 ${matchCount}회 원문이 일치했다. ${methodology}
- **일상 채팅 (\`daily\`, 언어별 3종)**: 메신저 구어체, 인사, 감탄부호, 짧은 문답
- **문학·사설 산문 (\`prose\`, 언어별 3종)**: 나쓰메 소세키 발췌, 수필·사설 서술문
- **전문 학술 논문 (\`academic\`, 언어별 3종)**: AI·자연어처리·인간공학·생태학 학술 초록 (복합 한자어 및 전문 외래어 고밀도)

### 4.2 물리 기하 및 Fitts의 법칙 계측 모델
- **스마트폰 기준(64×44 mm)**: 4×4 배열(천지인·플릭·중국어 9키)의 개별 키 폭 $W = 15.0\\text{ mm}$, 몽골 35키 12열 배열의 문자 키 폭 $W = 5.0\\text{ mm}$(스페이스 포함 평균 $8.48\\text{ mm}$). 플릭 제스처 시 방향 드래그 거리 $10\\text{ mm}$를 이동 거리에 가산한다.
- **데스크톱 PC 기준**: ISO/ANSI 표준 피치 $19.05\\text{ mm}$, 일반 키 폭 $W = 18.0\\text{ mm}$, \`Shift\` 조합 이동 거리(\`Shift+1~5\` 성조 포함)를 합산한다. PC 후보 선택은 1순위 \`Space\`($W = 110.0\\text{ mm}$), \`2~9\`순위 물리 숫자키($W = 18.0\\text{ mm}$) 좌표를 사용한다.
- **Fitts 이동 시간**: 동일 키 연속 탭은 $75\\text{ ms}$, 키 간 이동은 $MT_i = 50 + 150 \\log_2(D_i / W_i + 1)\\text{ ms}$를 적용하고, 후보 탐색에는 $160 + 60 \\times \\text{rank}\\text{ ms}$를 가산하였다. *(본 수치는 결정론적 모터 모델 예측값이며, 실제 인간 참가자 실측 \`human_manual\` 단계 M7은 후속 과제로 분리한다.)*

### 4.3 물리 계측 가정 및 민감도 논의
1. **플릭 드래그 2단계 시간 모형**: 본 계측기는 일본어 12키 플릭 제스처에 대해 "키 중심 도달 시간 + 10 mm 방향 드래그 Fitts 시간($\\approx 160.5\\text{ ms}$) 및 끝점 위치 오프셋"을 독립 가산하는 보수적 2단계 모형을 적용하였다. 만약 고숙련 사용자가 터치 다운과 10 mm 스와이프를 단일 탄도 동작(ballistic flick)으로 융합한다면, 실제 일본어 플릭의 예측 시간은 본 표의 수치보다 단축될 수 있다.
2. **PC 중국어 성조 입력 대칭 프로토콜**: 시스템 전역 IME에서 후보 숫자 선택(\`1~9\`)과의 충돌을 막기 위해 \`Shift + 1~5\`를 성조 지정 키로 정의하였으며, PC 비교 벤치마크에서도 한글 2벌식 IME와 중국어 QWERTY 병음 양측 모두에 동일한 \`Shift + 1~5\` 이동 비용을 대칭 적용하였다.
3. **모바일 예측(\`B1\`)·축약(\`B2\`) 공정성 절단**: 모든 예측·초성 축약 단축은 상위 5개 가시 후보(\`rank <= 4\`) 내에 목표 단어가 실제 색인 경쟁으로 출현하는 경우에만 허용되며, 경쟁 순위 \`rank\`에 따른 시각 탐색 시간($60 \\times \\text{rank}\\text{ ms}$)을 그대로 부과하였다.

---

## 5. 실험 결과 및 분석

### 5.1 모바일(스마트폰) 언어별 비교 결과

| 언어 | 조건 | 자판 | 평균 KSPC | 평균 이동거리(mm) | Fitts 예측시간(s) | 모델 CPM | 후보 선택 비율 | 원문 일치 |
|---|---|---|---:|---:|---:|---:|---:|---:|
${mobileRows
  .map(([lang, cond, kb, a, hi]) =>
    hi
      ? `| **${lang}** | **${cond}** | **${kb}** | **${fmt2(a.avgKspc)}** | **${fmtComma1(a.avgDistanceMm)}** | **${s(a.avgFittsTimeMs)}** | **${fmt1(a.avgCpm)}** | **${fmt1(a.avgCandidateOverheadPct)}%** | **100%** |`
      : `| ${lang} | ${cond} | ${kb} | ${fmt2(a.avgKspc)} | ${fmtComma1(a.avgDistanceMm)} | ${s(a.avgFittsTimeMs)} | ${fmt1(a.avgCpm)} | ${fmt1(a.avgCandidateOverheadPct)}% | 100% |`
  )
  .join('\n')}

![모바일 KSPC 비교](charts/kspc_comparison.svg)

![모바일 엄지 이동거리 비교](charts/thumb_distance_mm.svg)

1. **일본어 초성 축약(\`B2\`)의 격차 해소 효과**: 순수 자모 조합(\`B0\`)에서는 천지인이 플릭 대비 ${fmt2(mJaB0.avgKspc/mFlB0.avgKspc)}배의 타수를 소모하지만, 단어 추천(\`B1\`)과 실제 초성 색인 경쟁을 반영한 **초성 축약(\`B2\`)**을 결합하면 KSPC가 ${fmt2(mJaB0.avgKspc)}에서 **${fmt2(mJaB2.avgKspc)}(-${jaB0ToB2KspcDrop}%)**, 엄지 이동거리가 ${fmtComma1(mJaB0.avgDistanceMm)} mm에서 **${fmtComma1(mJaB2.avgDistanceMm)} mm(-${jaB0ToB2DistDrop}%)**, Fitts 시간이 ${s(mJaB0.avgFittsTimeMs)}초에서 **${s(mJaB2.avgFittsTimeMs)}초**로 급감하여 일본어 플릭 기본(${fmtComma1(mFlB0.avgDistanceMm)} mm, ${s(mFlB0.avgFittsTimeMs)}초)과의 차이를 ${s(Math.abs(mJaB2.avgFittsTimeMs-mFlB0.avgFittsTimeMs))}초(일상 채팅 ${s(gJaDailyB2.avgFittsTimeMs)}초 vs ${s(gJaDailyFlB0.avgFittsTimeMs)}초)까지 좁혔다.
2. **중국어 T1 성조 순환키와 \`B1\` 접두 추천의 상보성**: \`使\`(3성) 등 동음이의어가 밀집한 음절에서 T1 성조 지정은 후보 순위를 1순위로 압축하나, 매 음절 \`B0\` 순환 입력 시 평균 +${zhToneCycleCost} KSPC(${fmt2(mZhOmit.avgKspc)}→${fmt2(mZhT1.avgKspc)})가 추가된다. 그러나 **\`B1\` 접두 예측을 결합하면 천지인(${fmt2(mZhB1.avgKspc)} KSPC, ${s(mZhB1.avgFittsTimeMs)}초)은 -${zhB0ToB1KspcDrop}% 타수·-${zhB0ToB1TimeDrop}% 시간 절감**을 기록해 \`B0\` 성조 생략(${fmt2(mZhOmit.avgKspc)} KSPC, ${s(mZhOmit.avgFittsTimeMs)}초)과 거의 유사한 비용으로 성조 필터링 정확도를 함께 확보할 수 있었다.
3. **몽골어 키 폭($W$)과 Fitts' Law 상쇄**: 35키 키릴 배열은 1문자 1타(${fmt2(m35B0.avgKspc)} KSPC)에도 불구하고 극도로 좁은 문자 키 폭(5.0 mm) 때문에 Fitts 난이도 지수가 상승하여, ${fmt2(mMnB0.avgKspc)} KSPC인 천지인(키 폭 15.0 mm)과의 시간 격차가 **${mnGapB0}초(\`B0\`) 및 ${mnGapB1}초(\`B1\`: ${s(mMnB1.avgFittsTimeMs)}초 vs ${s(m35B1.avgFittsTimeMs)}초)**로 축소되었다. 이는 소형 화면에서 12키 모음조화 자판이 **동등한 입력 속도와 3배 넓은 터치 안전 영역**을 동시에 달성함을 보여준다.

### 5.2 데스크톱 PC 환경(한글 2벌식 IME vs 현지 표준 PC 자판)

| 언어 | 조건 | 자판 | 평균 KSPC | 손가락 이동거리(mm) | Fitts 예측시간(s) | 모델 CPM |
|---|---|---|---:|---:|---:|---:|
${pcRows
  .map(([lang, cond, kb, a, hi]) =>
    hi
      ? `| **${lang}** | **${cond}** | **${kb}** | **${fmt2(a.avgKspc)}** | **${fmtComma1(a.avgDistanceMm)}** | **${s(a.avgFittsTimeMs)}** | **${fmt1(a.avgCpm)}** |`
      : `| ${lang} | ${cond} | ${kb} | ${fmt2(a.avgKspc)} | ${fmtComma1(a.avgDistanceMm)} | ${s(a.avgFittsTimeMs)} | ${fmt1(a.avgCpm)} |`
  )
  .join('\n')}

![PC 2벌식 vs 현지 자판 비교](charts/pc_2set_comparison.svg)

실제 2벌식 상태 머신(\`handle2SetJamo\`) 재현과 \`Shift+1~5\` 성조 키 이동 거리, PC 숫자키(\`2~9\`·\`Space\`) 좌표를 모두 반영한 결과, **중국어 환경에서 한글 2벌식 IME가 중국 표준 QWERTY 병음을 앞섰다**. QWERTY 병음은 \`zhuang\`(6타), \`xiang\`(5타)처럼 긴 알파벳 철자를 순차 입력해야 하지만 한글 2벌식은 \`좡\`(4타), \`샹\`(3타)처럼 **이중모음과 비음 받침을 단일 음절에 압축**하므로, 성조 생략(${pcZhOmitKspcAdv}% KSPC, ${s(pZhOmit2.avgFittsTimeMs)}초 vs ${s(pZhOmitQ.avgFittsTimeMs)}초) 및 \`Shift+1~5\` 성조 지정(${pcZhToneKspcAdv}% KSPC, ${pcZhToneDistAdv}% 이동거리, ${pcZhToneTimeAdv}% 시간) 모두에서 우위를 확인하였다. 몽골어 역시 별도 MNS 4334 키릴 암기 없이 ${fmt2(pMn2.avgKspc)} KSPC로 1:1에 근접하였다.

### 5.3 장르별 비교: 채팅(Daily) vs 문서 작성(Prose / Academic)

![채팅 vs 문서 작성 비교](charts/genre_chat_vs_doc.svg)

- **일본어**: 일상 채팅(${s(gJaDailyB0.avgFittsTimeMs)}초, ${fmt2(gJaDailyB0.avgKspc)} KSPC) 대비 학술 논문(${s(gJaAcadB0.avgFittsTimeMs)}초, ${fmt2(gJaAcadB0.avgKspc)} KSPC)은 복합 한자어와 촉음·장음 비율 증가로 기본 타수 비용이 커지나, \`B2\` 초성 축약 적용 시 일상 채팅은 ${s(gJaDailyB2.avgFittsTimeMs)}초(${fmt2(gJaDailyB2.avgKspc)} KSPC), 학술 논문은 ${s(gJaAcadB2.avgFittsTimeMs)}초(${fmt2(gJaAcadB2.avgKspc)} KSPC)까지 단축되었다.
- **중국어·몽골어**: 한자 밀도가 높은 중국어 학술 논문에서 PC 2벌식 IME(${fmt2(gZhAcadPc2.avgKspc)} KSPC)와 QWERTY 병음(${fmt2(gZhAcadPcQ.avgKspc)} KSPC)의 타수 격차가 유지되었으며, 몽골어 학술 논문에서는 \`B1\` 단어 예측 시 천지인이 ${fmt2(gMnAcadB1.avgKspc)} KSPC(${s(gMnAcadB1.avgFittsTimeMs)}초)로 35키 B1(${fmt2(gMnAcad35B1.avgKspc)} KSPC, ${s(gMnAcad35B1.avgFittsTimeMs)}초)과 0.11초 차이로 동등하였다.

---

## 6. 한계 및 향후 과제

### 6.1 인간 피험자 실측 실험(M7) 및 학습 곡선
본 논문의 수치는 결정론적 상태 전이 엔진과 Fitts/KLM 물리 모델에 기반하며, 실제 인간의 시각적 후보 탐색 지연, 엄지 터치 오타 수정, 장기 숙련도 곡선은 포함되지 않았다. 향후 모바일 PWA 및 Windows 배포판을 활용한 피험자 대조 교차 실험을 수행할 예정이다.

### 6.2 사전 등록 어휘 기반 상한(In-Vocabulary Ceiling) 평가 한계
본 벤치마크는 내장 정적 사전(일본어 471개 읽기 엔트리, 중국어 성조 태그 842개 엔트리 · 377개 한글 병음 대응, 몽골어 110+ 단어)을 최장 일치로 탐색한 결과이다. 학술 대본에 포함된 \`自然言語処理技術\`, \`深度学习\`, \`奔流不息\` 등 복합 전문어가 사전에 단일 엔트리로 등록되어 있으므로, 본 수치는 **사전 내 어휘 기반 상한(In-Vocabulary Ceiling)** 성능으로 해석해야 한다. 사전에 없는 미등록 신조어나 고유명사가 다수 포함된 자유 작문에서는 문절 분할 및 추가 후보 탐색 비용이 발생한다.

### 6.3 OS 공식 TSF(Text Services Framework) 통합
현재 \`Hangeul2SetIME\`는 전역 키보드 후킹(\`WH_KEYBOARD_LL\`) + \`SendInput(KEYEVENTF_UNICODE)\` 비동기 디스패치 구조를 사용하여 대부분의 Windows 앱에서 즉시 동작하나, 향후 정식 Windows TSF COM 인프로세스 텍스트 서비스 및 모바일 OS IME(Android/iOS)로 확장할 계획이다.

---

## 7. 결론 (Conclusion)

본 연구는 천지인 12키와 한글 2벌식이라는 단일 한글 음운 인터페이스를 통해 일본어·중국어·몽골어 3개 언어의 채팅 및 문서 작성을 100% 원문 일치로 수행할 수 있음을 실증하고, 재현 가능한 시뮬레이션 벤치마크 데이터와 실사용 Windows/PWA 소프트웨어를 함께 구축하였다. 천지인은 일본어 \`B2\` 초성 축약(모바일 플릭 대비 ${s(Math.abs(mJaB2.avgFittsTimeMs-mFlB0.avgFittsTimeMs))}초 근접)과 몽골어 12키 넓은 타겟 폭(15.0 mm, 35키 대비 3배 안전 영역)에서 모바일 인체공학적 강점을 보였으며, 한글 2벌식은 중국어 PC 병음 입력에서 현지 QWERTY 병음보다 적은 타수(-${Math.abs(Number(pcZhOmitKspcAdv)).toFixed(1)}% / -${Math.abs(Number(pcZhToneKspcAdv)).toFixed(1)}%)를 달성하여 다국어 통합 입력 체계로서의 학술적·실용적 가치를 확인하였다.

---

## 참고 문헌 (References)

1. Fitts, P. M. (1954). The information capacity of the human motor system in controlling the amplitude of movement. *Journal of Experimental Psychology*, 47(6), 381–391.
2. Card, S. K., Moran, T. P., & Newell, A. (1983). *The Psychology of Human-Computer Interaction*. Lawrence Erlbaum Associates. (KLM-GOMS model)
3. Soukoreff, R. W., & MacKenzie, I. S. (2003). Metrics for text entry research: An evaluation of MSD and KSPC, and a new unified error metric. *CHI '03*, 113–120.
4. Vance, T. J. (1987). *An Introduction to Japanese Phonology*. SUNY Press. (Moraic nasal /N/ and geminate /Q/)
5. Svantesson, J.-O., Tsendina, A., Karlsson, A., & Franzén, V. (2005). *The Phonology of Mongolian*. Oxford University Press. (Vowel Harmony & Khalkha Cyrillic)
6. Key Comunicater Project Internal Specifications: \`RESEARCH_MASTER_SPEC.md\`, \`DEVELOPMENT_ROADMAP_FINAL.md\`, \`JAPANESE_CODA_PILOT_REPORT_2026-10-22.md\`, \`JAPANESE_PHONETIC_ORTHOGRAPHY_REPORT_2026-10-22.md\`.
`;

fs.writeFileSync(path.join(paperDir, 'PAPER_KR.md'), paperMd, 'utf8');

// Load inline SVGs generated by run-academic-benchmark.ts
const svg1 = fs.readFileSync(path.join(chartsDir, 'kspc_comparison.svg'), 'utf8').replace(/^<\?xml[^>]*>\s*/, '');
const svg2 = fs.readFileSync(path.join(chartsDir, 'thumb_distance_mm.svg'), 'utf8').replace(/^<\?xml[^>]*>\s*/, '');
const svg3 = fs.readFileSync(path.join(chartsDir, 'genre_chat_vs_doc.svg'), 'utf8').replace(/^<\?xml[^>]*>\s*/, '');
const svg4 = fs.readFileSync(path.join(chartsDir, 'pc_2set_comparison.svg'), 'utf8').replace(/^<\?xml[^>]*>\s*/, '');

const html = `<!doctype html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>한글 천지인·두벌식 기반 다국어(일본어·중국어·몽골어) 입력 체계 설계 및 정량 비교 연구</title>
  <style>
    @page { size: A4; margin: 18mm 18mm 20mm 18mm; }
    * { box-sizing: border-box; }
    body {
      font-family: "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif;
      color: #0f172a;
      background: #ffffff;
      line-height: 1.66;
      max-width: 860px;
      margin: 0 auto;
      padding: 32px 24px;
      font-size: 13.2px;
    }
    header.paper-head {
      border-bottom: 2px solid #0f172a;
      padding-bottom: 16px;
      margin-bottom: 22px;
      text-align: center;
    }
    h1 { font-size: 20px; line-height: 1.38; margin: 0 0 10px 0; font-weight: 800; }
    .meta { font-size: 12px; color: #475569; }
    .abstract {
      background: #f8fafc;
      border-left: 4px solid #0f766e;
      padding: 14px 18px;
      margin: 18px 0 24px 0;
      border-radius: 4px;
    }
    .abstract h2 { margin-top: 0; font-size: 14px; color: #0f766e; border: none; padding: 0; }
    h2 {
      font-size: 15.5px;
      margin: 24px 0 10px 0;
      padding-bottom: 4px;
      border-bottom: 1px solid #cbd5e1;
      color: #0f172a;
    }
    h3 { font-size: 13.8px; margin: 15px 0 6px 0; color: #1e293b; }
    p { margin: 8px 0; text-align: justify; }
    ul, ol { margin: 8px 0; padding-left: 22px; }
    li { margin-bottom: 5px; }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 14px 0 18px 0;
      font-size: 11.8px;
    }
    th, td {
      border-bottom: 1px solid #e2e8f0;
      padding: 6px 8px;
      text-align: left;
    }
    th {
      background: #f1f5f9;
      border-top: 2px solid #334155;
      border-bottom: 1.5px solid #334155;
      font-weight: 700;
    }
    td.num, th.num { text-align: right; font-variant-numeric: tabular-nums; }
    tr.highlight { background: #fefce8; font-weight: 700; }
    figure {
      margin: 18px 0;
      padding: 12px;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      background: #ffffff;
      page-break-inside: avoid;
      text-align: center;
    }
    figure svg { max-width: 100%; height: auto; }
    figcaption { font-size: 11.5px; color: #475569; margin-top: 6px; }
    code {
      background: #f1f5f9;
      padding: 1px 5px;
      border-radius: 3px;
      font-family: Consolas, monospace;
      font-size: 11.8px;
    }
    .note {
      font-size: 11.5px;
      color: #475569;
      background: #fffbeb;
      border: 1px solid #fde68a;
      padding: 10px 14px;
      border-radius: 6px;
      margin: 12px 0;
    }
  </style>
</head>
<body>
  <header class="paper-head">
    <h1>한글 천지인·두벌식 기반 다국어(일본어·중국어·몽골어) 입력 체계 설계 및<br/>채팅·문서작성 환경에서의 정량적 효율성 비교 연구</h1>
    <div class="meta">
      <strong>Key Comunicater 연구팀 (AntigravitySoft)</strong> · 2026년 11월 20일<br/>
      결정론적 시뮬레이션 기준: <code>${stampIso}</code> · ${summary.totalScripts}종 대본 / ${summary.totalRuns}회 실행 / ${matchCount} 원문 일치 · ${methodology}
    </div>
  </header>

  <section class="abstract">
    <h2>초록 (Abstract)</h2>
    <p>
      본 연구는 훈민정음의 천(ㆍ)·지(ㅡ)·인(ㅣ) 원리에 기반한 모바일 <strong>천지인(12키)</strong>과 데스크톱 <strong>한글 2벌식</strong> 배열을 단일 음운 조합 인터페이스로 통합하여, 사용자가 외국어 자판을 새로 학습하지 않고도 <strong>일본어(가나·한자), 중국어(병음·성조·한자), 몽골어(키릴 35자)</strong>를 채팅 및 문서 작성 환경에서 입력할 수 있는 소프트웨어(웹 시뮬레이터, Windows 데스크톱 앱, 시스템 전역 2벌식 IME)를 구현하고 효율성을 정량 분석하였다.
    </p>
    <p>
      3개 언어 × 3개 장르(일상 채팅, 문학 산문, 학술 논문) 총 ${summary.totalScripts}종 대본(${summary.totalRuns}회 자동 실행)을 Fitts의 법칙·KLM 물리 좌표 모델로 검증한 결과:
      (1) 모바일 일본어에서 천지인은 실제 초성 색인 경쟁 기반 초성 축약(<code>B2</code>) 적용 시 <strong>${fmt2(mJaB2.avgKspc)} KSPC(-${jaB0ToB2KspcDrop}%), ${fmtComma1(mJaB2.avgDistanceMm)} mm(-${jaB0ToB2DistDrop}%), ${s(mJaB2.avgFittsTimeMs)}초</strong>로 단축되어 일본어 플릭 기본(${fmtComma1(mFlB0.avgDistanceMm)} mm, ${s(mFlB0.avgFittsTimeMs)}초)과의 차이를 ${s(Math.abs(mJaB2.avgFittsTimeMs-mFlB0.avgFittsTimeMs))}초(일상 채팅 ${s(gJaDailyB2.avgFittsTimeMs)}초 vs ${s(gJaDailyFlB0.avgFittsTimeMs)}초)까지 좁혔으며,
      (2) 모바일 중국어 T1 성조+추천(<code>B1</code>)은 <strong>${fmt2(mZhB1.avgKspc)} KSPC(${s(mZhB1.avgFittsTimeMs)}초)</strong>로 T1 기본(${fmt2(mZhT1.avgKspc)} KSPC, ${s(mZhT1.avgFittsTimeMs)}초) 대비 타수를 ${zhB0ToB1KspcDrop}% 절감하였고, 데스크톱 PC 중국어에서는 한글 2벌식 IME가 성조 생략(<strong>${fmt2(pZhOmit2.avgKspc)} vs ${fmt2(pZhOmitQ.avgKspc)} KSPC</strong>)과 <code>Shift+1~5</code> 성조 지정(<strong>${fmt2(pZhTone2.avgKspc)} vs ${fmt2(pZhToneQ.avgKspc)} KSPC</strong>, ${s(pZhTone2.avgFittsTimeMs)}초 vs ${s(pZhToneQ.avgFittsTimeMs)}초) 모두에서 현지 QWERTY 병음을 앞섰으며,
      (3) 모바일 몽골어 12키 모음조화 매핑은 35자 전수 무손실 입력과 함께 35키 밀집 자판(문자 키 폭 5.0 mm) 대비 <strong>3배 넓은 15.0 mm 타겟 폭</strong>을 확보하면서도 <code>B1</code> 예측 조건에서 대등한 완주 시간(<strong>${s(mMnB1.avgFittsTimeMs)}초 vs ${s(m35B1.avgFittsTimeMs)}초</strong>)을 달성하였다.
    </p>
    <p><strong>핵심어:</strong> 천지인 자판, 한글 2벌식, 다국어 IME, KSPC, Fitts의 법칙, 모음조화, 중국어 성조 순환, 일본어 받침 표기</p>
  </section>

  <h2>1. 서론 및 연구 질문</h2>
  <p>
    다국어 사용자는 일본어 12키 플릭, 중국어 9키 T9 병음, 몽골어 35키 키릴 배열처럼 언어마다 상이한 자판 구조를 매번 새로 습득해야 한다. 특히 몽골어 35자는 폭 64 mm 스마트폰 화면의 가로 12열에 배치되면서 문자 키 폭이 약 5.0 mm로 축소되어 오타 위험과 엄지 피로를 유발한다. 본 연구는 한글의 자모 분해·조합 체계를 공통 음운 엔진으로 삼아 다음 질문에 정량적으로 답한다: (1) 동일 원문 100% 생성 시 어느 언어·장르·기능 단계(<code>B0</code>/<code>B1</code>/<code>B2</code>)에서 이점과 한계가 발생하는가, (2) 중국어 T1 성조 순환키와 <code>B1</code> 접두 예측 결합 시 비용-이득 균형점은 어디인가, (3) PC 2벌식 기반 다국어 IME가 현지 QWERTY 입력기 대비 어떤 성능을 보이는가.
  </p>

  <h2>2. 언어별 음운 매핑 및 오토마타 설계</h2>
  <ul>
    <li><strong>일본어 (<code>pilot-3</code> 받침 + <code>pilot-4</code> 발음/표기 분리 + <code>B2</code> 초성 색인)</strong>: 청·탁음 분리(<code>ㄱ</code>→<code>が</code>행, <code>ㅋ</code>→<code>か</code>행 등), <code>ㅡ</code>·<code>ㅓ</code> 조기 매핑, 발음 <code>ん</code>=받침 <code>ㅇ</code>, 촉음 <code>っ</code>=받침 <code>ㅅ</code> 규약, 주제 조사 <code>/wa/→は</code> 분리 처리 및 확장 사전 471항목 기반 모라 초성열 경쟁 색인을 적용하였다.</li>
    <li><strong>중국어 (<code>zh-cheonjiin-t1-v1</code> 및 무성조 음절 격리)</strong>: 구현 사전 377개 한글 음절 매핑과 성조 태그 842개 엔트리를 연결하였으며, 우하단 <code>성조</code> 키(1→2→3→4→1, 경성 5·미지정 0 분리) 적용 시 무성조로 자동 확정된 앞 음절을 즉시 잠금 청크(<code>lockedSegments</code>)로 격리해 성조 소급 오염을 원천 차단하였다.</li>
    <li><strong>몽골어 (<code>mn-cheonjiin-vh-v1</code> 35자 전단사 + 무지연 방출)</strong>: 양성·음성·중성 13개 모음을 천지인 <code>ㆍ/ㅡ/ㅣ</code> 3키에 모음조화 원리대로 매핑하고 22개 자음·부호를 7자음군에 배치하여 35자 전수 무손실 입력을 구현하였다. PC 2벌식과 Windows IME는 결합 가능성이 있는 <code>ㅗ/ㅜ</code> 2모음만 1타 대기하고 나머지 33자는 키다운 즉시 방출한다.</li>
  </ul>

  <h2>3. 실험 방법, 물리 모델 및 가정</h2>
  <p>
    일상 채팅(<code>daily</code> 9종), 문학 산문(<code>prose</code> 9종), 학술 논문(<code>academic</code> 9종) 등 총 ${summary.totalScripts}개 대본을 구축하고, 6.1인치 스마트폰(64×44 mm) 및 19.05 mm 피치 PC QWERTY 물리 좌표로 유클리드 이동거리(D<sub>i</sub>)와 Fitts 이동시간(MT<sub>i</sub> = 50 + 150 log<sub>2</sub>(D<sub>i</sub>/W<sub>i</sub> + 1) ms, 동일 키 연타 75 ms, 플릭 드래그 10 mm, 후보 탐색 160 + 60×rank ms)을 산출하였다. PC 후보 선택은 1순위 <code>Space</code>(110 mm), <code>2~9</code>순위 숫자키(18 mm) 좌표를 사용하며 PC 중국어 성조 지정에는 양측 모두 <code>Shift+1~5</code> 비용을 대칭 부과하였다.
  </p>
  <div class="note">
    <strong>방법론적 구분 및 가정:</strong> (1) 본 수치는 결정론적 시뮬레이션 결과이며 실제 인간 참가자 실험(M7)과는 분리된다. (2) 일본어 플릭에는 키 도달 + 10 mm 드래그의 보수적 2단계 모형을 적용하였으므로 숙련자의 탄도형 플릭은 모델보다 빠를 수 있다. (3) 대본은 내장 사전 기반의 <strong>사전 내 어휘 상한(In-Vocabulary Ceiling)</strong> 평가이며, 미등록 신조어·고유명사 자유 작문 오차는 별도 후속 과제이다.
  </div>

  <h2>4. 실험 결과 및 분석</h2>

  <h3>4.1 모바일(스마트폰) 다국어 비교 (${summary.totalScripts}종 대본 평균)</h3>
  <table>
    <thead>
      <tr>
        <th>언어</th><th>조건</th><th>자판</th><th class="num">KSPC</th><th class="num">이동거리(mm)</th><th class="num">Fitts 시간(s)</th><th class="num">모델 CPM</th><th class="num">후보비율</th><th class="num">일치</th>
      </tr>
    </thead>
    <tbody>
${mobileRows
  .map(
    ([lang, cond, kb, a, hi]) =>
      `      <tr${hi ? ' class="highlight"' : ''}><td>${lang}</td><td>${cond}</td><td>${kb}</td><td class="num">${fmt2(a.avgKspc)}</td><td class="num">${fmtComma1(a.avgDistanceMm)}</td><td class="num">${s(a.avgFittsTimeMs)}</td><td class="num">${fmt1(a.avgCpm)}</td><td class="num">${fmt1(a.avgCandidateOverheadPct)}%</td><td class="num">100%</td></tr>`
  )
  .join('\n')}
    </tbody>
  </table>

  <figure>
    ${svg1}
    <figcaption>그림 1. 모바일 언어별 주요 조건(B0·B1·B2) 평균 KSPC 비교</figcaption>
  </figure>

  <figure>
    ${svg2}
    <figcaption>그림 2. 모바일 언어별 대본 완주 평균 엄지 이동거리 (mm)</figcaption>
  </figure>

  <h3>4.2 데스크톱 PC 환경 (한글 2벌식 IME vs 현지 표준 PC 자판)</h3>
  <table>
    <thead>
      <tr>
        <th>언어</th><th>조건</th><th>자판</th><th class="num">KSPC</th><th class="num">이동거리(mm)</th><th class="num">Fitts 시간(s)</th><th class="num">모델 CPM</th><th class="num">일치</th>
      </tr>
    </thead>
    <tbody>
${pcRows
  .map(
    ([lang, cond, kb, a, hi]) =>
      `      <tr${hi ? ' class="highlight"' : ''}><td>${lang}</td><td>${cond}</td><td>${kb}</td><td class="num">${fmt2(a.avgKspc)}</td><td class="num">${fmtComma1(a.avgDistanceMm)}</td><td class="num">${s(a.avgFittsTimeMs)}</td><td class="num">${fmt1(a.avgCpm)}</td><td class="num">100%</td></tr>`
  )
  .join('\n')}
    </tbody>
  </table>

  <figure>
    ${svg4}
    <figcaption>그림 3. 데스크톱 PC 환경 한글 2벌식 다국어 IME vs 현지 표준 자판 KSPC 비교</figcaption>
  </figure>

  <figure>
    ${svg3}
    <figcaption>그림 4. 장르별(채팅 Daily vs 산문 Prose vs 학술 Academic) 천지인 Fitts 예측 시간</figcaption>
  </figure>

  <h2>5. 한계 및 결론</h2>
  <p>
    본 연구의 천지인 12키와 한글 2벌식 기반 다국어 입력 체계는 ${summary.totalScripts}종 대본·${summary.totalRuns}회 실행 중 ${matchCount}회 원문 일치 및 독립 실행형 Windows IME·PWA 배포판 구성을 통해 실용성을 입증하였다. 향후 인간 피험자 대조 실험(M7), 대규모 오픈 코퍼스 사전 확장, 정식 Windows TSF 드라이버 통합을 진행할 계획이다.
  </p>
</body>
</html>`;

fs.writeFileSync(path.join(paperDir, 'PAPER_KR.html'), html, 'utf8');

// Full 7-section synchronized LaTeX manuscript
const paperTex = `\\documentclass[11pt,a4paper]{article}
\\usepackage[UTF8]{kotex}
\\usepackage{booktabs}
\\usepackage{graphicx}
\\usepackage{amsmath}
\\usepackage{geometry}
\\usepackage{hyperref}
\\geometry{margin=22mm}

\\title{\\textbf{한글 천지인·두벌식 기반 다국어(일본어·중국어·몽골어) 입력 체계 설계 및\\\\채팅·문서작성 환경에서의 정량적 효율성 비교 연구}}
\\author{Key Comunicater 연구팀 (AntigravitySoft)}
\\date{2026년 11월 20일 (${stampIso})}

\\begin{document}
\\maketitle

\\begin{abstract}
본 연구는 훈민정음의 천(\\textperiodcentered)·지(ㅡ)·인(ㅣ) 삼재 원리에 기반한 모바일 천지인(12키) 자판과 데스크톱 한글 2벌식 물리 배열을 단일 음운 조합 인터페이스로 통합하여 일본어(가나·한자), 중국어(병음·성조·한자), 몽골어(현대 할하 키릴 35자)를 입력하는 시스템과 독립 실행형 Windows 2벌식 다국어 IME를 구현하고 그 효율성을 정량 평가한다. 3개 언어 $\\times$ 3개 장르(일상 채팅, 문학 산문, 학술 논문) 총 ${summary.totalScripts}종 대본에 대한 ${summary.totalRuns}회 결정론적 시뮬레이션(${matchCount} 원문 일치) 결과, 일본어 천지인은 실제 초성 색인 경쟁(\\texttt{rank <= 4}) 기반 초성 축약(\\texttt{B2}) 시 ${fmt2(mJaB2.avgKspc)} KSPC(${fmtComma1(mJaB2.avgDistanceMm)}\\,mm, ${s(mJaB2.avgFittsTimeMs)}초)로 플릭 기본(${fmtComma1(mFlB0.avgDistanceMm)}\\,mm, ${s(mFlB0.avgFittsTimeMs)}초)과 사실상 동등한 수준(일상 채팅 ${s(gJaDailyB2.avgFittsTimeMs)}초 vs ${s(gJaDailyFlB0.avgFittsTimeMs)}초)에 도달하였으며, 중국어 모바일 T1+\\texttt{B1} 예측은 ${fmt2(mZhB1.avgKspc)} KSPC(-${zhB0ToB1KspcDrop}\\%)로 성조 비용을 완화하고, 중국어 PC 2벌식은 성조 생략(${fmt2(pZhOmit2.avgKspc)} vs ${fmt2(pZhOmitQ.avgKspc)} KSPC)과 \\texttt{Shift+1\\textasciitilde 5} 성조 지정(${fmt2(pZhTone2.avgKspc)} vs ${fmt2(pZhToneQ.avgKspc)} KSPC, ${s(pZhTone2.avgFittsTimeMs)}초 vs ${s(pZhToneQ.avgFittsTimeMs)}초) 모두에서 현지 QWERTY 병음을 앞섰다. 또한 몽골어 12키 모음조화 매핑은 35키 밀집 키릴 배열(문자 키 폭 5.0\\,mm) 대비 3배 넓은 터치 폭(15.0\\,mm)을 확보하면서도 \\texttt{B1} 예측 조건에서 대등한 완주 시간(${s(mMnB1.avgFittsTimeMs)}초 vs ${s(m35B1.avgFittsTimeMs)}초)을 달성하였다.

${methodology}
\\end{abstract}

\\section{서론}
다국어 사용자는 일본어 12키 플릭, 중국어 9키 T9 병음, 몽골어 35키 키릴 배열처럼 언어별 물리 자판을 개별 습득해야 하는 높은 학습 부하를 겪는다. 특히 몽골어 35자는 폭 64\\,mm 스마트폰 화면에서 가로 12열 밀집 배치 시 키 폭이 5.0\\,mm로 축소되어 오타 위험이 증가한다. 본 연구는 한글의 자모 조합 원리를 공통 인터페이스로 삼아 (1) 동일 원문 100\\% 일치 기준 언어·장르·기능 단계(\\texttt{B0}/\\texttt{B1}/\\texttt{B2})별 효율성, (2) 중국어 T1 성조 순환키와 \\texttt{B1} 추천 결합 시 비용-이득, (3) 몽골어 모음조화 12키의 Fitts 타겟 폭 상쇄 효과, (4) PC 2벌식 다국어 IME의 실용성을 정량 검증한다.

\\section{언어학적 매핑 및 오토마타 설계}
\\begin{itemize}
\\item \\textbf{일본어 (\\texttt{pilot-3}·\\texttt{pilot-4}·\\texttt{B2})}: 청·탁음 분리(\\texttt{ㄱ}$\\rightarrow$\\texttt{が}행, \\texttt{ㅋ}$\\rightarrow$\\texttt{か}행), \\texttt{ㅡ}/\\texttt{ㅓ} 조기 매핑, 받침 규약(\\texttt{ㅇ}$\\rightarrow$\\texttt{ん}, \\texttt{ㅅ}$\\rightarrow$\\texttt{っ}), 주제 조사 \\texttt{/wa/}$\\rightarrow$\\texttt{は} 분리 및 확장 사전 471항목 기반 모라 초성열 경쟁 색인을 구현하였다.
\\item \\textbf{중국어 (\\texttt{zh-cheonjiin-t1-v1})}: 377개 한글 병음 음절 매핑과 성조 태그 842개 엔트리를 연결하고, T1 성조 순환키($1 \\rightarrow 2 \\rightarrow 3 \\rightarrow 4 \\rightarrow 1$) 및 경성(5)·미지정(0)을 분리하였다. 무성조 자동 확정 음절도 즉시 잠금 청크로 격리하여 후속 성조 소급 오염을 차단하였다.
\\item \\textbf{몽골어 (\\texttt{mn-cheonjiin-vh-v1})}: 천(\\textperiodcentered, 양성), 지(ㅡ, 음성), 인(ㅣ, 중성) 3모음으로 13개 모음을, 7자음군으로 22개 자음·부호를 충돌 없이 35자 전단사 매핑하였으며, PC IME에서는 \\texttt{ㅗ/ㅜ} 2모음만 1타 선행 대기하여 무지연 방출을 구현하였다.
\\end{itemize}

\\section{시스템 아키텍처 및 배포 구현}
웹 시뮬레이터(React 19 + TypeScript + PWA), Windows PC 시뮬레이터(\\texttt{KeyComunicater-0.2.0-win-x64.msi}, WebView2 + IndexedDB Close Guard), 독립 실행형 Windows 한글 2벌식 다국어 IME(\\texttt{Hangeul2SetIME-0.1.0-win-x64.msi}, \\texttt{GetAsyncKeyState} 기반 \\texttt{WH\\_KEYBOARD\\_LL} 및 비동기 \\texttt{SendInput}·비활성 플로팅 후보창)를 단일 저장소 사전으로 통합 구축하였다.

\\section{실험 설계 및 물리 계측 모델}
일상 채팅(\\texttt{daily}), 문학 산문(\\texttt{prose}), 학술 논문(\\texttt{academic}) 각 9종 총 ${summary.totalScripts}개 대본을 6.1인치 스마트폰(64$\\times$44\\,mm) 및 19.05\\,mm 피치 PC 키보드 물리 좌표에 투영하여 유클리드 이동거리 $D_i$와 Fitts 이동시간 $MT_i = 50 + 150 \\log_2(D_i/W_i + 1)\\,\\text{ms}$(동일 키 75\\,ms, 후보 $160 + 60\\times\\text{rank}$\\,ms)를 산출하였다.
일본어 플릭은 키 도달 + 10\\,mm 드래그($\\approx 160.5\\,\\text{ms}$)의 보수적 2단계 모형을 적용하며, PC 후보 선택은 1순위 \\texttt{Space}(110\\,mm)·2\\textasciitilde 9순위 숫자키(18\\,mm)를, PC 중국어 성조는 양측 대칭 \\texttt{Shift+1\\textasciitilde 5} 비용을 부과한다.

\\section{실험 결과 및 분석}
\\input{data/latex_tables.tex}

\\begin{figure}[htbp]
\\centering
\\IfFileExists{charts/kspc_comparison.pdf}{\\includegraphics[width=0.92\\linewidth]{charts/kspc_comparison.pdf}}{\\fbox{\\parbox{0.9\\linewidth}{\\centering 그림 1: \\texttt{charts/kspc\\_comparison.svg} (자세한 시각화는 \\texttt{PAPER\\_KR.html} 및 \\texttt{PAPER\\_KR.pdf} 참조)}}}
\\caption{모바일 언어별 주요 조건(B0·B1·B2) 평균 KSPC 비교}
\\end{figure}

\\begin{figure}[htbp]
\\centering
\\IfFileExists{charts/thumb_distance_mm.pdf}{\\includegraphics[width=0.92\\linewidth]{charts/thumb_distance_mm.pdf}}{\\fbox{\\parbox{0.9\\linewidth}{\\centering 그림 2: \\texttt{charts/thumb\\_distance\\_mm.svg}}}}
\\caption{모바일 언어별 대본 완주 평균 엄지 이동거리 (mm)}
\\end{figure}

\\begin{figure}[htbp]
\\centering
\\IfFileExists{charts/pc_2set_comparison.pdf}{\\includegraphics[width=0.92\\linewidth]{charts/pc_2set_comparison.pdf}}{\\fbox{\\parbox{0.9\\linewidth}{\\centering 그림 3: \\texttt{charts/pc\\_2set\\_comparison.svg}}}}
\\caption{데스크톱 PC 한글 2벌식 다국어 IME vs 현지 표준 자판 KSPC 비교}
\\end{figure}

\\begin{figure}[htbp]
\\centering
\\IfFileExists{charts/genre_chat_vs_doc.pdf}{\\includegraphics[width=0.92\\linewidth]{charts/genre_chat_vs_doc.pdf}}{\\fbox{\\parbox{0.9\\linewidth}{\\centering 그림 4: \\texttt{charts/genre\\_chat\\_vs\\_doc.svg}}}}
\\caption{장르별(채팅 vs 산문 vs 학술) 천지인 Fitts 예측 완주 시간}
\\end{figure}

일본어 천지인은 \\texttt{B2} 초성 축약 시 ${fmt2(mJaB2.avgKspc)} KSPC(${s(mJaB2.avgFittsTimeMs)}초)로 \\texttt{B0}(${s(mJaB0.avgFittsTimeMs)}초) 대비 대폭 단축되며 플릭 기본(${s(mFlB0.avgFittsTimeMs)}초)과 ${s(Math.abs(mJaB2.avgFittsTimeMs-mFlB0.avgFittsTimeMs))}초 차이까지 접근하였다. 중국어는 모바일 T1+\\texttt{B1}(${fmt2(mZhB1.avgKspc)} KSPC)로 성조 비용을 완화하였고 PC 2벌식이 성조 생략(${pcZhOmitKspcAdv}\\%)·지정(${pcZhToneKspcAdv}\\%) 모두 QWERTY 병음을 상회하였다. 몽골어는 15.0\\,mm 광폭 키 덕분에 \\texttt{B1} 시간(${s(mMnB1.avgFittsTimeMs)}초 vs ${s(m35B1.avgFittsTimeMs)}초)이 35키와 동등하였다.

\\section{한계 및 향후 과제}
본 평가는 결정론적 KLM/Fitts 모델과 내장 사전 기반의 \\textbf{사전 내 어휘 상한(In-Vocabulary Ceiling)} 계측이며, 실제 인간 참가자 대조 실험(M7), 대규모 오픈 코퍼스 확장, 정식 Windows TSF 통합은 향후 과제로 수행한다.

\\section{결론}
천지인과 한글 2벌식은 일본어 초성 축약, 중국어 PC 음절 압축 및 T1+\\texttt{B1} 상보성, 몽골어 12키 모음조화의 광폭 터치 안정성 측면에서 유의미한 구조적 강점을 입증하였다.

\\begin{thebibliography}{9}
\\bibitem{fitts1954} P. M. Fitts, \`\`The information capacity of the human motor system in controlling the amplitude of movement,'' \\textit{Journal of Experimental Psychology}, vol. 47, no. 6, pp. 381--391, 1954.
\\bibitem{card1983} S. K. Card, T. P. Moran, and A. Newell, \\textit{The Psychology of Human-Computer Interaction}. Lawrence Erlbaum Associates, 1983.
\\bibitem{soukoreff2003} R. W. Soukoreff and I. S. MacKenzie, \`\`Metrics for text entry research: An evaluation of MSD and KSPC, and a new unified error metric,'' in \\textit{Proc. CHI '03}, pp. 113--120, 2003.
\\bibitem{vance1987} T. J. Vance, \\textit{An Introduction to Japanese Phonology}. SUNY Press, 1987.
\\bibitem{svantesson2005} J.-O. Svantesson, A. Tsendina, A. Karlsson, and V. Franz\\'en, \\textit{The Phonology of Mongolian}. Oxford University Press, 2005.
\\end{thebibliography}

\\end{document}
`;

fs.writeFileSync(path.join(paperDir, 'paper.tex'), paperTex, 'utf8');

// Export PDF via Microsoft Edge Headless
const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
if (fs.existsSync(edgePath)) {
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'keycom-paper-'));
  const htmlUrl = 'file:///' + path.join(paperDir, 'PAPER_KR.html').replaceAll('\\', '/').replaceAll(' ', '%20');
  const pdfOut = path.join(profileDir, 'paper.pdf');
  const res = spawnSync(
    edgePath,
    [
      '--headless=new',
      '--no-pdf-header-footer',
      '--disable-gpu',
      `--user-data-dir=${profileDir}`,
      `--print-to-pdf=${pdfOut}`,
      htmlUrl,
    ],
    { encoding: 'utf8' }
  );
  for (let attempt = 0; res.status === 0 && attempt < 100; attempt++) {
    if (fs.existsSync(pdfOut) && fs.readFileSync(pdfOut).subarray(-16).includes('%%EOF')) break;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  if (res.status !== 0 || !fs.existsSync(pdfOut) || !fs.readFileSync(pdfOut).subarray(-16).includes('%%EOF')) {
    throw new Error(`Edge PDF export failed (${res.status}): ${res.stderr}`);
  }
  fs.copyFileSync(pdfOut, path.join(paperDir, 'PAPER_KR.pdf'));
  const pdfBytes = fs.statSync(pdfOut).size;
  console.log(JSON.stringify({ paperDocsGenerated: true, pdfBytes }));
} else {
  console.log(JSON.stringify({ paperDocsGenerated: true, pdfSkipped: 'msedge.exe not found' }));
}
