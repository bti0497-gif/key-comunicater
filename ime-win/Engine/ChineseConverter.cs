using System.Reflection;
using System.Text.Json;

namespace Hangeul2SetIME.Engine;

public sealed record ChineseEntry(string hanzi, string[] syllables, int[] tones, int freq);

/// <summary>
/// Chinese Pinyin + Tone (1..4 / 5 neutral / 0 unspecified) converter using embedded zh-dict & zh-pinyin.
/// </summary>
public sealed class ChineseConverter
{
    private readonly List<ChineseEntry> _entries;
    private readonly Dictionary<string, string[]> _hangulToPinyin;

    public ChineseConverter()
    {
        var asm = Assembly.GetExecutingAssembly();
        using var s1 = asm.GetManifestResourceStream("Hangeul2SetIME.data.zh-dict.json")
            ?? throw new InvalidOperationException("Missing embedded zh-dict.json");
        _entries = JsonSerializer.Deserialize<List<ChineseEntry>>(s1) ?? new();

        using var s2 = asm.GetManifestResourceStream("Hangeul2SetIME.data.zh-pinyin.json")
            ?? throw new InvalidOperationException("Missing embedded zh-pinyin.json");
        _hangulToPinyin = JsonSerializer.Deserialize<Dictionary<string, string[]>>(s2) ?? new();
    }

    public List<string> GetCandidates(List<(string Hangul, int Tone)> chunks)
    {
        if (chunks.Count == 0) return [];
        var fullHangul = string.Concat(chunks.Select(c => c.Hangul));
        var charTones = new List<int>();
        foreach (var (h, t) in chunks)
            for (var i = 0; i < h.Length; i++) charTones.Add(t);

        var interpretations = new List<(List<string> Syls, List<int> Tones)>();
        void Dfs(int pos, List<string> syls, List<int> tones)
        {
            if (interpretations.Count >= 16) return;
            if (pos == fullHangul.Length)
            {
                interpretations.Add((new(syls), new(tones)));
                return;
            }
            foreach (var len in new[] { 2, 1 })
            {
                if (pos + len > fullHangul.Length) continue;
                var sub = fullHangul.Substring(pos, len);
                if (!_hangulToPinyin.TryGetValue(sub, out var pinyins)) continue;
                var tone = charTones.Skip(pos).Take(len).FirstOrDefault(x => x != 0);
                foreach (var py in pinyins)
                {
                    syls.Add(py);
                    tones.Add(tone);
                    Dfs(pos + len, syls, tones);
                    syls.RemoveAt(syls.Count - 1);
                    tones.RemoveAt(tones.Count - 1);
                }
            }
        }
        Dfs(0, [], []);

        var seen = new HashSet<string>(StringComparer.Ordinal);
        var ordered = new List<string>();
        foreach (var (syls, tones) in interpretations)
        {
            var hasTone = tones.Any(t => t != 0);
            var exact = _entries.Where(e => e.syllables.Length == syls.Count && e.syllables.SequenceEqual(syls)).ToList();
            foreach (var e in exact.Where(e => !hasTone || ToneMatches(e.tones, tones)).OrderByDescending(e => e.freq))
                if (seen.Add(e.hanzi)) ordered.Add(e.hanzi);

            var prefix = _entries.Where(e => e.syllables.Length > syls.Count &&
                e.syllables.Take(syls.Count).SequenceEqual(syls) &&
                (!hasTone || ToneMatches(e.tones.Take(syls.Count).ToArray(), tones)))
                .OrderByDescending(e => e.freq);
            foreach (var e in prefix)
            {
                if (seen.Add(e.hanzi)) ordered.Add(e.hanzi);
                if (ordered.Count >= 12) break;
            }
        }
        return ordered.Take(12).ToList();
    }

    private static bool ToneMatches(int[] entryTones, List<int> queryTones)
    {
        for (var i = 0; i < queryTones.Count; i++)
        {
            if (queryTones[i] != 0 && (i >= entryTones.Length || entryTones[i] != queryTones[i])) return false;
        }
        return true;
    }
}
