using System.IO;

namespace Meros.Career.WordTemplate;

public class CareerWordLogic
{
    public static object aspose_lock = new object();

    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            new Aspose.Words.License().SetLicense(GetLicenseFile());
        }
    }

    private static Stream GetLicenseFile()
    {
        var a = typeof(CareerWordLogic).Assembly!;
        return typeof(CareerWordLogic).Assembly.GetManifestResourceStream("Meros.Career.WordTemplate.Aspose.Total.lic")!;
    }
}
