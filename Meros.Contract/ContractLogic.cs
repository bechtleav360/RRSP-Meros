using Signum.Alerts;
using Signum.Authorization;
using Signum.Authorization.Rules;
using Signum.Engine.Sync;
using Signum.Files;
using Signum.Mailing;
using Signum.Processes;
using Signum.Scheduler;
using Signum.Utilities.Reflection;

namespace Meros.Contract;

public static class ContractLogic
{
    [AutoExpressionField]
    public static string ConcatenatedPersonInCharge(this ContractEntity ce) => As.Expression(() => ce.PersonInCharge.ToString(", "));

    [AutoExpressionField]
    public static string ConcatenatedPersonInCharge(this ProductActivationEntity ce) => As.Expression(() => ce.PersonInCharge.ToString(", "));

    //[AutoExpressionField]
    //public static string ExpirationDate(this ContractEntity ce) => As.Expression(() => (ce.PaymentInterval != null && ce.PaymentInterval != 0) ? ce.StartDate.AddMonths(ce.PaymentInterval.Value).ToShortDateString() : "N/A");

    public static void Start(SchemaBuilder sb, IFileTypeAlgorithm contractAttachmentFileFolder)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<ContractEntity>()
               .WithSave(ContractOperation.Save)
               .WithDelete(ContractOperation.Delete)
               .WithVirtualMList(l => l.Products, p => p.Contract)
               .WithQuery(() => DynamicQueryCore.FromSelector((ContractEntity e) => new
               {
                   Entity = e,
                   e.Id,
                   e.Contractname,
                   e.Issuer,
                   e.ContractPartner,
                   ResponsiblePersons = e.ConcatenatedPersonInCharge(),
                   e.ContractType,
                   e.Status,
                   e.StartDate,
                   //ExpirationDate = e.ExpirationDate(),
                   e.Sum,
               })
                .ColumnDisplayName(a => a.ResponsiblePersons, () => ContractMessage.PersonInCharge.NiceToString())
                //.ColumnDisplayName(a => a.ExpirationDate, () => ContractMessage.ExpirationDate.NiceToString())
                );

            sb.Include<ProductIssuerEntity>()
               .WithSave(ProductIssuerOperation.Save)
               .WithDelete(ProductIssuerOperation.Delete)
               .WithQuery(() => e => new
               {
                   Entity = e,
                   e.Id,
                   e.Name,
                   e.Address,
                   e.Telefonnumber,
                   e.Email,
                   e.Website,
               });

            sb.Include<ContractUseCaseEntity>()
               .WithSave(ContractUseCaseOperation.Save)
               .WithDelete(ContractUseCaseOperation.Delete)
               .WithQuery(() => e => new
               {
                   Entity = e,
                   e.Id,
                   e.Designation
               });

            sb.Include<ContractProductEntity>()
               .WithSave(ContractProductOperation.Save)
               .WithDelete(ContractProductOperation.Delete)
               .WithQuery(() => e => new
               {
                   Entity = e,
                   e.Id,
                   e.ProductName,
                   e.ProductType,
                   e.ProductVersion,
                   e.QuantityOfProducts
               });

            sb.Include<ProductActivationEntity>()
               .WithSave(ProductActivationOperation.Save)
               .WithDelete(ProductActivationOperation.Delete)
               .WithQuery(() => DynamicQueryCore.FromSelector((ProductActivationEntity e) => new
               {
                   Entity = e,
                   e.Id,
                   e.Key,
                   ResponsiblePersons = e.ConcatenatedPersonInCharge(),
               })
               .ColumnDisplayName(a => a.ResponsiblePersons, () => ContractMessage.PersonInCharge.NiceToString())
               );

            FileTypeLogic.Register(ContractFileType.ContractAttachmentFileType, contractAttachmentFileFolder);
        }
    }
}
