using Signum.Authorization;
using Signum.Files;
using Signum.Processes;
using Signum.Scheduler;
using Signum.Word;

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

    [DefaultFileType(nameof(AgreementFileType.PDFFileType), nameof(AgreementFileType))]
    public FilePathEmbedded? PDFDocument { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{User} - {AgreedOn}");
}

[AutoInit]
public static class AgreementOperation
{    
    public static readonly ConstructSymbol<AgreementEntity>.From<UserEntity> CreateAgreementFromUser;
    public static readonly ConstructSymbol<AgreementEntity>.From<AgreementEntity> CreateNext;
    public static readonly ExecuteSymbol<AgreementEntity> AcceptByPrincipal;
    public static readonly ExecuteSymbol<AgreementEntity> AcceptByTalent;
    public static readonly ExecuteSymbol<AgreementEntity> Reject;
    public static readonly ExecuteSymbol<AgreementEntity> BackToDraft;
    public static readonly ExecuteSymbol<AgreementEntity> Close;
    public static readonly ExecuteSymbol<AgreementEntity> Reopen;
    public static readonly ExecuteSymbol<AgreementEntity> Save;
    public static readonly ExecuteSymbol<AgreementEntity> GeneratePDFDocument;
    public static readonly DeleteSymbol<AgreementEntity> Delete;
}

[AutoInit]
public static class AgreementFileType
{
    public static FileTypeSymbol PDFFileType;
}

[AutoInit]
public static class AgreementPermission
{
    public static PermissionSymbol ShowAgreementDownload;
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
    public Lite<CareerPathEntity> Career { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<GroupStepEmbedded> GroupSteps { get; set; } = new MList<GroupStepEmbedded>();

    [PreserveOrder, NoRepeatValidator]
    public MList<SkillEntity> Skills { get; set; } = [];
}

public class GroupStepEmbedded : EmbeddedEntity
{
    public Lite<CareerSkillGroupEntity>? SkillGroup { get; set; }

    public int Step { get; set; }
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
    AcceptedByPrincipal,
    Active,
    Closed,
    Rejected,
}

public enum AgreementMessage
{
    ThisPlanIsNotTheLastPlan,
    BackToCurrent,    
    Next, 
    TargetText,
    PleaseEnterTargetDescription,
    ShowAll,
    GeneralSkills,
    CreateCertificate,
    CreateTraining,
    [Description("Add a comment*")]
    AddAComment,
    LetYourPricipleKnowWhatYouWishToRevise,
    [Description("Letting your principle know what changes you wish to make, helps them review and adjust the agreement more quickly.")]
    HelpTextRejectionComment,
    TheRejectionMessageWasSendToYourPrincipal,
    AgreementRejection,
    [Description("User {0} rejected the agreement made previous with the following comment {1}")]
    User0RejectedTheAgreementMadePreviousWithTheFollowingComment1,
    DownloadSelection,
    Download,
    YouCannotGeneratePDFsFromAgreementsThatAreNotActiveOrClosed,
    ThisPlanShouldBeClosedFirst,
    OnlyTheTalentCanSetThis,
    OnlyThePrincipalCanSetThis,
}

public class AgreementDownloadModel : ModelEntity {

    public bool DownloadAll { get; set; }

    public Lite<PracticeEntity>? Practice { get; set; }

};

public class AgreementWordModel : WordModel<AgreementEntity>
{
    public AgreementWordModel(AgreementEntity entity) : base(entity) { }
}

[AutoInit]
public static class RenewWordConverter
{
    public static WordConverterSymbol AsposeToPDF;
}
