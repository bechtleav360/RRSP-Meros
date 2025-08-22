using Signum.Authorization;
using Signum.Files;
using Signum.Processes;
using Signum.Scheduler;

namespace Meros.Career.Agreement;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class AgreementEntity : Entity
{
    public Lite<UserEntity> User { get; set; }
    public DateOnly AgreedOn { get; set; } = Clock.Today;
    public AgreementState State { get; set; }
    public Lite<AgreementEntity>? Previous { get; set; }

    [PreserveOrder, NoRepeatValidator, Ignore, QueryableProperty]
    public MList<AgreementTargetEntity> Targets { get; set; } = [];

    [DefaultFileType(nameof(AgreementFileType.MarkdownFileType), nameof(AgreementFileType))]
    public FilePathEmbedded? Document { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{User} - {AgreedOn}");
}

[AutoInit]
public static class AgreementOperation
{    
    public static readonly ConstructSymbol<AgreementEntity>.From<UserEntity> CreateAgreementFromUser;
    public static readonly ConstructSymbol<AgreementEntity>.From<AgreementEntity> CreateNext;
    public static readonly ExecuteSymbol<AgreementEntity> Activate;
    public static readonly ExecuteSymbol<AgreementEntity> Reject;
    public static readonly ExecuteSymbol<AgreementEntity> BackToDraft;
    public static readonly ExecuteSymbol<AgreementEntity> Close;
    public static readonly ExecuteSymbol<AgreementEntity> Reopen;
    public static readonly ExecuteSymbol<AgreementEntity> Save;
    public static readonly ExecuteSymbol<AgreementEntity> CreateDocument;
    public static readonly DeleteSymbol<AgreementEntity> Delete;
}

[AutoInit]
public static class AgreementTask
{
    public static SimpleTaskSymbol AgreementCreateMarkdownFile;
}

[AutoInit]
public static class AgreementProcessAlgorithm
{
    public static readonly ProcessAlgorithmSymbol AgreementCreateMarkdownFile;
}

[AutoInit]
public static class AgreementFileType
{
    public static FileTypeSymbol MarkdownFileType;
}

[EntityKind(EntityKind.Part, EntityData.Transactional)]
public class AgreementTargetEntity : Entity, ICanBeOrdered
{
    [NotNullValidator(Disabled =true)]
    public Lite<AgreementEntity> Agreement { get; set; }
    public AgreementTargetType Type { get; set; }
    public DateOnly Deadline { get; set; }
    public bool Completed { get; set; }
    [StringLengthValidator(MultiLine = true)]
    public string? Text { get; set; }    
    public int Order { get; set; }
    public Lite<CertificateEntity>? Certificate { get; set; }
    public Lite<TrainingEntity>? Training { get; set; }
    
    [PreserveOrder, NoRepeatValidator]
    public MList<SkillLevelEmbedded> SkillLevels { get; set; } = [];

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Agreement} - {Type}");

    

    internal AgreementTargetEntity Clone() => new AgreementTargetEntity
    {
        Completed = false,
        Type = Type,
        Deadline = Deadline,
        Text = Text,
        Certificate = Certificate,
        SkillLevels = SkillLevels.Select(s => new SkillLevelEmbedded
        {
            Skill = s.Skill,
            Level = s.Level
        }).ToMList(),
    };

       
}

public class AgreementModel : ModelEntity
{
    public Lite<CareerPathEntity> CareerPath { get; set; }
    public Lite<CareerPathStepEntity> Step { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<SkillEntity> Skills { get; set; } = [];
}

public enum AgreementTargetType
{
    Certificate,
    Training,
    Learning,
    Experience,
    Text,
}

public enum AgreementState
{
    Draft,
    Active,
    Closed,
    Rejected
}

public enum AgreementMessage
{
    ThisPlanIsNotTheLastPlan,
    Current,    
    Next, 
    TargetText,
    PleaseEnterTargetDescription,
    ShowAll,
    GeneralSkills,
    CreateCertificate,
    CreateTraining,
    AddAComment,
    LetYourPricipleKnowWhatYouWishToRevise,
    [Description("Letting your principle know what changes you wish to make, helps them revie and adjust the agreement more quickly.")]
    HelpTextRejectionComment,
    TheRejectionMessageWasSendToYourPrincipal,
    AgreementRejection,
    [Description("User {0} rejected the agreement made previous with the following comment {1}")]
    User0RejectedTheAgreementMadePreviousWithTheFollowingComment1,
}

public class AgreementDownloadModel : ModelEntity {

    public bool DownloadAll { get; set; }

    public Lite<PracticeEntity> Practice { get; set; }

};
