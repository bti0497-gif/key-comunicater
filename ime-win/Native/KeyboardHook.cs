using System.Diagnostics;
using System.Runtime.InteropServices;

namespace Hangeul2SetIME.Native;

/// <summary>
/// Safe global low-level Windows keyboard hook (WH_KEYBOARD_LL) for routing 2-Set keys
/// into the active Windows app when Global IME Mode is turned ON.
/// </summary>
public sealed class KeyboardHook : IDisposable
{
    private const int WhKeyboardLl = 13;
    private const int WmKeyDown = 0x0100;
    private const int WmSysKeyDown = 0x0104;
    private const uint LlkHfInjected = 0x00000010;
    private const uint LlkHfAltDown = 0x00000020;

    private delegate IntPtr LowLevelKeyboardProc(int nCode, IntPtr wParam, IntPtr lParam);

    [StructLayout(LayoutKind.Sequential)]
    private struct KBDLLHOOKSTRUCT
    {
        public uint vkCode;
        public uint scanCode;
        public uint flags;
        public uint time;
        public UIntPtr dwExtraInfo;
    }

    [DllImport("user32.dll", SetLastError = true)]
    private static extern IntPtr SetWindowsHookEx(int idHook, LowLevelKeyboardProc lpfn, IntPtr hMod, uint dwThreadId);

    [DllImport("user32.dll", SetLastError = true)]
    private static extern bool UnhookWindowsHookEx(IntPtr hhk);

    [DllImport("user32.dll")]
    private static extern IntPtr CallNextHookEx(IntPtr hhk, int nCode, IntPtr wParam, IntPtr lParam);

    [DllImport("kernel32.dll", CharSet = CharSet.Auto)]
    private static extern IntPtr GetModuleHandle(string? lpModuleName);

    [DllImport("user32.dll")]
    private static extern short GetAsyncKeyState(int vKey);

    private IntPtr _hookId = IntPtr.Zero;
    private readonly LowLevelKeyboardProc _proc;
    private readonly Func<Keys, bool, bool, bool, bool> _onKeyDown;

    public KeyboardHook(Func<Keys, bool, bool, bool, bool> onKeyDown)
    {
        _onKeyDown = onKeyDown;
        _proc = HookCallback;
    }

    public bool IsInstalled => _hookId != IntPtr.Zero;

    public void Install()
    {
        if (_hookId != IntPtr.Zero) return;
        using var curProcess = Process.GetCurrentProcess();
        using var curModule = curProcess.MainModule!;
        _hookId = SetWindowsHookEx(WhKeyboardLl, _proc, GetModuleHandle(curModule.ModuleName), 0);
    }

    public void Uninstall()
    {
        if (_hookId == IntPtr.Zero) return;
        UnhookWindowsHookEx(_hookId);
        _hookId = IntPtr.Zero;
    }

    private IntPtr HookCallback(int nCode, IntPtr wParam, IntPtr lParam)
    {
        try
        {
            if (nCode >= 0 && (wParam == (IntPtr)WmKeyDown || wParam == (IntPtr)WmSysKeyDown))
            {
                var info = Marshal.PtrToStructure<KBDLLHOOKSTRUCT>(lParam);
                if ((info.flags & LlkHfInjected) == 0 && info.dwExtraInfo != UnicodeSender.SignatureExtraInfo)
                {
                    var key = (Keys)info.vkCode;
                    var shift = (GetAsyncKeyState(0x10) & 0x8000) != 0;
                    var ctrl = (GetAsyncKeyState(0x11) & 0x8000) != 0;
                    var alt = (GetAsyncKeyState(0x12) & 0x8000) != 0 || (info.flags & LlkHfAltDown) != 0;
                    if (_onKeyDown(key, shift, ctrl, alt))
                    {
                        return (IntPtr)1; // swallow keystroke handled by IME
                    }
                }
            }
        }
        catch
        {
            // Never allow an unhandled exception to break the OS low-level hook chain
        }
        return CallNextHookEx(_hookId, nCode, wParam, lParam);
    }

    public void Dispose() => Uninstall();
}
