using Meros.Project;
using Signum.Files;

namespace Meros.Planning.BusinessCase;

public static class BusinessCaseLogic
{
    public static void Start(SchemaBuilder sb, IFileTypeAlgorithm businessCaseBaseLineFileFolder)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<BusinessCaseEntity>()
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Project,
                    e.ProjectDescription
                });

            BusinessCaseGraph.Register();
            FileTypeLogic.Register(BusinessCaseFileType.BaseLine, businessCaseBaseLineFileFolder);
        }
    }
}


public class BusinessCaseGraph : Graph<BusinessCaseEntity>
{
    public static void Register()
    {
        new Execute(BusinessCaseOperation.Save)
        {
            CanBeNew = true,
            CanBeModified = true,
            Execute = (e, _) => { },
        }.Register();

        new Execute(BusinessCaseOperation.CreateBaseLine)
        {
            Execute = (e, model) => 
            {            
            },
        }.Register();

        new Delete(BusinessCaseOperation.Delete)
        {
            Delete = (e, _) => { e.Delete(); },
        }.Register();
    }
}
