using System.Reflection;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace Hangeul2SetIME.Engine;

public sealed record KoShorthandEntry(string[] polite, string[] casual);

/// <summary>
/// 100% on-device Personal & Couple Intelligence + Seamless Korean Shorthand Merger for Hangeul2SetIME.
/// Persists only locally under %LOCALAPPDATA%\KeyComunicater\win_ime_personal_intel.json.
/// </summary>
public sealed class PersonalIntelligenceStore
{
    private const int MaxPairs = 500;
    private const int MaxApps = 64;
    private const double HalfLifeMs = 30.0 * 24.0 * 60.0 * 60.0 * 1000.0;
    private const int MaxRecentTurns = 3;

    private sealed class PairStat
    {
        public int Count { get; set; }
        public long LastUsedMs { get; set; }
    }

    private sealed class ContextProfile
    {
        public double CasualScore { get; set; }
        public double PoliteScore { get; set; }
        public long LastUsedMs { get; set; }
    }

    private sealed class SnapshotDto
    {
        public int Version { get; set; } = 1;
        public Dictionary<string, PairStat> Pairs { get; set; } = new();
        public Dictionary<string, ContextProfile> Contexts { get; set; } = new();
        public Dictionary<string, Dictionary<string, Dictionary<string, List<string>>>> Custom { get; set; } = new();
    }

    private readonly object _lock = new();
    private readonly Dictionary<string, Dictionary<string, KoShorthandEntry>> _dictByLang = new(StringComparer.Ordinal);
    private readonly Dictionary<string, List<string>> _recentTurnsByCtx = new(StringComparer.Ordinal);
    private readonly string? _persistPath;
    private SnapshotDto _snapshot = new();

    public PersonalIntelligenceStore(bool enableDiskPersistence = true)
    {
        using var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("Hangeul2SetIME.data.ko-shorthand-dict.json")
            ?? throw new InvalidOperationException("Missing embedded ko-shorthand-dict.json");
        var loaded = JsonSerializer.Deserialize<Dictionary<string, Dictionary<string, KoShorthandEntry>>>(stream);
        if (loaded != null)
        {
            foreach (var (lang, map) in loaded) _dictByLang[lang] = map;
        }

        if (enableDiskPersistence)
        {
            var localAppData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            var dir = Path.Combine(localAppData, "KeyComunicater");
            Directory.CreateDirectory(dir);
            _persistPath = Path.Combine(dir, "win_ime_personal_intel.json");
            LoadFromDiskLocked();
        }
    }

    private void LoadFromDiskLocked()
    {
        if (string.IsNullOrEmpty(_persistPath) || !File.Exists(_persistPath)) return;
        try
        {
            var raw = File.ReadAllText(_persistPath);
            var dto = JsonSerializer.Deserialize<SnapshotDto>(raw);
            if (dto != null)
            {
                _snapshot = dto;
            }
        }
        catch
        {
            _snapshot = new SnapshotDto();
        }
    }

    private void PruneAndSaveLocked()
    {
        if (_snapshot.Pairs.Count > MaxPairs)
        {
            _snapshot.Pairs = _snapshot.Pairs
                .OrderByDescending(kv => kv.Value.LastUsedMs)
                .Take(MaxPairs)
                .ToDictionary(kv => kv.Key, kv => kv.Value, StringComparer.Ordinal);
        }
        if (_snapshot.Contexts.Count > MaxApps)
        {
            _snapshot.Contexts = _snapshot.Contexts
                .OrderByDescending(kv => kv.Value.LastUsedMs)
                .Take(MaxApps)
                .ToDictionary(kv => kv.Key, kv => kv.Value, StringComparer.Ordinal);
        }
        if (!string.IsNullOrEmpty(_persistPath))
        {
            try
            {
                File.WriteAllText(_persistPath, JsonSerializer.Serialize(_snapshot));
            }
            catch
            {
                // Ignore transient file lock
            }
        }
    }

    private static string NormalizeCtx(string? raw)
    {
        var cleaned = (raw ?? "default").Trim().ToLowerInvariant();
        return string.IsNullOrEmpty(cleaned) ? "default" : cleaned;
    }

    private static double DefaultAppRegisterBias(string ctx)
    {
        if (Regex.IsMatch(ctx, "(kakao|line|whatsapp|instagram|telegram|wechat|discord|messenger|chat)")) return 0.35;
        if (Regex.IsMatch(ctx, "(mail|gm|outlook|slack|teams|office|docs|work|doc)")) return -0.35;
        return 0.0;
    }

    public static string? InferRegisterFromText(string lang, string text)
    {
        var s = text.Trim();
        if (string.IsNullOrEmpty(s)) return null;
        return lang switch
        {
            "ja" => Regex.IsMatch(s, "(です|ます|ました|ません|ください|ございます|お願い|申し訳|さん$)") ? "polite"
                : Regex.IsMatch(s, "(ちゃん$|くん$|マジ|やばい|だよ|だね|かな|よね|笑|ｗ|草|ありがと$|ごめん$)") ? "casual" : null,
            "zh" => Regex.IsMatch(s, "(您|请|请问|谢谢您|不好意思|非常感谢|抱歉)") ? "polite"
                : Regex.IsMatch(s, "(呀$|啦$|咯$|嘛$|哟$|呢$|宝贝|亲爱的|死我了|yyds|牛啊)") ? "casual" : null,
            "mn" => Regex.IsMatch(s.ToLowerInvariant(), "(байна уу|гяр|баярлалаа|уучлаарай|хүсье|танайд)") ? "polite"
                : Regex.IsMatch(s.ToLowerInvariant(), "(шүү|даа|ээ$|аа$|минь|юм бэ|чихлээ|хайраа)") ? "casual" : null,
            _ => null,
        };
    }

    private static double DecayedCount(PairStat? stat, long nowMs)
    {
        if (stat == null) return 0.0;
        var age = Math.Max(0L, nowMs - stat.LastUsedMs);
        return stat.Count * Math.Exp(-age / HalfLifeMs);
    }

    private double LiveSessionBiasLocked(string lang, string ctx)
    {
        if (!_recentTurnsByCtx.TryGetValue(ctx, out var turns) || turns.Count == 0) return 0.0;
        var bias = 0.0;
        for (var i = 0; i < turns.Count; i++)
        {
            var reg = InferRegisterFromText(lang, turns[i]);
            var w = 0.25 * ((double)(i + 1) / turns.Count);
            if (reg == "casual") bias += w;
            else if (reg == "polite") bias -= w;
        }
        return bias;
    }

    public HashSet<string> GetShorthandCandidateSet(string lang, string hangulKey, string? contextKey = null)
    {
        var clean = hangulKey.Trim();
        var set = new HashSet<string>(StringComparer.Ordinal);
        if (string.IsNullOrEmpty(clean)) return set;
        lock (_lock)
        {
            if (_dictByLang.TryGetValue(lang, out var langMap) && langMap.TryGetValue(clean, out var entry))
            {
                foreach (var w in entry.polite) set.Add(w);
                foreach (var w in entry.casual) set.Add(w);
            }
            var ctx = NormalizeCtx(contextKey);
            if (_snapshot.Custom.TryGetValue(lang, out var byKo) && byKo.TryGetValue(clean, out var byCtx))
            {
                if (byCtx.TryGetValue(ctx, out var l1)) foreach (var w in l1) set.Add(w);
                if (ctx != "default" && byCtx.TryGetValue("default", out var l2)) foreach (var w in l2) set.Add(w);
            }
            return set;
        }
    }

    public List<string> MergeCandidates(
        string lang,
        string hangulKey,
        IEnumerable<string> phoneticCandidates,
        bool hasExactPhoneticHit,
        string? contextKey = null,
        int maxResults = 12)
    {
        var clean = hangulKey.Trim();
        var basePhonetic = phoneticCandidates.Where(w => !string.IsNullOrEmpty(w)).ToList();
        if (string.IsNullOrEmpty(clean)) return basePhonetic.Take(maxResults).ToList();

        lock (_lock)
        {
            var nowMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
            var ctx = NormalizeCtx(contextKey);

            var rankedPhonetic = basePhonetic
                .Select((w, idx) =>
                {
                    _snapshot.Pairs.TryGetValue($"{ctx}\0{lang}\0{clean}\0{w}", out var st);
                    return (Word: w, Idx: idx, Score: DecayedCount(st, nowMs) * 1.5);
                })
                .OrderByDescending(x => (int)(x.Score * 10))
                .ThenBy(x => x.Idx)
                .Select(x => x.Word)
                .ToList();

            var pool = new Dictionary<string, (string Reg, int BaseRank, int Order)>(StringComparer.Ordinal);
            var order = 0;
            if (_dictByLang.TryGetValue(lang, out var langMap) && langMap.TryGetValue(clean, out var entry))
            {
                for (var i = 0; i < entry.polite.Length; i++)
                {
                    if (!pool.ContainsKey(entry.polite[i])) pool[entry.polite[i]] = ("polite", i, order++);
                }
                for (var i = 0; i < entry.casual.Length; i++)
                {
                    if (!pool.ContainsKey(entry.casual[i])) pool[entry.casual[i]] = ("casual", i, order++);
                }
            }
            if (_snapshot.Custom.TryGetValue(lang, out var byKo) && byKo.TryGetValue(clean, out var byCtx))
            {
                var customTargets = new List<string>();
                if (byCtx.TryGetValue(ctx, out var l1)) customTargets.AddRange(l1);
                if (ctx != "default" && byCtx.TryGetValue("default", out var l2)) customTargets.AddRange(l2);
                var ci = 0;
                foreach (var w in customTargets.Distinct(StringComparer.Ordinal))
                {
                    if (!pool.ContainsKey(w)) pool[w] = ("custom", ci++, order++);
                }
            }

            if (pool.Count == 0) return rankedPhonetic.Take(maxResults).ToList();

            _snapshot.Contexts.TryGetValue(ctx, out var prof);
            var appLearned = prof != null ? (prof.CasualScore - prof.PoliteScore) * 0.45 : 0.0;
            var registerBias = DefaultAppRegisterBias(ctx) + appLearned + LiveSessionBiasLocked(lang, ctx);

            var topPersonalScore = 0.0;
            var scored = new List<(string Word, double Score, int Order)>();
            foreach (var (word, meta) in pool)
            {
                _snapshot.Pairs.TryGetValue($"{ctx}\0{lang}\0{clean}\0{word}", out var stApp);
                PairStat? stGlob = null;
                if (ctx != "default") _snapshot.Pairs.TryGetValue($"default\0{lang}\0{clean}\0{word}", out stGlob);

                var pApp = DecayedCount(stApp, nowMs) * 2.0;
                var pGlob = DecayedCount(stGlob, nowMs) * 0.45;
                if (pApp + pGlob > topPersonalScore) topPersonalScore = pApp + pGlob;

                var regScore = meta.Reg switch
                {
                    "casual" => registerBias > 0 ? registerBias * 1.4 : registerBias * 0.4 - 0.1,
                    "polite" => registerBias < 0 ? -registerBias * 1.4 : -registerBias * 0.4 + 0.15,
                    _ => 0.6,
                };
                scored.Add((word, pApp + pGlob + regScore - meta.BaseRank * 0.05, meta.Order));
            }

            scored.Sort((a, b) =>
            {
                var cmp = b.Score.CompareTo(a.Score);
                return cmp != 0 ? cmp : a.Order.CompareTo(b.Order);
            });
            var shorthandCands = scored.Select(x => x.Word);

            var outList = new List<string>();
            var seen = new HashSet<string>(StringComparer.Ordinal);
            void Add(string w) { if (!string.IsNullOrEmpty(w) && seen.Add(w)) outList.Add(w); }

            if (!hasExactPhoneticHit || topPersonalScore >= 3.0)
            {
                foreach (var s in shorthandCands) Add(s);
                foreach (var p in rankedPhonetic) Add(p);
            }
            else
            {
                if (rankedPhonetic.Count > 0) Add(rankedPhonetic[0]);
                foreach (var s in shorthandCands) Add(s);
                foreach (var p in rankedPhonetic.Skip(1)) Add(p);
            }
            return outList.Take(maxResults).ToList();
        }
    }

    public void RecordSelection(string lang, string hangulKey, string selected, string? contextKey = null)
    {
        var chosen = selected.Trim();
        if (string.IsNullOrEmpty(chosen)) return;

        lock (_lock)
        {
            var ctx = NormalizeCtx(contextKey);
            if (!_recentTurnsByCtx.TryGetValue(ctx, out var turns))
            {
                turns = new List<string>();
                _recentTurnsByCtx[ctx] = turns;
            }
            turns.Add(chosen);
            while (turns.Count > MaxRecentTurns) turns.RemoveAt(0);

            var clean = hangulKey.Trim();
            if (string.IsNullOrEmpty(clean)) return;

            var nowMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
            var pairKey = $"{ctx}\0{lang}\0{clean}\0{chosen}";
            if (!_snapshot.Pairs.TryGetValue(pairKey, out var cur)) cur = new PairStat();
            cur.Count += 1;
            cur.LastUsedMs = nowMs;
            _snapshot.Pairs[pairKey] = cur;

            string? matchedReg = null;
            if (_dictByLang.TryGetValue(lang, out var langMap) && langMap.TryGetValue(clean, out var entry))
            {
                var isC = entry.casual.Contains(chosen);
                var isP = entry.polite.Contains(chosen);
                if (isC && !isP) matchedReg = "casual";
                else if (isP && !isC) matchedReg = "polite";
            }
            matchedReg ??= InferRegisterFromText(lang, chosen);

            if (matchedReg != null)
            {
                if (!_snapshot.Contexts.TryGetValue(ctx, out var prof)) prof = new ContextProfile();
                if (matchedReg == "casual")
                {
                    prof.CasualScore = Math.Min(20.0, prof.CasualScore * 0.9 + 1.0);
                    prof.PoliteScore *= 0.9;
                }
                else
                {
                    prof.PoliteScore = Math.Min(20.0, prof.PoliteScore * 0.9 + 1.0);
                    prof.CasualScore *= 0.9;
                }
                prof.LastUsedMs = nowMs;
                _snapshot.Contexts[ctx] = prof;
            }

            PruneAndSaveLocked();
        }
    }

    public void RecordCustomShorthand(string lang, string hangulKey, string target, string? contextKey = null)
    {
        var clean = hangulKey.Trim();
        var chosen = target.Trim();
        if (string.IsNullOrEmpty(clean) || string.IsNullOrEmpty(chosen)) return;
        lock (_lock)
        {
            var ctx = NormalizeCtx(contextKey);
            if (!_snapshot.Custom.TryGetValue(lang, out var byKo))
            {
                byKo = new Dictionary<string, Dictionary<string, List<string>>>(StringComparer.Ordinal);
                _snapshot.Custom[lang] = byKo;
            }
            if (!byKo.TryGetValue(clean, out var byCtx))
            {
                byCtx = new Dictionary<string, List<string>>(StringComparer.Ordinal);
                byKo[clean] = byCtx;
            }
            if (!byCtx.TryGetValue(ctx, out var list))
            {
                list = new List<string>();
                byCtx[ctx] = list;
            }
            if (!list.Contains(chosen)) list.Insert(0, chosen);

            var nowMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
            var pairKey = $"{ctx}\0{lang}\0{clean}\0{chosen}";
            if (!_snapshot.Pairs.TryGetValue(pairKey, out var cur)) cur = new PairStat();
            cur.Count += 1;
            cur.LastUsedMs = nowMs;
            _snapshot.Pairs[pairKey] = cur;
            PruneAndSaveLocked();
        }
    }
}
