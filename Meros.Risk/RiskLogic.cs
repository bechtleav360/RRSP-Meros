using Meros.Project;
using Meros.Protocol;
using Signum.Authorization;
using Signum.Entities;
using Signum.Word;

namespace Meros.Risk;
public static class RiskLogic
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
    public static IQueryable<Lite<IDomainEntity>> EscallatedOwners(this RiskEntity e) =>
    As.Expression(() => e.MListElements((RiskEntity r) => r.EscalationHistory).Where(s =>
        s.Element.Type == EscalationType.Escalation && e.CurrentEscalationLevel > s.Element.FromEscalationLevel).Select(r => r.Element.From));


    [AutoExpressionField]
    public static Lite<IDomainEntity>? FirstOwner(this RiskEntity e) =>
        As.Expression(() => e.EscalationHistory.Count > 0 ? e.EscalationHistory.OrderBy(a => a.DoneAt).First().From : null);

    [AutoExpressionField]
    public static bool Escalated(this RiskEntity e) => 
        As.Expression(() => e.EscalationHistory.Count > 0 && e.CurrentEscalationLevel > e.MListElements(a=>a.EscalationHistory).SingleOrDefault(a=>a.RowOrder == 0)!.Element.FromEscalationLevel);

    [AutoExpressionField]
    public static RiskEntity? MilestoneRisk(this MilestoneEntity e) =>
        As.Expression(() => Database.Query<RiskEntity>().Where(pr => pr.Milestone.Is(e)).FirstOrDefault());

    [AutoExpressionField]
    public static RiskEntity? ProtocolPointRisk(this ProtocolPointEntity e) => As.Expression(() =>
        Database.Query<RiskEntity>().FirstOrDefault(p => p.ProtocolPoint.Is(e)));

    [AutoExpressionField]
    public static decimal? OwnerOverallValue(this RiskEntity e) => As.Expression(() =>
        e.Domain.InDB(p => (decimal?)((Entity)p).Mixin<DomainRiskMixin>().RiskManagement!.OverallValue));

    [AutoExpressionField]
    public static decimal? ImpactValue(this RiskEntity e) => As.Expression(() => e.OwnerOverallValue() * e.Impact);

    [AutoExpressionField]
    public static decimal? RiskValue(this RiskEntity e) => As.Expression(() => e.ImpactValue() * e.Probability);

    [AutoExpressionField]
    public static decimal? RiskValuePercent(this RiskEntity e) => As.Expression(() => e.Impact * e.Probability);

    [AutoExpressionField]
    public static decimal? PreventiveMeasureCost(this RiskEntity e) => As.Expression(() =>
        e.Preventive != null ? e.Preventive!.CostsInPD * e.Domain.InDB(p => (decimal?)p.AverageDailyRate) : null);

    [AutoExpressionField]
    public static decimal? CorrectiveMeasureCost(this RiskEntity e) => As.Expression(() =>
        e.Corrective != null ? e.Corrective.CostsInPD * e.Domain.InDB(p => (decimal?)p.AverageDailyRate) : null);

    [AutoExpressionField]
    public static decimal? PreventiveTotalValue(this RiskEntity e) => As.Expression(() =>
        e.Preventive != null ? e.Preventive.ReducedRiskValue - e.PreventiveMeasureCost() : null);

    [AutoExpressionField]
    public static decimal? PreventiveReducedRiskValuePercent(this RiskEntity e) => As.Expression(() =>
        e.Preventive != null && e.OwnerOverallValue().HasValue ? e.Preventive.ReducedRiskValue / e.OwnerOverallValue() : (decimal?)null);

    [AutoExpressionField]
    public static decimal? CorrectiveReducedRiskValuePercent(this RiskEntity e) => As.Expression(() =>
        e.Corrective != null && e.OwnerOverallValue().HasValue ?
            e.Corrective.ReducedRiskValue / e.OwnerOverallValue() : (decimal?)null);

    [AutoExpressionField]
    public static decimal? CorrectiveTotalValue(this RiskEntity e) => As.Expression(() =>
        e.Corrective != null ? e.Corrective.ReducedRiskValue - e.CorrectiveMeasureCost() : null);

    [AutoExpressionField]
    public static decimal? CostOfMeasure(this RiskEntity e) => As.Expression(() =>
        e.SelectedMeasure == RiskMeasureType.Preventive ? e.PreventiveMeasureCost() : e.CorrectiveMeasureCost());

    [AutoExpressionField]
    public static decimal? CostOfMeasurePercent(this RiskEntity e) => As.Expression(() =>
        e.OwnerOverallValue().HasValue ? e.CostOfMeasure() / e.OwnerOverallValue() : null);

    [AutoExpressionField]
    public static string? MeasureDescription(this RiskEntity e) => As.Expression(() =>
        e.SelectedMeasure == RiskMeasureType.Preventive ? e.Preventive!.MeasureDescription :
        e.SelectedMeasure == RiskMeasureType.Corrective ? e.Corrective!.MeasureDescription :
        null);

    [AutoExpressionField]
    public static decimal? ReducedRiskValue(this RiskEntity e) => As.Expression(() =>
        e.SelectedMeasure == RiskMeasureType.Preventive ? e.Preventive!.ReducedRiskValue :
        e.SelectedMeasure == RiskMeasureType.Corrective ? e.Corrective!.ReducedRiskValue :
        (decimal?)null);

    [AutoExpressionField]
    public static decimal MeasuredImpactValue(this RiskEntity e) => As.Expression(() =>
        e.Domain.InDB(p => ((Entity)p).Mixin<DomainRiskMixin>().RiskManagement!.OverallValue) * e.MeasuredImpact ?? 0);

    [AutoExpressionField]
    public static decimal? MeasuredRiskValue(this RiskEntity e) => As.Expression(() => e.MeasuredImpactValue() * e.MeasuredProbability);

    [AutoExpressionField]
    public static decimal? MeasuredRiskValuePercent(this RiskEntity e) => As.Expression(() => e.MeasuredImpact * e.MeasuredProbability);

    [AutoExpressionField]
    public static decimal? TotalRiskValue(this IDomainEntity e) => As.Expression(() =>
        e.ActiveRisks().Sum(r => r.RiskValue()));

    [AutoExpressionField]
    public static decimal? TotalMeasuredRiskValue(this IDomainEntity e) => As.Expression(() =>
        e.ActiveRisks().Sum(r => r.MeasuredRiskValue()));

    [AutoExpressionField]
    public static decimal? TotalChanceValue(this IDomainEntity e) => As.Expression(() =>
        e.ActiveRisks().Sum(r => r.RiskValue()));

    [AutoExpressionField]
    public static decimal? TotalMeasuredChanceValue(this IDomainEntity e) => As.Expression(() =>
        e.ActiveRisks().Sum(r => r.MeasuredRiskValue()));

    [AutoExpressionField]
    public static IQueryable<RiskEntity> RisksAndChances(this IDomainEntity e) =>
        As.Expression(() => Database.Query<RiskEntity>().Where(a => a.Domain.Is(e)));

    [AutoExpressionField]
    public static IQueryable<RiskEntity> ActiveRisks(this IDomainEntity e) =>
        As.Expression(() => Database.Query<RiskEntity>()
        .Where(a => a.Domain.Is(e) && a.Type == RiskType.Risk && a.Status == RiskStatusType.Active));

    [AutoExpressionField]
    public static IQueryable<RiskEntity> ActiveChances(this IDomainEntity e) =>
        As.Expression(() => Database.Query<RiskEntity>()
        .Where(a => a.Domain.Is(e) && a.Type == RiskType.Chance && a.Status == RiskStatusType.Active));

    [AutoExpressionField]
    public static RiskTemplateEntity? ReportTemplate(this RiskEntity e) =>
        As.Expression(() => Database.Query<RiskTemplateEntity>()
        .Where(pt => pt.Domain.Is(e.Domain) && (pt.Customer == null || pt.Customer.Is(e.Customer)))
        .OrderByDescending(pt => pt.Customer)
        .FirstOrDefault());

    public static void Start(SchemaBuilder sb, 
        Func<Lite<WordTemplateEntity>?> getRiskManagementPercentReportTemplateConfig,
        Func<Lite<WordTemplateEntity>?> getRiskManagementReportTemplateConfig)
    {
        if (sb.AlreadyDefined(MethodInfo.GetCurrentMethod()))
            return;

        getRiskManagementPercentReportTemplate = getRiskManagementPercentReportTemplateConfig;
        getRiskManagementReportTemplate = getRiskManagementReportTemplateConfig;


        foreach (var type in sb.Schema.FindImplementations((RiskEntity r) => r.Domain).Types)
            MixinDeclarations.AssertDeclared(type, typeof(DomainRiskMixin));

        MixinDeclarations.AssertDeclared(typeof(MilestoneEntity), typeof(MilestoneRiskMixin));
        MixinDeclarations.AssertDeclared(typeof(ProtocolPointEntity), typeof(ProtocolRiskMixin));

        sb.Include<RiskEntity>()
            .WithUniqueIndex(pr => new { pr.Domain, pr.Customer, pr.Title })
            .WithUniqueIndex(pr => new { pr.Domain, pr.Customer, pr.RiskNumber })
            .WithUniqueIndex(pr => new { pr.Domain, pr.RiskLibrary })
            .WithQuery(() => DynamicQueryCore.Auto(
                from e in Database.Query<RiskEntity>()
                select new
                {
                    Entity = e,
                    e.Id,
                    e.Type,
                    Escalated = e.Escalated(),
                    e.Origin,
                    e.Domain,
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
                }).ColumnDisplayName(a => a.Escalated, RiskMessage.Escalated));


        QueryLogic.Expressions.Register((RiskEntity r) => r.EscallatedOwners());

        sb.Schema.WhenIncluded<ProgramEntity>(() =>
        {
            OperationLogic.FindConstruct(ProgramOperation.Create).OverrideConstruct(oldCostruct => (arg) =>
            {
                var program = oldCostruct([]) ?? new ProgramEntity();
                program.Mixin<DomainRiskMixin>().RiskManagement = new RiskManagementEmbedded();
                return program;
            });
        });
      
        sb.Schema.WhenIncluded<PortfolioEntity>(() =>
        {
            OperationLogic.FindConstruct(PortfolioOperation.Create).OverrideConstruct(oldCostruct => (arg) =>
            {
                var portfolio = oldCostruct([]) ?? new PortfolioEntity();
                portfolio.Mixin<DomainRiskMixin>().RiskManagement = new RiskManagementEmbedded();
                return portfolio;
            });
        });

        MilestoneLogic.CreateRisk = e => 
        {
            if (e.Mixin<MilestoneRiskMixin>().AddToRisk && (e.IsNew || e.MilestoneRisk() == null))
            {
                e.Save();
                e.ConstructFrom(RiskOperation.CreateRiskFromMilestone);
            }
        };

        ProtocolLogic.CreateRisk = e => {
            if (e.Mixin<ProtocolRiskMixin>().Risk && (e.IsNew || e.ProtocolPointRisk() == null))
            {
                e.Save();
                e.ConstructFrom(RiskOperation.CreateRiskFromProtocolPoint);
            }
        };

        ProjectLogic.OnSave += proj =>
        {
            if (proj.IsNew)
                return;

            var oldRiskCategory = proj.InDB(a => a.Mixin<DomainRiskMixin>().RiskManagement!.RiskCategoryTable);
            var newRiskCategory = proj.Mixin<DomainRiskMixin>().RiskManagement?.RiskCategoryTable;

            if (!oldRiskCategory.Is(newRiskCategory))
            {
                if (newRiskCategory == null)
                    proj.RisksAndChances().UnsafeUpdate(r => r.Category, r => null);
                else
                {
                    proj.Save();
                    proj.RisksAndChances()
                    .Where(r => r.Probability.HasValue && r.Impact.HasValue && r.Type == RiskType.Risk)
                    .UnsafeUpdate(r => r.Category, r => ((Entity)r.Domain.Entity).Mixin<DomainRiskMixin>().RiskManagement!.RiskCategoryTable!.Entity.GetRiskCategory(r.Probability!.Value, r.Impact!.Value));
                    proj.RisksAndChances()
                    .Where(r => r.Probability.HasValue && r.Impact.HasValue && r.Type == RiskType.Chance)
                    .UnsafeUpdate(r => r.Category, r => ((Entity)r.Domain.Entity).Mixin<DomainRiskMixin>().RiskManagement!.ChanceCategoryTable!.Entity.GetRiskCategory(r.Probability!.Value, r.Impact!.Value));
                }
            }
        };

        QueryLogic.Expressions.Register((RiskEntity e) => e.ImpactValue(), RiskMessage.ImpactValue).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });
        QueryLogic.Expressions.Register((RiskEntity e) => e.RiskValue(), RiskMessage.RiskValue).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });
        QueryLogic.Expressions.Register((RiskEntity e) => e.RiskValuePercent(), RiskMessage.RiskValuePercent).Do(ex => { ex.ForceFormat = "p0"; });
        QueryLogic.Expressions.Register((RiskEntity e) => e.PreventiveMeasureCost(), RiskMessage.PreventiveMeasureCost).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });
        QueryLogic.Expressions.Register((RiskEntity e) => e.PreventiveTotalValue(), RiskMessage.PreventiveTotalValue).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });
        QueryLogic.Expressions.Register((RiskEntity e) => e.CorrectiveMeasureCost(), RiskMessage.CorrectiveMeasureCost).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });
        QueryLogic.Expressions.Register((RiskEntity e) => e.CorrectiveTotalValue(), RiskMessage.CorrectiveTotalValue).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });
        QueryLogic.Expressions.Register((RiskEntity e) => e.CostOfMeasure(), RiskMessage.CostOfMeasure).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });
        QueryLogic.Expressions.Register((RiskEntity e) => e.MeasuredImpactValue(), RiskMessage.MeasuredImpactValue).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });
        QueryLogic.Expressions.Register((RiskEntity e) => e.MeasuredRiskValue(), RiskMessage.MeasuredRiskValue).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });
        QueryLogic.Expressions.Register((RiskEntity e) => e.MeasuredRiskValuePercent(), RiskMessage.MeasuredRiskValuePercent).Do(ex => { ex.ForceFormat = "p0"; });
        QueryLogic.Expressions.Register((RiskEntity e) => e.PreventiveReducedRiskValuePercent(), RiskMessage.PreventiveReducedRiskValuePercent).Do(ex => { ex.ForceFormat = "p0"; });
        QueryLogic.Expressions.Register((RiskEntity e) => e.CorrectiveReducedRiskValuePercent(), RiskMessage.CorrectiveReducedRiskValuePercent).Do(ex => { ex.ForceFormat = "p0"; });
        QueryLogic.Expressions.Register((RiskEntity e) => e.CostOfMeasurePercent(), RiskMessage.CostOfMeasurePercent).Do(ex => { ex.ForceFormat = "p0"; });
        QueryLogic.Expressions.Register((RiskEntity e) => e.MeasureDescription(), RiskMessage.MeasureDescription);
        QueryLogic.Expressions.Register((RiskEntity e) => e.ReducedRiskValue(), RiskMessage.ReducedRiskValue);
        QueryLogic.Expressions.Register((RiskEntity e) => e.Escalated(), RiskMessage.Escalated);

        QueryLogic.Expressions.Register((IDomainEntity e) => e.TotalRiskValue(), RiskMessage.TotalRiskValue).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });
        QueryLogic.Expressions.Register((IDomainEntity e) => e.TotalMeasuredRiskValue(), RiskMessage.TotalMeasuredRiskValue).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });

        QueryLogic.Expressions.Register((IDomainEntity e) => e.TotalChanceValue(), RiskMessage.TotalChanceValue).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });
        QueryLogic.Expressions.Register((IDomainEntity e) => e.TotalMeasuredChanceValue(), RiskMessage.TotalMeasuredChanceValue).Do(ex => { ex.ForceUnit = "€"; ex.ForceFormat = "N2"; });

        QueryLogic.Expressions.Register((IDomainEntity e) => e.ActiveRisks(), RiskMessage.ActiveRisks);
        QueryLogic.Expressions.Register((IDomainEntity e) => e.ActiveChances(), RiskMessage.ActiveChances);
        QueryLogic.Expressions.Register((IDomainEntity e) => e.RisksAndChances(), RiskMessage.RisksAndChances);

        QueryLogic.Expressions.Register((ProtocolPointEntity pp) => pp.ProtocolPointRisk(), ProtocolMessage.ProtocolPointRisk);

        QueryLogic.Expressions.Register((RiskEntity e) => e.ReportTemplate(), ProjectMessage.ReportTemplate);

        UnitAttribute.UnitTranslations.Add("PD", () => ProjectMessage.PD.NiceToString());

        ProjectRiskGraph.Register();

        sb.Include<RiskTemplateEntity>()
            .WithSave(RiskTemplateOperation.Save)
            .WithDelete(RiskTemplateOperation.Delete)
            .WithUniqueIndex(t => new { t.Domain, t.Customer })
            .WithQuery(() => e => new
            {
                Entity = e,
                e.Id,
                e.Domain,
                e.Customer,
                e.Template,
                e.OnlyPercentTemplate
            });

        DomainRoleLogic.RegisterModuleName(typeof(RiskLogic), () => RiskMessage.RiskManagement.NiceToString());

        DomainRoleLogic.RegisterDomain<RiskEntity>(r => r.Domain);
        DomainRoleLogic.RegisterDomain<RiskTemplateEntity>(rt => rt.Domain);
    }

    public class ProjectRiskGraph : Graph<RiskEntity>
    {
        public static void Register()
        {
            new ConstructFrom<IDomainEntity>(RiskOperation.CreateRisk)
            {
                CanConstruct = e => PropertyRoute.Construct((RiskEntity r) => r.Domain).GetImplementations().Types.Contains(e.GetType()) ? null : DomainRoleMessage.NotSupportedFor0.NiceToString(e.GetType().NiceName()),
                Construct = (proj, args) =>
                {
                    return new RiskEntity
                    {
                        Domain = proj.ToLite(),
                        Date = Clock.Now.ToDateOnly(),
                        CurrentEscalationLevel = GetEscalationLevel(proj.ToLite()),
                    };
                }
            }.Register();

            new ConstructFrom<ProtocolPointEntity>(RiskOperation.CreateRiskFromProtocolPoint)
            {
                Construct = (protocol, args) =>
                {
                    var desc = RiskMessage.RiskFromProtocolPoint0.NiceToString(protocol.ToString());
                    var customer = protocol.MeetingProtocol?.InDB(mp => mp.Customer);
                    return new RiskEntity
                    {
                        Domain = (Lite<IDomainEntity>)protocol.Domain,
                        Customer = customer,
                        Date = Clock.Now.ToDateOnly(),
                        Title = desc,
                        RiskNumber = (Database.Query<RiskEntity>().Where(pr => pr.Domain.Is(protocol.Domain) && pr.Customer.Is(customer)).Max(pr => pr.RiskNumber) ?? 0) + 1,
                        ProtocolPoint = protocol.ToLite(),
                        Status = RiskStatusType.Draft,

                        CurrentEscalationLevel = GetEscalationLevel((Lite<IDomainEntity>)protocol.Domain),
                    }.Save();
                }
            }.Register();

            new ConstructFrom<MilestoneEntity>(RiskOperation.CreateRiskFromMilestone)
            {
                Construct = (milestone, args) =>
                {
                    var desc = $"Risk from milestone: {milestone}";

                    return new RiskEntity
                    {
                        Domain = milestone.Domain,
                        Date = Clock.Now.ToDateOnly(),
                        Title = desc,
                        RiskNumber = (Database.Query<RiskEntity>().Where(pr => pr.Domain.Is(milestone.Domain)).Max(pr => pr.RiskNumber) ?? 0) + 1,
                        Milestone = milestone.ToLite(),
                        Status = RiskStatusType.Draft,

                        CurrentEscalationLevel = GetEscalationLevel(milestone.Domain),
                    }.Save();
                }
            }.Register();

            new ConstructFrom<RiskEntity>(RiskOperation.CopyToAnotherProject)
            {
                Construct = (pr, args) =>
                {
                    var project = args.GetArg<Lite<ProjectEntity>>();
                    var model = args.GetArg<MissingMembersModel>();
                    ProtocolLogic.CreateMissingMembers(model, project);

                    return new RiskEntity
                    {
                        Domain = project,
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

            new Execute(RiskOperation.Save)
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
                        if(e.Domain is Lite<ProjectEntity> pr)
                        {
                            var rm = pr.RetrieveFromCache().Mixin<DomainRiskMixin>().RiskManagement;
                            if (rm != null && rm.RiskCategoryTable != null)
                            {
                                var rct = rm.RiskCategoryTable!.RetrieveFromCache();

                                e.SetReadonly(a => a.Category, rct.GetRiskCategory(e.Probability.Value, e.Impact.Value));
                            }
                        }
                    }
                },
            }.Register();

            new Execute(RiskOperation.Escalate)
            {
                CanExecute = e => GetNextEscalationLevel(e) is Escalation.Error error ? error.Message : null,
                Execute = (e, _) =>
                {
                    var escalation = GetNextEscalationLevel(e);
                    if (escalation is Escalation.Error error)
                        throw new ApplicationException(error.Message);

                    if (escalation is not Escalation.Success succ)
                        throw new UnexpectedValueException(escalation);

                    using (AuthLogic.Disable())
                    {

                        e.EscalationHistory.Add(new RiskEscalationEmbedded
                        {
                            From = e.Domain,
                            FromEscalationLevel = e.CurrentEscalationLevel,
                            To = succ.EscalateTo,
                            DoneAt = Clock.Now,
                            DoneBy = UserEntity.Current,
                            Type = EscalationType.Escalation,
                        });
                        e.Domain = succ.EscalateTo;
                        e.CurrentEscalationLevel = succ.EscalationLevel;
                        e.Save();
                    }
                },
            }.Register();

            new Execute(RiskOperation.Deescalate)
            {
                CanExecute = e => e.Domain.GetMyMember() == null ? RiskMessage.YouAreNotAMemberOfThisDomain.NiceToString() : e.EscalationHistory.Count == 0 ? RiskMessage.OnlyEscalatedRiskCanDeescalte.NiceToString() :
                    !e.EscalationHistory.Any(s => s.To.Is(e.Domain) && s.Type == EscalationType.Escalation) ?
                    RiskMessage.ThereIsNotAnyEscalationTo0.NiceToString(e.Domain.ToString()) : null,

                Execute = (e, _) =>
                {
                    var lastEscalation = e.EscalationHistory.Where(h => h.To.Is(e.Domain) && h.Type == EscalationType.Escalation)
                        .OrderByDescending(h => h.DoneAt).FirstEx();

                    using (AuthLogic.Disable())
                    {

                        e.EscalationHistory.Add(new RiskEscalationEmbedded
                        {
                            From = e.Domain,
                            FromEscalationLevel = e.CurrentEscalationLevel,
                            To = lastEscalation.From,
                            DoneAt = Clock.Now,
                            DoneBy = UserEntity.Current,
                            Type = EscalationType.Deescalation
                        });
                        e.Domain = lastEscalation.From;
                        e.CurrentEscalationLevel = lastEscalation.FromEscalationLevel;

                        e.Save();
                    }
                },
            }.Register();

            new Delete(RiskOperation.Delete)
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

        record Escalation
        {
            public record Error(string Message) : Escalation;

            public record Success(EscalationLevel EscalationLevel, Lite<IDomainEntity> EscalateTo) : Escalation;
        }

        private static Escalation GetNextEscalationLevel(RiskEntity e)
        {
            var parent = e.Domain.Parent();
            return parent switch
            {
                Lite<ProgramEntity> program => new Escalation.Success(EscalationLevel.Program, program),
                Lite<PortfolioEntity> portfolio =>
                ((PortfolioLiteModel)portfolio.Model!).Type == PortfolioType.Portfolio ?
                new Escalation.Success(EscalationLevel.Portfolio, portfolio) :
                new Escalation.Success(EscalationLevel.SuperPortfolio, portfolio),
                null => new Escalation.Error(RiskMessage.ParentPortfolioNotFound.NiceToString()),
                _ => throw new InvalidOperationException($"Unknown parent of type `{parent.GetType()}`")
            };
        }

        public static EscalationLevel GetEscalationLevel(Lite<IDomainEntity> domain)
        {
            if (domain is Lite<ProjectEntity>)
                return EscalationLevel.Project;

            if (domain is Lite<ProgramEntity>)
                return EscalationLevel.Program;

            if (domain is Lite<PortfolioEntity> port)
            {
                return ((PortfolioLiteModel)port.Model!).Type switch
                {
                    PortfolioType.Portfolio => EscalationLevel.Portfolio,
                    PortfolioType.OrganizationalPortfolio => EscalationLevel.SuperPortfolio,
                    var a => throw new UnexpectedValueException(a),
                };
            }
            throw new UnexpectedValueException(domain);
        }

        private static Lite<IDomainMember>? GetMemberFromDestinationProject(Lite<ProjectEntity> project, Lite<IDomainMember>? memberLite)
        {
            if (memberLite == null)
                return null;

            if (memberLite is Lite<MemberEntity>)
            {
                var member = (memberLite as Lite<MemberEntity>)!.Retrieve();
                var memberInDestProject = Database.Query<MemberEntity>().FirstOrDefault(pm => pm.Domain.Is(project) && pm.User.Is(member.User));
                if (memberInDestProject == null)
                    throw new ApplicationException(ProjectMessage._0DoesNotExistAsProjectMemberInThe1Project.NiceToString(member.ToString(), project.ToString()));
                return memberInDestProject.ToLite();
            }
            else if (memberLite is Lite<ExternalMemberEntity>)
            {
                var member = (memberLite as Lite<ExternalMemberEntity>)!.Retrieve();
                var memberInDestProject = Database.Query<ExternalMemberEntity>().FirstOrDefault(pm => pm.Domain.Is(project) && pm.SimilarTo(member));
                if (memberInDestProject == null)
                    throw new ApplicationException(ProjectMessage._0DoesNotExistAsExternalProjectMemberInThe1Project.NiceToString(member.ToString(), project.ToString()));
                return memberInDestProject.ToLite();
            }
            else
                throw new ApplicationException($"{memberLite} has unknown member type in {project} project!");
        }
    }
}

