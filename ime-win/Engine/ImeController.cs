using System.Text;

namespace Hangeul2SetIME.Engine;

public enum TargetLanguage
{
    Japanese = 1,
    Chinese = 2,
    Mongolian = 3,
}

public sealed record ImeSnapshot(
    bool Enabled,
    TargetLanguage Language,
    string RawHangul,
    string LivePreview,
    int ActiveTone,
    bool UpperNext,
    IReadOnlyList<string> Candidates
);

public sealed class ImeController
{
    public Hangul2SetAutomata Automata { get; } = new();
    public JapaneseConverter Japanese { get; } = new();
    public ChineseConverter Chinese { get; } = new();
    public MongolianConverter Mongolian { get; } = new();
    public PersonalIntelligenceStore PersonalIntel { get; }

    public ImeController() : this(enableIntelDiskPersistence: true) { }

    public ImeController(bool enableIntelDiskPersistence)
    {
        PersonalIntel = new PersonalIntelligenceStore(enableIntelDiskPersistence);
    }

    public string ContextKey { get; set; } = "default";

    public bool Enabled { get; set; } = true;
    public TargetLanguage Language { get; private set; } = TargetLanguage.Japanese;
    public bool ToneKeyEnabled { get; set; } = true;

    private readonly List<(string Hangul, int Tone)> _zhLockedChunks = [];
    private int _activeTone; // 0=unspecified, 1..4=tones, 5=neutral
    private bool _mnUpperNext;
    private char? _mnPendingVowel; // Only 'ㅗ'/'ㅜ' need 1-key lookahead for hl->ө, nl->ү

    internal string RecoverableInput => Language == TargetLanguage.Mongolian
        ? _mnPendingVowel?.ToString() ?? ""
        : string.Concat(_zhLockedChunks.Select(chunk => chunk.Hangul)) + Automata.GetFullText();

    public event Action<string>? OnCommitText;
    public event Action? OnStateChanged;

    public void SetLanguage(TargetLanguage lang)
    {
        if (Language != lang)
        {
            FlushCurrent();
            Language = lang;
            OnStateChanged?.Invoke();
        }
    }

    public void ToggleEnabled()
    {
        if (Enabled) FlushCurrent();
        Enabled = !Enabled;
        OnStateChanged?.Invoke();
    }

    public void Clear()
    {
        Automata.Clear();
        _zhLockedChunks.Clear();
        _activeTone = 0;
        _mnUpperNext = false;
        _mnPendingVowel = null;
        OnStateChanged?.Invoke();
    }

    public ImeSnapshot Snapshot()
    {
        if (Language == TargetLanguage.Mongolian)
        {
            var mnRaw = _mnPendingVowel?.ToString() ?? "";
            var mnPreview = string.IsNullOrEmpty(mnRaw)
                ? (_mnUpperNext ? "[대문자 대기]" : "")
                : Mongolian.ConvertHangul(mnRaw, _mnUpperNext);
            return new ImeSnapshot(Enabled, Language, mnRaw, mnPreview, 0, _mnUpperNext, []);
        }
        var raw = Automata.GetFullText();
        var cands = GetCandidates(raw);
        var preview = Language switch
        {
            TargetLanguage.Japanese => Japanese.ToHiraganaReading(raw),
            TargetLanguage.Chinese => string.Concat(_zhLockedChunks.Select(x => x.Tone > 0 ? $"{x.Hangul}{x.Tone}" : x.Hangul))
                                      + raw + (_activeTone > 0 ? (_activeTone == 5 ? "·" : _activeTone.ToString()) : ""),
            _ => raw
        };
        return new ImeSnapshot(Enabled, Language, raw, preview, _activeTone, _mnUpperNext, cands);
    }

    public List<string> GetCandidates(string? rawOverride = null)
    {
        var raw = rawOverride ?? Automata.GetFullText();
        if (Language == TargetLanguage.Japanese)
        {
            if (string.IsNullOrEmpty(raw)) return [];
            var phonetic = Japanese.GetCandidates(raw);
            var reading = Japanese.ToHiraganaReading(raw);
            var normalized = Japanese.ApplyTopicParticleOrthography(reading);
            var exactHit = phonetic.Count > 2 ||
                (phonetic.Count == 1 && phonetic[0] != reading) ||
                (!string.Equals(normalized, reading, StringComparison.Ordinal));
            return PersonalIntel.MergeCandidates("ja", raw, phonetic, exactHit, ContextKey, 12);
        }
        if (Language == TargetLanguage.Chinese)
        {
            var chunks = new List<(string, int)>(_zhLockedChunks);
            if (!string.IsNullOrEmpty(raw)) chunks.Add((raw, _activeTone));
            var fullZh = string.Concat(chunks.Select(c => c.Item1));
            if (string.IsNullOrEmpty(fullZh)) return [];
            var phonetic = Chinese.GetCandidates(chunks);
            var exactHit = phonetic.Any(h => h.Length == fullZh.Length);
            return PersonalIntel.MergeCandidates("zh", fullZh, phonetic, exactHit, ContextKey, 12);
        }
        return [];
    }

    public bool HandleKey(string keyToken, bool shift, out string? immediateEmit)
    {
        immediateEmit = null;
        if (!Enabled) return false;

        if (keyToken == "Escape")
        {
            if (!Automata.IsEmpty || _zhLockedChunks.Count > 0 || _mnPendingVowel is not null || _mnUpperNext)
            {
                Clear();
                return true;
            }
            return false;
        }

        if (keyToken == "Back")
        {
            if (Language == TargetLanguage.Mongolian)
            {
                if (_mnPendingVowel is not null)
                {
                    _mnPendingVowel = null;
                    OnStateChanged?.Invoke();
                    return true;
                }
                return false;
            }
            if (Automata.Backspace())
            {
                if (Automata.IsEmpty) _activeTone = 0;
                OnStateChanged?.Invoke();
                return true;
            }
            if (_zhLockedChunks.Count > 0)
            {
                _zhLockedChunks.RemoveAt(_zhLockedChunks.Count - 1);
                OnStateChanged?.Invoke();
                return true;
            }
            return false;
        }

        if (keyToken == "Space" || keyToken == "Return")
        {
            if (Language == TargetLanguage.Mongolian)
            {
                if (_mnPendingVowel is not null)
                {
                    var pending = Mongolian.ConvertHangul(_mnPendingVowel.Value.ToString(), _mnUpperNext);
                    var mnSuffix = keyToken == "Return" ? "\n" : " ";
                    _mnPendingVowel = null;
                    _mnUpperNext = false;
                    immediateEmit = pending + mnSuffix;
                    OnCommitText?.Invoke(immediateEmit);
                    OnStateChanged?.Invoke();
                    return true;
                }
                return false; // Let Space / Enter pass directly to external app
            }

            var hasBuffer = !Automata.IsEmpty || _zhLockedChunks.Count > 0;
            if (!hasBuffer) return false; // let Space / Enter pass directly to app!
            var suffix = keyToken == "Return" ? "\n" : "";
            var text = CurrentCommitText(Automata.GetFullText());
            Clear();
            immediateEmit = text + suffix;
            OnCommitText?.Invoke(immediateEmit);
            return true;
        }

        if (keyToken == "`" && Language == TargetLanguage.Mongolian)
        {
            _mnUpperNext = !_mnUpperNext;
            OnStateChanged?.Invoke();
            return true;
        }

        // Digits 1..9 -> Candidate pick OR Chinese tone assignment (Shift+1..5 or when candidate missing)
        if (keyToken.Length == 1 && keyToken[0] is >= '1' and <= '9')
        {
            if (Language == TargetLanguage.Mongolian) return false;
            var n = keyToken[0] - '0';
            var hasBuffer = !Automata.IsEmpty || _zhLockedChunks.Count > 0;
            if (!hasBuffer) return false;

            if (Language == TargetLanguage.Chinese && ToneKeyEnabled && shift && n <= 5)
            {
                SetChineseTone(n);
                return true;
            }

            var cands = GetCandidates();
            if (n - 1 < cands.Count)
            {
                var chosen = cands[n - 1];
                var activeKey = Language == TargetLanguage.Japanese
                    ? Automata.GetFullText()
                    : string.Concat(_zhLockedChunks.Select(c => c.Hangul)) + Automata.GetFullText();
                if (!string.IsNullOrEmpty(activeKey))
                {
                    var langCode = Language == TargetLanguage.Japanese ? "ja" : "zh";
                    PersonalIntel.RecordSelection(langCode, activeKey, chosen, ContextKey);
                }
                Clear();
                immediateEmit = chosen;
                OnCommitText?.Invoke(chosen);
                return true;
            }

            if (Language == TargetLanguage.Chinese && ToneKeyEnabled && n <= 5 && !Automata.IsEmpty)
            {
                SetChineseTone(n);
                return true;
            }
            return false;
        }

        var mappedKey = shift ? keyToken.ToUpperInvariant() : keyToken.ToLowerInvariant();
        if (Hangul2SetAutomata.KeyMap.TryGetValue(mappedKey, out var jamo))
        {
            if (Language == TargetLanguage.Mongolian)
            {
                var emitSb = new StringBuilder();
                if (_mnPendingVowel == 'ㅗ' && jamo == 'ㅣ')
                {
                    emitSb.Append(Mongolian.ConvertHangul("ㅚ", _mnUpperNext));
                    _mnPendingVowel = null;
                    _mnUpperNext = false;
                }
                else if (_mnPendingVowel == 'ㅜ' && jamo == 'ㅣ')
                {
                    emitSb.Append(Mongolian.ConvertHangul("ㅟ", _mnUpperNext));
                    _mnPendingVowel = null;
                    _mnUpperNext = false;
                }
                else
                {
                    if (_mnPendingVowel is not null)
                    {
                        emitSb.Append(Mongolian.ConvertHangul(_mnPendingVowel.Value.ToString(), _mnUpperNext));
                        _mnPendingVowel = null;
                        _mnUpperNext = false;
                    }
                    if (jamo is 'ㅗ' or 'ㅜ')
                    {
                        _mnPendingVowel = jamo;
                    }
                    else
                    {
                        emitSb.Append(Mongolian.ConvertHangul(jamo.ToString(), _mnUpperNext));
                        _mnUpperNext = false;
                    }
                }
                if (emitSb.Length > 0)
                {
                    immediateEmit = emitSb.ToString();
                    OnCommitText?.Invoke(immediateEmit);
                }
                OnStateChanged?.Invoke();
                return true;
            }

            if (Language == TargetLanguage.Chinese)
            {
                var prevLen = Automata.GetFullText().Length;
                Automata.InputJamo(jamo);
                var now = Automata.GetFullText();
                if (now.Length > prevLen && Automata.Committed.Length > 0)
                {
                    _zhLockedChunks.Add((Automata.Committed, _activeTone));
                    Automata.ResetCommittedOnly();
                    _activeTone = 0;
                }
                OnStateChanged?.Invoke();
                return true;
            }

            Automata.InputJamo(jamo);
            OnStateChanged?.Invoke();
            return true;
        }

        return false;
    }

    public bool SelectCandidate(int zeroBasedIndex, out string? committed)
    {
        committed = null;
        var cands = GetCandidates();
        if (zeroBasedIndex < 0 || zeroBasedIndex >= cands.Count) return false;
        committed = cands[zeroBasedIndex];
        var activeKey = Language switch
        {
            TargetLanguage.Japanese => Automata.GetFullText(),
            TargetLanguage.Chinese => string.Concat(_zhLockedChunks.Select(c => c.Hangul)) + Automata.GetFullText(),
            _ => "",
        };
        if (!string.IsNullOrEmpty(activeKey))
        {
            var langCode = Language == TargetLanguage.Japanese ? "ja" : "zh";
            PersonalIntel.RecordSelection(langCode, activeKey, committed, ContextKey);
        }
        Clear();
        OnCommitText?.Invoke(committed);
        return true;
    }

    public void SetChineseTone(int tone)
    {
        if (Automata.IsEmpty) return;
        _activeTone = tone is >= 1 and <= 5 ? tone : 0;
        OnStateChanged?.Invoke();
    }

    private string CurrentCommitText(string raw)
    {
        var candidates = GetCandidates(raw);
        if (candidates.Count > 0) return candidates[0];
        if (Language == TargetLanguage.Japanese)
            return Japanese.ApplyTopicParticleOrthography(Japanese.ToHiraganaReading(raw));
        return string.Concat(_zhLockedChunks.Select(chunk => chunk.Hangul)) + raw;
    }

    public void FlushCurrent()
    {
        if (Language == TargetLanguage.Mongolian)
        {
            var pending = _mnPendingVowel is not null
                ? Mongolian.ConvertHangul(_mnPendingVowel.Value.ToString(), _mnUpperNext)
                : "";
            Clear();
            if (!string.IsNullOrEmpty(pending)) OnCommitText?.Invoke(pending);
            return;
        }
        var raw = Automata.GetFullText();
        if (string.IsNullOrEmpty(raw) && _zhLockedChunks.Count == 0) return;
        var text = CurrentCommitText(raw);
        Clear();
        if (!string.IsNullOrEmpty(text)) OnCommitText?.Invoke(text);
    }

    public static object RunSelfTest()
    {
        var ctrl = new ImeController();

        // 1. Japanese: こんにちは, わたしは (topic wa->は), かんさい (coda ㅇ->ん), きって (coda ㅅ->っ)
        ctrl.SetLanguage(TargetLanguage.Japanese);
        void TypeKeys(string keys)
        {
            foreach (var ch in keys)
            {
                var isShift = char.IsUpper(ch);
                ctrl.HandleKey(ch.ToString(), isShift, out _);
            }
        }

        TypeKeys("zhsSlcldhk"); // 콘니치와 -> こんにちは
        var jaHello = ctrl.GetCandidates();
        if (!jaHello.Contains("こんにちは")) throw new Exception("Japanese こんにちは candidate missing: " + string.Join(",", jaHello));
        ctrl.Clear();

        TypeKeys("dhkxktldhk"); // 와타시와 -> わたしは
        var jaWa = ctrl.GetCandidates();
        if (!jaWa.Contains("わたしは")) throw new Exception("Japanese わたしは orthography missing: " + string.Join(",", jaWa));
        ctrl.Clear();

        var kanaTest1 = ctrl.Japanese.ToHiraganaReading("칸사이");
        if (kanaTest1 != "かんさい") throw new Exception($"Expected かんさい got {kanaTest1}");
        var kanaTest2 = ctrl.Japanese.ToHiraganaReading("킷테");
        if (kanaTest2 != "きって") throw new Exception($"Expected きって got {kanaTest2}");

        // 2. Chinese: 你好, Tone 3 filtering for 使 (shi3), and untoned 시 + toned 젠 isolation
        ctrl.SetLanguage(TargetLanguage.Chinese);
        TypeKeys("slgkdh"); // 니하오
        var zhHello = ctrl.GetCandidates();
        if (!zhHello.Contains("你好")) throw new Exception("Chinese 你好 candidate missing");
        ctrl.Clear();

        TypeKeys("tl"); // 시 (shi)
        var untoned = ctrl.GetCandidates();
        ctrl.SetChineseTone(3);
        var toned3 = ctrl.GetCandidates();
        if (!untoned.Contains("是") || toned3.Contains("是")) throw new Exception("Tone 3 leaked shi4 or untoned query lost shi4");
        if (toned3.Count == 0 || toned3[0] != "使") throw new Exception($"Expected 使 at rank 0 with tone 3, got {string.Join(",", toned3)}");
        ctrl.Clear();

        TypeKeys("tlwps"); // untoned "시" + "젠"
        ctrl.SetChineseTone(1);
        var shijianSnap = ctrl.Snapshot();
        var shijianCands = shijianSnap.Candidates;
        if (shijianSnap.RawHangul != "젠" || shijianSnap.LivePreview != "시젠1" || shijianCands.Count == 0 || shijianCands[0] != "时间")
            throw new Exception($"Chinese untoned auto-commit tone isolation failed: raw={shijianSnap.RawHangul}, preview={shijianSnap.LivePreview}, top={shijianCands.FirstOrDefault()}");
        ctrl.Clear();

        foreach (var (keys, expected) in new[] { ("rksk", "가나"), ("slslsl", "니니니") })
        {
            foreach (var boundary in new[] { "Space", "Return", "language" })
            {
                ctrl.SetLanguage(TargetLanguage.Chinese);
                TypeKeys(keys);
                if (ctrl.GetCandidates().Count != 0 || ctrl.Snapshot().LivePreview != expected)
                    throw new Exception($"Unexpected fallback fixture for {keys}");
                var emissions = new List<string>();
                ctrl.OnCommitText += emissions.Add;
                if (boundary == "language") ctrl.SetLanguage(TargetLanguage.Japanese);
                else ctrl.HandleKey(boundary, false, out _);
                ctrl.FlushCurrent();
                ctrl.OnCommitText -= emissions.Add;
                var wanted = boundary == "Return" ? expected + "\n" : expected;
                if (!emissions.SequenceEqual(new[] { wanted }))
                    throw new Exception($"{keys}/{boundary}: expected one commit of '{wanted}'");
            }
        }

        // 3. Mongolian: all 35 letters with zero-lag emission + "Сайн" immediate test
        ctrl.SetLanguage(TargetLanguage.Mongolian);
        var all35 = new[] {
            ('k','а'),('i','я'),('h','о'),('y','ё'),('n','у'),('b','ю'),
            ('j','э'),('u','е'),('l','и'),('o','й'),('m','ы'),
            ('r','г'),('g','х'),('z','к'),('s','н'),('f','л'),
            ('e','д'),('x','т'),('q','б'),('d','в'),('v','п'),
            ('t','с'),('w','ж'),('c','ч'),('a','м'),('p','ь'),
        };
        foreach (var (key, expected) in all35)
        {
            ctrl.Clear();
            ctrl.HandleKey(key.ToString(), false, out var imm);
            ctrl.HandleKey("Space", false, out var sp);
            var produced = ((imm ?? "") + (sp ?? "")).Trim();
            if (produced != expected.ToString())
                throw new Exception($"Mongolian key {key} expected {expected}, got '{produced}'");
        }
        // Check Shift/compound letters: R->р, Q->ф, T->ш, W->з, E->ц, P->ъ, O->щ, hl->ө, nl->ү
        foreach (var (seq, expected) in new[] { ("R","р"),("Q","ф"),("T","ш"),("W","з"),("E","ц"),("P","ъ"),("O","щ"),("hl","ө"),("nl","ү") })
        {
            ctrl.Clear();
            var produced = "";
            foreach (var ch in seq)
            {
                ctrl.HandleKey(ch.ToString(), char.IsUpper(ch), out var im);
                if (im != null) produced += im;
            }
            ctrl.HandleKey("Space", false, out var sp);
            if (sp != null) produced += sp;
            produced = produced.Trim();
            if (produced != expected)
                throw new Exception($"Mongolian seq {seq} expected {expected}, got '{produced}'");
        }

        // Check word "Сайн" emits immediately per character without Space buffering
        ctrl.Clear();
        ctrl.HandleKey("`", false, out _);
        var wordOut = "";
        foreach (var ch in "tkos")
        {
            ctrl.HandleKey(ch.ToString(), false, out var im);
            if (im != null) wordOut += im;
        }
        if (wordOut != "Сайн") throw new Exception($"Expected immediate 'Сайн' without Space, got '{wordOut}'");

        // 4. Seamless Korean shorthand + on-device personal intelligence (in-memory controller for test hygiene)
        var intelCtrl = new ImeController(enableIntelDiskPersistence: false);
        void TypeIntel(string keys)
        {
            foreach (var ch in keys)
                intelCtrl.HandleKey(ch.ToString(), char.IsUpper(ch), out _);
        }
        intelCtrl.SetLanguage(TargetLanguage.Japanese);
        intelCtrl.ContextKey = "jp.naver.line.android";
        TypeIntel("djs"); // 언
        TypeIntel("sl");  // 언니
        var eonniCands = intelCtrl.GetCandidates();
        if (eonniCands.Count == 0 || !eonniCands.Contains("お姉ちゃん") || eonniCands.Any(c => c.Contains("[한]")))
            throw new Exception("Japanese shorthand for 언니 missing or tagged: " + string.Join(",", eonniCands));
        for (var i = 0; i < 3; i++)
        {
            intelCtrl.Clear();
            TypeIntel("djssl");
            var idx = intelCtrl.GetCandidates().IndexOf("お姉ちゃん");
            if (idx < 0 || !intelCtrl.SelectCandidate(idx, out _))
                throw new Exception("Failed to select casual お姉ちゃん");
        }
        intelCtrl.Clear();
        TypeIntel("djssl");
        if (intelCtrl.GetCandidates()[0] != "お姉ちゃん")
            throw new Exception("LINE personal learning failed to promote お姉ちゃん");
        intelCtrl.ContextKey = "com.google.android.gm";
        if (intelCtrl.GetCandidates()[0] != "お姉さん")
            throw new Exception("Gmail work context should keep polite お姉さん first");

        return new
        {
            passed = true,
            japanese = new { hello = jaHello[0], topicWa = jaWa[0], codaN = kanaTest1, codaQ = kanaTest2 },
            chinese = new { hello = zhHello[0], untonedShiCount = untoned.Count, tone3Top = toned3[0], isolatedTime = shijianCands[0] },
            mongolian = new { singleKeysChecked = all35.Length + 9, sampleWord = wordOut },
            shorthandPersonalIntel = new { lineTop = "お姉ちゃん", mailTop = "お姉さん" }
        };
    }
}
