using Meros.PlanningWork.DayPlan;
using Meros.Project;
using Meros.Project.Orders;
using Meros.Tasks;
using Meros.WorkLogs;
using Signum.Alerts;
using Signum.Authorization;
using Signum.Authorization.AzureAD;
using Signum.Engine.Sync;
using Signum.Files;
using Signum.Mailing;
using Signum.Mailing.Templates;
using Signum.UserAssets.Queries;
using Signum.Utilities.Reflection;
using System.Globalization;
using static Signum.Alerts.AlertLogic;

namespace Meros.PlanningWork.Absence;

public static class AbsenceTimeLogic
{
    static Func<Lite<UserEntity>?> getHRSupervisor = null!;
    public static Lite<UserEntity>? HRSupervisor
    {
        get { return getHRSupervisor(); }
    }

    static Func<string?> getAbsenceEmailAddress = null!;
    public static string? AbsenceEmailAddress
    {
        get { return getAbsenceEmailAddress(); }
    }

    static Func<Lite<TaskEntity>?> getAbsenceTimeTask = null!;
    public static Lite<TaskEntity>? AbsenceTimeTask
    {
        get { return getAbsenceTimeTask(); }
    }

    [AutoExpressionField]
    public static string? AbsenceTime(this MemberEntity e) =>
        As.Expression(() => Database.Query<AbsenceTimeEntity>().DisableQueryFilter().Where(a => a.User.Is(e.User) && a.State != AbsenceTimeState.Deleted &&
            a.StartDate <= Clock.Now.ToDateOnly() && a.EndDate >= Clock.Now.ToDateOnly()).Select(a => a == null ? null : a.ToString()).FirstOrDefault());

    [AutoExpressionField]
    public static string AbsenceDuration(this AbsenceTimeEntity e) =>
        As.Expression(() => e.StartDate == e.EndDate ? AbsenceTimeMessage.Today.NiceToString() : AbsenceTimeMessage._0Days.NiceToString(e.EndDate.DayNumber - e.StartDate.DayNumber));

    public static void Start(SchemaBuilder sb, 
        Func<Lite<UserEntity>?> getHRSupervisorConfig,
        Func<Lite<TaskEntity>?> getAbsenceTimeTaskConfig, 
        Func<string?> getAbsenceEmailAddressConfig)
    {
        if (sb.AlreadyDefined(MethodBase.GetCurrentMethod()))
            return;

        MixinDeclarations.AssertDeclared(typeof(TaskEntity), typeof(TaskAbsenceMixin));

        getHRSupervisor = getHRSupervisorConfig;

        getAbsenceTimeTask = getAbsenceTimeTaskConfig;

        getAbsenceEmailAddress = getAbsenceEmailAddressConfig;

        sb.Include<AbsenceTimeEntity>()
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.User,
                e.StartDate,
                e.EndDate,
                e.State,
                e.Type,
            });

        AbsenceTimeGraph.Register();

        QueryLogic.Expressions.Register((AbsenceTimeEntity e) => e.AbsenceDuration());
        QueryLogic.Expressions.Register((MemberEntity e) => e.AbsenceTime());

        RegisterAlertType(AbsenceTimeAlert.AbsenceTimeCreated, AbsenceTimeAlertMessage._0IsAbsenceFrom1To2);

        RegisterAlertType(AbsenceTimeAlert.AbsenceTimeDeleted, AbsenceTimeAlertMessage._0DeletedTheAbsenceFrom1To2);

        EmailModelLogic.RegisterEmailModel<AbsenceEmailModel>(() => new EmailTemplateEntity
        {
            DisableAuthorization = true,
            MessageFormat = EmailMessageFormat.HtmlComplex,

            Messages = CultureInfoLogic.ForEachCulture(culture => new EmailTemplateMessageEmbedded(culture)
            {
                Text = $@"
        <p>Guten Tag,</p>
        <br />
        <p>hiermit melde ich mich bis einschließlich @[EndDate] krank.</p>
        <p>Name: \t@[User]</p>
        <p>Personalnummer: \t@[User.PersonnelNumber]</p>
        <br />
        <!--@if[m:AdditionalNote!=null]--> 
        <p>Bemerkung: @[m:AdditionalNote]</p>
        <!--@endif-->
        <br />
        <p>Mit freundlichen Grüßen</p> 
        <br />
        <p>@[g:Signature]</p>",
                Subject = "Krankmeldung @[User] PersNr. @[User.PersonnelNumber]",                    
            }).ToMList()
        });
    }

    public class AbsenceTimeGraph : Graph<AbsenceTimeEntity, AbsenceTimeState>
    {
        public static void Register()
        {
            GetState = f => f.State;

            new Construct(AbsenceTimeOperation.Create)
            {
                ToStates = { AbsenceTimeState.New },

                Construct = (_) => new AbsenceTimeEntity
                {
                    User = UserEntity.Current,
                    StartDate = Clock.Now.ToDateOnly(),
                    EndDate = Clock.Now.ToDateOnly(),
                }
            }.Register();

            new Execute(AbsenceTimeOperation.Save)
            {
                FromStates = { AbsenceTimeState.New },
                ToStates = { AbsenceTimeState.Saved },
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => 
                {                    
                    if(Database.Query<AbsenceTimeEntity>().Any(a => a.User.Is(e.User) && a.State == AbsenceTimeState.Saved && a.StartDate <= e.EndDate && a.EndDate >= e.StartDate))
                        throw new InvalidOperationException(AbsenceTimeMessage.IsOverlappingWithOtherAbsenceTime.NiceToString());

                    if(e.Type != AbsenceTimeType.Other && AbsenceTimeTask == null)
                        throw new InvalidOperationException(AbsenceTimeMessage.AbsenceTimeTaskIsNotConfigured.NiceToString());

                    e.State = AbsenceTimeState.Saved;
                    e.Save();

                    var workLogs = Database.Query<WorkLogEntity>()
                        .Where(wl => wl.User.Is(e.User) && wl.Date >= e.StartDate && wl.Date <= e.EndDate && wl.Task.Is(AbsenceTimeTask))
                        .ToList();

                    e.StartDate.To(e.EndDate.AddDays(1)).Where(d => d.DayOfWeek != DayOfWeek.Saturday && d.DayOfWeek != DayOfWeek.Sunday).ToList().ForEach(d =>
                    {
                        if (!workLogs.Any(wl => wl.Date == d))
                        {
                            new WorkLogEntity
                            {
                                User = e.User,
                                CreationDate = Clock.Now,
                                Task = e.Type == AbsenceTimeType.Other ? e.Task! : AbsenceTimeTask!,
                                Date = d,
                                StartTime = TimeOnly.Parse(e.IsHalfDay && e.HalfDay == HalfDayType.Afternoon ? "12:00" : "8:00"),
                                EndTime = TimeOnly.Parse(e.IsHalfDay && e.HalfDay == HalfDayType.Morning ? "12:00" : "16:00"),
                                Comment = e.Type == AbsenceTimeType.Other ? e.Comment! : AbsenceTimeTask!.Retrieve().Mixin<TaskWorkLogMixin>().CommentList?.Split("\n")[(int)e.Type!.Value] ?? e.Type!.NiceToString(),
                                CreatedByAbsenceTime = true,
                            }.Execute(WorkLogOperation.Save);
                        }
                    });

                    SyncPlans(e);

                    var user = e.User.Retrieve();
                    user.Projects().Where(p => p.State == DomainState.Active).ToList().ForEach(project => user.CreateAlert(AbsenceTimeAlert.AbsenceTimeCreated,
                        textArguments: new[] { e.User.ToString(), e.StartDate.ToString("D", CultureInfo.CurrentCulture), e.EndDate.ToString("D", CultureInfo.CurrentCulture)},

                        recipient: project.Manager, groupTarget: project.ToLite()));
                },
            }.Register();

            new Execute(AbsenceTimeOperation.SendEmail)
            {
                FromStates = { AbsenceTimeState.Saved },
                ToStates = { AbsenceTimeState.Sent},
                CanExecute = e => e.Type == AbsenceTimeType.Illness ? null : AbsenceTimeMessage.IllnessIsNotChecked.NiceToString(),
                Execute = (e, args) =>
                {
                    var model = args.GetArg<AbsenceTimeEmailModel>() ?? throw new InvalidOperationException(AbsenceTimeMessage.AbsenceEmailRequiredDataIsNotSet.NiceToString());

                    if (AbsenceEmailAddress == null)
                        throw new ApplicationException(AbsenceTimeMessage.AbsenceEmailAddressIsNotConfigured.NiceToString());

                    if (HRSupervisor == null)
                        throw new ApplicationException(AbsenceTimeMessage.HRSupervisorEmailIsNotConfigured.NiceToString());

                    using (AuthLogic.Disable())
                    using (SignumTokenCredentials.OverrideAuthenticationProvider(model.AccessToken))
                    {
                        var recipients = new List<EmailRecipientEmbedded>
                        {
                            new EmailRecipientEmbedded { Kind = EmailRecipientKind.To, EmailAddress = AbsenceEmailAddress},
                            new EmailRecipientEmbedded { Kind = EmailRecipientKind.Cc, EmailOwner = HRSupervisor, EmailAddress = HRSupervisor.Retrieve().Email! },
                            new EmailRecipientEmbedded { Kind = EmailRecipientKind.Cc, EmailOwner = e.User, EmailAddress = e.User.Retrieve().Email! }
                        };
                        model.AdditionalRecipients.ForEach(p => recipients.Add(new EmailRecipientEmbedded { Kind = EmailRecipientKind.Cc, EmailOwner = p, EmailAddress = p.Retrieve().Email! }));
                        
                        var emailModel = new AbsenceEmailModel(e, recipients, model.AdditionalNote);

                        var emails = emailModel.CreateEmailMessage( CultureInfo.GetCultureInfo("de-DE")).ToList();
                        
                        emails.ForEach(email =>
                        {
                            if (model.Attachment != null)
                                email.Attachments.AddRange(new EmailAttachmentEmbedded
                                {
                                    File = new FilePathEmbedded(AttachmentFileType.Attachment, model.Attachment.FileName, model.Attachment.BinaryFile)
                                });

                            email.SendMail();
                            email.Delete();
                        });
                    }

                    e.State = AbsenceTimeState.Sent;

                    e.HRSupervisor = HRSupervisor;
                    e.AdditionalRecipients = model.AdditionalRecipients.ToMList();

                    e.EmailSentAt = Clock.Now;

                    e.Save();
                },
            }.Register();

            new Execute(AbsenceTimeOperation.Delete)
            {
                FromStates = { AbsenceTimeState.Saved},
                ToStates = { AbsenceTimeState.Deleted},
                Execute = (e, _) =>
                {
                    e.State = AbsenceTimeState.Deleted;
                    e.Save();
                    
                    Database.Query<WorkLogEntity>()
                        .Where(wl => wl.User.Is(e.User) && wl.Date >= e.StartDate && wl.Date <= e.EndDate && wl.CreatedByAbsenceTime)
                        .UnsafeDelete();

                    Database.Query<DayPlanEntity>()
                    .Where(dp => dp.User.Is(e.User) && dp.Date >= e.StartDate && dp.Date <= e.EndDate)
                    .ToList()
                    .ForEach(dp => 
                    {
                        dp.OtherAbsenceTime = 0;
                        dp.Execute(DayPlanOperation.Save);
                    });

                    var user = e.User.Retrieve();
                    user.Projects().Where(p => p.State == DomainState.Active).ToList().ForEach(project => user.CreateAlert(AbsenceTimeAlert.AbsenceTimeDeleted,
                        textArguments: new[] { e.User.ToString(), e.StartDate.ToString("D", CultureInfo.CurrentCulture), e.EndDate.ToString("D", CultureInfo.CurrentCulture) },
                        recipient: project.Manager, groupTarget: project.ToLite()));
                },
            }.Register();
        }
    }

    public static void SyncPlans(AbsenceTimeEntity e)
    {
        var current = Database.Query<DayPlanEntity>().Where(dp => dp.User.Is(e.User) && dp.Date >= e.StartDate && dp.Date <= e.EndDate).ToList();

        var availableTime = e.User.InDB(u => (decimal?)u.Mixin<UserWorkLogMixin>().Contract!.Entity.AverageWorkDay);

        if (availableTime == null)
            throw new InvalidOperationException(ValidationMessage._0IsNotSetIn1.NiceToString(ReflectionTools.GetPropertyInfo((UserWorkLogMixin m) => m.Contract), e.User));

        var should = e.StartDate.To(e.EndDate.AddDays(1))
            .Where(d => d.DayOfWeek != DayOfWeek.Saturday && d.DayOfWeek != DayOfWeek.Sunday)
            .Select(d => new DayPlanEntity
        {
            User = e.User,
            Date = d,
            IsHolidayFromCalendar = false,
            OtherAbsenceTime = e.IsHalfDay ?  availableTime.Value / 2 : availableTime.Value,
            AvailableTime = availableTime.Value,
        }).ToList();

        using (Transaction tr = new Transaction())
        {
            Synchronizer.Synchronize(
                newDictionary: should.ToDictionary(n => n.Date),
                oldDictionary: current.ToDictionary(o => o.Date),

                createNew: (k, n) =>
                {
                    n.Execute(DayPlanOperation.Save);
                },

                removeOld: (k, o) =>
                {
                    o.OtherAbsenceTime = 0;
                    o.Execute(DayPlanOperation.Save);
                },

                merge: (k, n, o) =>
                {
                    if(!o.IsHolidayFromCalendar)
                    {
                        o.OtherAbsenceTime = o.AvailableTime;
                        o.DomainPlans.Clear();
                    }
                    o.Execute(DayPlanOperation.Save);
                });

            tr.Commit();
        }
    }
}

public class AbsenceEmailModel : EmailModel<AbsenceTimeEntity>
{
    public string? AdditionalNote { get; set; }
    public List<EmailRecipientEmbedded> Recipients { get; set; }

    public AbsenceEmailModel(AbsenceTimeEntity entity, List<EmailRecipientEmbedded> recipients, string? additionalNote) : base(entity)
    {
        Recipients = recipients;
        AdditionalNote = additionalNote;
    }

    public override List<EmailOwnerRecipientData> GetRecipients()
    {
        return Recipients.Select(r =>
        {
            var od = new EmailOwnerData
            {
                Email = r.EmailAddress,
                DisplayName = r.DisplayName,
            };
            var eord = new EmailOwnerRecipientData(od);
            eord.Kind = r.Kind;
            return eord;
        }).ToList();
    }

    public override EmailOwnerData? GetFrom()
    {
        return UserEntity.Current.Retrieve().EmailOwnerData;
    }
}
