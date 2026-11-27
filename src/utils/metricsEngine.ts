import { TypingMetrics, BenchmarkItem, ComparisonReport, KeystrokeLog, ExperimentDataPoint } from '../types';

export function createInitialMetrics(targetLength: number = 0): TypingMetrics {
  return {
    startTime: null,
    endTime: null,
    elapsedSeconds: 0,
    totalKeystrokes: 0,
    backspaces: 0,
    charCount: 0,
    targetLength,
    accuracy: 100,
    cpm: 0,
    wpm: 0,
    kspc: 0,
    fingerDistanceMm: 0,
    isCompleted: false,
    keystrokeLogs: [],
  };
}

// Levenshtein distance for fuzzy accuracy
export function calculateLevenshtein(a: string, b: string): number {
  const matrix: number[][] = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j] + 1      // deletion
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

export function computeAccuracy(target: string, current: string): number {
  if (!target) return 100;
  if (!current) return 100;

  // Prefix matching ratio and Levenshtein score
  let matchingPrefix = 0;
  const minLen = Math.min(target.length, current.length);
  for (let i = 0; i < minLen; i++) {
    if (target[i] === current[i]) {
      matchingPrefix++;
    } else {
      break;
    }
  }

  // Also check character overlap
  let correctChars = 0;
  for (let i = 0; i < minLen; i++) {
    if (target[i] === current[i]) correctChars++;
  }

  const accuracy = (correctChars / Math.max(current.length, 1)) * 100;
  return Math.max(0, Math.min(100, Math.round(accuracy * 10) / 10));
}

// Calculate thumb travel distance in mm on phone keypad (normalized ~18mm key spacing)
export function calculateKeypadDistance(logs: KeystrokeLog[]): number {
  let totalDistance = 0;
  for (let i = 1; i < logs.length; i++) {
    const p1 = logs[i - 1].coords;
    const p2 = logs[i].coords;
    if (p1 && p2) {
      const dx = p1.x - p2.x;
      const dy = p1.y - p2.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      totalDistance += dist;
    } else {
      // Default avg distance if no coords
      totalDistance += 14;
    }
  }
  return Math.round(totalDistance);
}

export function updateMetricsOnKeystroke(
  prev: TypingMetrics,
  currentText: string,
  targetText: string,
  key: string,
  isBackspace: boolean,
  coords?: { x: number; y: number }
): TypingMetrics {
  const now = Date.now();
  const startTime = prev.startTime || now;
  const elapsedMs = Math.max(100, now - startTime);
  const elapsedSeconds = Math.round((elapsedMs / 1000) * 10) / 10;
  const elapsedMinutes = elapsedMs / 60000;

  const totalKeystrokes = prev.totalKeystrokes + 1;
  const backspaces = prev.backspaces + (isBackspace ? 1 : 0);
  const charCount = currentText.length;

  const cpm = elapsedMinutes > 0 ? Math.round(charCount / elapsedMinutes) : 0;
  const wpm = Math.round(cpm / 5);

  const kspc = charCount > 0 ? Math.round((totalKeystrokes / charCount) * 100) / 100 : totalKeystrokes;
  const accuracy = computeAccuracy(targetText, currentText);

  const newLog: KeystrokeLog = {
    timestamp: now,
    key,
    charProduced: currentText.slice(-1) || '',
    isBackspace,
    coords,
  };

  const logs = [...prev.keystrokeLogs, newLog];
  const fingerDistanceMm = calculateKeypadDistance(logs);

  const isCompleted = targetText.length > 0 && currentText.trim() === targetText.trim();
  const endTime = isCompleted ? (prev.endTime || now) : null;

  return {
    startTime,
    endTime,
    elapsedSeconds,
    totalKeystrokes,
    backspaces,
    charCount,
    targetLength: targetText.length,
    accuracy,
    cpm,
    wpm,
    kspc,
    fingerDistanceMm,
    isCompleted,
    keystrokeLogs: logs,
  };
}

export function generateComparisonReport(
  benchmark: BenchmarkItem,
  cheonjiin: TypingMetrics,
  japanese: TypingMetrics
): ComparisonReport {
  // Speed Winner (CPM)
  const speedWinner =
    cheonjiin.cpm > japanese.cpm + 10
      ? 'cheonjiin'
      : japanese.cpm > cheonjiin.cpm + 10
      ? 'japanese'
      : 'tie';

  // Efficiency Winner (KSPC - Keystrokes Per Character, lower is better!)
  const effWinner =
    cheonjiin.kspc < japanese.kspc - 0.1
      ? 'cheonjiin'
      : japanese.kspc < cheonjiin.kspc - 0.1
      ? 'japanese'
      : 'tie';

  // Accuracy Winner
  const accWinner =
    cheonjiin.accuracy > japanese.accuracy + 2
      ? 'cheonjiin'
      : japanese.accuracy > cheonjiin.accuracy + 2
      ? 'japanese'
      : 'tie';

  // Ergonomics Winner (finger travel distance per produced character, lower is better)
  const cheonjiinErg = cheonjiin.charCount > 0 ? cheonjiin.fingerDistanceMm / cheonjiin.charCount : 0;
  const japaneseErg = japanese.charCount > 0 ? japanese.fingerDistanceMm / japanese.charCount : 0;
  const ergWinner =
    cheonjiinErg < japaneseErg - 1
      ? 'cheonjiin'
      : japaneseErg < cheonjiinErg - 1
      ? 'japanese'
      : 'tie';

  const notes: string[] = [];

  // Insight 1: KSPC Analysis
  notes.push(
    `[입력 효율성 KSPC 분석] 천지인은 1자당 약 ${cheonjiin.kspc.toFixed(2)}타, 일본어 플릭은 1자당 약 ${japanese.kspc.toFixed(2)}타가 소요되었습니다.`
  );

  // Insight 2: Input Mechanism Differences
  if (japanese.kspc < cheonjiin.kspc) {
    notes.push(
      `일본어 12키 플릭 방식은 4방향 제스처로 1회 터치만으로 50음도 모든 글자에 도달하며 한자 묶음 변환을 활용하여 높은 타수 절감 효과를 보였습니다.`
    );
  } else {
    notes.push(
      `천지인 자판은 3개의 천지인 기호(ㅣ, ㆍ, ㅡ)와 7개 자음 버튼의 조합형 오토마타 구조로 직관적인 음절 작성이 가능했습니다.`
    );
  }

  // Insight 3: Finger Travel & Ergonomics
  notes.push(
    `[엄지 피로도 & 이동 거리] 천지인은 총 이동거리 약 ${cheonjiin.fingerDistanceMm}mm, 일본어 플릭은 약 ${japanese.fingerDistanceMm}mm로 측정되었습니다.`
  );

  // Insight 4: Accuracy & Correction Cost
  if (cheonjiin.backspaces > 0 || japanese.backspaces > 0) {
    notes.push(
      `[오타 수정 비용] 천지인 백스페이스 ${cheonjiin.backspaces}회, 일본어 백스페이스 ${japanese.backspaces}회로 모음/탁점 수정 오버헤드가 측정되었습니다.`
    );
  }

  return {
    benchmark,
    cheonjiinMetrics: cheonjiin,
    japaneseMetrics: japanese,
    winner: {
      speed: speedWinner,
      efficiency: effWinner,
      accuracy: accWinner,
      ergonomics: ergWinner,
    },
    analysisNotes: notes,
  };
}

// ================= Academic Paper Data Exporters =================

// Export collected experimental data points to CSV
export function exportToCSV(dataPoints: ExperimentDataPoint[]): string {
  const headers = [
    'Timestamp',
    'Language',
    'Genre',
    'Corpus_Title',
    'Keyboard_Type',
    'Keyboard_Name',
    'Character_Count',
    'Total_Keystrokes',
    'KSPC',
    'Elapsed_Seconds',
    'CPM',
    'WPM',
    'Thumb_Distance_mm',
    'Candidate_Selections',
  ];

  const rows = dataPoints.map((dp) => [
    new Date(dp.timestamp).toISOString(),
    dp.language,
    dp.genre,
    `"${dp.corpusTitle.replace(/"/g, '""')}"`,
    dp.keyboardType,
    `"${dp.keyboardName.replace(/"/g, '""')}"`,
    dp.charCount,
    dp.totalKeystrokes,
    dp.kspc.toFixed(2),
    dp.elapsedSeconds.toFixed(1),
    dp.cpm,
    dp.wpm,
    dp.fingerDistanceMm,
    dp.candidateSelections,
  ]);

  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

// Export comparative results to a publication-ready LaTeX Table
export function exportToLatexTable(dataPoints: ExperimentDataPoint[]): string {
  let latex = `\\begin{table}[htbp]
\\centering
\\caption{Multilingual Mobile Keyboard Efficiency Comparison by Genre}
\\label{tab:keyboard_efficiency_comparison}
\\begin{tabular}{llccccc}
\\hline
\\textbf{Language} & \\textbf{Genre} & \\textbf{Keyboard} & \\textbf{Chars} & \\textbf{Strokes} & \\textbf{KSPC} & \\textbf{Time (s)} \\\\
\\hline
`;

  dataPoints.forEach((dp) => {
    const langStr = dp.language.charAt(0).toUpperCase() + dp.language.slice(1);
    const genreStr = dp.genre.charAt(0).toUpperCase() + dp.genre.slice(1);
    const kbName = dp.keyboardType === 'cheonjiin' ? 'Cheonjiin' : dp.keyboardName;
    latex += `${langStr} & ${genreStr} & ${kbName} & ${dp.charCount} & ${dp.totalKeystrokes} & ${dp.kspc.toFixed(2)} & ${dp.elapsedSeconds.toFixed(1)} \\\\\n`;
  });

  latex += `\\hline
\\end{tabular}
\\end{table}`;

  return latex;
}

