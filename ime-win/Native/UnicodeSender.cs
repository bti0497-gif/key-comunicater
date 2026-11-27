using System.Runtime.InteropServices;
using System.Text;

namespace Hangeul2SetIME.Native;

internal readonly record struct EditTarget(nint Window, nint Field, uint Thread, uint Process);

internal static class UnicodeSender
{
    public static readonly UIntPtr SignatureExtraInfo = new(0x4B435549);
    private const uint AbortIfHung = 2;
    private const uint TimeoutMs = 80;

    [StructLayout(LayoutKind.Sequential)]
    private struct GuiThreadInfo
    {
        public uint Size, Flags;
        public nint Active, Focus, Capture, MenuOwner, MoveSize, Caret;
        public int Left, Top, Right, Bottom;
    }

    [DllImport("user32")] private static extern nint GetForegroundWindow();
    [DllImport("user32")] private static extern uint GetWindowThreadProcessId(nint hwnd, out uint process);
    [DllImport("user32")] private static extern bool GetGUIThreadInfo(uint thread, ref GuiThreadInfo info);
    [DllImport("user32", CharSet = CharSet.Unicode)] private static extern int GetClassName(nint hwnd, StringBuilder name, int length);
    [DllImport("user32", EntryPoint = "GetWindowLongW")] private static extern int GetWindowStyle(nint hwnd, int index);
    [DllImport("user32", EntryPoint = "SendMessageTimeoutW")] private static extern nint Query(nint hwnd, uint msg, nint w, nint l, uint flags, uint timeout, out nuint result);
    [DllImport("user32", EntryPoint = "SendMessageTimeoutW")] private static extern nint GetSelection(nint hwnd, uint msg, out uint start, out uint end, uint flags, uint timeout, out nuint result);
    [DllImport("user32", EntryPoint = "SendMessageTimeoutW", CharSet = CharSet.Unicode)] private static extern nint Replace(nint hwnd, uint msg, nint w, string text, uint flags, uint timeout, out nuint result);

    internal static EditTarget? Current() => FromActiveWindow(GetForegroundWindow());

    internal static EditTarget? FromActiveWindow(nint window)
    {
        var thread = GetWindowThreadProcessId(window, out var process);
        var info = new GuiThreadInfo { Size = (uint)Marshal.SizeOf<GuiThreadInfo>() };
        if (thread == 0 || !GetGUIThreadInfo(thread, ref info) || info.Active != window ||
            info.Focus == 0 || GetWindowThreadProcessId(info.Focus, out var owner) != thread || owner != process)
            return null;
        return AcceptsText(info.Focus) ? new(window, info.Focus, thread, process) : null;
    }

    internal static bool AcceptsText(nint field)
    {
        var name = new StringBuilder(256);
        if (GetClassName(field, name, name.Capacity) == 0) return false;
        var cls = name.ToString();
        if (!(cls.Equals("Edit", StringComparison.OrdinalIgnoreCase) ||
              cls.StartsWith("WindowsForms10.EDIT.", StringComparison.OrdinalIgnoreCase) ||
              cls.Equals("RichEditD2DPT", StringComparison.OrdinalIgnoreCase) ||
              cls.Equals("RichEdit20W", StringComparison.OrdinalIgnoreCase) ||
              cls.Equals("RICHEDIT50W", StringComparison.OrdinalIgnoreCase))) return false;
        const int passwordOrReadOnlyOrDisabled = 0x20 | 0x800 | 0x08000000;
        return (GetWindowStyle(field, -16) & passwordOrReadOnlyOrDisabled) == 0 &&
            Query(field, 0x00D2, 0, 0, AbortIfHung, TimeoutMs, out var mask) != 0 && mask == 0; // EM_GETPASSWORDCHAR
    }

    internal static bool Deliver(EditTarget owner, string text) =>
        Current() == owner && ReplaceSelection(owner.Field, text);

    // EM_REPLACESEL addresses one HWND even if focus moves after the owner check.
    internal static bool ReplaceSelection(nint field, string text)
    {
        var name = new StringBuilder(256);
        GetClassName(field, name, name.Capacity);
        var newline = name.ToString().StartsWith("RichEdit", StringComparison.OrdinalIgnoreCase) ? "\r" : "\r\n";
        string value = text.Replace("\n", newline);
        if (!AcceptsText(field) || !Selection(field, out var start, out _)) return false;
        if (Replace(field, 0x00C2, 1, value, AbortIfHung, TimeoutMs, out _) == 0) return false;
        return Selection(field, out var endStart, out var end) &&
            endStart == end && end == start + value.Length;
    }

    private static bool Selection(nint field, out int start, out int end)
    {
        var ok = GetSelection(field, 0x00B0, out var first, out var last, AbortIfHung, TimeoutMs, out _);
        start = (int)first;
        end = (int)last;
        return ok != 0;
    }
}
