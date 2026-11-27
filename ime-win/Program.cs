using System.Text;
using System.Text.Json;
using Hangeul2SetIME.Engine;
using Hangeul2SetIME.UI;

namespace Hangeul2SetIME;

internal static class Program
{
    [STAThread]
    private static int Main(string[] args)
    {
        if (args.Contains("--self-test", StringComparer.OrdinalIgnoreCase))
        {
            try
            {
                Console.OutputEncoding = new UTF8Encoding(false);
                if (args.Contains("--test-edit-focus")) ExternalCompositionTest.LiveFocus();
                ExternalCompositionTest.Run();
                var result = ImeController.RunSelfTest();
                Console.WriteLine(JsonSerializer.Serialize(result, new JsonSerializerOptions { WriteIndented = true }));
                return 0;
            }
            catch (Exception ex)
            {
                Console.Error.WriteLine(ex.ToString());
                return 1;
            }
        }

        ApplicationConfiguration.Initialize();
        Application.Run(new MainControlForm());
        return 0;
    }
}
