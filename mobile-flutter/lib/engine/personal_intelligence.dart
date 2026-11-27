import 'dart:convert';
import 'dart:math' as math;

class KoShorthandEntry {
  final List<String> polite;
  final List<String> casual;

  const KoShorthandEntry({required this.polite, required this.casual});
}

class _PairStat {
  final int count;
  final int lastUsedMs;
  const _PairStat(this.count, this.lastUsedMs);
}

class _ContextProfile {
  final double casualScore;
  final double politeScore;
  final int lastUsedMs;
  const _ContextProfile(this.casualScore, this.politeScore, this.lastUsedMs);
}

/// 100% on-device personal & couple intelligence + seamless Korean shorthand merger.
class PersonalIntelligenceEngine {
  static const int maxPairs = 500;
  static const int maxApps = 64;
  static const double _halfLifeMs = 30.0 * 24.0 * 60.0 * 60.0 * 1000.0;
  static const int _maxRecentTurns = 3;

  final Map<String, Map<String, KoShorthandEntry>> dictByLang = {};
  final Map<String, _PairStat> _pairs = {};
  final Map<String, _ContextProfile> _contexts = {};
  final Map<String, Map<String, Map<String, List<String>>>> _custom = {};
  final Map<String, List<String>> _recentTurnsByCtx = {};

  void loadDictFromJson(String jsonStr) {
    dictByLang.clear();
    final decoded = jsonDecode(jsonStr) as Map<String, dynamic>;
    for (final lang in const ['ja', 'zh', 'mn']) {
      final rawLang = decoded[lang] as Map<String, dynamic>?;
      if (rawLang == null) continue;
      final langMap = <String, KoShorthandEntry>{};
      rawLang.forEach((ko, val) {
        final m = val as Map<String, dynamic>;
        langMap[ko] = KoShorthandEntry(
          polite: List<String>.from((m['polite'] as List?) ?? const []),
          casual: List<String>.from((m['casual'] as List?) ?? const []),
        );
      });
      dictByLang[lang] = langMap;
    }
  }

  String _normalizeCtx(String? raw) {
    final cleaned = (raw ?? 'default').trim().toLowerCase();
    return cleaned.isEmpty ? 'default' : cleaned;
  }

  double _defaultAppRegisterBias(String ctx) {
    if (RegExp(r'(kakao|line|whatsapp|instagram|telegram|wechat|discord|messenger|chat)')
        .hasMatch(ctx)) {
      return 0.35;
    }
    if (RegExp(r'(mail|gm|outlook|slack|teams|office|docs|work|doc)').hasMatch(ctx)) {
      return -0.35;
    }
    return 0.0;
  }

  String? inferRegisterFromText(String lang, String text) {
    final s = text.trim();
    if (s.isEmpty) return null;
    switch (lang) {
      case 'ja':
        if (RegExp(r'(です|ます|ました|ません|ください|ございます|お願い|申し訳|さん$)')
            .hasMatch(s)) {
          return 'polite';
        }
        if (RegExp(r'(ちゃん$|くん$|マジ|やばい|だよ|だね|かな|よね|笑|ｗ|草|ありがと$|ごめん$)')
            .hasMatch(s)) {
          return 'casual';
        }
        return null;
      case 'zh':
        if (RegExp(r'(您|请|请问|谢谢您|不好意思|非常感谢|抱歉)').hasMatch(s)) {
          return 'polite';
        }
        if (RegExp(r'(呀$|啦$|咯$|嘛$|哟$|呢$|宝贝|亲爱的|死我了|yyds|牛啊)')
            .hasMatch(s)) {
          return 'casual';
        }
        return null;
      case 'mn':
        final low = s.toLowerCase();
        if (RegExp(r'(байна уу|гяр|баярлалаа|уучлаарай|хүсье|танайд)').hasMatch(low)) {
          return 'polite';
        }
        if (RegExp(r'(шүү|даа|ээ$|аа$|минь|юм бэ|чихлээ|хайраа)').hasMatch(low)) {
          return 'casual';
        }
        return null;
      default:
        return null;
    }
  }

  double _decayedCount(_PairStat? stat, int nowMs) {
    if (stat == null) return 0.0;
    final age = math.max(0, nowMs - stat.lastUsedMs).toDouble();
    return stat.count * math.exp(-age / _halfLifeMs);
  }

  double _liveSessionBias(String lang, String ctx) {
    final turns = _recentTurnsByCtx[ctx];
    if (turns == null || turns.isEmpty) return 0.0;
    var bias = 0.0;
    for (var i = 0; i < turns.length; i++) {
      final reg = inferRegisterFromText(lang, turns[i]);
      final w = 0.25 * ((i + 1) / turns.length);
      if (reg == 'casual') {
        bias += w;
      } else if (reg == 'polite') {
        bias -= w;
      }
    }
    return bias;
  }

  Set<String> shorthandCandidateSet({
    required String lang,
    required String hangulKey,
    String contextKey = 'default',
    bool privateMode = false,
  }) {
    final clean = hangulKey.trim();
    if (clean.isEmpty) return const {};
    final out = <String>{};
    final entry = dictByLang[lang]?[clean];
    if (entry != null) {
      out.addAll(entry.polite);
      out.addAll(entry.casual);
    }
    if (!privateMode) {
      final ctx = _normalizeCtx(contextKey);
      final byCtx = _custom[lang]?[clean];
      if (byCtx != null) {
        out.addAll(byCtx[ctx] ?? const []);
        if (ctx != 'default') out.addAll(byCtx['default'] ?? const []);
      }
    }
    return out;
  }

  List<String> mergeCandidates({
    required String lang,
    required String hangulKey,
    required List<String> phoneticCandidates,
    required bool hasExactPhoneticHit,
    String contextKey = 'default',
    bool privateMode = false,
    int maxResults = 8,
  }) {
    final clean = hangulKey.trim();
    final basePhonetic = phoneticCandidates.where((w) => w.isNotEmpty).toList();
    if (clean.isEmpty) return basePhonetic.take(maxResults).toList();

    final nowMs = DateTime.now().millisecondsSinceEpoch;
    final ctx = _normalizeCtx(contextKey);

    final indexedPhonetic = basePhonetic.asMap().entries.map((e) {
      final s = privateMode
          ? 0.0
          : _decayedCount(_pairs['$ctx\u0000$lang\u0000$clean\u0000${e.value}'], nowMs) * 1.5;
      return (word: e.value, idx: e.key, score: s);
    }).toList();
    indexedPhonetic.sort((a, b) {
      final sa = (a.score * 10).floor();
      final sb = (b.score * 10).floor();
      return sa != sb ? sb.compareTo(sa) : a.idx.compareTo(b.idx);
    });
    final rankedPhonetic = indexedPhonetic.map((e) => e.word).toList();

    final entry = dictByLang[lang]?[clean];
    final pool = <String, ({String reg, int baseRank})>{};
    if (entry != null) {
      for (var i = 0; i < entry.polite.length; i++) {
        pool.putIfAbsent(entry.polite[i], () => (reg: 'polite', baseRank: i));
      }
      for (var i = 0; i < entry.casual.length; i++) {
        pool.putIfAbsent(entry.casual[i], () => (reg: 'casual', baseRank: i));
      }
    }
    if (!privateMode) {
      final byCtx = _custom[lang]?[clean];
      final customTargets = <String>{
        ...(byCtx?[ctx] ?? const []),
        ...(ctx == 'default' ? const [] : (byCtx?['default'] ?? const [])),
      }.toList();
      for (var i = 0; i < customTargets.length; i++) {
        pool.putIfAbsent(customTargets[i], () => (reg: 'custom', baseRank: i));
      }
    }

    if (pool.isEmpty) return rankedPhonetic.take(maxResults).toList();

    final prof = privateMode ? null : _contexts[ctx];
    final appLearned = prof != null ? (prof.casualScore - prof.politeScore) * 0.45 : 0.0;
    final liveBias = privateMode ? 0.0 : _liveSessionBias(lang, ctx);
    final registerBias = _defaultAppRegisterBias(ctx) + appLearned + liveBias;

    var topPersonalScore = 0.0;
    final scored = <({String word, double score, int order})>[];
    var orderIdx = 0;
    pool.forEach((word, meta) {
      final pApp = privateMode
          ? 0.0
          : _decayedCount(_pairs['$ctx\u0000$lang\u0000$clean\u0000$word'], nowMs) * 2.0;
      final pGlob = (privateMode || ctx == 'default')
          ? 0.0
          : _decayedCount(_pairs['default\u0000$lang\u0000$clean\u0000$word'], nowMs) * 0.45;
      if (pApp + pGlob > topPersonalScore) topPersonalScore = pApp + pGlob;

      final regScore = switch (meta.reg) {
        'casual' => registerBias > 0 ? registerBias * 1.4 : registerBias * 0.4 - 0.1,
        'polite' => registerBias < 0 ? -registerBias * 1.4 : -registerBias * 0.4 + 0.15,
        _ => 0.6,
      };
      scored.add((
        word: word,
        score: pApp + pGlob + regScore - meta.baseRank * 0.05,
        order: orderIdx++,
      ));
    });

    scored.sort((a, b) {
      final c = b.score.compareTo(a.score);
      return c != 0 ? c : a.order.compareTo(b.order);
    });
    final shorthandCands = scored.map((e) => e.word).toList();

    final out = <String>[];
    void add(String w) {
      if (w.isNotEmpty && !out.contains(w)) out.add(w);
    }

    if (!hasExactPhoneticHit || topPersonalScore >= 3.0) {
      shorthandCands.forEach(add);
      rankedPhonetic.forEach(add);
    } else {
      if (rankedPhonetic.isNotEmpty) add(rankedPhonetic.first);
      shorthandCands.forEach(add);
      for (final p in rankedPhonetic.skip(1)) {
        add(p);
      }
    }
    return out.take(maxResults).toList();
  }

  void recordSelection({
    required String lang,
    required String hangulKey,
    required String selected,
    String contextKey = 'default',
    bool privateMode = false,
  }) {
    final chosen = selected.trim();
    if (chosen.isEmpty || privateMode) return;

    final ctx = _normalizeCtx(contextKey);
    final turns = _recentTurnsByCtx.putIfAbsent(ctx, () => <String>[]);
    turns.add(chosen);
    while (turns.length > _maxRecentTurns) {
      turns.removeAt(0);
    }

    final clean = hangulKey.trim();
    if (clean.isEmpty) return;

    final nowMs = DateTime.now().millisecondsSinceEpoch;
    final pairKey = '$ctx\u0000$lang\u0000$clean\u0000$chosen';
    _pairs[pairKey] = _PairStat((_pairs[pairKey]?.count ?? 0) + 1, nowMs);

    final entry = dictByLang[lang]?[clean];
    String? matchedReg;
    if (entry != null) {
      final isC = entry.casual.contains(chosen);
      final isP = entry.polite.contains(chosen);
      if (isC && !isP) {
        matchedReg = 'casual';
      } else if (isP && !isC) {
        matchedReg = 'polite';
      }
    }
    matchedReg ??= inferRegisterFromText(lang, chosen);

    if (matchedReg != null) {
      final prof = _contexts[ctx] ?? _ContextProfile(0.0, 0.0, nowMs);
      _contexts[ctx] = matchedReg == 'casual'
          ? _ContextProfile(
              math.min(20.0, prof.casualScore * 0.9 + 1.0),
              prof.politeScore * 0.9,
              nowMs,
            )
          : _ContextProfile(
              prof.casualScore * 0.9,
              math.min(20.0, prof.politeScore * 0.9 + 1.0),
              nowMs,
            );
    }
    _prune();
  }

  void recordCustomShorthand({
    required String lang,
    required String hangulKey,
    required String target,
    String contextKey = 'default',
    bool privateMode = false,
  }) {
    final clean = hangulKey.trim();
    final chosen = target.trim();
    if (clean.isEmpty || chosen.isEmpty || privateMode) return;
    final ctx = _normalizeCtx(contextKey);
    final list = _custom
        .putIfAbsent(lang, () => {})
        .putIfAbsent(clean, () => {})
        .putIfAbsent(ctx, () => <String>[]);
    if (!list.contains(chosen)) list.insert(0, chosen);
    final nowMs = DateTime.now().millisecondsSinceEpoch;
    final pairKey = '$ctx\u0000$lang\u0000$clean\u0000$chosen';
    _pairs[pairKey] = _PairStat((_pairs[pairKey]?.count ?? 0) + 1, nowMs);
    _prune();
  }

  void _prune() {
    if (_pairs.length > maxPairs) {
      final entries = _pairs.entries.toList()
        ..sort((a, b) => b.value.lastUsedMs.compareTo(a.value.lastUsedMs));
      _pairs
        ..clear()
        ..addEntries(entries.take(maxPairs));
    }
    if (_contexts.length > maxApps) {
      final entries = _contexts.entries.toList()
        ..sort((a, b) => b.value.lastUsedMs.compareTo(a.value.lastUsedMs));
      _contexts
        ..clear()
        ..addEntries(entries.take(maxApps));
    }
  }

  void resetSessionContext([String? contextKey]) {
    if (contextKey == null) {
      _recentTurnsByCtx.clear();
    } else {
      _recentTurnsByCtx.remove(_normalizeCtx(contextKey));
    }
  }
}
