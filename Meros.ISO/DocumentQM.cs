using Meros.Project;
using Meros.Project.Orders;
using Signum.Authorization;
using Signum.Files;

namespace Meros.ISO;

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class DocumentQMEntity : Entity
{
    [ImplementedBy(typeof(ProjectEntity), typeof(OrderProjectEntity))]
    public Lite<Entity>? Source { get; set; }    

    public Lite<DocumentTypeEntity> Type{ get; set; }

    [StringLengthValidator(Max = 100)]
    public string? Name { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    public decimal? VersionNumber { get; set; }

    [StringLengthValidator(Max = 100)]
    public string? ContentStatus { get; set; }

    [ImplementedBy(typeof(ProjectMemberEntity), typeof(ExternalProjectMemberEntity))]
    public Lite<IProjectMember>? ResponsibleForDelivering { get; set; }

    [ImplementedBy(typeof(ProjectMemberEntity), typeof(ExternalProjectMemberEntity))]
    public Lite<IProjectMember>? ResponsibleForAcceptance { get; set; }

    [Description("QM Status")]
    public DocumentQMStatus? QMStatus { get; set; }

    [StringLengthValidator()]
    public string? Link { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<DocumentTypeCriteriaEntity> Criterias { get; set; } = new MList<DocumentTypeCriteriaEntity>();

    [PreserveOrder, NoRepeatValidator]
    public MList<DocumentQMCriteriaEntity> DocumentCriterias { get; set; } = new MList<DocumentQMCriteriaEntity>();

    [PreserveOrder, NoRepeatValidator]
    [DefaultFileType(nameof(DocumentQMFileType.Attachment), nameof(DocumentQMFileType))]
    public MList<FilePathEmbedded> Attachments { get; set; } = [];

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Name} ({Source})");
}

[AutoInit]
public static class DocumentQMOperation
{
    public static readonly ConstructSymbol<DocumentQMEntity>.From<OrderProjectEntity> CreateDocumentQMFromOrderProject;
    public static readonly ConstructSymbol<DocumentQMEntity>.From<ProjectEntity> CreateDocumentQMFromProject;
    public static readonly ExecuteSymbol<DocumentQMEntity> Save;
    public static readonly DeleteSymbol<DocumentQMEntity> Delete;

    public static readonly ExecuteSymbol<OrderProjectEntity> CreateISODocuments;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class DocumentQMCriteriaEntity : Entity
{
    public Lite<DocumentQMEntity> Document{ get; set; }

    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [StringLengthValidator(MultiLine = true)]
    public string? Description { get; set; }

    [StringLengthValidator(Max = 200)]
    public string? Link { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Name}");
}

[AutoInit]
public static class DocumentQMCriteriaOperation
{
    public static readonly ExecuteSymbol<DocumentQMCriteriaEntity> Save;
    public static readonly DeleteSymbol<DocumentQMCriteriaEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Master)]
public class DocumentTypeEntity : Entity
{
    [StringLengthValidator(Max = 100), UniqueIndex]
    public string Name { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Name);
}

[AutoInit]
public static class DocumentTypeOperation
{
    public static readonly ExecuteSymbol<DocumentTypeEntity> Save;
    public static readonly DeleteSymbol<DocumentTypeEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Master)]
public class DocumentTypeCriteriaEntity : Entity
{
    public Lite<DocumentTypeEntity> DocumentType { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }

    [StringLengthValidator(MultiLine =true)]
    public string? Description{ get; set; }

    [StringLengthValidator(Max = 200)]
    public string? Link{ get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => $"{Name}");
}

[AutoInit]
public static class DocumentTypeCriteriaOperation
{
    public static readonly ExecuteSymbol<DocumentTypeCriteriaEntity> Save;
    public static readonly DeleteSymbol<DocumentTypeCriteriaEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
public class DocumentQMCommentEntity : Entity
{
    public Lite<DocumentQMEntity> Document { get; set; }

    public DateTime Date { get; set; }

    public Lite<UserEntity> User { get; set; }

    [StringLengthValidator(MultiLine =true)]
    public string Text { get; set; }

    [AutoExpressionField]
    public override string ToString() => As.Expression(() => Text);
}

[AutoInit]
public static class DocumentQMCommentOperation
{    
    public static readonly ConstructSymbol<DocumentQMCommentEntity>.Simple Create;
    public static readonly ExecuteSymbol<DocumentQMCommentEntity> Save;
    public static readonly DeleteSymbol<DocumentQMCommentEntity> Delete;
}

[EntityKind(EntityKind.Main, EntityData.Transactional)]
[Description("ISO Document setting")]
public class ISODocumentSettingEntity : Entity
{
    public ISO9001ProjectType Type { get; set; }

    [PreserveOrder, NoRepeatValidator]
    public MList<ISODocumentTypeEmbedded> Documents{ get; set; } = new MList<ISODocumentTypeEmbedded>();
}

[AutoInit]
public static class ISODocumentSettingOperation
{
    public static readonly ExecuteSymbol<ISODocumentSettingEntity> Save;
    public static readonly DeleteSymbol<ISODocumentSettingEntity> Delete;
}

public class ISODocumentTypeEmbedded : EmbeddedEntity
{
    public Lite<DocumentTypeEntity> Type { get; set; }

    [StringLengthValidator(Max = 100)]
    public string Name { get; set; }
}

public enum DocumentQMStatus
{
    Draft,
    ForAcceptance,
    [Description("Rejected I")]
    RejectedI,    
    [Description("Rejected II")]
    RejectedII,
    Escalation,
    Accepted,
}

public enum DocumentQMMessage
{
    Comments,
    OpenLink,
}

[AutoInit]
public static class DocumentQMFileType
{
    public static readonly FileTypeSymbol Attachment;
}
