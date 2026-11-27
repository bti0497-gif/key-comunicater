using Hangeul2SetIME.Native;

namespace Hangeul2SetIME.Engine;

internal static class ExternalCompositionTest
{
    [System.Runtime.InteropServices.DllImport("user32")] private static extern nint SetActiveWindow(nint hwnd);
    [System.Runtime.InteropServices.DllImport("user32")] private static extern nint SetFocus(nint hwnd);

    // Opt-in interactive fixture. All writes address only the two controls created here.
    internal static void LiveFocus()
    {
        using var first = new Form { Text = "IME regression A" };
        using var second = new Form { Text = "IME regression B" };
        using var a = new TextBox();
        using var b = new TextBox();
        first.Controls.Add(a);
        second.Controls.Add(b);
        first.Show();
        second.Show();
        bool foreground = true;
        EditTarget Select(Form form, TextBox box)
        {
            form.Activate();
            box.Focus();
            var deadline = Environment.TickCount64 + 700;
            do
            {
                Application.DoEvents();
                var current = UnicodeSender.Current();
                if (current?.Field == box.Handle) return current.Value;
                Thread.Sleep(10);
            } while (Environment.TickCount64 < deadline);
            // Some unattended desktops keep another application in the foreground.
            // Verify the OS focus of our own GUI thread separately, and label that evidence.
            SetActiveWindow(form.Handle);
            SetFocus(box.Handle);
            var local = UnicodeSender.FromActiveWindow(form.Handle);
            if (local?.Field != box.Handle) throw new InvalidOperationException("Fixture did not acquire thread focus");
            foreground = false;
            return local.Value;
        }
        var targetA = Select(first, a);
        var route = new ExternalComposition((owner,text) => foreground ? UnicodeSender.Deliver(owner,text) :
            UnicodeSender.FromActiveWindow(owner.Window) == owner && UnicodeSender.ReplaceSelection(owner.Field,text));
        route.Key(targetA, "z", false);
        route.Key(targetA, "k", false);
        var targetB = Select(second, b);
        if (UnicodeSender.Deliver(targetA, "fixture") || route.Key(targetB, "Space", false) ||
            route.TakeRecovery() != "카" || a.Text != "" || b.Text != "")
            throw new InvalidOperationException("Focus isolation failed");
        targetA = Select(first, a);
        route.Key(targetA, "z", false);
        route.Key(targetA, "k", false);
        route.Key(targetA, "Space", false);
        if (a.Text == "" || b.Text != "" || route.RecoveryCount != 0)
            throw new InvalidOperationException("Focused commit failed");
        a.PasswordChar = '*';
        if (UnicodeSender.FromActiveWindow(first.Handle) != null) throw new InvalidOperationException("Password accepted");
        Console.WriteLine($"Two WinForms fixtures: owner switch, recovery, focused commit, password passed. OS foreground acquired throughout: {foreground}");
    }

    internal static void Run()
    {
        using var a = new TextBox();
        using var b = new TextBox();
        using var password = new TextBox { PasswordChar = '*' };
        using var custom = new Panel();
        var targetA = new EditTarget(1, a.Handle, 1, 1);
        var targetB = new EditTarget(1, b.Handle, 1, 1);
        var focused = targetA;
        bool accept = true;
        var route = new ExternalComposition((owner, text) => accept && owner == focused &&
            UnicodeSender.ReplaceSelection(owner.Field, text));
        void Check(bool ok) { if (!ok) throw new InvalidOperationException("External composition regression"); }
        void TypeKa() { route.Key(targetA, "z", false); route.Key(targetA, "k", false); }
        TypeKa();
        focused = targetB;
        Check(!route.Key(targetB, "Space", false));
        Check(a.Text == "" && b.Text == "" && route.TakeRecovery() == "카");
        focused = targetA;
        TypeKa();
        route.Key(targetA, "Space", false);
        Check(a.Text.Length > 0 && b.Text == "" && route.RecoveryCount == 0);
        var saved = a.Text;
        TypeKa();
        accept = false;
        route.Key(targetA, "Return", false);
        Check(a.Text == saved && route.TakeRecovery() == "카");
        TypeKa();
        var revision = route.Revision;
        route.Key(targetA, "s", false);
        Check(!route.Pick(targetA, revision, 0) && a.Text == saved);
        route.Focus(null);
        Check(route.TakeRecovery() == "칸");
        route.Controller.SetLanguage(TargetLanguage.Mongolian);
        route.Key(targetA, "h", false);
        route.Key(targetA, "l", false);
        Check(route.TakeRecovery() == "ㅗㅣ");
        Check(!UnicodeSender.AcceptsText(password.Handle) && !UnicodeSender.AcceptsText(custom.Handle));
        Check(!UnicodeSender.ReplaceSelection(password.Handle, "fixture") && password.Text.Length == 0);
        Check(!route.Key(null, "a", false));
        // A real EDIT limit can accept only part of a replacement.
        b.MaxLength = 2;
        Check(!UnicodeSender.ReplaceSelection(b.Handle, "abcd") && b.Text.Length == 2);
    }
}
