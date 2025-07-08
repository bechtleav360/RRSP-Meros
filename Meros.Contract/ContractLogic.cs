using Signum.Alerts;
using Signum.Authorization;
using Signum.Files;
using Signum.Mailing;
using Signum.Processes;
using Signum.Scheduler;

namespace Meros.Contract;

public static class ContractLogic
{
    [AutoExpressionField]
    public static string? LastUpdatedByUser(this ContractEntity ce)
    => As.Expression(() => 
        ce.OperationLogs()
        .DisableQueryFilter()
        .OrderByDescending(log => log.End)
        .Select(log => log.User.ToString())
        .FirstOrDefault());

    [AutoExpressionField]
    public static string ConcatenatedPersonInCharge(this ContractEntity ce) => As.Expression(() => ce.PersonInCharge.ToString(", "));

    [AutoExpressionField]
    public static string CalculateStartDate(this ContractEntity ce) => As.Expression(() => (ce.Status != ContractStatus.Draft) ? (ce.PurchaseDateEqualsStartDate ? ce.OrderDate.ToString() : ce.StartDate!.Value.ToString())! : "-");

    [AutoExpressionField]
    public static string ConcatenatedPersonInCharge(this ProductActivationEntity ce) => As.Expression(() => (ce.Users != null) ? ce.Users.ToString(", ") : ContractMessage.NoUsers.NiceToString());


    [AutoExpressionField]
    public static IQueryable<ContractProductEntity> ContractProducts(this UserEntity e) =>
        As.Expression(() => Database.Query<ContractProductEntity>().Where(a => a.PhysicalPlace!.Users.Any(u => u.Is(e))));

    public static void Start(SchemaBuilder sb, IFileTypeAlgorithm contractAttachmentFileFolder)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<ContractEntity>()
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
                   StartDate = CalculateStartDate(e),
                   ExpirationDate = ExpirationDateString(e),
                   LastUpdatedBy = e.LastUpdatedByUser() ?? "-",
                   e.Sum,
               })
                .ColumnDisplayName(a => a.ResponsiblePersons, () => ContractMessage.PersonInCharge.NiceToString())
                .ColumnDisplayName(a => a.ExpirationDate, () => ContractMessage.ExpirationDate.NiceToString())
                .ColumnDisplayName(a => a.LastUpdatedBy, () => ContractMessage.LastUpdateFrom.NiceToString())
                .ColumnDisplayName(a => a.StartDate, () => ContractEntity.NicePropertyName((ContractEntity c) => c.StartDate))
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
                   e.Currency,
               });

            sb.Include<ContractDocumentEntity>()
              .WithSave(ContractDocumentOperation.Save)
              .WithDelete(ContractDocumentOperation.Delete)
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.User,
                  e.UploadDate,
                  e.Document,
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

            sb.Include<PaymentMethodEntity>()
             .WithSave(PaymentMethodOperation.Save)
             .WithDelete(PaymentMethodOperation.Delete)
             .WithQuery(() => e => new
             {
                 Entity = e,
                 e.Id,
                 e.Designation,
             });

            sb.Include<ContractProductEntity>()
               .WithSave(ContractProductOperation.Save)
               .WithDelete(ContractProductOperation.Delete)
               .WithExpressionFrom((UserEntity u) => u.ContractProducts())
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
                   e.Product,
                   e.Key,
                   Users = e.ConcatenatedPersonInCharge(),
               })
               .ColumnDisplayName(a => a.Users, () => ContractMessage.Users.NiceToString())
               );

            FileTypeLogic.Register(ContractFileType.ContractAttachmentFileType, contractAttachmentFileFolder);

            AlertLogic.RegisterAlertType(ContractAlert.ContractReactivated, ContractAlertMessage.ContractTargetWasReactivated);
            AlertLogic.RegisterAlertType(ContractAlert.ContractActivated, ContractAlertMessage.ContractTargetWasActivated);
            AlertLogic.RegisterAlertType(ContractAlert.ContractDeactivated, ContractAlertMessage.ContractTargetWasDeactivated);
            AlertLogic.RegisterAlertType(ContractAlert.ContractAboutToExpire, ContractAlertMessage.ContractTargetWillExpireOn0);
            AlertLogic.RegisterAlertType(ContractAlert.ContractAboutToExpireSecondWarning, ContractAlertMessage.ContractTargetWillExpireOn0);
            AlertLogic.RegisterAlertType(ContractAlert.ContractExpired, ContractAlertMessage.ContractTargetHasExpiredOn0);
            AlertLogic.RegisterAlertType(ContractAlert.ContractComingTermination, ContractAlertMessage.ContractTargetWillBeTerminated);
            AlertLogic.RegisterAlertType(ContractAlert.ContractManuallyRenewed, ContractAlertMessage.ContractTargetHasBeenManuallyRenewed);
            AlertLogic.RegisterAlertType(ContractAlert.ContractAutomaticallyRenewed, ContractAlertMessage.ContractTargetHasBeenAutomaticallyRenewed);
            AlertLogic.RegisterAlertType(ContractAlert.ContractRemoved, ContractAlertMessage.ContractTargetHasBeenDeletet);

            SimpleTaskLogic.Register(ContractTask.ContractStatusReminder, (ScheduledTaskContext ctx) =>
            {
                var pkg = new PackageEntity();

                var oneWeek = Database.Query<ContractEntity>().Where(c => c.Status == ContractStatus.AboutToExpire && c.CanExpire()).ToList();
                var oneWeekInFuture = Clock.Today.AddDays(7);
                List<ContractEntity> oneWeekLines = new();
                oneWeek.ForEach(c => {
                    if (ExpirationDate(c)! <= oneWeekInFuture)
                        oneWeekLines.Add(c);
                });
                pkg.CreateLines(oneWeekLines);

                var twoWeeks = Database.Query<ContractEntity>().Where(c => c.Status == ContractStatus.Active && c.CanExpire()).ToList();
                var twoWeeksInFuture = Clock.Today.AddDays(14);
                List<ContractEntity> twoWeeksLines = new();
                twoWeeks.ForEach(c => {
                    if (ExpirationDate(c)! <= twoWeeksInFuture)
                        twoWeeksLines.Add(c);
                });
                pkg.CreateLines(twoWeeksLines);

                return ProcessLogic.Create(ContractProcessAlgorithm.ContractStatusReminder, pkg).Execute(ProcessOperation.Execute).ToLite();
            });

            SimpleTaskLogic.Register(ContractTask.ContractAutomaticRenew, (ScheduledTaskContext ctx) =>
            {
                var pkg = new PackageEntity();

                var automaticRenews = Database.Query<ContractEntity>().Where(c => c.RenewType == RenewType.AutomaticRenew && (c.Status == ContractStatus.Active || c.Status == ContractStatus.AboutToExpire) && ExpirationDate(c)! >= Clock.Today).ToList();
                pkg.CreateLines(automaticRenews);

                return ProcessLogic.Create(ContractProcessAlgorithm.ContractAutomaticRenew, pkg).Execute(ProcessOperation.Execute).ToLite();
            });

            ProcessLogic.Register(ContractProcessAlgorithm.ContractStatusReminder, new ContractStatusReminderAlgorithm());
            ProcessLogic.Register(ContractProcessAlgorithm.ContractAutomaticRenew, new ContractAutomaticRenewAlgorithm());

            ContractGraph.Register();
        }
    }

    public class ContractStatusReminderAlgorithm : IProcessAlgorithm
    {
        public virtual void Execute(ExecutingProcess executingProcess)
        {
            PackageEntity package = (PackageEntity)executingProcess.Data!;

            var args = package.GetOperationArgs();

            executingProcess.ForEachLine(package.Lines().Where(a => a.FinishTime == null), line =>
            {
                var contract = (ContractEntity)line.Target;
                if (contract.Status == ContractStatus.Draft)
                    throw new ArgumentException(ContractMessage.UnexpectedContractInDraft0.NiceToString(contract.ToString()));

                var expirationDate = ExpirationDate(contract);
                if (expirationDate <= Clock.Today.AddDays(7))
                {
                    if (expirationDate <= Clock.Today)
                    {
                        contract.Execute(ContractOperation.MarkAsExpired);
                    }
                    else 
                    { 
                        contract.Execute(ContractOperation.MarkAsAboutToExpire); 
                    }
                }
                else if (expirationDate <= Clock.Today.AddDays(14))
                {
                    if(contract.NotificationOnStatusChange)
                        contract.PersonInCharge.ForEach(u => contract.CreateAlert(ContractAlert.ContractAboutToExpireSecondWarning, textArguments: [((DateOnly)ExpirationDate(contract)!).ToString("dd.MM.yyyy")], recipient: u, groupTarget: contract.ToLite()));
                }
                else
                {
                    throw new InvalidOperationException(ContractMessage.UnexpectedExpirationDate0.NiceToString(expirationDate));
                }

                line.FinishTime = Clock.Now;
                line.Save();
            });
        }
    }

    public class ContractAutomaticRenewAlgorithm : IProcessAlgorithm
    {
        public virtual void Execute(ExecutingProcess executingProcess)
        {
            PackageEntity package = (PackageEntity)executingProcess.Data!;

            var args = package.GetOperationArgs();

            executingProcess.ForEachLine(package.Lines().Where(a => a.FinishTime == null), line =>
            {
                var contract = (ContractEntity)line.Target;
                contract.Execute(ContractOperation.AutomaticRenew);

                line.FinishTime = Clock.Now;
                line.Save();
            });
        }
    }

    public class ContractGraph : Graph<ContractEntity, ContractStatus>
    {
        public static void Register()
        {
            GetState = f => f.Status;

            new Construct(ContractOperation.Create)
            {
                ToStates = { ContractStatus.Draft },
                Construct = (_) => new ContractEntity
                {
                    Status = ContractStatus.Draft,
                },
            }.Register();

            new ConstructFrom<ContractEntity>(ContractOperation.Duplicate)
            {
                ToStates = { ContractStatus.Draft },
                CanBeNew = false,
                CanBeModified = true,
                Construct = (e, _) => new ContractEntity
                {
                    Issuer = e.Issuer,
                    ContractPartner = e.ContractPartner,
                    OrderDate = e.OrderDate,
                    StartDate = e.StartDate,
                    IssuerEqualsContractPartner = e.IssuerEqualsContractPartner,
                    PurchaseDateEqualsStartDate = e.PurchaseDateEqualsStartDate,
                    ContractType = e.ContractType,
                    RenewType = e.RenewType,
                    PaymentMethod = e.PaymentMethod,
                    AlternativePaymentMethod = e.AlternativePaymentMethod,
                    PaymentInterval = e.PaymentInterval,
                    TerminationPeriod = e.TerminationPeriod,
                    RunTime = e.RunTime,
                    PersonInCharge = new() { e.PersonInCharge },
                    Projects = new() { e.Projects },
                    NotificationOnStatusChange = e.NotificationOnStatusChange,
                    NotificationViaEmail = e.NotificationViaEmail,
                    Status = ContractStatus.Draft,
                    OptionalData = new(),
                },
            }.Register();

            new Execute(ContractOperation.Save)
            {
                FromStates = { ContractStatus.Draft, ContractStatus.Active, ContractStatus.Expired, ContractStatus.AboutToExpire, ContractStatus.Deactivated},
                ToStates = { ContractStatus.Draft, ContractStatus.Active, ContractStatus.Expired, ContractStatus.AboutToExpire, ContractStatus.Deactivated },
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    if (e.IsNew)
                        e.Status = ContractStatus.Draft;
                    if (e.ContractType == ContractType.Subscription || e.ContractType == ContractType.VolumeLicensing)
                        ValidateExpirationDate(e);
                    if (e.IssuerEqualsContractPartner)
                        e.ContractPartner = e.Issuer;
                    if(e.PurchaseDateEqualsStartDate)
                        e.StartDate = e.OrderDate;
                    e.Save();
                },
            }.Register();

            new Execute(ContractOperation.Activate)
            {
                FromStates = { ContractStatus.Draft },
                ToStates = { ContractStatus.Active },
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    e.Status = ContractStatus.Active;
                    if (e.NotificationOnStatusChange)
                        e.PersonInCharge.ForEach(u => e.NotifyAll(u, (avoidSendMail) => e.CreateAlert(ContractAlert.ContractActivated, recipient: u, groupTarget: e.ToLite(), avoidSendMail: avoidSendMail)));
                    e.Save();
                },
            }.Register();

            new Execute(ContractOperation.Deactivate)
            {
                FromStates = { ContractStatus.Active, ContractStatus.Expired, ContractStatus.AboutToExpire },
                ToStates = { ContractStatus.Deactivated },
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    e.Status = ContractStatus.Deactivated;
                    if (e.NotificationOnStatusChange)
                        e.PersonInCharge.ForEach(u => e.NotifyAll(u, (avoidSendMail) => e.CreateAlert(ContractAlert.ContractDeactivated, recipient: u, groupTarget: e.ToLite(), avoidSendMail: avoidSendMail)));
                    e.Save();
                },
            }.Register();

            new Execute(ContractOperation.Reactivate)
            {
                FromStates = { ContractStatus.Deactivated, ContractStatus.Expired },
                ToStates = { ContractStatus.Active },
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    e.Status = ContractStatus.Active;
                    if (e.NotificationOnStatusChange)
                        e.PersonInCharge.ForEach(u => e.NotifyAll(u, (avoidSendMail) => e.CreateAlert(ContractAlert.ContractReactivated, recipient: u, groupTarget: e.ToLite(), avoidSendMail: avoidSendMail)));
                    e.Save();
                },
            }.Register();

            new Execute(ContractOperation.AutomaticRenew)
            {
                FromStates = { ContractStatus.Active, ContractStatus.AboutToExpire },
                ToStates = { ContractStatus.Active },
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    e.Status = ContractStatus.Active;
                    if (e.NotificationOnStatusChange)
                        e.PersonInCharge.ForEach(u => e.NotifyAll(u, (avoidSendMail) => e.CreateAlert(ContractAlert.ContractAutomaticallyRenewed, recipient: u, groupTarget: e.ToLite(), avoidSendMail: avoidSendMail)));
                    e.Save();
                },
            }.Register();

            new Execute(ContractOperation.ManualRenew)
            {
                FromStates = { ContractStatus.Active, ContractStatus.AboutToExpire },
                ToStates = { ContractStatus.Active },
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    e.Status = ContractStatus.Active;
                    if (e.NotificationOnStatusChange)
                        e.PersonInCharge.ForEach(u => e.NotifyAll(u, (avoidSendMail) => e.CreateAlert(ContractAlert.ContractManuallyRenewed, recipient: u, groupTarget: e.ToLite(), avoidSendMail: avoidSendMail)));
                    e.Save();
                },
            }.Register();

            new Execute(ContractOperation.MarkAsAboutToExpire)
            {
                FromStates = { ContractStatus.Active },
                ToStates = { ContractStatus.AboutToExpire },
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    e.Status = ContractStatus.AboutToExpire;
                    if (e.NotificationOnStatusChange)
                        e.PersonInCharge.ForEach(u => e.NotifyAll(u, (avoidSendMail) => e.CreateAlert(ContractAlert.ContractAboutToExpire, textArguments: new[] { ((DateOnly)ExpirationDate(e)!).ToString("dd.MM.yyyy") }, recipient: u, groupTarget: e.ToLite(), avoidSendMail: avoidSendMail)));

                    e.Save();
                },
            }.Register();

            new Execute(ContractOperation.MarkAsExpired)
            {
                FromStates = { ContractStatus.Active, ContractStatus.AboutToExpire },
                ToStates = { ContractStatus.Expired },
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    e.Status = ContractStatus.Expired;
                    if(e.NotificationOnStatusChange)
                        e.PersonInCharge.ForEach(u => e.NotifyAll(u, (avoidSendMail) => e.CreateAlert(ContractAlert.ContractExpired, textArguments: new[] { ((DateOnly)ExpirationDate(e)!).ToString("dd.MM.yyyy") }, recipient: u, groupTarget: e.ToLite(), avoidSendMail: avoidSendMail)));
                    e.Save();
                },
            }.Register();

            new Delete(ContractOperation.Delete)
            {
                FromStates = { ContractStatus.Deactivated },
                Delete = (e, _) =>
                {
                    var pas = Database.RetrieveAll<ProductActivationEntity>().Where(pa => e.Products.Any(p => p.Id == pa.Product.Id)).ToList();
                    pas.ForEach(pa => pa.Delete());

                    var cd = Database.RetrieveAll<ContractDocumentEntity>().Where(d => d.Contract.Is(e)).ToList();
                    cd.ForEach(d => d.Delete());

                    if (e.NotificationOnStatusChange)
                        e.PersonInCharge.ForEach(u => e.NotifyAll(u, (avoidSendMail) => e.CreateAlert(ContractAlert.ContractRemoved, recipient: u, groupTarget: e.ToLite(), avoidSendMail: avoidSendMail)));
                    e.Delete();
                }
            }.Register();

        }
    }

    public static string ExpirationDateString(ContractEntity c)
    {
        if ((c.ContractType == ContractType.Subscription || c.ContractType == ContractType.VolumeLicensing) && c.PaymentInterval == null)
            return "N/A";
        else if (c.PaymentInterval == null || c.Status == ContractStatus.Draft || c.RunTime == null)
            return "N/A";

        DateOnly startDate = (DateOnly)(c.PurchaseDateEqualsStartDate ? c.OrderDate : c.StartDate!.Value)!;
        DateOnly today = DateTime.Today.ToDateOnly();
        DateOnly exDate = startDate;
        DateOnly checkDate = startDate;
        do
        {
            exDate = exDate.AddMonths((int)c.RunTime!);
            checkDate = c.TerminationPeriodUnit switch
            {
                TerminationPeriodUnit.Day => exDate.AddDays(((int)c.TerminationPeriod!) * -1),
                TerminationPeriodUnit.Week => exDate.AddDays(((int)c.TerminationPeriod! * 7) * -1),
                TerminationPeriodUnit.Month => exDate.AddMonths(((int)c.TerminationPeriod!) * -1),
                TerminationPeriodUnit.Year => exDate.AddYears(((int)c.TerminationPeriod!) * -1),
                _ => throw new Exception($"Not expected TerminationPeriodUnit:{c.TerminationPeriodUnit}")
            };

        } while (checkDate < today);
        return checkDate.ToString();
    }

    public static DateOnly? ExpirationDate(ContractEntity c)
    {
        if ((c.ContractType == ContractType.Subscription || c.ContractType == ContractType.VolumeLicensing) && c.PaymentInterval == null)
            throw new ApplicationException(ContractMessage.ContractCantExpireBecauseThereIsNoPaymentInterval.NiceToString() + ", " + c.ToString());

        if (c.Status == ContractStatus.Draft || c.RunTime == null)
            return null;

        DateOnly startDate = (DateOnly)(c.PurchaseDateEqualsStartDate ? c.OrderDate : c.StartDate!.Value)!;
        DateOnly today = DateTime.Today.ToDateOnly();
        DateOnly exDate = startDate;
        DateOnly checkDate = startDate;
        do
        {
            exDate = exDate.AddMonths((int)c.RunTime!);
            checkDate = c.TerminationPeriodUnit switch
            {
                TerminationPeriodUnit.Day => exDate.AddDays(((int)c.TerminationPeriod!) * -1),
                TerminationPeriodUnit.Week => exDate.AddDays(((int)c.TerminationPeriod! * 7) * -1),
                TerminationPeriodUnit.Month => exDate.AddMonths(((int)c.TerminationPeriod!) * -1),
                TerminationPeriodUnit.Year => exDate.AddYears(((int)c.TerminationPeriod!) * -1),
                _ => throw new Exception($"Not expected TerminationPeriodUnit:{c.TerminationPeriodUnit}")
            };

        } while (checkDate < today);
        return checkDate;
    }

    public static void ValidateExpirationDate(ContractEntity c)
    {
        if (c.Status == ContractStatus.Draft && (c.ContractType == ContractType.Subscription || c.ContractType == ContractType.VolumeLicensing))
        {
            if (c.RenewType.HasValue && c.PaymentInterval.HasValue && c.RunTime.HasValue && c.TerminationPeriod.HasValue)
            {
                var ed = ExpirationDate(c);
                var sd = c.CalculateStartDate().ToDateTimeExact("dd.MM.yyyy").ToDateOnly();
                if (ed < sd)
                    throw new ApplicationException(ContractMessage.ExpirationDate0IsOlderThanStartDate1.NiceToString(ed, sd));
            }
            else
                return;
        }
        else if (c.Status != ContractStatus.Draft && (c.ContractType == ContractType.Subscription || c.ContractType == ContractType.VolumeLicensing))
        {
            var ed = ExpirationDate(c);
            var sd = c.CalculateStartDate().ToDateTimeExact("dd.MM.yyyy").ToDateOnly();
            if (ed < sd)
                throw new ApplicationException(ContractMessage.ExpirationDate0IsOlderThanStartDate1.NiceToString(ed, sd));
        }
    }

    public static bool CanExpire(this ContractEntity c) => (c.ContractType == ContractType.Subscription || c.ContractType == ContractType.VolumeLicensing) && c.Status != ContractStatus.Expired && c.Status != ContractStatus.Deactivated;

    public static void NotifyAll(this ContractEntity contract, Lite<UserEntity> user, Func<bool, AlertEntity?> createAlert)
    {
        if (contract.NotificationViaEmail)
        {
            AlertEntity? firstAlert = null;
            if (firstAlert == null)
                firstAlert = createAlert(true);
            else
                createAlert(true);

            var urlLeft = EmailLogic.Configuration.UrlLeft;
            using (AuthLogic.Disable())
            {
                var from = Database.Retrieve<EmailSenderConfigurationEntity>(1).DefaultFrom;
                var mail = new EmailMessageEntity
                {
                    Recipients = { new EmailRecipientEmbedded { Kind = EmailRecipientKind.To, EmailAddress = user.InDB(u => u.EmailOwnerData.Email)! } },
                    Subject = firstAlert!.Title,
                    IsBodyHtml = true,
                    From = from!,
                    Body = new BigStringEmbedded
                    {
                        Text = AlertLogic.AlertNotificationMail.GetAlertText(firstAlert!).Value +
                        $"""<p>{(AlertMessage.PleaseVisit0.NiceToString($"""<a href="{urlLeft}">{urlLeft}</a>"""))}</p>"""
                    }
                };
                EmailLogic.SendMail(mail);
            }
        }
        else
        {
            createAlert(false);
        }
    }
}
