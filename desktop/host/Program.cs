using System.Text.Json;

namespace KeyComunicater.Host;

internal sealed record HostOptions(string? SelfTestPhase, string? TestProfile, string? TestOutput, bool SmokeTest)
{
    public bool IsSelfTest => SelfTestPhase is not null;

    public static HostOptions Parse(string[] args)
    {
        string? phase = null, profile = null, output = null;
        var smoke = false;
        for (var i = 0; i < args.Length; i++)
        {
            switch (args[i])
            {
                case "--self-test" when ++i < args.Length: phase = args[i]; break;
                case "--test-profile" when ++i < args.Length: profile = args[i]; break;
                case "--test-output" when ++i < args.Length: output = args[i]; break;
                case "--smoke-test": smoke = true; break;
                default: throw new ArgumentException($"Unknown or incomplete option: {args[i]}");
            }
        }
        if (phase is not null && phase is not ("write" or "reopen"))
            throw new ArgumentException("--self-test phase must be write or reopen.");
        if ((phase is not null || smoke) && (string.IsNullOrWhiteSpace(profile) || string.IsNullOrWhiteSpace(output)))
            throw new ArgumentException("Test modes require --test-profile <dir> and --test-output <jsonpath>.");
        if (phase is not null && smoke)
            throw new ArgumentException("Choose either --self-test or --smoke-test.");
        return new HostOptions(phase, profile, output, smoke);
    }
}

internal static class Program
{
    [STAThread]
    static int Main(string[] args)
    {
        try
        {
            var options = HostOptions.Parse(args);
            ApplicationConfiguration.Initialize();
            using var form = new MainForm(options);
            Application.Run(form);
            return form.ExitCode;
        }
        catch (Exception ex)
        {
            Console.Error.WriteLine(ex.Message);
            return 2;
        }
    }
}
