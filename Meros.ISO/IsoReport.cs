
using Meros.Project;
using Meros.Project.Orders;
using Signum.Authorization;
using Signum.Authorization.Rules;
using Signum.Mailing.Templates;
using Signum.Scheduler;
using Signum.Utilities.Reflection;

namespace Meros.ISO;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class ISOReportEntity : Entity
{
    public DateOnly ReportDate { get; set; }
    
    public Lite<UserEntity> CreatedBy { get; set; }

    public Lite<ProjectEntity>? Project { get; private set; }
    
    public Lite<OrderProjectEntity>? OrderProject { get; set; }

    [StringLengthValidator(Max = 30)]
    public string? NavisionNumber { get; set; }

    public ISODocumentEmbedded OfferingGroupFolder { get; set; }
    
    public ISODocumentEmbedded ReportingGroupFolder { get; set; }
    
    public ISODocumentEmbedded ConfigurationGroupFolder { get; set; }
    
    public ISODocumentEmbedded LogisticGroupFolder { get; set; }
    
    public ISODocumentEmbedded PlanningGroupFolder { get; set; }

    [Description("011: Angebot oder Kalkulation")]
    public ISODocumentEmbedded OfferOrCalculation { get; set; }

    [Description("012: Auftrag")]
    public ISODocumentEmbedded Order { get; set; }

    [Description("0121: Muster 2 Änderungsverfahren")]
    public ISODocumentEmbedded Sample2ChangeProcedure { get; set; }

    [Description("021: Leistungsnachweis")]
    public ISODocumentEmbedded ProofOfPerformance { get; set; }

    [Description("022: Kick-Off oder initiale Sprintplanung")]
    public ISODocumentEmbedded KickOffOrInitialSprintPlanning{ get; set; }

    [Description("05: Backlogverweis")]
    public ISODocumentEmbedded BacklogReference { get; set; }

    [Description("051: Liste der Ansprechpartner")]
    public ISODocumentEmbedded ListOfContactPersons { get; set; }

    public ProgressType ISODocuments { get; private set; }

    public ProgressType ISOFolder { get; private set; }

    [StringLengthValidator(Max = 200), URLValidator]
    public string FileLocationLink { get; set; }

    [StringLengthValidator(Max = 400, MultiLine = true)]
    public string? Comment { get; set; }

    [InTypeScript(false)]
    public bool IsLast { get; private set; }

    [InTypeScript(false)]
    public bool ISOCompliant { get; private set; }

    protected override void PreSaving(PreSavingContext ctx)
    {
        base.PreSaving(ctx);

        var newList = new List<ProgressType>();
        newList.Add(OfferOrCalculation.Status);
        newList.Add(Order.Status);
        newList.Add(Sample2ChangeProcedure.Status);
        newList.Add(ProofOfPerformance.Status);
        newList.Add(KickOffOrInitialSprintPlanning.Status);
        newList.Add(BacklogReference.Status);
        newList.Add(ListOfContactPersons.Status);
        ISODocuments = newList.Max();

        newList.Clear();
        newList.Add(OfferingGroupFolder.Status);
        newList.Add(ReportingGroupFolder.Status);
        newList.Add(ConfigurationGroupFolder.Status);
        newList.Add(LogisticGroupFolder.Status);
        newList.Add(PlanningGroupFolder.Status);
        ISOFolder = newList.Max();

        ISOCompliant = ISODocuments == ProgressType.Ok && ISOFolder == ProgressType.Ok;
    }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{OrderProject} {ReportDate.ToShortDateString()}");
}

[AutoInit]
public static class ISOReportOperation
{
    public static readonly ConstructSymbol<ISOReportEntity>.From<OrderProjectEntity> CreateISOReportFromOrderProject;
    public static readonly ConstructSymbol<ISOReportEntity>.From<ISOReportEntity> Clone;
    public static readonly ExecuteSymbol<ISOReportEntity> Save;
    public static readonly DeleteSymbol<ISOReportEntity> Delete;
}

public class ISODocumentEmbedded : EmbeddedEntity
{
    public ProgressType? LastStatus { get; set; }
    
    public ProgressType Status { get; set; }

    [StringLengthValidator(Max = 200, MultiLine = true)]
    public string? Comment { get; set; }
}

public enum ISOReportMessage
{
    ISODocuments,
    ISOMandatoryFolders,
    OpenFileLocation,

    [Description("01_Angebots-_und_Vertragswesen")]
    OfferingAndContracting,

    [Description("011_Angebotswesen")]
    OfferingAndContractManagement,

    [Description("012_Vertragswesen")]
    Contracts,

    [Description("0121_Änderungsverträge")]
    ChangeContracts,

    [Description("02_Berichtswesen")]
    Reporting,

    [Description("021_Leistungsnachweise")]
    PerformanceRecords,

    [Description("022_Protokolle")]
    Protocols,

    [Description("023_Statusberichte")]
    StatusReports,

    [Description("03_Konfigurations-_und_Änderungsmanagement")]
    ConfigurationAndChangeManagement,

    [Description("031_Vorbereitung_Änderungsverfahren")]
    PreparationChangeProcedures,

    [Description("04_Logistikelemente")]
    LogisticsElements,

    [Description("041_Konzepte")]
    Concepts,

    [Description("042_Dokumentationen")]
    Documentation,

    [Description("05_Planung_und_Steuerung")]
    PlanningAndControl,

    [Description("051_Organisation")]
    Organization,

    [Description("052_Risikomanagement")]
    RiskManagement,

    NoComment,
    Previous,
    Next,
    DownloadExel,
}

[Description("ISO 9001 Settings")]
public class ISO9001SettingsEmbedded : EmbeddedEntity
{
    [Description("Is Agile")]
    public bool IsAgile { get; set; }

    public bool HasMoreThanTwoMembers { get; set; }

    [Description("Is more than 40k € Service")]
    public bool IsMoreThan40KService { get; set; }

    public bool ProjectInExteranlResponsibility { get; set; }

    [StringLengthValidator(Max = 200)]
    public string? ResponsiblePerson { get; set; }

    [Description("ISO 9001 Project type")]
    public ISO9001ProjectType ISO9001ProjectType { get; private set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<Lite<UserEntity>> IsoReportCreators { get; set; } = [];

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        if (pi.Name == nameof(ResponsiblePerson) && ProjectInExteranlResponsibility && ResponsiblePerson.IsNullOrEmpty())
            return ValidationMessage._0IsMandatoryWhen1IsSet.NiceToString(pi.NiceName(), ReflectionTools.GetPropertyInfo((ISO9001SettingsEmbedded i) => i.ProjectInExteranlResponsibility).NiceName());
        return base.PropertyValidation(pi);
    }
}


public class OrderProjectIsoMixin : MixinEntity
{
    OrderProjectIsoMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    [Description("ISO 9001 Settings")]
    public ISO9001SettingsEmbedded? ISO9001Settings { get; set; }

    public Lite<EmailTemplateEntity>? CommunicationLetterEmailTemplate { get; set; }

    protected override void PreSaving(PreSavingContext ctx)
    {
        base.PreSaving(ctx);

        if(this.ISO9001Settings != null && this.MainEntity is OrderProjectEntity)
        {
            var oldType = this.ISO9001Settings.ISO9001ProjectType;
            var newType = ((OrderProjectEntity)this.MainEntity).IsInternal ? ISO9001ProjectType.InternalProject : 
                this.ISO9001Settings.ProjectInExteranlResponsibility ? ISO9001ProjectType.NoISO9001Project :
                this.ISO9001Settings.IsAgile && this.ISO9001Settings.HasMoreThanTwoMembers && this.ISO9001Settings.IsMoreThan40KService ? ISO9001ProjectType.ISO9001UseSEF :
                this.ISO9001Settings.HasMoreThanTwoMembers && this.ISO9001Settings.IsMoreThan40KService ? ISO9001ProjectType.ISO9001UseBFP :
                    ISO9001ProjectType.NoISO9001Project;
            if(oldType != newType)
                this.ISO9001Settings.SetReadonly(a => a.ISO9001ProjectType, newType);
        }
    }
}

[Description("ISO 9001 Project Type")]
public enum ISO9001ProjectType
{
    [Description("ISO 9001 use SEF")]
    ISO9001UseSEF,

    [Description("ISO 9001 use BFP")]
    ISO9001UseBFP,

    InternalProject,

    [Description("No ISO 9001 project")]
    NoISO9001Project
}

[AutoInit]
public static class OrderProjectIsoTask
{
    public static SimpleTaskSymbol SetISOSetting;
}

public enum IsoMessage
{
    IsoModuleIsOnlyEditableInProjectDomain,
    DocumentQMIsOnlyEditableInProjectDomain
}

public class DomainRoleIsoMixin : MixinEntity
{
    DomainRoleIsoMixin(ModifiableEntity mainEntity, MixinEntity? next)
        : base(mainEntity, next)
    {
    }

    public AccessLevel Iso { get; set; }
    public AccessLevel DocumentQM { get; set; }

    protected override string? PropertyValidation(PropertyInfo pi)
    {
        var dr = (DomainRoleEntity)MainEntity;

        if (pi.Name == nameof(Iso) && Iso != AccessLevel.None)
            return dr.CompatibleWith(pi, (OrderProjectEntity ir) => ir.Domains.FirstEx());

        if (pi.Name == nameof(DocumentQM) && DocumentQM != AccessLevel.None)
            return dr.CompatibleWith(pi, (DocumentQMEntity ir) => ir.Source);

        return base.PropertyValidation(pi);
    }
}
