using Signum.Authorization;

namespace Meros.Career.Planning;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class PlanningEntity : Entity
{
    public Lite<UserEntity> User { get; set; }
    public DateOnly Date { get; set; } = Clock.Today;
    public PlanningState State { get; set; }
    public Lite<PlanningEntity>? Previous { get; set; }

    [PreserveOrder, NoRepeatValidator, Ignore, QueryableProperty]
    public MList<PlanningTargetEntity> Targets { get; set; } = [];

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{User} - {Date}");
}

[AutoInit]
public static class PlanningOperation
{    
    public static readonly ConstructSymbol<PlanningEntity>.From<UserEntity> CreatePlanFromUser;
    public static readonly ConstructSymbol<PlanningEntity>.From<PlanningEntity> CreateNext;
    public static readonly ExecuteSymbol<PlanningEntity> Save;
    public static readonly DeleteSymbol<PlanningEntity> Delete;
}

[EntityKind(EntityKind.Part, EntityData.Transactional)]
public class PlanningTargetEntity : Entity, ICanBeOrdered
{
    [NotNullValidator(Disabled =true)]
    public Lite<PlanningEntity> Planning { get; set; }
    public PlanningTargetType Type { get; set; }
    public DateOnly? EndDate { get; set; }
    public bool Completed { get; set; }
    [StringLengthValidator(Max = int.MaxValue)]
    public string? Text { get; set; }    
    public int Order { get; set; }
    public Lite<CertificateEntity>? Certificate { get; set; }
    public Lite<TrainingEntity>? Training { get; set; }
    
    [PreserveOrder, NoRepeatValidator]
    public MList<SkillLevelEmbedded> SkillLevels { get; set; } = [];

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Planning} - {Type}");

    

    internal PlanningTargetEntity Clone() => new PlanningTargetEntity
    {
        Completed = false,
        Type = Type,
        EndDate = EndDate,
        Text = Text,
        Certificate = Certificate,
        SkillLevels = SkillLevels.Select(s => new SkillLevelEmbedded
        {
            Skill = s.Skill,
            Level = s.Level
        }).ToMList(),
    };

       
}

public class PlanningModel : ModelEntity
{
    public Lite<CareerPathEntity> CareerPath { get; set; }
    public Lite<CareerPathStepEntity> Step { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<SkillEntity> Skills { get; set; } = [];
}

public enum PlanningTargetType
{
    Certificate,
    Training,
    Learning,
    Experience,
    Text,
}

public enum PlanningState
{
    New,
    Active,
    Closed
}

public enum PlanningMessage
{
    ThisPlanIsNotTheLastPlan,
    Current,    
    Next, 
    TargetText,
    PleaseEnterTargetDescription,
    ShowAll,
    GeneralSkills,
    CreateCertificate,
    CreateTraining
}
