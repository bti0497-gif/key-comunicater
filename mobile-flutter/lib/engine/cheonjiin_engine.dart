import 'japanese_table.dart';
import 'personal_intelligence.dart';
import 'dart:convert';
import 'dart:math' as math;
import 'package:flutter/services.dart' show rootBundle;

enum InputMode { ja, zh, mn, ko }

class ZhEntry {
  final String hanzi;
  final List<String> syllables;
  final List<int> tones;
  final int freq;

  const ZhEntry({
    required this.hanzi,
    required this.syllables,
    required this.tones,
    required this.freq,
  });
}

class PracticeScript {
  final String target;
  final String hint;

  const PracticeScript(this.target, this.hint);
}

const Map<InputMode, List<PracticeScript>> PRACTICE_SCRIPTS = {
  InputMode.ja: [
    PracticeScript('こんにちは', 'ㅋㆍㅡㄴ + 다음 + ㄴㅣ + ㅊㅣ + ㅇㅗㆍㅣ'),
    PracticeScript('ありがとうございます', 'ㅇㅏ + ㄹㅣ + ㄱㅏ + ㅌㆍㅡ + ㅇㆍㅡ + ㄱㆍㅡ + ㅈㅏ + ㅇㅣ + ㅁㅏ + ㅅㅡ'),
    PracticeScript('今日は天気がいいですね', 'ㅋㅛㆍㅡ + ㅎㅘ + ㅌㅔㄴㅋㅣ + ㄱㅏ + ㅇㅣㅇㅣ + ㄷㅔㅅㅡㄴㅔ'),
  ],
  InputMode.zh: [
    PracticeScript('你好', 'ㄴㅣ + 다음 + ㅎㅏ + ㅇㅗ (니하오)'),
    PracticeScript('谢谢', 'ㅅㅖ + 다음 + ㅅㅖ'),
    PracticeScript('时间', '시(성조없음) + 다음 + 젠 + 성조 1성 → 时间'),
  ],
  InputMode.mn: [
    PracticeScript('Сайн байна уу', 'ㅅ(ㅅㅎ) + ㆍ(а) + 다음 + ㅡㅣ(й) + ㄴ → Сайн'),
    PracticeScript('Баярлалаа', 'ㅂ + ㆍ(а) + 다음 + ㆍㆍ(я) + ㄹ + ㄹ + ㆍ + ㄹ + ㆍㆍ'),
    PracticeScript('Өнөөдөр', 'ㆍㅡㅣ(ө) + н + ㆍㅡㅣ + д + ㆍㅡㅣ + р'),
  ],
  InputMode.ko: [
    PracticeScript('안녕하세요', 'ㅇㅏㄴ + ㄴㅕㅇ + ㅎㅏ + ㅅㅔ + ㅇㅛ'),
    PracticeScript('천지인 자판', 'ㅊㅓㄴ + ㅈㅣ + ㅇㅣㄴ + ␣ + ㅈㅏ + ㅍㅏㄴ'),
  ],
};

class CheonjiinEngine {
  CheonjiinEngine({DateTime Function()? clock}) : _clock = clock ?? DateTime.now;

  final DateTime Function() _clock;
  // A replay advances on timestamped events. Live input uses the running clock.
  DateTime? _replayTime;
  // Existing multi-tap semantics include the entire 800th millisecond.
  static const _mnCycleWindow = Duration(milliseconds: 801);

  static const List<String> _choList = [
    'ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ',
    'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ',
  ];

  static const List<String> _jungList = [
    'ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ',
    'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ',
  ];

  static const List<String> _jongList = [
    '', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ',
    'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ',
    'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ',
  ];

  static const Map<String, List<String>> _consonantGroups = {
    'ㄱㅋ': ['ㄱ', 'ㅋ', 'ㄲ'],
    'ㄴㄹ': ['ㄴ', 'ㄹ'],
    'ㄷㅌ': ['ㄷ', 'ㅌ', 'ㄸ'],
    'ㅂㅍ': ['ㅂ', 'ㅍ', 'ㅃ'],
    'ㅅㅎ': ['ㅅ', 'ㅎ', 'ㅆ'],
    'ㅈㅊ': ['ㅈ', 'ㅊ', 'ㅉ'],
    'ㅇㅁ': ['ㅇ', 'ㅁ'],
  };

  static const Map<String, List<String>> _mnConsonantGroups = {
    'ㄱㅋ': ['г', 'х', 'к'],
    'ㄴㄹ': ['н', 'л', 'р'],
    'ㄷㅌ': ['д', 'т'],
    'ㅂㅍ': ['б', 'в', 'п', 'ф'],
    'ㅅㅎ': ['с', 'ш', 'щ'],
    'ㅈㅊ': ['ж', 'з', 'ц', 'ч'],
    'ㅇㅁ': ['м', 'ь', 'ъ'],
  };

  static const Map<String, String> _compoundJong = {
    'ㄱ|ㅅ': 'ㄳ',
    'ㄴ|ㅈ': 'ㄵ',
    'ㄴ|ㅎ': 'ㄶ',
    'ㄹ|ㄱ': 'ㄺ',
    'ㄹ|ㅁ': 'ㄻ',
    'ㄹ|ㅂ': 'ㄼ',
    'ㄹ|ㅅ': 'ㄽ',
    'ㄹ|ㅌ': 'ㄾ',
    'ㄹ|ㅍ': 'ㄿ',
    'ㄹ|ㅎ': 'ㅀ',
    'ㅂ|ㅅ': 'ㅄ',
  };

  static const Map<String, List<String>> _splitCompoundJong = {
    'ㄳ': ['ㄱ', 'ㅅ'],
    'ㄵ': ['ㄴ', 'ㅈ'],
    'ㄶ': ['ㄴ', 'ㅎ'],
    'ㄺ': ['ㄹ', 'ㄱ'],
    'ㄻ': ['ㄹ', 'ㅁ'],
    'ㄼ': ['ㄹ', 'ㅂ'],
    'ㄽ': ['ㄹ', 'ㅅ'],
    'ㄾ': ['ㄹ', 'ㅌ'],
    'ㄿ': ['ㄹ', 'ㅍ'],
    'ㅀ': ['ㄹ', 'ㅎ'],
    'ㅄ': ['ㅂ', 'ㅅ'],
  };

  static const Set<String> _topicWaSubjects = {
    'わたしわ',
    'ぼくわ',
    'かれわ',
    'かのじょわ',
    'これわ',
    'それわ',
    'あれわ',
    'きょうわ',
    'あしたわ',
    'ここわ',
    'にほんわ',
    'かんこくわ',
    'わがはいわ',
  };

  final Map<String, List<String>> jaDict = {};
  final Map<String, List<String>> zhPinyinMap = {};
  final List<ZhEntry> zhDict = [];
  final List<String> mnWords = [];
  final PersonalIntelligenceEngine personalIntel = PersonalIntelligenceEngine();
  String contextKey = 'default';
  bool dictsLoaded = false;

  InputMode mode = InputMode.ja;
  int activeTone = 0;

  String cho = '';
  String vowelState = '';
  String jong = '';
  String lastKeyGroup = '';
  DateTime? lastTapTime;

  ({String cho, String vowelState, String jong, String group, DateTime tapTime})?
      _mergeablePrevKo;

  String committedText = '';
  String readingBuffer = '';
  final List<({String hangul, int tone})> zhLockedChunks = [];

  String mnPendingVowel = '';
  String mnCycleIdx = '0';
  bool mnUpperNext = false;
  bool _mnPendingUpper = false;
  bool _mnCycleUpper = false;

  // Parallel Hangul shadow buffer for Mongolian seamless Korean shorthand
  String _mnShadowCho = '';
  String _mnShadowVowel = '';
  String _mnShadowJong = '';
  String _mnShadowCommitted = '';
  String _mnShadowLastGroup = '';
  DateTime? _mnShadowLastTapTime;
  int _mnWordCommittedChars = 0;

  int keystrokes = 0;
  int backspaceCount = 0;
  int candidateSelectCount = 0;
  int toneCycleCount = 0;
  int activeDurationMs = 0;
  DateTime? _lastActionAt;

  Future<void> loadFromAssets() async {
    if (dictsLoaded) return;
    final jaRaw = await rootBundle.loadString('assets/data/ja-dict.json');
    final pyRaw = await rootBundle.loadString('assets/data/zh-pinyin.json');
    final zhRaw = await rootBundle.loadString('assets/data/zh-dict.json');
    final mnRaw = await rootBundle.loadString('assets/data/mn-map.json');
    String? koShorthandRaw;
    try {
      koShorthandRaw = await rootBundle.loadString('assets/data/ko-shorthand-dict.json');
    } catch (_) {}
    loadFromJsonStrings(
      jaJson: jaRaw,
      zhPinyinJson: pyRaw,
      zhDictJson: zhRaw,
      mnMapJson: mnRaw,
      koShorthandJson: koShorthandRaw,
    );
  }

  void loadFromJsonStrings({
    required String jaJson,
    required String zhPinyinJson,
    required String zhDictJson,
    required String mnMapJson,
    String? koShorthandJson,
  }) {
    jaDict.clear();
    final jaDecoded = jsonDecode(jaJson) as Map<String, dynamic>;
    jaDecoded.forEach((key, val) {
      jaDict[key] = List<String>.from(val as List);
    });

    zhPinyinMap.clear();
    final pyDecoded = jsonDecode(zhPinyinJson) as Map<String, dynamic>;
    pyDecoded.forEach((key, val) {
      zhPinyinMap[key] = List<String>.from(val as List);
    });

    zhDict.clear();
    final zhDecoded = jsonDecode(zhDictJson) as List<dynamic>;
    for (final raw in zhDecoded) {
      final m = raw as Map<String, dynamic>;
      zhDict.add(
        ZhEntry(
          hanzi: m['hanzi'] as String,
          syllables: List<String>.from(m['syllables'] as List),
          tones: List<int>.from(m['tones'] as List),
          freq: (m['freq'] as num?)?.toInt() ?? 100,
        ),
      );
    }

    mnWords.clear();
    final mnDecoded = jsonDecode(mnMapJson) as Map<String, dynamic>;
    if (mnDecoded['words'] is List) {
      mnWords.addAll(List<String>.from(mnDecoded['words'] as List));
    }
    if (koShorthandJson != null && koShorthandJson.isNotEmpty) {
      personalIntel.loadDictFromJson(koShorthandJson);
    }
    dictsLoaded = true;
  }

  void setMode(InputMode nextMode) {
    commitPending();
    mode = nextMode;
    activeTone = 0;
    mnUpperNext = false;
    _mnPendingUpper = false;
    _mnCycleUpper = false;
    _mergeablePrevKo = null;
    _resetMnShadow();
  }

  void reset({bool keepKeystrokes = false}) {
    cho = '';
    vowelState = '';
    jong = '';
    lastKeyGroup = '';
    lastTapTime = null;
    _mergeablePrevKo = null;
    committedText = '';
    readingBuffer = '';
    zhLockedChunks.clear();
    mnPendingVowel = '';
    mnUpperNext = false;
    _mnPendingUpper = false;
    _mnCycleUpper = false;
    _resetMnShadow();
    activeTone = 0;
    if (!keepKeystrokes) {
      keystrokes = 0;
      backspaceCount = 0;
      candidateSelectCount = 0;
      toneCycleCount = 0;
      activeDurationMs = 0;
      _lastActionAt = null;
    }
  }

  void _recordTiming(DateTime now) {
    final prev = _lastActionAt;
    if (prev != null) {
      final delta = now.difference(prev).inMilliseconds;
      if (delta > 0 && delta <= 5000) {
        activeDurationMs += delta;
      }
    }
    _lastActionAt = now;
  }

  void handleKey(String key, {DateTime? nowOverride}) {
    _replayTime = nowOverride;
    final now = nowOverride ?? _clock();
    keystrokes += 1;
    _recordTiming(now);

    switch (key) {
      case 'TONE_CLEAR':
        if (mode == InputMode.zh) activeTone = 0;
        return;

      case 'TONE':
        _mergeablePrevKo = null;
        if (mode == InputMode.zh) {
          if (currentSyllable().isNotEmpty) {
            activeTone = activeTone % 4 + 1;
            toneCycleCount += 1;
          }
        } else if (mode == InputMode.mn) {
          lastKeyGroup = '';
          mnUpperNext = !mnUpperNext;
        } else {
          final cands = computeCandidates();
          if (cands.isNotEmpty) {
            _commitCandidate(cands.first);
          } else {
            commitPending();
          }
        }
        return;

      case '⌫':
        backspaceCount += 1;
        _mergeablePrevKo = null;
        _handleBackspace();
        if (currentSyllable().isEmpty) activeTone = 0;
        return;

      case '↵':
        _mergeablePrevKo = null;
        final cands = computeCandidates();
        if (mode != InputMode.mn && cands.isNotEmpty && hasActiveBuffer) {
          _commitCandidate(cands.first);
        } else if (hasActiveBuffer) {
          commitPending();
        } else {
          lastKeyGroup = '';
          _resetMnShadow();
          committedText += '\n';
        }
        return;

      case '␣':
        _mergeablePrevKo = null;
        if (mode == InputMode.mn) {
          if (mnPendingVowel.isNotEmpty) {
            committedText += mnPendingVowel;
            mnPendingVowel = '';
            _mnPendingUpper = false;
          } else {
            committedText += ' ';
          }
          _resetMnShadow();
          lastKeyGroup = '';
          return;
        }
        if (currentSyllable().isNotEmpty) {
          _lockCurrentSyllable();
        } else if (hasActiveBuffer) {
          final cands = computeCandidates();
          if (cands.isNotEmpty) {
            _commitCandidate(cands.first);
          } else {
            commitPending();
          }
        } else {
          committedText += ' ';
        }
        lastKeyGroup = '';
        return;

      case '.,?!':
        _mergeablePrevKo = null;
        commitPending();
        _resetMnShadow();
        committedText += (mode == InputMode.ja || mode == InputMode.zh) ? '。' : '.';
        return;

      case 'ㅣ':
      case 'ㆍ':
      case 'ㅡ':
        _mergeablePrevKo = null;
        if (mode == InputMode.mn) {
          _handleMongolianVowel(key);
        } else {
          _handleHangulVowel(key);
        }
        return;

      default:
        if (mode == InputMode.mn) {
          _mergeablePrevKo = null;
          _handleMongolianConsonant(key, now);
        } else {
          _handleHangulConsonant(key, now);
        }
    }
  }

  bool get hasActiveBuffer =>
      readingBuffer.isNotEmpty ||
      currentSyllable().isNotEmpty ||
      zhLockedChunks.isNotEmpty ||
      mnPendingVowel.isNotEmpty;

  String get displayComposing {
    switch (mode) {
      case InputMode.ko:
        return currentSyllable();
      case InputMode.ja:
        return hangulToHiragana(readingBuffer + currentSyllable());
      case InputMode.zh:
        final cands = computeCandidates();
        if (cands.isNotEmpty) return cands.first;
        return buildZhPinyinDisplay();
      case InputMode.mn:
        return mnPendingVowel;
    }
  }

  Duration _mnCycleRemainingAt(DateTime now) {
    final tap = lastTapTime;
    if (mode != InputMode.mn || lastKeyGroup.isEmpty || tap == null) {
      return Duration.zero;
    }
    final elapsed = now.difference(tap);
    return elapsed.isNegative || elapsed >= _mnCycleWindow
        ? Duration.zero
        : _mnCycleWindow - elapsed;
  }

  Duration get mongolianCycleRemaining =>
      _mnCycleRemainingAt(_replayTime ?? _clock());

  bool get _practicePending =>
      hasActiveBuffer || mongolianCycleRemaining > Duration.zero;

  bool matchesCommitted(String target) =>
      !_practicePending && committedText == target;

  double? get committedKspc {
    if (_practicePending || committedText.isEmpty) return null;
    return keystrokes / committedText.runes.length;
  }

  String get fullDisplayText {
    if (mode == InputMode.mn) {
      return committedText + mnPendingVowel;
    }
    return committedText + displayComposing;
  }

  bool _isCompleteHangulSyllable(String s) {
    if (s.runes.length != 1) return false;
    final code = s.runes.first;
    return code >= 0xAC00 && code <= 0xD7A3;
  }

  List<({String hangul, int tone})> _zhQueryChunks() {
    final chunks = List<({String hangul, int tone})>.from(zhLockedChunks);
    final cur = currentSyllable();
    if (cur.isNotEmpty) {
      chunks.add((hangul: cur, tone: activeTone));
    }
    return chunks;
  }

  List<({List<String> syls, List<int> tones})> _parseZhInterpretations(
    List<({String hangul, int tone})> chunks,
  ) {
    if (chunks.isEmpty || chunks.any((c) => !_isCompleteHangulSyllable(c.hangul))) return const [];
    final fullHangul = chunks.map((c) => c.hangul).join();
    final charTones = <int>[];
    for (final c in chunks) {
      for (var i = 0; i < c.hangul.length; i++) {
        charTones.add(c.tone);
      }
    }

    final results = <({List<String> syls, List<int> tones})>[];
    void dfs(int pos, List<String> syls, List<int> tones) {
      if (results.length >= 16) return;
      if (pos == fullHangul.length) {
        results.add((syls: List<String>.from(syls), tones: List<int>.from(tones)));
        return;
      }
      for (final len in const [2, 1]) {
        if (pos + len > fullHangul.length) continue;
        final sub = fullHangul.substring(pos, pos + len);
        final pinyins = zhPinyinMap[sub];
        if (pinyins == null || pinyins.isEmpty) continue;
        var tone = 0;
        for (var i = pos; i < pos + len; i++) {
          if (charTones[i] != 0) {
            tone = charTones[i];
            break;
          }
        }
        for (final py in pinyins) {
          syls.add(py);
          tones.add(tone);
          dfs(pos + len, syls, tones);
          syls.removeLast();
          tones.removeLast();
        }
      }
    }

    dfs(0, <String>[], <int>[]);
    return results;
  }

  String buildZhPinyinDisplay() {
    final chunks = _zhQueryChunks();
    if (chunks.any((c) => !_isCompleteHangulSyllable(c.hangul))) {
      return chunks.map((c) => c.hangul).join();
    }
    final interps = _parseZhInterpretations(chunks);
    final parts = <String>[];
    if (interps.isNotEmpty) {
      final first = interps.first;
      for (var i = 0; i < first.syls.length; i++) {
        final t = first.tones[i];
        parts.add(t > 0 ? '${first.syls[i]}$t' : first.syls[i]);
      }
    } else {
      for (final c in chunks) {
        parts.add(c.tone > 0 ? '${c.hangul}${c.tone}' : c.hangul);
      }
    }
    return parts.join("'");
  }

  void selectCandidate(String candidate) {
    if (!computeCandidates().contains(candidate)) return;
    keystrokes++;
    candidateSelectCount++;
    _recordTiming(_clock());
    _commitCandidate(candidate);
  }

  void _commitCandidate(String candidate) {
    _mergeablePrevKo = null;
    final activeKey = switch (mode) {
      InputMode.ja => readingBuffer + currentSyllable(),
      InputMode.zh =>
        zhLockedChunks.map((c) => c.hangul).join() + currentSyllable(),
      InputMode.mn => _mnShadowFullText(),
      InputMode.ko => '',
    };
    if (activeKey.isNotEmpty && mode != InputMode.ko) {
      personalIntel.recordSelection(
        lang: mode.name,
        hangulKey: activeKey,
        selected: candidate,
        contextKey: contextKey,
      );
    }
    if (mode == InputMode.mn) {
      final buffer = committedText + mnPendingVowel;
      final trail = _trailingMongolianWord();
      final isPrefixMatch = trail.isNotEmpty &&
          candidate.toLowerCase().startsWith(trail.toLowerCase());
      if (isPrefixMatch) {
        committedText = buffer.substring(0, buffer.length - trail.length) + candidate;
      } else {
        final shorthandSet = personalIntel.shorthandCandidateSet(
          lang: 'mn',
          hangulKey: activeKey,
          contextKey: contextKey,
        );
        if (!shorthandSet.contains(candidate)) return;
        final removeCount = math.min(committedText.length, _mnWordCommittedChars);
        committedText =
            committedText.substring(0, committedText.length - removeCount) + candidate;
      }
      mnPendingVowel = '';
      _mnPendingUpper = false;
      _resetMnShadow();
    } else {
      if (mode == InputMode.zh && !computeCandidates().contains(candidate)) return;
      committedText += candidate;
    }
    cho = '';
    vowelState = '';
    jong = '';
    readingBuffer = '';
    zhLockedChunks.clear();
    activeTone = 0;
    lastKeyGroup = '';
  }

  void commitPending() {
    _mergeablePrevKo = null;
    if (mode == InputMode.ja && (readingBuffer.isNotEmpty || currentSyllable().isNotEmpty)) {
      final hira = hangulToHiragana(readingBuffer + currentSyllable());
      committedText += applyTopicParticleOrthography(hira);
    } else if (mode == InputMode.zh && (zhLockedChunks.isNotEmpty || currentSyllable().isNotEmpty)) {
      final cands = computeCandidates();
      committedText += cands.isNotEmpty ? cands.first : buildZhPinyinDisplay();
    } else if (mode == InputMode.mn && mnPendingVowel.isNotEmpty) {
      committedText += mnPendingVowel;
      _mnPendingUpper = false;
    } else if (currentSyllable().isNotEmpty) {
      committedText += currentSyllable();
    }
    cho = '';
    vowelState = '';
    jong = '';
    readingBuffer = '';
    zhLockedChunks.clear();
    mnPendingVowel = '';
    activeTone = 0;
    lastKeyGroup = '';
  }

  String applyTopicParticleOrthography(String reading) {
    for (final subject in japaneseSubjects) {
      final prefix = '$subjectわ';
      if (!reading.startsWith(prefix)) continue;
      final tail = reading.substring(prefix.length);
      if (tail.isEmpty || japanesePredicateTails.contains(tail)) return '$subjectは$tail';
    }
    if (_topicWaSubjects.contains(reading) && reading.endsWith('わ')) {
      return '${reading.substring(0, reading.length - 1)}は';
    }
    return reading;
  }

  List<String> computeCandidates() {
    switch (mode) {
      case InputMode.ja:
        final allHangul = readingBuffer + currentSyllable();
        if (allHangul.isEmpty) return const [];
        final hira = hangulToHiragana(allHangul);
        final normalized = applyTopicParticleOrthography(hira);
        final exactHit = jaDict.containsKey(normalized) || jaDict.containsKey(hira);
        final out = <String>[];
        if (normalized != hira) out.add(normalized);
        if (jaDict.containsKey(normalized)) {
          for (final w in jaDict[normalized]!) {
            if (!out.contains(w)) out.add(w);
          }
        }
        if (normalized != hira && jaDict.containsKey(hira)) {
          for (final w in jaDict[hira]!) {
            if (!out.contains(w)) out.add(w);
          }
        }
        if (!out.contains(normalized)) out.add(normalized);
        if (normalized != hira && !out.contains(hira)) out.add(hira);
        for (final entry in jaDict.entries) {
          if ((entry.key.startsWith(normalized) && entry.key != normalized) ||
              (entry.key.startsWith(hira) && entry.key != hira)) {
            for (final w in entry.value) {
              if (!out.contains(w)) out.add(w);
              if (out.length >= 8) break;
            }
          }
          if (out.length >= 8) break;
        }
        return personalIntel.mergeCandidates(
          lang: 'ja',
          hangulKey: allHangul,
          phoneticCandidates: out,
          hasExactPhoneticHit: exactHit,
          contextKey: contextKey,
          maxResults: 8,
        );

      case InputMode.zh:
        final chunks = _zhQueryChunks();
        final fullZhHangul = chunks.map((c) => c.hangul).join();
        if (fullZhHangul.isEmpty) return const [];
        final interps = _parseZhInterpretations(chunks);
        final exact = <ZhEntry>[];
        final prefix = <ZhEntry>[];
        for (final interp in interps) {
          final hasTone = interp.tones.any((t) => t != 0);
          for (final entry in zhDict) {
            if (entry.syllables.length == interp.syls.length &&
                _syllablesEqual(entry.syllables, interp.syls)) {
              if (!hasTone || _tonesMatch(entry.tones, interp.tones)) {
                exact.add(entry);
              }
            } else if (entry.syllables.length > interp.syls.length &&
                _syllablesPrefix(entry.syllables, interp.syls) &&
                (!hasTone || _tonesMatch(entry.tones, interp.tones))) {
              prefix.add(entry);
            }
          }
        }
        exact.sort((a, b) => b.freq.compareTo(a.freq));
        prefix.sort((a, b) => b.freq.compareTo(a.freq));
        final seen = <String>{};
        final result = <String>[];
        for (final item in [...exact, ...prefix]) {
          if (seen.add(item.hanzi)) {
            result.add(item.hanzi);
            if (result.length >= 8) break;
          }
        }
        return personalIntel.mergeCandidates(
          lang: 'zh',
          hangulKey: fullZhHangul,
          phoneticCandidates: result,
          hasExactPhoneticHit: exact.isNotEmpty,
          contextKey: contextKey,
          maxResults: 8,
        );

      case InputMode.mn:
        final trail = _trailingMongolianWord();
        final lower = trail.toLowerCase();
        final phoneticMn = trail.isEmpty
            ? const <String>[]
            : mnWords
                .where((w) => w.toLowerCase().startsWith(lower))
                .take(8)
                .toList();
        final shadowKey = _mnShadowFullText();
        if (shadowKey.isEmpty) return phoneticMn;
        return personalIntel.mergeCandidates(
          lang: 'mn',
          hangulKey: shadowKey,
          phoneticCandidates: phoneticMn,
          hasExactPhoneticHit: phoneticMn.isNotEmpty,
          contextKey: contextKey,
          maxResults: 8,
        );

      case InputMode.ko:
        return const [];
    }
  }

  String _trailingMongolianWord() {
    final buf = committedText + mnPendingVowel;
    if (buf.isEmpty) return '';
    final match = RegExp(r'[\u0400-\u04FF]+$').firstMatch(buf);
    return match?.group(0) ?? '';
  }

  bool _syllablesEqual(List<String> entrySyls, List<String> querySyls) {
    for (var i = 0; i < querySyls.length; i++) {
      if (entrySyls[i] != querySyls[i]) return false;
    }
    return true;
  }

  bool _syllablesPrefix(List<String> entrySyls, List<String> querySyls) {
    for (var i = 0; i < querySyls.length; i++) {
      if (entrySyls[i] != querySyls[i]) return false;
    }
    return true;
  }

  bool _tonesMatch(List<int> entryTones, List<int> queryTones) {
    for (var i = 0; i < queryTones.length; i++) {
      final t = queryTones[i];
      if (t > 0 && (i >= entryTones.length || entryTones[i] != t)) return false;
    }
    return true;
  }

  void _resetMnShadow() {
    _mnShadowCho = '';
    _mnShadowVowel = '';
    _mnShadowJong = '';
    _mnShadowCommitted = '';
    _mnShadowLastGroup = '';
    _mnShadowLastTapTime = null;
    _mnWordCommittedChars = 0;
  }

  String _mnShadowCurrentSyllable() {
    if (_mnShadowCho.isEmpty && _mnShadowVowel.isEmpty) return '';
    if (_mnShadowCho.isNotEmpty && _isRealVowel(_mnShadowVowel)) {
      final cIdx = _choList.indexOf(_mnShadowCho);
      final vIdx = _jungList.indexOf(_mnShadowVowel);
      final jIdx = _jongList.indexOf(_mnShadowJong);
      if (cIdx >= 0 && vIdx >= 0 && jIdx >= 0) {
        return String.fromCharCode(0xAC00 + (cIdx * 21 + vIdx) * 28 + jIdx);
      }
    }
    return '$_mnShadowCho$_mnShadowVowel$_mnShadowJong';
  }

  String _mnShadowFullText() => _mnShadowCommitted + _mnShadowCurrentSyllable();

  void _lockMnShadowSyllable() {
    final s = _mnShadowCurrentSyllable();
    if (s.isNotEmpty) _mnShadowCommitted += s;
    _mnShadowCho = '';
    _mnShadowVowel = '';
    _mnShadowJong = '';
    _mnShadowLastGroup = '';
  }

  void _mnShadowHandleVowel(String v) {
    _mnShadowLastGroup = '';
    if (_mnShadowJong.isNotEmpty) {
      final spilled = _mnShadowJong;
      _mnShadowJong = '';
      _lockMnShadowSyllable();
      _mnShadowCho = spilled;
    }
    final next = _combineCheonjiinVowel(_mnShadowVowel, v);
    if (next != null) {
      _mnShadowVowel = next;
    } else {
      _lockMnShadowSyllable();
      _mnShadowVowel = v;
    }
  }

  void _mnShadowHandleConsonant(String group, DateTime now) {
    final cycle = _consonantGroups[group];
    if (cycle == null) return;
    final isCycle = _mnShadowLastGroup == group &&
        _mnShadowLastTapTime != null &&
        now.difference(_mnShadowLastTapTime!).inMilliseconds <= 800;

    if (_mnShadowVowel.isEmpty) {
      if (_mnShadowCho.isEmpty) {
        _mnShadowCho = cycle[0];
      } else if (isCycle) {
        final idx = cycle.indexOf(_mnShadowCho);
        _mnShadowCho = idx >= 0 ? cycle[(idx + 1) % cycle.length] : cycle[0];
      } else {
        _lockMnShadowSyllable();
        _mnShadowCho = cycle[0];
      }
    } else if (!_isRealVowel(_mnShadowVowel)) {
      _lockMnShadowSyllable();
      _mnShadowCho = cycle[0];
    } else {
      if (_mnShadowJong.isEmpty) {
        final cand = cycle[0];
        if (_jongList.contains(cand)) {
          _mnShadowJong = cand;
        } else {
          _lockMnShadowSyllable();
          _mnShadowCho = cand;
        }
      } else if (isCycle) {
        final idx = cycle.indexOf(_mnShadowJong);
        final next = idx >= 0 ? cycle[(idx + 1) % cycle.length] : cycle[0];
        if (_jongList.contains(next)) {
          _mnShadowJong = next;
        } else {
          final prevJ = _mnShadowJong;
          _mnShadowJong = '';
          _lockMnShadowSyllable();
          _mnShadowCho = prevJ;
        }
      } else {
        _lockMnShadowSyllable();
        _mnShadowCho = cycle[0];
      }
    }
    _mnShadowLastGroup = group;
    _mnShadowLastTapTime = now;
  }

  void _mnShadowBackspace() {
    _mnShadowLastGroup = '';
    if (_mnShadowJong.isNotEmpty) {
      _mnShadowJong = '';
    } else if (_mnShadowVowel.isNotEmpty) {
      _mnShadowVowel = '';
    } else if (_mnShadowCho.isNotEmpty) {
      _mnShadowCho = '';
    } else if (_mnShadowCommitted.isNotEmpty) {
      _mnShadowCommitted = _mnShadowCommitted.substring(0, _mnShadowCommitted.length - 1);
    }
  }

  void _handleMongolianVowel(String v) {
    lastKeyGroup = '';
    _mnShadowHandleVowel(v);
    final comb = mnPendingVowel.toLowerCase() + v;
    const map = {
      'ㆍ': 'а',
      'аㆍ': 'я',
      'аㅡ': 'о',
      'яㅡ': 'ё',
      'оㅣ': 'ө',
      'ㅡ': 'ы',
      'ыㆍ': 'у',
      'уㆍ': 'ю',
      'уㅣ': 'ү',
      'ыㅣ': 'й',
      'ㅣ': 'и',
      'аㅣ': 'э',
      'яㅣ': 'е',
    };
    final mapped = map[comb];
    if (mapped != null) {
      if (mnPendingVowel.isEmpty) {
        _mnPendingUpper = mnUpperNext;
        mnUpperNext = false;
      }
      mnPendingVowel = _mnPendingUpper ? mapped.toUpperCase() : mapped;
    } else {
      if (mnPendingVowel.isNotEmpty) {
        committedText += mnPendingVowel;
        _mnWordCommittedChars += mnPendingVowel.length;
      }
      _mnPendingUpper = mnUpperNext;
      mnUpperNext = false;
      final base = v == 'ㆍ' ? 'а' : (v == 'ㅡ' ? 'ы' : 'и');
      mnPendingVowel = _mnPendingUpper ? base.toUpperCase() : base;
    }
  }

  void _handleMongolianConsonant(String group, DateTime now) {
    if (mnPendingVowel.isNotEmpty) {
      committedText += mnPendingVowel;
      _mnWordCommittedChars += mnPendingVowel.length;
      mnPendingVowel = '';
      _mnPendingUpper = false;
    }
    _mnShadowHandleConsonant(group, now);
    final cycle = _mnConsonantGroups[group];
    if (cycle == null) return;
    final isCycle = lastKeyGroup == group && _mnCycleRemainingAt(now) > Duration.zero;

    if (isCycle && committedText.isNotEmpty) {
      final nextIdx = ((int.tryParse(mnCycleIdx) ?? 0) + 1) % cycle.length;
      mnCycleIdx = nextIdx.toString();
      final ch = _mnCycleUpper ? cycle[nextIdx].toUpperCase() : cycle[nextIdx];
      committedText = committedText.substring(0, committedText.length - 1) + ch;
    } else {
      _mnCycleUpper = mnUpperNext;
      mnUpperNext = false;
      mnCycleIdx = '0';
      final ch = _mnCycleUpper ? cycle[0].toUpperCase() : cycle[0];
      committedText += ch;
      _mnWordCommittedChars += 1;
    }
    lastKeyGroup = group;
    lastTapTime = now;
  }

  void _handleHangulConsonant(String group, DateTime now) {
    final cycle = _consonantGroups[group];
    if (cycle == null) return;
    final isCycle = lastKeyGroup == group &&
        lastTapTime != null &&
        now.difference(lastTapTime!).inMilliseconds <= 800;

    if (mode == InputMode.ko &&
        isCycle &&
        vowelState.isEmpty &&
        jong.isEmpty &&
        _mergeablePrevKo != null &&
        _mergeablePrevKo!.group == group &&
        now.difference(_mergeablePrevKo!.tapTime).inMilliseconds <= 800 &&
        committedText.isNotEmpty) {
      final idx = cycle.indexOf(cho);
      final nextCho = idx >= 0 ? cycle[(idx + 1) % cycle.length] : cycle[0];
      final combined = _compoundJong['${_mergeablePrevKo!.jong}|$nextCho'];
      if (combined != null) {
        final prev = _mergeablePrevKo!;
        _mergeablePrevKo = null;
        committedText = committedText.substring(0, committedText.length - 1);
        cho = prev.cho;
        vowelState = prev.vowelState;
        jong = combined;
        lastKeyGroup = group;
        lastTapTime = now;
        return;
      }
    }
    _mergeablePrevKo = null;

    if (vowelState.isEmpty) {
      if (cho.isEmpty) {
        cho = cycle[0];
      } else if (isCycle) {
        final idx = cycle.indexOf(cho);
        cho = idx >= 0 ? cycle[(idx + 1) % cycle.length] : cycle[0];
      } else {
        _lockCurrentSyllable();
        cho = cycle[0];
      }
    } else if (!_isRealVowel(vowelState)) {
      _lockCurrentSyllable();
      cho = cycle[0];
    } else {
      if (jong.isEmpty) {
        final cand = cycle[0];
        if (_jongList.contains(cand)) {
          jong = cand;
        } else {
          _lockCurrentSyllable();
          cho = cand;
        }
      } else if (isCycle) {
        if (mode == InputMode.ko && _splitCompoundJong.containsKey(jong)) {
          final split = _splitCompoundJong[jong]!;
          final j1 = split[0];
          final j2 = split[1];
          final idx = cycle.indexOf(j2);
          final next = idx >= 0 ? cycle[(idx + 1) % cycle.length] : cycle[0];
          final nextCompound = _compoundJong['$j1|$next'];
          if (nextCompound != null) {
            jong = nextCompound;
          } else {
            jong = j1;
            _lockCurrentSyllable();
            cho = next;
          }
        } else {
          final idx = cycle.indexOf(jong);
          final next = idx >= 0 ? cycle[(idx + 1) % cycle.length] : cycle[0];
          if (_jongList.contains(next)) {
            jong = next;
          } else {
            final prevJong = jong;
            jong = '';
            _lockCurrentSyllable();
            cho = prevJong;
          }
        }
      } else {
        if (mode == InputMode.ko && _compoundJong.containsKey('$jong|${cycle[0]}')) {
          jong = _compoundJong['$jong|${cycle[0]}']!;
        } else {
          final mergeableLater = mode == InputMode.ko &&
              cycle.skip(1).any((c) => _compoundJong.containsKey('$jong|$c'));
          final prevSnap = mergeableLater
              ? (cho: cho, vowelState: vowelState, jong: jong, group: group, tapTime: now)
              : null;
          _lockCurrentSyllable();
          cho = cycle[0];
          _mergeablePrevKo = prevSnap;
        }
      }
    }

    lastKeyGroup = group;
    lastTapTime = now;
  }

  void _handleHangulVowel(String v) {
    lastKeyGroup = '';
    if (jong.isNotEmpty) {
      String spilled;
      if (mode == InputMode.ko && _splitCompoundJong.containsKey(jong)) {
        final split = _splitCompoundJong[jong]!;
        jong = split[0];
        spilled = split[1];
      } else {
        spilled = jong;
        jong = '';
      }
      _lockCurrentSyllable();
      cho = spilled;
    }
    final next = _combineCheonjiinVowel(vowelState, v);
    if (next != null) {
      vowelState = next;
    } else {
      _lockCurrentSyllable();
      vowelState = v;
    }
  }

  String? _combineCheonjiinVowel(String cur, String key) {
    const map = {
      '|ㅣ': 'ㅣ',
      '|ㆍ': 'ㆍ',
      '|ㅡ': 'ㅡ',
      'ㅣ|ㆍ': 'ㅏ',
      'ㅏ|ㆍ': 'ㅑ',
      'ㅏ|ㅣ': 'ㅐ',
      'ㅑ|ㅣ': 'ㅒ',
      'ㆍ|ㆍ': 'ᆢ',
      'ㆍ|ㅣ': 'ㅓ',
      'ᆢ|ㅣ': 'ㅕ',
      'ㅓ|ㅣ': 'ㅔ',
      'ㅕ|ㅣ': 'ㅖ',
      'ㆍ|ㅡ': 'ㅗ',
      'ᆢ|ㅡ': 'ㅛ',
      'ㅗ|ㅣ': 'ㅚ',
      'ㅚ|ㆍ': 'ㅘ',
      'ㅗ|ㆍ': 'ㅗㆍ',
      'ㅗㆍ|ㅣ': 'ㅘ',
      'ㅘ|ㅣ': 'ㅙ',
      'ㅡ|ㆍ': 'ㅜ',
      'ㅜ|ㆍ': 'ㅠ',
      'ㅠ|ㅣ': 'ㅝ',
      'ㅝ|ㅣ': 'ㅞ',
      'ㅜ|ㅣ': 'ㅟ',
      'ㅡ|ㅣ': 'ㅢ',
    };
    return map['$cur|$key'];
  }

  bool _isRealVowel(String v) => _jungList.contains(v);

  String currentSyllable() {
    if (cho.isEmpty && vowelState.isEmpty) return '';
    if (cho.isNotEmpty && _isRealVowel(vowelState)) {
      final cIdx = _choList.indexOf(cho);
      final vIdx = _jungList.indexOf(vowelState);
      final jIdx = _jongList.indexOf(jong);
      if (cIdx >= 0 && vIdx >= 0 && jIdx >= 0) {
        return String.fromCharCode(0xAC00 + (cIdx * 21 + vIdx) * 28 + jIdx);
      }
    }
    return '$cho$vowelState$jong';
  }

  void _lockCurrentSyllable() {
    final syl = currentSyllable();
    if (syl.isEmpty) return;
    if (mode == InputMode.ko) {
      committedText += syl;
    } else if (mode == InputMode.zh) {
      // Unconditional untoned syllable isolation: capture tone snapshot & reset activeTone
      zhLockedChunks.add((hangul: syl, tone: activeTone));
      activeTone = 0;
    } else {
      readingBuffer += syl;
    }
    cho = '';
    vowelState = '';
    jong = '';
    lastKeyGroup = '';
  }

  void _handleBackspace() {
    lastKeyGroup = '';
    if (mode == InputMode.mn) {
      _mnShadowBackspace();
      if (mnPendingVowel.isNotEmpty) {
        mnPendingVowel = '';
        _mnPendingUpper = false;
      } else if (committedText.isNotEmpty) {
        committedText = committedText.substring(0, committedText.length - 1);
        if (_mnWordCommittedChars > 0) _mnWordCommittedChars -= 1;
      }
      return;
    }
    if (jong.isNotEmpty) {
      if (mode == InputMode.ko && _splitCompoundJong.containsKey(jong)) {
        jong = _splitCompoundJong[jong]![0];
      } else {
        jong = '';
      }
    } else if (vowelState.isNotEmpty) {
      vowelState = '';
    } else if (cho.isNotEmpty) {
      cho = '';
    } else if (mode == InputMode.zh && zhLockedChunks.isNotEmpty) {
      zhLockedChunks.removeLast();
    } else if (readingBuffer.isNotEmpty) {
      readingBuffer = readingBuffer.substring(0, readingBuffer.length - 1);
    } else if (committedText.isNotEmpty) {
      committedText = committedText.substring(0, committedText.length - 1);
    }
  }

  String hangulToHiragana(String input) {
    const endings = {0: '', 1: 'っ', 4: 'ん', 7: 'っ', 8: 'る', 16: 'ん', 17: 'っ', 19: 'っ', 21: 'ん'};
    final result = StringBuffer();
    for (final rune in input.runes) {
      final index = rune - 0xac00;
      final coda = index % 28;
      final base = index >= 0 && index < 11172
          ? japaneseBase[String.fromCharCode(rune - coda)] : null;
      final ending = endings[coda];
      if (base == null || ending == null) {
        result.writeCharCode(rune);
      } else {
        result.write(base + ending);
      }
    }
    return result.toString();
  }
}
