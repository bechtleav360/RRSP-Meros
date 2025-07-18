using Meros.Project;
using Meros.Protocol;
using Signum.Word;

namespace Meros.Risk;
public static class ProjectRiskLogic
{
    static Func<Lite<WordTemplateEntity>?> getRiskManagementPercentReportTemplate = null!;
    public static Lite<WordTemplateEntity>? RiskManagementPercentReportTemplate
    {
        get { return getRiskManagementPercentReportTemplate(); }
    }

    static Func<Lite<WordTemplateEntity>?> getRiskManagementReportTemplate = null!;
    public static Lite<WordTemplateEntity>? RiskManagementReportTemplate
    {
        get { return getRiskManagementReportTemplate(); }
    }

    [AutoExpressionField]
    public static Lite<IProject>? FirstOwner(this ProjectRiskEntity e) =>
        As.Expression(() => e.EscalationHistory.Count > 0 ? e.EscalationHistory.OrderBy(a => a.DoneAt).First().From : null);

    [AutoExpressionField]
    public static bool Escalated(this ProjectRiskEntity e) => 
        As.Expression(() => e.EscalationHistory.Count > 0 && e.CurrentEscalationLevel > e.MListElements(a=>a.EscalationHistory).SingleOrDefault(a=>a.RowOrder == 0)!.Element.FromEscalationLevel);

    [AutoExpressionField]
    public static ProjectRiskEntity? MilestoneRisk(this MilestoneEntity e) =>
        As.Expression(() => Database.Query<ProjectRiskEntity>().Where(pr => pr.Milestone.Is(e)).FirstOrDefault());

    [AutoExpressionField]
    public static ProjectRiskEntity? ProtocolPointRisk(this ProtocolPointEntity e) => As.Expression(() =>
        Database.Query<ProjectRiskEntity>().FirstOrDefault(p => p.ProtocolPoint.Is(e)));

    [AutoExpressionField]
    public static decimal? ImpactValue(this ProjectRiskEntity e) => As.Expression(() =>
        e.Project.InDB(p => (decimal?)((Entity)p).Mixin<ProjectRiskMixin>().RiskManagement!.ProjectOverallValue) * e.Impact);

    [AutoExpressionField]
    public static decimal? RiskValue(this ProjectRiskEntity e) => As.Expression(() => e.ImpactValue() * e.Probability);

    [AutoExpressionField]
    public static decimal? RiskValuePercent(this ProjectRiskEntity e) => As.Expression(() => e.Impact * e.Probability);

    [AutoExpressionField]
    public static decimal? PreventiveMeasureCost(this ProjectRiskEntity e) => As.Expression(() =>
        e.Preventive != null ? e.Preventive!.CostsInPD * e.Project.InDB(p => (decimal?)p.AverageDailyRate) : null);

    [AutoExpressionField]
    public static decimal? CorrectiveMeasureCost(this ProjectRiskEntity e) => As.Expression(() =>
        e.Corrective != null ? e.Corrective.CostsInPD * e.Project.InDB(p => (decimal?)p.AverageDailyRate) : null);

    [AutoExpressionField]
    public static decimal? PreventiveTotalValue(this ProjectRiskEntity e) => As.Expression(() =>
        e.Preventive != null ? e.Preventive.ReducedRiskValue - e.PreventiveMeasureCost() : null);

    [AutoExpressionField]
    public static decimal? PreventiveReducedRiskValuePercent(this ProjectRiskEntity e) => As.Expression(() =>
        e.Preventive != null && e.Project.InDB(p => (decimal?)((Entity)p).Mixin<ProjectRiskMixin>().RiskManagement!.ProjectOverallValue).HasValue ?
            e.Preventive.ReducedRiskValue / e.Project.InDB(p => ((Entity)p).Mixin<ProjectRiskMixin>().RiskManagement!.ProjectOverallValue) : (decimal?)null);

    [AutoExpressionField]
    public static decimal? CorrectiveReducedRiskValuePercent(this ProjectRiskEntity e) => As.Expression(() =>
        e.Corrective != null && e.Project.InDB(p => (decimal?)((Entity)p).Mixin<ProjectRiskMixin>().RiskManagement!.ProjectOverallValue).HasValue ?
            e.Corrective.ReducedRiskValue / e.Project.InDB(p => ((Entity)p).Mixin<ProjectRiskMixin>().RiskManagement!.ProjectOverallValue) : (decimal?)null);

    [AutoExpressionField]
    public static decimal? CorrectiveTotalValue(this ProjectRiskEntity e) => As.Expression(() =>
        e.Corrective != null ? e.Corrective.ReducedRiskValue - e.CorrectiveMeasureCost() : null);

    [AutoExpressionField]
    public static decimal? CostOfMeasure(this ProjectRiskEntity e) => As.Expression(() =>
        e.SelectedMeasure == RiskMeasureType.Preventive ? e.PreventiveMeasureCost() : e.CorrectiveMeasureCost());

    [AutoExpressionField]
    public static decimal? CostOfMeasurePercent(this ProjectRiskEntity e) => As.Expression(() =>
        e.Project.InDB(p => (decimal?)((Entity)p).Mixin<ProjectRiskMixin>().RiskManagement!.ProjectOverallValue).HasValue ?
            e.CostOfMeasure() / e.Project.InDB(p => ((Entity)p).Mixin<ProjectRiskMixin>().RiskManagement!.ProjectOverallValue) : null);

    [AutoExpressionField]
    public static string? MeasureDescription(this ProjectRiskEntity e) => As.Expression(() =>
        e.SelectedMeasure == RiskMeasureType.Preventive ? e.Preventive!.MeasureDescription :
        e.SelectedMeasure == RiskMeasureType.Corrective ? e.Corrective!.MeasureDescription :
        null);

    [AutoExpressionField]
    public static decimal? ReducedRiskValue(this ProjectRiskEntity e) => As.Expression(() =>
        e.SelectedMeasure == RiskMeasureType.Preventive ? e.Preventive!.ReducedRiskValue :
        e.SelectedMeasure == RiskMeasureType.Corrective ? e.Corrective!.ReducedRiskValue :
        (decimal?)null);

    [AutoExpressionField]
    public static decimal MeasuredImpactValue(this ProjectRiskEntity e) => As.Expression(() =>
        e.Project.InDB(p => ((Entity)p).Mixin<ProjectRiskMixin>().RiskManagement!.ProjectOverallValue) * e.MeasuredImpact ?? 0);

    [AutoExpressionField]
    public static decimal? MeasuredRiskValue(this ProjectRiskEntity e) => As.Expression(() => e.MeasuredImpactValue() * e.MeasuredProbability);

    [AutoExpressionField]
    public static decimal? MeasuredRiskValuePercent(this ProjectRiskEntity e) => As.Expression(() => e.MeasuredImpact * e.MeasuredProbability);

    [AutoExpressionField]
    public static decimal? TotalRiskValue(this ProjectEntity e) => As.Expression(() =>
        e.ActiveRisks().Sum(r => r.RiskValue()));

    [AutoExpressionField]
    public static decimal? TotalMeasuredRiskValue(this ProjectEntity e) => As.Expression(() =>
        e.ActiveRisks().Sum(r => r.MeasuredRiskValue()));

    [AutoExpressionField]
    public static decimal? TotalChanceValue(this ProjectEntity e) => As.Expression(() =>
        e.ActiveRisks().Sum(r => r.RiskValue()));

    [AutoExpressionField]
    public static decimal? TotalMeasuredChanceValue(this ProjectEntity e) => As.Expression(() =>
        e.ActiveRisks().Sum(r => r.MeasuredRiskValue()));

    [AutoExpressionField]
    public static IQueryable<ProjectRiskEntity> RisksAndChances(this ProjectEntity e) =>
        As.Expression(() => Database.Query<ProjectRiskEntity>().Where(a => a.Project.Is(e)));

    [AutoExpressionField]
    public static IQueryable<ProjectRiskEntity> ActiveRisks(this ProjectEntity e) =>
        As.Expression(() => Database.Query<ProjectRiskEntity>()
        .Where(a => a.Project.Is(e) && a.Type == RiskType.Risk && a.Status == RiskStatusType.Active));

    [AutoExpressionField]
    public static IQueryable<ProjectRiskEntity> ActiveChances(this ProjectEntity e) =>
        As.Expression(() => Database.Query<ProjectRiskEntity>()
        .Where(a => a.Project.Is(e) && a.Type == RiskType.Chance && a.Status == RiskStatusType.Active));

    [AutoExpressionField]
    public static ProjectRiskTemplateEntity? ReportTemplate(this ProjectRiskEntity e) =>
        As.Expression(() => Database.Query<ProjectRiskTemplateEntity>()
        .Where(pt => pt.Project.Is(e.Project) && (pt.Customer == null || pt.Customer.Is(e.Customer)))
        .OrderByDescending(pt => pt.Customer)
        .FirstOrDefault());

    public static void Start(SchemaBuilder sb, 
        Func<Lite<WordTemplateEntity>?> getRiskManagementPercentReportTemplateConfig,
        Func<Lite<WordTemplateEntity>?> getRiskManagementReportTemplateConfig)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            getRiskManagementPercentReportTemplate = getRiskManagementPercentReportTemplateConfig;
            getRiskManagementReportTemplate = getRiskManagementReportTemplateConfig;

            MixinDeclarations.AssertDeclared(typeof(ProjectEntity), typeof(ProjectRiskMixin));

            MixinDeclarations.AssertDeclared(typeof(MilestoneEntity), typeof(MilestoneRiskMixin));
            MixinDeclarations.AssertDeclared(typeof(ProtocolPointEntity), typeof(ProtocolRiskMixin));

            sb.Include<ProjectRiskEntity>()
                .WithUniqueIndex(pr => new { pr.Project, pr.Customer, pr.Title })
                .WithUniqueIndex(pr => new { pr.Project, pr.Customer, pr.RiskNumber }, pr => pr.RiskNumber != null)
                .WithUniqueIndex(pr => new { pr.Project, pr.RiskLibrary }, pr => pr.RiskLibrary != null)
                .WithQuery(() => DynamicQueryCore.Auto(
                    from e in Database.Query<ProjectRiskEntity>()
                    select new
                    {
                        Entity = e,
                        e.Id,
                        e.Type,
                        Escalated = e.Escalated(),
                        e.Origin,
                        e.Project,
                        e.Customer,
                        e.RiskNumber,
                        e.Date,
                        e.Title,
                        e.RiskReporter,
                        e.Status,
                        e.PESTELCategory,
                        e.RiskOwner,
                        e.ImpactOnTime,
                        e.ImpactOnBudget,
                        e.ImpactOnQuality,
                        e.Probability,
                        e.Impact,
                        e.Category,
                        e.SelectedMeasure,
                        e.Priority,
                    }).ColumnDisplayName(a => a.Escalated, ProjectRiskMessage.Escalated));

            MilestoneLogic.CreateRisk = e => {
                if (e.Mixin<MilestoneRiskMixin>().AddToRisk && e.MilestoneRisk() == null)
                {
                    e.Save();
                    e.ConstructFrom(ProjectRiskOperation.CreateRiskFromMilestone);
                }
            };

            ProtocolLogic.CreateRisk = e => {
                if (e.Mixin<ProtocolRiskMixin>().Risk && e.ProtocolPointRisk() == null)
                {
                    e.Save();
                    e.ConstructFrom(ProjectRiskOperation.CreateRiskFromProtocolPoint);
                }
            };

            ProjectLogic.OnSave += proj =>
            {
                var oldRiskCategory = proj.InDB(a => a.Mixin<ProjectRiskMixin>().RiskManagement!.RiskCategoryTable);
                var newRiskCategory = proj.Mixin<ProjectRiskMixin>().RiskManagement?.RiskCategoryTable;

                if (!oldRiskCategory.Is(newRiskCategory))
                {
                    if (newRiskCategory == null)
                        proj.RisksAndChances().UnsafeUpdate(r => r.Category, r => null);
                    else
                    {
                        proj.Save();
                        proj.RisksAndChances()
                        .Where(r => r.Probability.HasValue && r.Impact.HasValue && r.Type == RiskType.Risk)
                        .UnsafeUpdate(r => r.Category, r => ((Entity)r.Project.Entity).Mixin<ProjectRiskMixin>().RiskManagement!.RiskCategoryTable!.Entity.GetRiskCategory(r.Probability!.Value, r.Impact!.Value));
                        proj.RisksAndChances()
                        .Where(r => r.Probability.HasValue && r.Impact.HasValue && r.Type == RiskType.Chance)
                        .UnsafeUpdate(r => r.Category, r => ((Entity)r.Project.Entity).Mixin<ProjectRiskMixin>().RiskManagement!.ChanceCategoryTable!.Entity.GetRiskCategory(r.Probability!.Value, r.Impact!.Value));
                    }
                }
            };

            QueryLogic.Expressions.Register((ProjectRiskEntity e) => e.ImpactValue(), ProjectRiskMessage.ImpactValue).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });
            QueryLogic.Expressions.Register((ProjectRiskEntity e) => e.RiskValue(), ProjectRiskMessage.RiskValue).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });
            QueryLogic.Expressions.Register((ProjectRiskEntity e) => e.RiskValuePercent(), ProjectRiskMessage.RiskValuePercent).Do(ex => { ex.ForceFormat = "p0"; });
            QueryLogic.Expressions.Register((ProjectRiskEntity e) => e.PreventiveMeasureCost(), ProjectRiskMessage.PreventiveMeasureCost).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });
            QueryLogic.Expressions.Register((ProjectRiskEntity e) => e.PreventiveTotalValue(), ProjectRiskMessage.PreventiveTotalValue).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });
            QueryLogic.Expressions.Register((ProjectRiskEntity e) => e.CorrectiveMeasureCost(), ProjectRiskMessage.CorrectiveMeasureCost).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });
            QueryLogic.Expressions.Register((ProjectRiskEntity e) => e.CorrectiveTotalValue(), ProjectRiskMessage.CorrectiveTotalValue).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });
            QueryLogic.Expressions.Register((ProjectRiskEntity e) => e.CostOfMeasure(), ProjectRiskMessage.CostOfMeasure).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });
            QueryLogic.Expressions.Register((ProjectRiskEntity e) => e.MeasuredImpactValue(), ProjectRiskMessage.MeasuredImpactValue).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });
            QueryLogic.Expressions.Register((ProjectRiskEntity e) => e.MeasuredRiskValue(), ProjectRiskMessage.MeasuredRiskValue).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });
            QueryLogic.Expressions.Register((ProjectRiskEntity e) => e.MeasuredRiskValuePercent(), ProjectRiskMessage.MeasuredRiskValuePercent).Do(ex => { ex.ForceFormat = "p0"; });
            QueryLogic.Expressions.Register((ProjectRiskEntity e) => e.PreventiveReducedRiskValuePercent(), ProjectRiskMessage.PreventiveReducedRiskValuePercent).Do(ex => { ex.ForceFormat = "p0"; });
            QueryLogic.Expressions.Register((ProjectRiskEntity e) => e.CorrectiveReducedRiskValuePercent(), ProjectRiskMessage.CorrectiveReducedRiskValuePercent).Do(ex => { ex.ForceFormat = "p0"; });
            QueryLogic.Expressions.Register((ProjectRiskEntity e) => e.CostOfMeasurePercent(), ProjectRiskMessage.CostOfMeasurePercent).Do(ex => { ex.ForceFormat = "p0"; });
            QueryLogic.Expressions.Register((ProjectRiskEntity e) => e.MeasureDescription(), ProjectRiskMessage.MeasureDescription);
            QueryLogic.Expressions.Register((ProjectRiskEntity e) => e.ReducedRiskValue(), ProjectRiskMessage.ReducedRiskValue);
            QueryLogic.Expressions.Register((ProjectRiskEntity e) => e.Escalated(), ProjectRiskMessage.Escalated);

            QueryLogic.Expressions.Register((ProjectEntity e) => e.TotalRiskValue(), ProjectRiskMessage.TotalRiskValue).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });
            QueryLogic.Expressions.Register((ProjectEntity e) => e.TotalMeasuredRiskValue(), ProjectRiskMessage.TotalMeasuredRiskValue).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });

            QueryLogic.Expressions.Register((ProjectEntity e) => e.TotalChanceValue(), ProjectRiskMessage.TotalChanceValue).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });
            QueryLogic.Expressions.Register((ProjectEntity e) => e.TotalMeasuredChanceValue(), ProjectRiskMessage.TotalMeasuredChanceValue).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });

            QueryLogic.Expressions.Register((ProjectEntity e) => e.ActiveRisks(), ProjectRiskMessage.ActiveRisks);
            QueryLogic.Expressions.Register((ProjectEntity e) => e.ActiveChances(), ProjectRiskMessage.ActiveChances);
            QueryLogic.Expressions.Register((ProjectEntity e) => e.RisksAndChances(), ProjectRiskMessage.RisksAndChances);

            QueryLogic.Expressions.Register((ProtocolPointEntity pp) => pp.ProtocolPointRisk(), ProtocolMessage.ProtocolPointRisk);
            
            QueryLogic.Expressions.Register((ProjectRiskEntity e) => e.ReportTemplate(), ProjectMessage.ReportTemplate);

            UnitAttribute.UnitTranslations.Add("PD", () => ProjectMessage.PD.NiceToString());

            ProjectRiskGraph.Register();

            sb.Include<ProjectRiskTemplateEntity>()
                .WithSave(ProjectRiskTemplateOperation.Save)
                .WithDelete(ProjectRiskTemplateOperation.Delete)
                .WithUniqueIndex(t => new { t.Project, t.Customer })
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Project,
                    e.Customer,
                    e.Template,
                    e.OnlyPercentTemplate
                });
        }
    }

    public class ProjectRiskGraph : Graph<ProjectRiskEntity>
    {
        public static void Register()
        {
            new ConstructFrom<IProject>(ProjectRiskOperation.CreateProjectRiskFromProject)
            {
                Construct = (proj, args) =>
                {
                    return new ProjectRiskEntity
                    {
                        Project = proj.ToLite(),
                        Date = Clock.Now.ToDateOnly(),
                        CurrentEscalationLevel = GetEscalationLevel(proj.ToLite()),
                    };
                }
            }.Register();

            new ConstructFrom<ProtocolPointEntity>(ProjectRiskOperation.CreateRiskFromProtocolPoint)
            {
                Construct = (protocol, args) =>
                {
                    var desc = $"Risk from protocol point: {protocol}";
                    var customer = protocol.MeetingProtocol?.InDB(mp => mp.Customer);
                    return new ProjectRiskEntity
                    {
                        Project = (Lite<IProject>)protocol.Project,
                        Customer = customer,
                        Date = Clock.Now.ToDateOnly(),
                        Title = desc,
                        RiskNumber = (Database.Query<ProjectRiskEntity>().Where(pr => ((Lite<Entity>)pr.Project).Is(protocol.Project) && pr.Customer.Is(customer)).Max(pr => pr.RiskNumber) ?? 0) + 1,
                        ProtocolPoint = protocol.ToLite(),
                        Status = RiskStatusType.Draft,

                        CurrentEscalationLevel = GetEscalationLevel((Lite<IProject>)protocol.Project),
                    }.Save();
                }
            }.Register();

            new ConstructFrom<MilestoneEntity>(ProjectRiskOperation.CreateRiskFromMilestone)
            {
                Construct = (milestone, args) =>
                {
                    var desc = $"Risk from milestone: {milestone}";

                    return new ProjectRiskEntity
                    {
                        Project = milestone.Project,
                        Date = Clock.Now.ToDateOnly(),
                        Title = desc,
                        RiskNumber = (Database.Query<ProjectRiskEntity>().Where(pr => pr.Project.Is(milestone.Project)).Max(pr => pr.RiskNumber) ?? 0) + 1,
                        Milestone = milestone.ToLite(),
                        Status = RiskStatusType.Draft,

                        CurrentEscalationLevel = GetEscalationLevel(milestone.Project),
                    }.Save();
                }
            }.Register();

            new ConstructFrom<ProjectRiskEntity>(ProjectRiskOperation.CopyToAnotherProject)
            {
                Construct = (pr, args) =>
                {
                    var project = args.GetArg<Lite<ProjectEntity>>();
                    var model = args.GetArg<MissingMembersModel>();
                    ProtocolLogic.CreateMissingMembers(model, project);

                    return new ProjectRiskEntity
                    {
                        Project = project,
                        Customer = pr.Customer,
                        Date = Clock.Now.ToDateOnly(),
                        RiskNumber = pr.RiskNumber,
                        Title = pr.Title,
                        RiskReporter = GetMemberFromDestinationProject(project, pr.RiskReporter),
                        PESTELCategory = pr.PESTELCategory,
                        RiskDescription = pr.RiskDescription,
                        CauseDescription = pr.CauseDescription,
                        ImpactDescription = pr.ImpactDescription,
                        RiskOwner = GetMemberFromDestinationProject(project, pr.RiskOwner),
                        ImpactOnTime = pr.ImpactOnTime,
                        ImpactOnBudget = pr.ImpactOnBudget,
                        ImpactOnQuality = pr.ImpactOnQuality,
                        Status = pr.Status,
                        Probability = pr.Probability,
                        Impact = pr.Impact,
                        Preventive = pr.Preventive,
                        Corrective = pr.Corrective,
                        SelectedMeasure = pr.SelectedMeasure,
                        MeasuredProbability = pr.MeasuredProbability,
                        MeasuredImpact = pr.MeasuredImpact,
                        Priority = pr.Priority,
                        CurrentEscalationLevel = GetEscalationLevel(project),
                        AssessmentHistory = { new RiskAssessmentHistoryEmbedded {
                            Date =  Clock.Now,
                            Impact = pr.Impact,
                            Probability = pr.Probability,
                        } }
                    }.Save();
                }
            }.Register();

            new Execute(ProjectRiskOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) =>
                {
                    if (e.IsNew)
                    {
                        e.AssessmentHistory.Add(new RiskAssessmentHistoryEmbedded
                        {
                            Date = Clock.Now,
                            Impact = e.Impact,
                            Probability = e.Probability,
                        });
                    }
                    else
                    {
                        var oldProbability = e.InDB(r => r.Probability);
                        var oldImpact = e.InDB(r => r.Impact);

                        if (oldProbability != e.Probability || oldImpact != e.Impact)
                            e.AssessmentHistory.Add(new RiskAssessmentHistoryEmbedded
                            {
                                Date = Clock.Now,
                                Impact = e.Impact,
                                Probability = e.Probability,
                            });
                    }

                    if (e.Probability.HasValue && e.Impact.HasValue)
                    {
                        if(e.Project is Lite<ProjectEntity> pr)
                        {
                            var rm = pr.RetrieveFromCache().Mixin<ProjectRiskMixin>().RiskManagement;
                            if (rm != null && rm.RiskCategoryTable != null)
                            {
                                var rct = rm.RiskCategoryTable!.RetrieveFromCache();

                                e.SetReadonly(a => a.Category, rct.GetRiskCategory(e.Probability.Value, e.Impact.Value));
                            }
                        }
                    }
                },
            }.Register();

            new Delete(ProjectRiskOperation.Delete)
            {
                Delete = (e, _) =>
                {
                    if (e.ProtocolPoint != null)
                        e.ProtocolPoint.InDB().UnsafeUpdate(p => p.Mixin<ProtocolRiskMixin>().Risk, p => false);

                    if (e.Milestone != null)
                        e.Milestone.InDB().UnsafeUpdate(m => m.Mixin<MilestoneRiskMixin>().AddToRisk, m => false);

                    e.Delete();
                },
            }.Register();
        }

        public static Func<Lite<IProject>, EscalationLevel> GetEscalationLevel = (e) => EscalationLevel.Project;

        private static Lite<IProjectMember>? GetMemberFromDestinationProject(Lite<ProjectEntity> project, Lite<IProjectMember>? memberLite)
        {
            if (memberLite == null)
                return null;

            if (memberLite is Lite<ProjectMemberEntity>)
            {
                var member = (memberLite as Lite<ProjectMemberEntity>)!.Retrieve();
                var memberInDestProject = Database.Query<ProjectMemberEntity>().FirstOrDefault(pm => pm.Project.Is(project) && pm.User.Is(member.User));
                if (memberInDestProject == null)
                    throw new ApplicationException(ProjectMessage._0DoesNotExistAsProjectMemberInThe1Project.NiceToString(member.ToString(), project.ToString()));
                return memberInDestProject.ToLite();
            }
            else if (memberLite is Lite<ExternalProjectMemberEntity>)
            {
                var member = (memberLite as Lite<ExternalProjectMemberEntity>)!.Retrieve();
                var memberInDestProject = Database.Query<ExternalProjectMemberEntity>().FirstOrDefault(pm => pm.Project.Is(project) && pm.SimilarTo(member));
                if (memberInDestProject == null)
                    throw new ApplicationException(ProjectMessage._0DoesNotExistAsExternalProjectMemberInThe1Project.NiceToString(member.ToString(), project.ToString()));
                return memberInDestProject.ToLite();
            }
            else
                throw new ApplicationException($"{memberLite} has unknown member type in {project} project!");
        }
    }
}

