using Hangeul2SetIME.Native;

namespace Hangeul2SetIME.Engine;

internal sealed class ExternalComposition
{
    internal ImeController Controller { get; } = new();
    private readonly Func<EditTarget, string, bool> _deliver;
    private readonly Queue<string> _recovery = new();
    private EditTarget? _owner;
    internal EditTarget? Owner => _owner;
    internal long Revision { get; private set; }
    private string _rawBeforeKey = "";
    private string _currentJamo = "";
    internal int RecoveryCount => _recovery.Count;
    internal string TakeRecovery() => _recovery.Dequeue();

    internal ExternalComposition(Func<EditTarget, string, bool> deliver)
    {
        _deliver = deliver;
        Controller.OnStateChanged += () => Revision++;
        Controller.OnCommitText += text =>
        {
            if (_owner is {} owner && _deliver(owner, text)) return;
            var raw = _rawBeforeKey;
            if (Controller.Language == TargetLanguage.Mongolian && Controller.RecoverableInput.Length == 0)
                raw += _currentJamo;
            _recovery.Enqueue(raw.Length == 0 ? text : raw);
        };
    }

    internal void Focus(EditTarget? target)
    {
        if (_owner == target) return;
        var raw = Controller.RecoverableInput;
        if (raw.Length > 0) _recovery.Enqueue(raw);
        Controller.Clear();
        _owner = target;
    }

    internal bool Pick(EditTarget? current, long displayedRevision, int index)
    {
        Focus(current);
        if (current == null || Revision != displayedRevision) return false;
        _rawBeforeKey = Controller.RecoverableInput;
        _currentJamo = "";
        return Controller.SelectCandidate(index, out _);
    }

    internal bool Key(EditTarget? target, string token, bool shift)
    {
        Focus(target);
        if (target == null) return false;
        _rawBeforeKey = Controller.RecoverableInput;
        _currentJamo = Controller.Language == TargetLanguage.Mongolian &&
            Hangul2SetAutomata.KeyMap.TryGetValue(shift ? token.ToUpperInvariant() : token.ToLowerInvariant(), out var jamo)
            ? jamo.ToString() : "";
        return Controller.HandleKey(token, shift, out _);
    }
}
