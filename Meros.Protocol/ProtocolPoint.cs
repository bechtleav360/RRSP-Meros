using Meros.Project;
using Signum.Alerts;
using Signum.Authorization;
using Signum.Files;

namespace Meros.Protocol;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
[Mixin(typeof(CorruptMixin))]
public class ProtocolPointEntity : Entity, ICanBeOrdered
{
    static ProtocolPointEntity()
    {
        Validator.PropertyValidator((ProtocolPointEntity pp) => pp.Description)
            .IsApplicableValidator<NotNullValidatorAttribute>(pp => Corruption.Strict);
    }

    [NotNullValidator(DisabledInModelBinder = true)]
    public Lite<ProjectEntity> Project { get; set; }

    [NotNullValidator(Disabled = true)]
    public Lite<MeetingProtocolEntity>? MeetingProtocol { get; set; }

    [NotNullValidator(DisabledInModelBinder = true)]
    public Lite<ProtocolTypeEntity> PointType { get; set; }

    public Lite<ProtocolPointDecisionEntity>? Decision { get; set; }

    public DateOnly Date { get; set; } = Clock.Today;

    [ImplementedBy(typeof(ProjectMemberEntity), typeof(ExternalProjectMemberEntity))]
    public Lite<IProjectMember>? Responsible { get; set; }

    public bool IsAll { get; set; }

    public int AgendaIndex { get; set; }

    public int SubIndex { get; set; }

    //Just to disable the index temporally
    [HiddenProperty]
    public bool Updating { get; set; }

    [StringLengthValidator(MultiLine = true), ForceNullable]
    public string Description { get; set; }

    public ProtocolPointTypeEntity Type { get; set; }

    public Lite<ProtocolPointSubjectEntity>? Subject { get; set; }

    public DateOnly? Deadline { get; set; }

    public DateOnly? DoneOn { get; set; }

    public int? Priority { get; set; }

    public bool Print { get; set; }

    public ProtocolPointState State { get; set; }
    
    public Lite<ProtocolPointEntity>? Previous { get; set; }

    public int Order { get; set; }

    public bool Risk { get; set; }
    
    public bool Confluence { get; set; }

    public Lite<MilestoneEntity>? Milestone { get; set; }

    [DefaultFileType(nameof(AttachmentFileType.Attachment), nameof(AttachmentFileType))]
    public FilePathEmbedded? Attachment { get; set; }

    [StringLengthValidator(Max = 200), URLValidator]
    public string? FileLocationLink { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(Responsible))
        {
            if(IsAll && Responsible != null)
                return ValidationMessage._0ShouldBeNullWhen1IsSet.NiceToString(pi.NiceName(), NicePropertyName(() => IsAll));

            if (Print && !IsAll && Responsible == null)
                return ValidationMessage._0IsNotSet.NiceToString(pi.NiceName());
        }

        if (pi.Name == nameof(DoneOn))
            return (pi, DoneOn).IsSetOnlyWhen(State == ProtocolPointState.Done);

        if(pi.Name == nameof(AgendaIndex))
        {
            var prot = this.TryGetParentEntity<MeetingProtocolEntity>(); //In theory parent anr protocol should be the same, but initially there is parent but not protocol

            if (prot == null && this.MeetingProtocol == null)
            {
                if (AgendaIndex != 0)
                    return ValidationMessage._0ShouldBe1.NiceToString(pi.NiceName(), 0);
            }
            else
            {
                if (prot != null && !prot.Agenda.Any(a => a.Index == AgendaIndex))
                    return ValidationMessage._0ShouldBe1.NiceToString(pi.NiceName(), prot.Agenda.CommaOr(a => a.Index.ToString()));
            }
        }

        if (pi.Name == nameof(Decision) && Decision == null && Print)
            return ValidationMessage._0IsNotSet.NiceToString(pi.NiceName());

        return base.PropertyValidation(pi);
    }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{AgendaIndex}.{SubIndex} ({(MeetingProtocol != null ? MeetingProtocol.ToString() : PointType != null ? PointType.ToString() : null)})");
}

public enum ProtocolPointState
{
    Open, 
    InProgress,
    Done, 
    OnHold
}

[AutoInit]
public static class ProtocolPointOperation
{
    public static readonly ConstructSymbol<ProtocolPointEntity>.From<ProjectEntity> CreateProtocolPointFromProject;
    public static readonly ConstructSymbol<ProtocolPointEntity>.From<ProtocolPointEntity> CreateNextFromProtocolPoint;
    public static readonly ExecuteSymbol<ProtocolPointEntity> Save;
    public static readonly ExecuteSymbol<ProtocolPointEntity> MigrateToAnotherProject;
    public static readonly ExecuteSymbol<ProtocolPointEntity> Watch;
    public static readonly ExecuteSymbol<ProtocolPointEntity> Unwatch;
    public static readonly DeleteSymbol<ProtocolPointEntity> Delete;
}

[EntityKind(EntityKind.System, EntityData.Transactional)]
public class WatchedProtocolPointEntity : Entity
{
    public Lite<ProtocolPointEntity> ProtocolPoint { get; set; }

    public Lite<UserEntity> User { get; set; }
}

[EntityKind(EntityKind.String, EntityData.Master)]
public class ProtocolPointTypeEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [StringLengthValidator(Max = 1)]
    public string Abbreviation { get; set; }

    public bool IsDefault { get; set; }

    public bool RequiresDate { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Name}");
}

[AutoInit]
public static class ProtocolPointTypeOperation
{
    public static readonly ExecuteSymbol<ProtocolPointTypeEntity> Save;
    public static readonly DeleteSymbol<ProtocolPointTypeEntity> Delete;
}

[EntityKind(EntityKind.String, EntityData.Master)]
public class ProtocolPointSubjectEntity : Entity
{
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [StringLengthValidator(Max = 4)]
    public string Abbreviation { get; set; }
    
    public Lite<ProjectEntity> Project { get; set; }


    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Name}");
}

[AutoInit]
public static class ProtocolPointSubjectOperation
{
    public static readonly ExecuteSymbol<ProtocolPointSubjectEntity> Save;
    public static readonly DeleteSymbol<ProtocolPointSubjectEntity> Delete;
}


[EntityKind(EntityKind.String, EntityData.Master, IsLowPopulation = true)]
public class ProtocolPointDecisionEntity : Entity
{
    [UniqueIndex]
    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class ProtocolPointDecisionOperation
{
    public static readonly ExecuteSymbol<ProtocolPointDecisionEntity> Save;
    public static readonly DeleteSymbol<ProtocolPointDecisionEntity> Delete;
}

[Serializable]
public class ProtocolPointFilterModel : ModelEntity
{
    public ProtocolPointDeadlineRange Range  { get; set; }

    public bool OnlyMyTask { get; set; }

    public bool OnlyAllParticipantsTask { get; set; }

}

public enum ProtocolPointDeadlineRange
{
    Overdue,
    Today,
    NextDays,
    NextWeeks,
    Unscheduler
}

[AutoInit]
public static class ProtocolPointAlert
{
    public static readonly AlertTypeSymbol ProtocolPointHasBeenModified;
    public static readonly AlertTypeSymbol FollowupProtocolPointHasBeenCreated;
    public static readonly AlertTypeSymbol NewProtocolPointAssignedToYou;
    public static readonly AlertTypeSymbol NoLongerAssignedToProtocolPoint;
}

public enum ProtocolPointAlertMessage
{
    [Description("Your watching protocol point [Target] has been modified")]
    YourWatchingProtocolPointHasBeenModified,

    [Description("Follow up protocol point [Target] for previous watching protocol point has been created")]
    FollowupProtocolPointForPreviousWatchingProtocolPointHasBeenCreated,

    [Description("You have been assigned to [Target]")]
    YouHaveBeenAssignedToTarget,

    [Description("You are no longer assigned to [Target]")]
    YouAreNoLongerAssignedToTarget,
}

