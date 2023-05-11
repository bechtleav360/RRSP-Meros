using Signum.Alerts;
using Signum.Authorization;
using Signum.Authorization.Rules;
using Signum.Engine.Sync;
using Signum.Files;
using Signum.Mailing;
using Signum.Processes;
using Signum.Scheduler;
using Signum.Utilities.Reflection;

namespace Meros.License;

public static class LicenseLogic
{
    [AutoExpressionField]
    public static string ConcatenatedPersonInCharge(this LicenseEntity le) => As.Expression(() => le.PersonInCharge.ToString(", "));

    //TODO: Adapt to new LicenseProduct with different Products
    [AutoExpressionField]
    public static string ComputeUsage(this LicenseProductEntity lpe) => As.Expression(() => (lpe.License.Entity.LicenseType.IsForAllUsers) ? "" : $"{lpe.LicensekeyForUsers.Count} / {lpe.Quantity}");


    public static void Start(SchemaBuilder sb, IFileTypeAlgorithm licenseInvestFileFolder, IFileTypeAlgorithm licenseKeyFolder)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<LicenseEntity>()
               .WithVirtualMList(l => l.Products, p => p.License)
               .WithQuery(() => DynamicQueryCore.FromSelector((LicenseEntity e) => new
               {
                    Entity = e,
                    e.Id,
                    e.Name,
                    ResponsiblePersons = e.ConcatenatedPersonInCharge(),
                    e.Issuer,
                    e.OrderDate,
                    e.ExpirationDate,
                    e.RenewType,
                    e.LicenseType,
                })
                .ColumnDisplayName(a => a.ResponsiblePersons, () => LicenseMessage.PersonInCharge.NiceToString())
                );

            sb.Include<LicenseIssuerEntity>()
               .WithSave(LicenseIssuerOperation.Save)
               .WithDelete(LicenseIssuerOperation.Delete)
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

            sb.Include<LicenseInvoiceEntity>()
               .WithSave(LicenseInvoiceOperation.Save)
               .WithDelete(LicenseInvoiceOperation.Delete)
               .WithQuery(() => e => new
               {
                   Entity = e,
                   e.Id,
                   e.InvoiceDate,
                   e.PaymentMode,
                   e.InvoicePrice,
                   e.License,
                   e.Status,
               });

            new Graph<LicenseInvoiceEntity>.ConstructFrom<LicenseEntity>(LicenseInvoiceOperation.CreateInvoiceFromLicense)
            {
                Construct = (l, _) => new LicenseInvoiceEntity
                {
                    License = l.ToLite(),
                    InvoiceDate = Clock.Today,
                    PaymentMode = l.NextPaymentMode!,
                    InvoicePrice = l.NextInvoicePrice,
                }
            }.Register();

            sb.Include<LicenseTypeEntity>()
               .WithSave(LicenseTypeOperation.Save)
               .WithDelete(LicenseTypeOperation.Delete)
               .WithQuery(() => e => new
               {
                   Entity = e,
                   e.Id,
                   e.Designation,
                   e.HasMultipleKeys,
                   e.IsForAllUsers,
               });

            sb.Include<LicenseUseCaseEntity>()
               .WithSave(LicenseUsecaseOperation.Save)
               .WithDelete(LicenseUsecaseOperation.Delete)
               .WithQuery(() => e => new
               {
                   Entity = e,
                   e.Id,
                   e.Designation,
               });

            sb.Include<PaymentModeEntity>()
              .WithSave(PaymentModeOperation.Save)
              .WithDelete(PaymentModeOperation.Delete)
              .WithQuery(() => e => new
              {
                  Entity = e,
                  e.Id,
                  e.Designation,
              });

            sb.Include<LicenseProductEntity>()
             .WithQuery(() => DynamicQueryCore.FromSelector((LicenseProductEntity e) => new
             {
                 Entity = e,
                 e.Id,
                 e.Name,
                 e.Quantity,
                 Usage = e.ComputeUsage(),
                 e.License,
                 
             })
             .ColumnDisplayName(a => a.Usage, () => LicenseMessage.InUsage.NiceToString())
             );

            LicenseGraph.Register();
            LicenseInvoiceGraph.Register();

            FileTypeLogic.Register(LicenseFileType.LicenseKeyFileType, licenseInvestFileFolder);
            FileTypeLogic.Register(LicenseFileType.LicenseInvestFileType, licenseKeyFolder);

            SimpleTaskLogic.Register(LicenseTask.ExpireOrRenewLicenses, (ScheduledTaskContext ctx) =>
            {
                var pkg = new PackageEntity();

                var expires = Database.Query<LicenseEntity>().Where(le => le.Status == LicenseStatus.Active  && Clock.Today < le.ExpirationDate && le.ExpirationDate < Clock.Today.AddDays(AutoToExpireDays)).ToList();
                pkg.CreateLines(expires);
                var automaticRenews = Database.Query<LicenseEntity>().Where(le => (le.Status == LicenseStatus.Active || le.Status == LicenseStatus.AboutToExpire) && le.ExpirationDate <= Clock.Today).ToList();
                pkg.CreateLines(automaticRenews);

                return ProcessLogic.Create(LicenseProcessAlgorithm.ExpireOrRenewLicenses, pkg).Execute(ProcessOperation.Execute).ToLite();
            });

            ProcessLogic.Register(LicenseProcessAlgorithm.ExpireOrRenewLicenses, new ExpireOrRenewLicensesAlgorithm());

            AlertLogic.RegisterAlertType(LicenseAlert.LicenseCreated, LicenseAlertMessage.License0WasCreated);
            AlertLogic.RegisterAlertType(LicenseAlert.LicenseDeactivated, LicenseAlertMessage.License0WasDeactivated);
            AlertLogic.RegisterAlertType(LicenseAlert.LicenseReactivated, LicenseAlertMessage.License0WasReactivated);
            AlertLogic.RegisterAlertType(LicenseAlert.LicenseAboutToExpire, LicenseAlertMessage.License0WillExpireOn1);
            AlertLogic.RegisterAlertType(LicenseAlert.LicenseAboutToRenew, LicenseAlertMessage.License0WillBeAutomaticallyRenewedOn1);
            AlertLogic.RegisterAlertType(LicenseAlert.LicenseExpired, LicenseAlertMessage.License0HasExpiredOn1);
            AlertLogic.RegisterAlertType(LicenseAlert.LicenseManuallyRenewed, LicenseAlertMessage.License0HasBeenManuallyRenewed);
            AlertLogic.RegisterAlertType(LicenseAlert.LicenseAutomaticallyRenewed, LicenseAlertMessage.License0HasBeeAutomaticallyRenewed);
            AlertLogic.RegisterAlertType(LicenseAlert.RemovedUserFromLicense, LicenseAlertMessage.YouHaveBeenRemovedFromLicense0);
        }
    }

    static int AutoToExpireDays = 30; 

    public class ExpireOrRenewLicensesAlgorithm : IProcessAlgorithm
    {
        public virtual void Execute(ExecutingProcess executingProcess)
        {
            PackageEntity package = (PackageEntity)executingProcess.Data!;

            var args = package.GetOperationArgs();

            executingProcess.ForEachLine(package.Lines().Where(a => a.FinishTime == null), line =>
            {
                var license = (LicenseEntity)line.Target;
                if(license.ExpirationDate <= Clock.Today)
                {
                    if (license.RenewType ==  LicenseRenewType.AutomaticRenew)
                        license.Execute(LicenseOperation.AutomaticRenew);
                    else
                        license.Execute(LicenseOperation.MarkAsExpired);
                }
                else if (license.ExpirationDate < Clock.Today.AddDays(AutoToExpireDays))
                {
                    license.Execute(LicenseOperation.MarkAsAboutToExpire);
                }
                else
                {
                    throw new InvalidOperationException("Unexpected Expiration Date " + license.ExpirationDate);
                }
                
                line.FinishTime = Clock.Now;
                line.Save();
            });
        }
    }

    public class LicenseInvoiceGraph : Graph<LicenseInvoiceEntity, LicenseInvoiceStatus>
    {
        public static void Register()
        {
            GetState = f => f.Status;

            new Execute(LicenseInvoiceOperation.Validate)
            {
                FromStates = { LicenseInvoiceStatus.Draft },
                ToStates = { LicenseInvoiceStatus.Validated },
                Execute = (a, _) =>
                {
                    a.Status = LicenseInvoiceStatus.Validated;
                },
            }.Register();

            new Execute(LicenseInvoiceOperation.BackToDraft)
            {
                FromStates = { LicenseInvoiceStatus.Validated },
                ToStates = { LicenseInvoiceStatus.Draft },
                Execute = (a, _) =>
                {
                    a.Status = LicenseInvoiceStatus.Draft;
                },
            }.Register();
        }
    }

    public class LicenseGraph : Graph<LicenseEntity, LicenseStatus>
    {

        public static void Register()
        {
            GetState = f => f.Status;

            new Execute(LicenseOperation.Save)
            {
                FromStates = { LicenseStatus.Active, LicenseStatus.AboutToExpire, LicenseStatus.Expired },
                ToStates = { LicenseStatus.Active, LicenseStatus.AboutToExpire, LicenseStatus.Expired },
                CanBeNew = true,
                CanBeModified = true,
                Execute = (lic, _) =>
                {
                    if (lic.LicenseKeyValue == null && lic.LicenseKeyFile == null)
                        throw new InvalidOperationException(LicenseMessage.YouMustUploadAKeyFileOrAKeyValue.NiceToString());

                    var oldLicense = lic.IsNew ? null : lic.ToLite().Retrieve();



                    if (lic.IsNew || lic.InDB(a => new { a.RenewType, a.RenewIn, a.ExpirationDate, a.NextInvoicePrice, a.NextPaymentMode })
                    .Equals(new { lic.RenewType, lic.RenewIn, lic.ExpirationDate, lic.NextInvoicePrice, lic.NextPaymentMode })
                    )
                    {

                        lic.Save();
                        if (lic.RenewType == LicenseRenewType.AutomaticRenew)
                            using (OperationLogic.AllowSave<LicenseInvoiceEntity>())
                            {
                                CreateFuture(lic).SaveList();
                            }

                        if (!lic.DoNotNotify)
                            UsersToNotify(lic).ForEach(u => lic.CreateAlert(LicenseAlert.LicenseCreated, textArguments: new[] { lic.Name }, recipient: u));
                    }

                    if (oldLicense != null)
                        Synchronizer.Synchronize(
                              newDictionary: lic.Products.SelectMany(p => p.LicensekeyForUsers, (p, lu) => new { Product = p, lu.User, lu.Licensekey }).ToDictionary(a => a),
                              oldDictionary: oldLicense.Products.SelectMany(p => p.LicensekeyForUsers, (p, lu) => new { Product = p, lu.User, lu.Licensekey }).ToDictionary(a => a),
                              createNew: (k, n) =>
                              {
                                  new UserAddedToLicenseEmailModel(lic, n.Licensekey, n.User, n.Product.ToLite()).SendMailAsync();
                              },
                              removeOld: (k, o) =>
                              {
                                  new UserRemovedFromLicenseEmailModel(lic, o.Licensekey, o.User, o.Product.ToLite()).SendMailAsync();
                              },
                              merge: (k, n, o) =>
                              {

                              });
                }
            }.Register();

            new Execute(LicenseOperation.Deactivate)
            {
                FromStates = { LicenseStatus.Active, LicenseStatus.AboutToExpire, LicenseStatus.Expired },
                ToStates = { LicenseStatus.Deactivated },
                Execute = (a, _) =>
                {
                    a.Status = LicenseStatus.Deactivated;
                    if (!a.DoNotNotify)
                        UsersToNotify(a).ForEach(u => a.CreateAlert(LicenseAlert.LicenseDeactivated, textArguments: new[] { a.Name }, recipient: u));
                },
            }.Register();
            
            new Execute(LicenseOperation.Reactivate)
            {
                FromStates = { LicenseStatus.Deactivated },
                ToStates = { LicenseStatus.Active },
                Execute = (a, _) => 
                {
                    a.Status = LicenseStatus.Active;
                    if (!a.DoNotNotify)
                        UsersToNotify(a).ForEach(u => a.CreateAlert(LicenseAlert.LicenseReactivated, textArguments: new[] { a.Name }, recipient: u));
                },
            }.Register();
            
            new Execute(LicenseOperation.MarkAsAboutToExpire)
            {
                FromStates = { LicenseStatus.Active },
                ToStates = { LicenseStatus.AboutToExpire },
                Execute = (a, _) =>
                {
                    a.Status = LicenseStatus.AboutToExpire;
                    if (!a.DoNotNotify)
                    {
                        UsersToNotify(a).ForEach(u => a.CreateAlert(LicenseAlert.LicenseAboutToExpire, textArguments: new[] { a.Name, a.ExpirationDate!.Value.ToShortDateString() }, recipient: u));
                        new LicenseAboutToExpireEmailModel(a).SendMailAsync();
                    }
                },
            }.SetMaxAutomaticUpgrade(OperationAllowed.None).Register();
            
            new Execute(LicenseOperation.MarkAsExpired)
            {
                FromStates = { LicenseStatus.Active, LicenseStatus.AboutToExpire},
                ToStates = { LicenseStatus.Expired },
                Execute = (a, _) =>
                {
                    a.Status = LicenseStatus.Expired; if (!a.DoNotNotify)
                    {
                        UsersToNotify(a).ForEach(u => a.CreateAlert(LicenseAlert.LicenseExpired, textArguments: new[] { a.Name, a.ExpirationDate!.Value.ToShortDateString() }, recipient: u));
                        new LicenseExpiredEmailModel(a).SendMailAsync();
                    }
                },
            }.SetMaxAutomaticUpgrade(OperationAllowed.None).Register();

            new Execute(LicenseOperation.AutomaticRenew)
            {
                CanExecute = a => a.RenewType.ShouldBe(ReflectionTools.GetPropertyInfo(()=> a.RenewType).NiceName(), LicenseRenewType.AutomaticRenew),
                FromStates = { LicenseStatus.Active, LicenseStatus.AboutToExpire, LicenseStatus.Expired },
                ToStates = { LicenseStatus.Active },
                Execute = (a, _) =>
                {
                    CompleteFuture(a);
                    a.ExpirationDate = a.ExpirationDate!.Value.AddMonths(a.RenewIn!.Value);
                    a.Status = LicenseStatus.Active;
                    if (!a.DoNotNotify)
                    {
                        UsersToNotify(a).ForEach(u => a.CreateAlert(LicenseAlert.LicenseAutomaticallyRenewed, textArguments: new[] { a.Name }, recipient: u));
                        new LicenseAutomaticallyRenewedEmailModel(a).SendMailAsync();
                    }
                },
            }.SetMaxAutomaticUpgrade(OperationAllowed.None).Register();

            new Execute(LicenseOperation.ManualRenew)
            {
                CanExecute = a => a.RenewType.ShouldBe(ReflectionTools.GetPropertyInfo(() => a.RenewType).NiceName(), LicenseRenewType.ManualRenew),
                FromStates = { LicenseStatus.Active, LicenseStatus.AboutToExpire, LicenseStatus.Expired},
                ToStates = { LicenseStatus.Active },
                Execute = (a, args) =>
                {
                    if (args.GetArg<bool>())
                    {
                        CreateValidatedInvoice(a);
                        RecreateFuture(a);
                    }

                    a.ExpirationDate = a.ExpirationDate!.Value.AddMonths(a.RenewIn!.Value);
                    a.Status = LicenseStatus.Active;
                    if (!a.DoNotNotify)
                        UsersToNotify(a).ForEach(u => a.CreateAlert(LicenseAlert.LicenseManuallyRenewed, textArguments: new[] { a.Name }, recipient: u));
                },
            }.Register();

            List<Lite<UserEntity>> UsersToNotify(LicenseEntity license) => license.PersonInCharge.Where(u => !u.Is(UserEntity.Current)).ToList();
        }

        private static void CreateValidatedInvoice(LicenseEntity le)
        {
            using (OperationLogic.AllowSave<LicenseInvoiceEntity>())
            {
                new LicenseInvoiceEntity
                {
                    InvoiceDate = (DateOnly)le.ExpirationDate!,
                    InvoicePrice = CalculateInvoicePrice(le),
                    PaymentMode = le.NextPaymentMode!,
                    License = le.ToLiteFat(),
                    Status = LicenseInvoiceStatus.Validated,
                }.Save();
            }
        }
        private static List<LicenseInvoiceEntity> CreateFuture(LicenseEntity le)
        {
            var today = Clock.Today;

            var lastInvoice = Database.Query<LicenseInvoiceEntity>().Where(l => l.License.Is(le.ToLite()) && l.InvoiceDate < today).OrderBy(l => l.InvoiceDate).LastOrDefault();

            DateOnly lastDate = le.OrderDate.AddMonths(le.RenewIn!.Value);
            if (lastInvoice == null)
            {
                while (lastDate <= today)
                    lastDate = lastDate.AddMonths(le.RenewIn!.Value);

            }
            else
                lastDate = lastInvoice!.InvoiceDate.AddMonths(le.RenewIn!.Value);

            List<LicenseInvoiceEntity> futureLicenses = new List<LicenseInvoiceEntity>();
            DateOnly finalDate = today.AddYears(2);
            while (lastDate < finalDate)
            {
                futureLicenses.Add(new LicenseInvoiceEntity
                {
                    InvoiceDate = lastDate,
                    InvoicePrice = CalculateInvoicePrice(le),
                    PaymentMode = le.NextPaymentMode!,
                    Status = LicenseInvoiceStatus.Draft,
                    License = le.ToLiteFat(),
                });
                lastDate = lastDate.AddMonths(le.RenewIn!.Value);
            }
            return futureLicenses;
        }

        private static void RecreateFuture(LicenseEntity le)
        {
            List<LicenseInvoiceEntity> futureInvoices = Database.Query<LicenseInvoiceEntity>().Where(l => 
                                                        l.License.Is(le.ToLite()) && 
                                                        l.InvoiceDate >= Clock.Today &&
                                                        l.Status == LicenseInvoiceStatus.Draft
                                                        ).ToList();
            futureInvoices.ForEach(l => l.Delete());
            using (OperationLogic.AllowSave<LicenseInvoiceEntity>())
            {
                CreateFuture(le).SaveList();
            }
        }

        private static void CompleteFuture(LicenseEntity le)
        {
            DateOnly maxInvoiceDate = Database.Query<LicenseInvoiceEntity>().Where(l => l.License.Is(le.ToLite()) && l.InvoiceDate > Clock.Today).Max(l => (DateOnly?)l.InvoiceDate) ?? Clock.Today;
            using (OperationLogic.AllowSave<LicenseInvoiceEntity>())
            {
                CreateFuture(le).Where(l => l.InvoiceDate > maxInvoiceDate).SaveList();
            }
        }

        private static decimal CalculateInvoicePrice(LicenseEntity le)
        {
            decimal price = le.NextInvoicePrice ?? 0;
            if (le.IsPricePerUser)
            {
                int userCount = Database.Query<LicenseProductEntity>().Where(lp => lp.License.Is(le.ToLite())).Select(lp => lp.LicensekeyForUsers.Count).Sum();
                price = price * userCount;
            }
            return price;
        }
    }
}
