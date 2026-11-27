import 'dart:async';
import 'dart:ui' as ui;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'engine/cheonjiin_engine.dart';
import 'i18n.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const KeyComunicaterApp());
}

class KeyComunicaterApp extends StatefulWidget {
  final CheonjiinEngine? initialEngine;
  final AppLang? initialLang;

  const KeyComunicaterApp({
    super.key,
    this.initialEngine,
    this.initialLang,
  });

  @override
  State<KeyComunicaterApp> createState() => _KeyComunicaterAppState();
}

class _KeyComunicaterAppState extends State<KeyComunicaterApp>
    with WidgetsBindingObserver {
  static const _imeChannel = MethodChannel('com.antigravity.keycomunicater/ime');
  final GlobalKey<NavigatorState> _navKey = GlobalKey<NavigatorState>();

  late final CheonjiinEngine _engine;
  Timer? _cycleRefresh;
  late AppLang _lang;
  int _tabIndex = 0;
  int _scriptIdx = 0;

  bool _imeEnabled = false;
  bool _imeSelected = false;

  bool _telemetryOptIn = false;
  bool _telemetryPromptShown = true;
  int _telemetrySentCount = 0;
  int _telemetryPendingCount = 0;
  String _telemetryLastJson = '';
  bool _dialogShowing = false;
  String? _lastRecordedPracticeKey;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _engine = widget.initialEngine ?? CheonjiinEngine();
    _lang = widget.initialLang ??
        detectDeviceLang(ui.PlatformDispatcher.instance.locale);
    if (!_engine.dictsLoaded) {
      _engine.loadFromAssets().then((_) {
        if (mounted) setState(() {});
      }).catchError((_) {});
    }
    _refreshImeStatus();
    _refreshTelemetryStatus();
    _scheduleCycleRefresh();
  }

  void _scheduleCycleRefresh() {
    _cycleRefresh?.cancel();
    final remaining = _engine.mongolianCycleRemaining;
    if (remaining > Duration.zero) {
      // Timer rounds down to milliseconds. Wake after the last eligible tap.
      final delay = Duration(milliseconds: (remaining.inMicroseconds + 999) ~/ 1000);
      _cycleRefresh = Timer(delay, () => setState(() {}));
    }
  }

  @override
  void dispose() {
    _cycleRefresh?.cancel();
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      setState(() {});
      _scheduleCycleRefresh();
      _refreshImeStatus();
      _refreshTelemetryStatus();
    }
  }

  Future<void> _refreshImeStatus() async {
    try {
      final res = await _imeChannel.invokeMapMethod<String, dynamic>('getImeStatus');
      if (!mounted || res == null) return;
      setState(() {
        _imeEnabled = res['enabled'] == true;
        _imeSelected = res['selected'] == true;
      });
    } catch (_) {
      // Ignored in non-Android test harnesses
    }
  }

  Future<void> _openImeSettings() async {
    try {
      await _imeChannel.invokeMethod('openImeSettings');
    } catch (_) {}
  }

  Future<void> _showImePicker() async {
    try {
      await _imeChannel.invokeMethod('showImePicker');
    } catch (_) {}
  }

  Future<void> _openUrl(String url) async {
    try {
      await _imeChannel.invokeMethod('openUrl', {'url': url});
    } catch (_) {}
  }

  void _applyTelemetryMap(Map<String, dynamic> res) {
    _telemetryOptIn = res['optIn'] == true;
    _telemetryPromptShown = res['promptShown'] == true;
    _telemetrySentCount = (res['sentCount'] as num?)?.toInt() ?? 0;
    _telemetryPendingCount = (res['pendingCount'] as num?)?.toInt() ?? 0;
    _telemetryLastJson = (res['lastJson'] as String?) ?? '';
  }

  Future<void> _refreshTelemetryStatus() async {
    try {
      final res = await _imeChannel.invokeMapMethod<String, dynamic>('getTelemetryStatus');
      if (!mounted || res == null) return;
      setState(() => _applyTelemetryMap(res));
      if (!_telemetryPromptShown && !_dialogShowing) {
        WidgetsBinding.instance.addPostFrameCallback((_) => _showConsentDialogIfNeeded());
      }
    } catch (_) {
      // Ignored in non-Android test harnesses
    }
  }

  Future<void> _setTelemetryOptIn(bool enabled) async {
    try {
      final res = await _imeChannel.invokeMapMethod<String, dynamic>(
        'setTelemetryOptIn',
        {'enabled': enabled},
      );
      if (!mounted || res == null) return;
      setState(() => _applyTelemetryMap(res));
    } catch (_) {}
  }

  Future<void> _flushTelemetryNow() async {
    try {
      final res = await _imeChannel.invokeMapMethod<String, dynamic>('flushTelemetryNow');
      if (!mounted || res == null) return;
      setState(() => _applyTelemetryMap(res));
    } catch (_) {}
  }

  void _maybeRecordPracticeMatch() {
    final scripts = PRACTICE_SCRIPTS[_engine.mode] ?? const [];
    final safeIdx = scripts.isEmpty ? 0 : (_scriptIdx % scripts.length);
    final currentScript = scripts.isEmpty ? null : scripts[safeIdx];
    if (currentScript == null || !_engine.matchesCommitted(currentScript.target)) return;
    final sig = '${_engine.mode.name}:$safeIdx:${_engine.keystrokes}:${_engine.committedText.runes.length}';
    if (_lastRecordedPracticeKey == sig) return;
    _lastRecordedPracticeKey = sig;
    if (!_telemetryOptIn) return;
    if (_engine.keystrokes < 2 || _engine.activeDurationMs < 1) return;
    final durationMs = _engine.activeDurationMs;
    _imeChannel.invokeMapMethod<String, dynamic>('recordPracticeSession', {
      'language': _engine.mode.name,
      'scriptId': 'practice_${_engine.mode.name}_$safeIdx',
      'inputMethod': 'cheonjiin',
      'conditionMode': 'basic',
      'keystrokes': _engine.keystrokes,
      'outputChars': currentScript.target.runes.length,
      'activeDurationMs': durationMs,
      'backspaceCount': _engine.backspaceCount,
      'candidateSelectCount': _engine.candidateSelectCount,
      'toneCycleCount': _engine.toneCycleCount,
      'distanceMmTenths': 0,
      'exactMatch': true,
    }).then((res) {
      if (mounted && res != null) {
        setState(() => _applyTelemetryMap(res));
      }
    }).catchError((_) {});
  }

  Future<void> _showConsentDialogIfNeeded() async {
    final ctx = _navKey.currentContext;
    if (!mounted || ctx == null || _telemetryPromptShown || _dialogShowing) return;
    _dialogShowing = true;
    final s = APP_STRINGS[_lang]!;
    final accepted = await showDialog<bool>(
      context: ctx,
      barrierDismissible: false,
      builder: (dCtx) => AlertDialog(
        backgroundColor: const Color(0xFF0F172A),
        title: Text(s.telDialogTitle, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
        content: Text(s.telDialogBody, style: const TextStyle(fontSize: 13, height: 1.45, color: Colors.white70)),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dCtx).pop(false),
            child: Text(s.telDeclineBtn),
          ),
          FilledButton(
            onPressed: () => Navigator.of(dCtx).pop(true),
            child: Text(s.telAcceptBtn),
          ),
        ],
      ),
    );
    _dialogShowing = false;
    if (accepted != null) {
      await _setTelemetryOptIn(accepted);
    }
  }

  void _showJsonPreviewDialog(AppStrings s) {
    final ctx = _navKey.currentContext ?? context;
    final sample = _telemetryLastJson.isNotEmpty
        ? _telemetryLastJson
        : '{\n'
          '  "source": "android_ime_session",\n'
          '  "language": "${_engine.mode.name}",\n'
          '  "scriptId": "free_typing",\n'
          '  "inputMethod": "cheonjiin",\n'
          '  "conditionMode": "free",\n'
          '  "keystrokes": 16,\n'
          '  "outputChars": 5,\n'
          '  "activeDurationMs": 2480,\n'
          '  "backspaceCount": 1,\n'
          '  "candidateSelectCount": 1,\n'
          '  "toneCycleCount": 0,\n'
          '  "distanceMmTenths": 0,\n'
          '  "exactMatch": false,\n'
          '  "appVersion": "android-0.1.3+4"\n'
          '}';
    showDialog<void>(
      context: ctx,
      builder: (dCtx) => AlertDialog(
        backgroundColor: const Color(0xFF0F172A),
        title: Text(s.telPreviewBtn, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(s.telJsonPreviewNote, style: const TextStyle(fontSize: 12, color: Colors.white70)),
              const SizedBox(height: 10),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: const Color(0xFF020617),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: const Color(0xFF334155)),
                ),
                child: SelectableText(
                  sample,
                  style: const TextStyle(fontFamily: 'monospace', fontSize: 11, color: Color(0xFF34D399)),
                ),
              ),
            ],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.of(dCtx).pop(), child: const Text('OK')),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final s = APP_STRINGS[_lang]!;

    return MaterialApp(
      navigatorKey: _navKey,
      debugShowCheckedModeBanner: false,
      title: s.appTitle,
      theme: ThemeData(
        brightness: Brightness.dark,
        scaffoldBackgroundColor: const Color(0xFF020617),
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF10B981),
          brightness: Brightness.dark,
        ),
        useMaterial3: true,
      ),
      home: Scaffold(
        appBar: AppBar(
          backgroundColor: const Color(0xFF0F172A),
          title: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                s.appTitle,
                style: const TextStyle(fontSize: 17, fontWeight: FontWeight.bold),
              ),
              Text(
                s.appSubtitle,
                style: const TextStyle(fontSize: 11, color: Colors.white70),
                overflow: TextOverflow.ellipsis,
              ),
            ],
          ),
          bottom: PreferredSize(
            preferredSize: const Size.fromHeight(44),
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.fromLTRB(12, 0, 12, 8),
              child: Row(
                children: AppLang.values.map((item) {
                  final active = _lang == item;
                  return Padding(
                    padding: const EdgeInsets.only(right: 6),
                    child: ChoiceChip(
                      label: Text(
                        item.nativeLabel,
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: active ? FontWeight.bold : FontWeight.normal,
                        ),
                      ),
                      selected: active,
                      selectedColor: const Color(0xFF059669),
                      backgroundColor: const Color(0xFF1E293B),
                      onSelected: (_) => setState(() => _lang = item),
                    ),
                  );
                }).toList(),
              ),
            ),
          ),
        ),
        body: switch (_tabIndex) {
          0 => _buildLabTab(s),
          1 => _buildImeTab(s),
          2 => _buildBenchmarkTab(s),
          _ => _buildFeedbackTab(s),
        },
        bottomNavigationBar: BottomNavigationBar(
          currentIndex: _tabIndex,
          type: BottomNavigationBarType.fixed,
          backgroundColor: const Color(0xFF0F172A),
          selectedItemColor: const Color(0xFF34D399),
          unselectedItemColor: Colors.white60,
          onTap: (idx) => setState(() => _tabIndex = idx),
          items: [
            BottomNavigationBarItem(icon: const Icon(Icons.keyboard), label: s.navLab),
            BottomNavigationBarItem(icon: const Icon(Icons.settings_input_component), label: s.navIme),
            BottomNavigationBarItem(icon: const Icon(Icons.bar_chart), label: s.navBenchmark),
            BottomNavigationBarItem(icon: const Icon(Icons.forum), label: s.navFeedback),
          ],
        ),
      ),
    );
  }

  Widget _buildLabTab(AppStrings s) {
    final scripts = PRACTICE_SCRIPTS[_engine.mode] ?? const [];
    final safeIdx = scripts.isEmpty ? 0 : (_scriptIdx % scripts.length);
    final currentScript = scripts.isEmpty ? null : scripts[safeIdx];
    final isMatched = currentScript != null && _engine.matchesCommitted(currentScript.target);
    final kspc = _engine.committedKspc?.toStringAsFixed(2) ?? '—';
    final cands = _engine.computeCandidates();

    return Column(
      children: [
        Expanded(
          child: ListView(
            padding: const EdgeInsets.all(12),
            children: [
              Text(
                s.labIntro,
                style: const TextStyle(fontSize: 12, color: Colors.white70),
              ),
              const SizedBox(height: 8),
              // Language Input Mode Switcher
              Row(
                children: InputMode.values.map((m) {
                  final active = _engine.mode == m;
                  final label = switch (m) {
                    InputMode.ja => '日本語 (JA)',
                    InputMode.zh => '中文 (ZH)',
                    InputMode.mn => 'Монгол (MN)',
                    InputMode.ko => '한국어 (KO)',
                  };
                  return Expanded(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 2),
                      child: FilledButton(
                        style: FilledButton.styleFrom(
                          padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 4),
                          backgroundColor: active
                              ? const Color(0xFF059669)
                              : const Color(0xFF1E293B),
                        ),
                        onPressed: () {
                          setState(() {
                            _engine.setMode(m);
                            _scriptIdx = 0;
                          });
                        },
                        child: Text(label, style: const TextStyle(fontSize: 11)),
                      ),
                    ),
                  );
                }).toList(),
              ),
              const SizedBox(height: 8),
              if (currentScript != null)
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: const Color(0xFF0F172A),
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(
                      color: isMatched
                          ? const Color(0xFF10B981)
                          : const Color(0xFF334155),
                    ),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Text(
                            s.practiceLabel,
                            style: const TextStyle(fontSize: 11, color: Colors.white60),
                          ),
                          const Spacer(),
                          Text(
                            '${s.keystrokesLabel}: ${_engine.keystrokes} · ${s.kspcLabel}: $kspc',
                            style: const TextStyle(fontSize: 11, color: Color(0xFF38BDF8)),
                          ),
                        ],
                      ),
                      const SizedBox(height: 4),
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              currentScript.target,
                              style: const TextStyle(
                                fontSize: 17,
                                fontWeight: FontWeight.bold,
                                color: Colors.white,
                              ),
                            ),
                          ),
                          if (isMatched)
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                              decoration: BoxDecoration(
                                color: const Color(0xFF065F46),
                                borderRadius: BorderRadius.circular(20),
                              ),
                              child: Text(
                                s.matchedBadge,
                                style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold),
                              ),
                            ),
                          IconButton(
                            icon: const Icon(Icons.skip_next, size: 18),
                            onPressed: () {
                              setState(() {
                                _scriptIdx = (_scriptIdx + 1) % scripts.length;
                                _engine.reset();
                              });
                            },
                          ),
                        ],
                      ),
                      Text(
                        '${s.tapHint}: ${currentScript.hint}',
                        style: const TextStyle(fontSize: 11, color: Color(0xFFFBBF24)),
                      ),
                    ],
                  ),
                ),
              const SizedBox(height: 8),
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: const Color(0xFF0F172A),
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: const Color(0xFF334155)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            _engine.dictsLoaded ? s.outputLabel : s.dictLoading,
                            style: const TextStyle(fontSize: 11, color: Colors.white60),
                          ),
                        ),
                        TextButton.icon(
                          onPressed: () => setState(() => _engine.reset()),
                          icon: const Icon(Icons.refresh, size: 15),
                          label: Text(s.resetBtn, style: const TextStyle(fontSize: 12)),
                        ),
                      ],
                    ),
                    SelectableText.rich(
                      TextSpan(
                        children: [
                          TextSpan(
                            text: _engine.committedText,
                            style: const TextStyle(fontSize: 22, color: Colors.white),
                          ),
                          TextSpan(
                            text: _engine.mode == InputMode.mn
                                ? _engine.mnPendingVowel
                                : _engine.displayComposing,
                            style: const TextStyle(
                              fontSize: 22,
                              color: Color(0xFF34D399),
                              decoration: TextDecoration.underline,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        // Candidate Bar
        Container(
          height: 44,
          color: const Color(0xFF0F172A),
          padding: const EdgeInsets.symmetric(horizontal: 8),
          child: cands.isEmpty
              ? Center(
                  child: Text(
                    _engine.mode == InputMode.zh && _engine.activeTone > 0
                        ? '${s.tonePrefix}${_engine.activeTone}'
                        : '—',
                    style: const TextStyle(fontSize: 12, color: Colors.white54),
                  ),
                )
              : ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: cands.length,
                  separatorBuilder: (_, _) => const SizedBox(width: 6),
                  itemBuilder: (_, idx) {
                    return ActionChip(
                      backgroundColor: idx == 0
                          ? const Color(0xFF065F46)
                          : const Color(0xFF1E293B),
                      label: Text(
                        cands[idx],
                        style: const TextStyle(fontSize: 15, color: Colors.white),
                      ),
                      onPressed: () {
                        setState(() {
                          _engine.selectCandidate(cands[idx]);
                          _maybeRecordPracticeMatch();
                        });
                      },
                    );
                  },
                ),
        ),
        // 4x4 Cheonjiin Keypad
        _buildKeypad(s),
      ],
    );
  }

  Widget _buildKeypad(AppStrings s) {
    final rows = [
      ['ㅣ', 'ㆍ', 'ㅡ', '⌫'],
      ['ㄱㅋ', 'ㄴㄹ', 'ㄷㅌ', '↵'],
      ['ㅂㅍ', 'ㅅㅎ', 'ㅈㅊ', '.,?!'],
      ['MODE', 'ㅇㅁ', '␣', 'TONE'],
    ];

    return Container(
      color: const Color(0xFF020617),
      padding: const EdgeInsets.fromLTRB(6, 4, 6, 8),
      child: Column(
        children: rows.map((r) {
          return Row(
            children: r.map((k) {
              final label = switch (k) {
                'MODE' => _engine.mode.name.toUpperCase(),
                '␣' => '␣ ${s.nextConfirmBtn}',
                'TONE' => _engine.mode == InputMode.zh
                    ? (_engine.activeTone == 0
                        ? s.toneOffLabel
                        : '${s.tonePrefix}${_engine.activeTone}')
                    : (_engine.mode == InputMode.mn
                        ? (_engine.mnUpperNext ? '⇧ ON' : '⇧ А/а')
                        : s.commitOrHanziBtn),
                _ => k,
              };
              final bg = switch (k) {
                'ㅣ' || 'ㆍ' || 'ㅡ' => const Color(0xFF1E3A8A),
                'TONE' when _engine.mode == InputMode.mn && _engine.mnUpperNext =>
                  const Color(0xFF059669),
                '⌫' || '↵' || 'MODE' || 'TONE' => const Color(0xFF334155),
                _ => const Color(0xFF1E293B),
              };
              return Expanded(
                child: Padding(
                  padding: const EdgeInsets.all(3),
                  child: SizedBox(
                    height: 48,
                    child: ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: bg,
                        foregroundColor: Colors.white,
                        padding: EdgeInsets.zero,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(8),
                        ),
                      ),
                      onLongPress: k == 'TONE' && _engine.mode == InputMode.zh
                          ? () => setState(() => _engine.handleKey('TONE_CLEAR'))
                          : null,
                      onPressed: () {
                        setState(() {
                          if (k == 'MODE') {
                            final vals = InputMode.values;
                            _engine.setMode(vals[(_engine.mode.index + 1) % vals.length]);
                            _scriptIdx = 0;
                          } else {
                            _engine.handleKey(k);
                          }
                          _scheduleCycleRefresh();
                          _maybeRecordPracticeMatch();
                        });
                      },
                      child: Text(
                        label,
                        style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
                      ),
                    ),
                  ),
                ),
              );
            }).toList(),
          );
        }).toList(),
      ),
    );
  }

  Widget _buildImeTab(AppStrings s) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text(
          s.imeTitle,
          style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 8),
        Text(s.imeDesc, style: const TextStyle(color: Colors.white70, height: 1.4)),
        const SizedBox(height: 16),
        Card(
          color: const Color(0xFF0F172A),
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              children: [
                _statusRow(s.imeStatusEnabled, _imeEnabled, s),
                const Divider(height: 18),
                _statusRow(s.imeStatusSelected, _imeSelected, s),
                const SizedBox(height: 10),
                Align(
                  alignment: Alignment.centerRight,
                  child: OutlinedButton.icon(
                    onPressed: _refreshImeStatus,
                    icon: const Icon(Icons.refresh, size: 16),
                    label: Text(s.imeRefreshBtn),
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
        FilledButton.icon(
          onPressed: _openImeSettings,
          icon: const Icon(Icons.settings),
          label: Text(s.imeStep1Btn),
        ),
        const SizedBox(height: 8),
        FilledButton.tonalIcon(
          onPressed: _showImePicker,
          icon: const Icon(Icons.keyboard_alt),
          label: Text(s.imeStep2Btn),
        ),
        const SizedBox(height: 16),
        TextField(
          maxLines: 3,
          decoration: InputDecoration(
            hintText: s.imeTestHint,
            filled: true,
            fillColor: const Color(0xFF0F172A),
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
          ),
        ),
        const SizedBox(height: 16),
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: const Color(0xFF064E3B).withValues(alpha: 0.35),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: const Color(0xFF10B981)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  const Icon(Icons.verified_user, color: Color(0xFF34D399), size: 18),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      s.imePrivacyTitle,
                      style: const TextStyle(fontWeight: FontWeight.bold, color: Color(0xFF34D399)),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 6),
              Text(s.imePrivacyBody, style: const TextStyle(fontSize: 12, height: 1.4)),
            ],
          ),
        ),
        const SizedBox(height: 12),
        Card(
          color: const Color(0xFF0F172A),
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(s.telCardTitle, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                const SizedBox(height: 4),
                SwitchListTile.adaptive(
                  contentPadding: EdgeInsets.zero,
                  title: Text(s.telToggleLabel, style: const TextStyle(fontSize: 13)),
                  subtitle: Text(
                    _telemetryOptIn ? s.telStatusActive : s.telStatusOff,
                    style: TextStyle(
                      fontSize: 11,
                      color: _telemetryOptIn ? const Color(0xFF34D399) : Colors.white54,
                    ),
                  ),
                  value: _telemetryOptIn,
                  activeTrackColor: const Color(0xFF059669),
                  onChanged: (v) => _setTelemetryOptIn(v),
                ),
                Row(
                  children: [
                    Text(
                      '${s.telCountersLabel}: $_telemetrySentCount / $_telemetryPendingCount',
                      style: const TextStyle(fontSize: 12, color: Colors.white70),
                    ),
                    const Spacer(),
                    TextButton(
                      onPressed: () => _showJsonPreviewDialog(s),
                      child: Text(s.telPreviewBtn, style: const TextStyle(fontSize: 12)),
                    ),
                    if (_telemetryOptIn)
                      OutlinedButton(
                        onPressed: _flushTelemetryNow,
                        child: Text(s.telFlushBtn, style: const TextStyle(fontSize: 12)),
                      ),
                  ],
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),
        Card(
          color: const Color(0xFF0F172A),
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  s.imeCheatsheetTitle,
                  style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                ),
                const SizedBox(height: 8),
                Text(
                  s.imeCheatsheetBody,
                  style: const TextStyle(fontSize: 12, color: Colors.white70, height: 1.6),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _statusRow(String label, bool active, AppStrings s) {
    return Row(
      children: [
        Expanded(child: Text(label, style: const TextStyle(fontSize: 13))),
        Chip(
          label: Text(
            active ? s.imeYes : s.imeNo,
            style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold),
          ),
          backgroundColor: active ? const Color(0xFF065F46) : const Color(0xFF334155),
        ),
      ],
    );
  }

  Widget _buildBenchmarkTab(AppStrings s) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text(
          s.benchTitle,
          style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 4),
        Text(s.benchSub, style: const TextStyle(fontSize: 12, color: Color(0xFF34D399))),
        const SizedBox(height: 14),
        ...s.benchCards.map(
          (card) => Card(
            color: const Color(0xFF0F172A),
            margin: const EdgeInsets.only(bottom: 12),
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(card.title, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                  const SizedBox(height: 6),
                  Text(
                    card.stat,
                    style: const TextStyle(
                      color: Color(0xFF38BDF8),
                      fontWeight: FontWeight.w600,
                      fontSize: 13,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(card.body, style: const TextStyle(fontSize: 12, color: Colors.white70, height: 1.5)),
                ],
              ),
            ),
          ),
        ),
        Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: const Color(0xFF78350F).withValues(alpha: 0.25),
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: const Color(0xFFF59E0B).withValues(alpha: 0.5)),
          ),
          child: Text(
            s.benchDisclosure,
            style: const TextStyle(fontSize: 12, color: Color(0xFFFDE68A), height: 1.4),
          ),
        ),
      ],
    );
  }

  Widget _buildFeedbackTab(AppStrings s) {
    final code = _lang.code;
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text(s.fbTitle, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
        const SizedBox(height: 10),
        Text(s.fbDesc, style: const TextStyle(color: Colors.white70, height: 1.5)),
        const SizedBox(height: 18),
        FilledButton.icon(
          onPressed: () => _openUrl('https://antigravity-soft-web.web.app/?lang=$code&target=android-apk#feedback'),
          icon: const Icon(Icons.rate_review),
          label: Text(s.fbBtnOpenBoard),
        ),
        const SizedBox(height: 10),
        OutlinedButton.icon(
          onPressed: () => _openUrl('https://antigravity-soft-web.web.app/?lang=$code'),
          icon: const Icon(Icons.public),
          label: Text(s.fbBtnOpenPortal),
        ),
        const SizedBox(height: 10),
        OutlinedButton.icon(
          onPressed: () => _openUrl('https://antigravity-soft-web.web.app/paper/PAPER_KR.pdf'),
          icon: const Icon(Icons.picture_as_pdf),
          label: Text(s.fbBtnOpenPaper),
        ),
        const SizedBox(height: 14),
        Text(s.fbNativeNote, style: const TextStyle(fontSize: 12, color: Colors.white54)),
      ],
    );
  }
}
