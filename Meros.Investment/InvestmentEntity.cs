using Meros.Project;
using Meros.Project.Orders;
using Meros.WorkLogs;
using Signum.Alerts;
using Signum.Authorization;
using Signum.Files;
using Signum.Word;

namespace Meros.Investment;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class InvestmentEntity : Entity
{
    public Lite<UserEntity> Requester { get; set; }

    public DateOnly RequestDate { get; set; }
    public DateOnly PlannedStartDate { get; set; }
    public DateOnly PlannedEndDate { get; set; }

    [StringLengthValidator(Max = 200)]
    [UniqueIndex]
    public string Title { get; set; }

    [StringLengthValidator(Max = 200)]
    public string? ProjectName { get; set; }

    [NotNullValidator]
    public Lite<UserEntity>? ProjectManager { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string Description { get; set; }

    public InvestmentState State { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<UserEntity>> Members { get; set; } = [];

    [NumberIsValidator(ComparisonType.GreaterThan, 0), Unit("hrs"), Format("N0")]
    public int TotalHours { get; set; }

    public Lite<InvestmentEntity>? Previous { get; set; }

    public Lite<ProjectEntity>? Project { get; set; }

    public Lite<OrderProjectEntity>? OrderProject { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? RejectComment { get; set; }

    public Lite<UserEntity>? Approver { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? InitialSituation { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? TargetSituation { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? AddedValue { get; set; }

    [Description("Affected components and/or processes")]
    [StringLengthValidator(MultiLine = true)]
    public string? AffectedComponentsAndOrProcesses { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? SolutionVariants { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Solution { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Risk { get; set; }

    [PreserveOrder, NoRepeatValidator]
    [DefaultFileType(nameof(InvestmentFileType.Attachment), nameof(InvestmentFileType))]
    public MList<FilePathEmbedded> Attachments { get; set; } = new MList<FilePathEmbedded>();

    [DefaultFileType(nameof(InvestmentFileType.ReportFile), nameof(InvestmentFileType))]
    public FilePathEmbedded? GeneratedFile { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Title);

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(Members) && Members.Count == 0)
            return ValidationMessage._0IsEmpty.NiceToString(pi.NiceName());

        if (pi.Name == nameof(RejectComment) && State == InvestmentState.Rejected && RejectComment.IsNullOrEmpty())
            return ValidationMessage._0IsEmpty.NiceToString(pi.NiceName());

        if (pi.Name == nameof(PlannedStartDate) && PlannedStartDate.Year != PlannedEndDate.Year)
            return InvestmentMessage.PlannedStartDateAndPlannedEndDateShouldBeInSameYear.NiceToString(pi.NiceName());

        if (pi.Name == nameof(PlannedEndDate) && PlannedStartDate.Year != PlannedEndDate.Year)
            return InvestmentMessage.PlannedStartDateAndPlannedEndDateShouldBeInSameYear.NiceToString(pi.NiceName());

        if (pi.Name == nameof(InitialSituation) && InitialSituation.IsNullOrEmpty())
            return ValidationMessage._0IsNecessary.NiceToString(pi.NiceName());

        if (pi.Name == nameof(TargetSituation) && TargetSituation.IsNullOrEmpty())
            return ValidationMessage._0IsNecessary.NiceToString(pi.NiceName());

        if (pi.Name == nameof(AddedValue) && AddedValue.IsNullOrEmpty())
            return ValidationMessage._0IsNecessary.NiceToString(pi.NiceName());

        if (pi.Name == nameof(AffectedComponentsAndOrProcesses) && AffectedComponentsAndOrProcesses.IsNullOrEmpty())
            return ValidationMessage._0IsNecessary.NiceToString(pi.NiceName());

        if (pi.Name == nameof(SolutionVariants) && SolutionVariants.IsNullOrEmpty())
            return ValidationMessage._0IsNecessary.NiceToString(pi.NiceName());

        if (pi.Name == nameof(Solution) && Solution.IsNullOrEmpty())
            return ValidationMessage._0IsNecessary.NiceToString(pi.NiceName());

        if (pi.Name == nameof(Risk) && Risk.IsNullOrEmpty())
            return ValidationMessage._0IsNecessary.NiceToString(pi.NiceName());

        return base.PropertyValidation(pi);
    }
}

[AutoInit]
public static class InvestmentOperation
{
    public static readonly ConstructSymbol<InvestmentEntity>.Simple Create;
    public static readonly ConstructSymbol<InvestmentEntity>.From<InvestmentEntity> Clone;
    public static readonly ExecuteSymbol<InvestmentEntity> Save;
    public static readonly ExecuteSymbol<InvestmentEntity> Generate;
    public static readonly ExecuteSymbol<InvestmentEntity> RequestToApprove;
    public static readonly ExecuteSymbol<InvestmentEntity> Approve;
    public static readonly ExecuteSymbol<InvestmentEntity> Reject;
    public static readonly ExecuteSymbol<InvestmentEntity> Archive;
    public static readonly ExecuteSymbol<InvestmentEntity> AssignToProject;
    public static readonly ExecuteSymbol<InvestmentEntity> CreateNewProjectAndOrderProject;
    public static readonly ExecuteSymbol<InvestmentEntity> CreateNewOrderProject;
    public static readonly DeleteSymbol<InvestmentEntity> Delete;
}

public enum InvestmentMessage
{
    ProjectIsNotSelected,
    InvestmentHasNotAssignedToAnyProject,
    AlreadyAssigned,
    Next,
    Year,
    PleaseWriteWhyYouAreRejctingTheInvestmentRequest,
    MoreThanOneProjectIsSelected,
    [Description("Sum of the Order Positions Total Max Time is {0} hours, but Investment total hours is {1}")]
    SumOfTheOrderPositionsTotalMaxTime0HoursButInvestmentTotalHoursIs1,
    [Description("The Order Position bookable duration is from {0} to {1}. Contact {2}")]
    TheOrderPositionBookableDurationIsFrom0To1Contact2,
    InvestmentIsNotApproved,
    Consumed,
    Used,
    [Description("Investment planned duration doesn't match with bookable from.")]
    InvestmentPlannedDurationDoesntMatchWithBookableFrom,
    [Description("Investment planned duration doesn't match with bookable to.")]
    InvestmentPlannedDurationDoesntMatchWithBookableTo,
    InvestmentApproverIsNotConfigured,
    PlannedStartDateAndPlannedEndDateShouldBeInSameYear,
    BookableFromDoesntMatchWithInvestmentPlannedDuration,
    BookableToDoesntMatchWithInvestmentPlannedDuration,
    [Description("Invest Id")]
    InvestId,
    ProjectManagerIsNotDefined,
    InternalProjectCustomerIsNotDefinedInConfiguration,
    PricePerHourIsNotDefinedInConfiguration,
    TotalDays,
    HRSupervisorIsNotConfigured,
    InvestmentTemplateIsNotCreated,
    InvestmentModuleIsOnlyEditableInProjectDomain
}

public enum InvestmentState
{
    Draft,
    Generated,
    Requested,
    Approved,
    Rejected,
    Archived
}


public class OrderPositionInvestmentMixin : MixinEntity
{
    OrderPositionInvestmentMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public Lite<InvestmentEntity>? Investment { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if(pi.Name == nameof(Investment)) 
        {
            var op = (OrderPositionEntity)this.MainEntity;
            if (op.Type?.Type == OrderPositionType.IBOF && op.TotalMaxTime.HasValue && op.State != OrderPositionState.Closed)
            {
                if (op.Mixin<OrderPositionInvestmentMixin>().Investment == null)
                    return ValidationMessage._0IsNotSet.NiceToString(pi.NiceName());

                var investment = op.Mixin<OrderPositionInvestmentMixin>().Investment!.Retrieve();

                if(op.BookableFrom.HasValue && (op.BookableFrom.Value < investment.PlannedStartDate || op.BookableFrom.Value > investment.PlannedEndDate))
                    return InvestmentMessage.InvestmentPlannedDurationDoesntMatchWithBookableFrom.NiceToString();

                if (op.BookableTo.HasValue && (op.BookableTo.Value < investment.PlannedStartDate || op.BookableTo.Value > investment.PlannedEndDate))
                    return InvestmentMessage.InvestmentPlannedDurationDoesntMatchWithBookableTo.NiceToString();

                if (investment.State != InvestmentState.Approved)
                    return InvestmentMessage.InvestmentIsNotApproved.NiceToString();
                var used = investment.OrderPositions().Sum(op => op.TotalMaxTime) ?? 0;
                if (op.IsNew)
                    used += op.TotalMaxTime.Value;
                if (!InvestmentPermission.CreateOrderPositionMoreThanInvestment.IsAuthorized() && used > investment.TotalHours)
                    return InvestmentMessage.SumOfTheOrderPositionsTotalMaxTime0HoursButInvestmentTotalHoursIs1.NiceToString(used.ToString("N0"), investment.TotalHours.ToString("N0"));
            }
        }

        return base.PropertyValidation(pi);
    }
}

[AutoInit]
public static class InvestmentAlert
{
    public static readonly AlertTypeSymbol InvestmentSent;
    public static readonly AlertTypeSymbol InvestmentApproved;
    public static readonly AlertTypeSymbol InvestmentRejected;
}

public enum InvestmentAlertMessage
{
    [Description("[Target] has been sent for approval.")]
    TargetHasBeenSentForApproval,

    [Description("[Target] approved by {0}.")]
    TargetApprovedBy0,

    [Description("[Target] rejected by {0}.")]
    TargetRejectedBy0,
}

public class InternalProjectModel : ModelEntity
{
    [StringLengthValidator(Max = 100)]
    public string Role { get; set; }

    [StringLengthValidator(Max = 100)]
    public string OrderReference { get; set; }

    public Lite<WordTemplateEntity> DLNTemplate { get; set; }
    public Lite<UserEntity> SignatureEmailReceiver { get; set; }
}

[AutoInit]
public static class InvestmentFileType
{
    public static readonly FileTypeSymbol ReportFile;
    public static readonly FileTypeSymbol Attachment;
}

[AutoInit]
public static class InvestmentPermission
{
    public static PermissionSymbol CreateOrderPositionMoreThanInvestment;
}

public class DomainRoleInvestmentMixin : MixinEntity
{
    DomainRoleInvestmentMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public AccessLevel Investment { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        var dr = (DomainRoleEntity)MainEntity;

        if (pi.Name == nameof(Investment) && Investment != AccessLevel.None)
            return dr.CompatibleWith(pi, (InvestmentEntity i) => i.Project);

        return base.PropertyValidation(pi);
    }
}
