using DocumentFormat.OpenXml;
using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Spreadsheet;
using Meros.Planning.Base;
using Meros.Planning.BusinessCase;
using Meros.Planning.PSC;
using Meros.Planning.Sprint;
using Meros.Planning.WorkPackage;
using Meros.Project;
using Meros.Tasks;
using Meros.WorkLogs;
using Signum.Authorization;
using Signum.Authorization.ActiveDirectory;
using Signum.Authorization.Rules;
using Signum.Engine.Sync;
using Signum.Excel;
using Signum.Files;
using Signum.Scheduler;
using Signum.Word;
using System.Globalization;
using System.IO;
using Spreadsheet = DocumentFormat.OpenXml.Spreadsheet;

namespace Meros.Planning;
public static class PlanningLogic
{
    static Func<Lite<TaskEntity>?> getHolidayTask = null!;
    public static Lite<TaskEntity>? HolidayTask
    {
        get { return getHolidayTask(); }
    }

    [AutoExpressionField]
    public static bool IsAbsence(this DayPlanEntity e) => As.Expression(() => e.IsHolidayFromCalendar || e.OutlookAbsenceTime > 0 || e.OtherAbsenceTime > 0);

    [AutoExpressionField]
    public static decimal PlannedPercentage(this DayPlanEntity e) => As.Expression(() => 1 - e.RemainingTime / e.AvailableTime);

    [AutoExpressionField]
    public static bool HasArchivedProject(this DayPlanEntity e) => As.Expression(() => 
        e.ProjectPlans.Any(pp => pp.Project.Entity.State == ProjectState.Archived && pp.Project.Entity.LastOperationLog()!.Start.ToDateOnly() < e.Date));

    public static void Start(SchemaBuilder sb, Func<Lite<TaskEntity>?> getHolidyTaskConfig, 
        IFileTypeAlgorithm businessCaseBaseLineFileFolder, 
        Func<Lite<WordTemplateEntity>?> getBusinessCaseReportTemplateConfig,
        Func<Lite<WordTemplateEntity>?> getProjectCharterReportTemplateConfig)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            MixinDeclarations.AssertDeclared(typeof(DomainRoleEntity), typeof(DomainRolePlanningMixin));

            getHolidayTask = getHolidyTaskConfig;

            sb.Include<DayPlanEntity>()
                .WithUniqueIndex(dp => new { dp.User, dp.Date })
                .WithUniqueIndexMList(dp => dp.ProjectPlans, mle => new { mle.Parent, mle.Element.Project, mle.Element.Label })
                .WithSave(DayPlanOperation.Save)
                .WithDelete(DayPlanOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.User,
                    e.Date,
                    e.AvailableTime,
                    e.RemainingTime,
                });

            QueryLogic.Expressions.Register((DayPlanEntity dp) => dp.IsAbsence());
            QueryLogic.Expressions.Register((DayPlanEntity dp) => dp.HasArchivedProject());
            QueryLogic.Expressions.Register((DayPlanEntity dp) => dp.PlannedPercentage()).Do(dp => dp.ForceUnit = "p");

            OperationLogic.FindExecute(ProjectOperation.Archive).OverrideExecute(baseCall => (e, args) =>
            {
                baseCall(e, args);

                Database.MListQuery((DayPlanEntity dp) => dp.ProjectPlans).Where(mle => mle.Element.Project.Is(e) && mle.Parent.Date > Clock.Today)
                    .UnsafeUpdateMList(mle => mle.Element.Time, mle => 0);

                Database.Query<DayPlanEntity>().Where(dp => dp.Date > Clock.Today && dp.ProjectPlans.Any(p => p.Project.Is(e)))
                    .UnsafeUpdate(dp => dp.RemainingTime, dp => dp.CalculateReminingTime);

                Database.MListQuery((DayPlanEntity dp) => dp.ProjectPlans).Where(mle => mle.Element.Project.Is(e) && mle.Parent.Date > Clock.Today)
                    .UnsafeDeleteMList();

                Database.Query<DefaultWeeklyProjectPlanEntity>().Where(wp => wp.Project.Is(e)).UnsafeDelete();
                
            });

            new Graph<HolidayCalendarEntity>.Execute(DayPlanOperation.SyncPlans)
            {
                Execute = (e, _) =>
                {
                    SyncPlans(e);
                },
            }.Register();

            new Graph<HolidayCalendarEntity>.Execute(DayPlanOperation.AddPublicHolidays)
            {
                Execute = (e, _) =>
                {
                    AddYearPublicHolidays(e, Clock.Now.AddMonths(6).Year);
                },
            }.Register();

            SimpleTaskLogic.Register(PublicHolidayTask.SyncWorkLogs, stc =>
            {
                var year = Clock.Now.Year;
                var yearCalendar = Database.Query<HolidayCalendarEntity>().SingleOrDefault(c => c.Holidays.First().Date.Year == year);

                using (CultureInfoUtils.ChangeBothCultures(CultureInfo.GetCultureInfo("de-DE")))
                {
                    if (yearCalendar == null)
                    {
                        yearCalendar = new HolidayCalendarEntity
                        {
                            Name = ResourcePlanMessage.PublicHolidays0.NiceToString(year)
                        };

                        yearCalendar.Execute(HolidayCalendarOperation.Save);

                        AddYearPublicHolidays(yearCalendar, year);
                    }

                    SyncPlans(yearCalendar);

                    if (HolidayTask != null)
                        WorkLogLogic.SyncWorkLog(yearCalendar, HolidayTask, Clock.Now, Clock.Now.YearStart().ToDateOnly());
                }
                return null;
            });

            sb.Include<DefaultWeeklyProjectPlanEntity>()
                  .WithUniqueIndex(e => new {e.User, e.Project, e.Label})
                  .WithSave(DefaultWeeklyProjectPlanOperation.Save)
                  .WithDelete(DefaultWeeklyProjectPlanOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.User,
                      e.Project,
                      e.Label,
                      e.Time
                  });

            BaseLogic.Start(sb);
            BusinessCaseLogic.Start(sb, businessCaseBaseLineFileFolder, getBusinessCaseReportTemplateConfig);
            CharterLogic.Start(sb, getProjectCharterReportTemplateConfig);
        }
    }

    public static void RegisterTypeConditions()
    {
        DomainRoleLogic.RegisterDomains<DayPlanEntity>(a => a.ProjectPlans.Select(a => a.Project), dr => dr.Mixin<DomainRolePlanningMixin>().Planning, overridePr: PropertyRoute.Construct((DayPlanEntity p) => p.ProjectPlans[0].Project));
        DomainRoleLogic.RegisterDomain<EventEntity>(e => e.Project, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<RASCIMatrixEntity>(r => r.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<RASCIMatrixTaskEntity>(rt => rt.Parent!.Entity.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<GoalEntity>(pg => pg.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterParentsDomain<GoalEntity>(DomainCondition.ByParentDomain, sr => sr.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning, compile: true);
        DomainRoleLogic.RegisterChildrenDomain<GoalEntity>(DomainCondition.ByChildrenDomain, sr => sr.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning, compile: true);
        DomainRoleLogic.RegisterDomain<ProjectRequirementEntity>(pr => pr.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<ProjectAssumptionEntity>(pa => pa.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<ProjectServiceEntity>(ps => ps.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);

        TypeConditionLogic.Register(DomainCondition.Domain_Read, (ServiceTemplateEntity st) => st.Domain != null &&
            st.Domain.Entity.MyMember()!.Role!.Entity.Mixin<DomainRolePlanningMixin>().Planning != AccessLevel.None);
        TypeConditionLogic.Register(DomainCondition.Domain_Write, (ServiceTemplateEntity st) => st.Domain != null &&
            st.Domain.Entity.MyMember()!.Role!.Entity.Mixin<DomainRolePlanningMixin>().Planning >= AccessLevel.Write);
        TypeConditionLogic.Register(DomainCondition.Domain_Admin, (ServiceTemplateEntity st) => st.Domain != null &&
            st.Domain.Entity.MyMember()!.Role!.Entity.Mixin<DomainRolePlanningMixin>().Planning >= AccessLevel.Admin);

        DomainRoleLogic.RegisterDomain<ProjectDeliverableEntity>(pd => pd.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<ProjectConstraintEntity>(pc => pc.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<ProjectChangeRequestEntity>(pcr => pcr.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<ProjectChangeRequestCommentEntity>(pcrc => pcrc.ChangeRequest.Entity.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<ProjectChangeRequestTemplateEntity>(pcrt => pcrt.Project, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<SprintEntity>(s => s.Project, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<SprintWeekEntity>(sw => sw.Sprint.Entity.Project, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<SprintDayEntity>(sd => sd.Sprint.Entity.Project, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<ProjectTopicEntity>(pt => pt.Project, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<ProjectTeamEntity>(pt => pt.Project, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<PlanningRoleEntity>(pr => pr.Project, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<ProjectPlanEntity>(pp => pp.Project, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<PlanBaselineEntity>(pb => pb.ProjectPlan.Entity.Project, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<ProjectWorkPackageEntity>(wp => wp.ProjectPlan.Entity.Project, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<ProjectWorkPackageTemplateEntity>(wpt => wpt.Project, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<BusinessCaseEntity>(bc => bc.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<ProjectBusinessCaseTemplateEntity>(bct => bct.Project, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<CharterEntity>(c => c.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<ProjectCharterTemplateEntity>(ct => ct.Source, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
        DomainRoleLogic.RegisterDomain<CharterTextBlockEntity>(c => c.Charter!.Entity.Domain, dr => dr.Mixin<DomainRolePlanningMixin>().Planning);
    }


    public static void AddYearPublicHolidays(HolidayCalendarEntity entity, int year)
    {
        var holidays = new List<HolidayEmbedded>();

        holidays.Add(new HolidayEmbedded { Date = new DateOnly(year, 1, 1), Name = PublicHolidays.NewYearsDay.NiceToString() });
        holidays.Add(new HolidayEmbedded { Date = EasterSunday(year).AddDays(-2), Name = PublicHolidays.GoodFriday.NiceToString() });
        holidays.Add(new HolidayEmbedded { Date = EasterSunday(year).AddDays(1), Name = PublicHolidays.EasterMonday.NiceToString() });
        holidays.Add(new HolidayEmbedded { Date = new DateOnly(year, 5, 1), Name = PublicHolidays.LabourDay.NiceToString() });
        holidays.Add(new HolidayEmbedded { Date = EasterSunday(year).AddDays(39), Name = PublicHolidays.AscensionDay.NiceToString() });
        holidays.Add(new HolidayEmbedded { Date = EasterSunday(year).AddDays(50), Name = PublicHolidays.WhitMonday.NiceToString() });
        holidays.Add(new HolidayEmbedded { Date = EasterSunday(year).AddDays(60), Name = PublicHolidays.CorpusChristi.NiceToString() });
        holidays.Add(new HolidayEmbedded { Date = new DateOnly(year, 10, 3), Name = PublicHolidays.DayOfGermanUnity.NiceToString() });
        holidays.Add(new HolidayEmbedded { Date = new DateOnly(year, 11, 1), Name = PublicHolidays.AllSaintsDay.NiceToString() });
        holidays.Add(new HolidayEmbedded { Date = new DateOnly(year, 12, 25), Name = PublicHolidays.ChristmasDay.NiceToString() });
        holidays.Add(new HolidayEmbedded { Date = new DateOnly(year, 12, 26), Name = PublicHolidays._2ndDayOfChristmas.NiceToString() });

        var modified = false;

        holidays.ForEach(holiday =>
        {
            if (!entity.Holidays.Any(h => h.Date == holiday.Date))
            {
                entity.Holidays.Add(holiday);
                modified = true;
            }
        });

        if (modified)
            entity.Execute(HolidayCalendarOperation.Save);
    }

    private static DateOnly EasterSunday(int year)
    {
        int g = year % 19;
        int c = year / 100;
        int h = (c - c / 4 - (8 * c + 13) / 25
                                            + 19 * g + 15) % 30;
        int i = h - h / 28 * (1 - h / 28 *
                    (29 / (h + 1)) * ((21 - g) / 11));

        var day = i - (year + year / 4 +
                      i + 2 - c + c / 4) % 7 + 28;
        var month = 3;

        if (day > 31)
        {
            month++;
            day -= 31;
        }
        return new DateOnly(year, month, day);
    }

    public static void SyncPlans(HolidayCalendarEntity e, Lite<UserEntity>? user = null)
    {
        var holidays = e.InDB().SelectMany(e => e.Holidays)
            .Where(h => h.Date.DayOfWeek != DayOfWeek.Saturday && h.Date.DayOfWeek != DayOfWeek.Sunday)
            .Select(h => h.Date);

        var current = Database.Query<DayPlanEntity>()
            .Where(dp => (holidays.Contains(dp.Date) || dp.IsHolidayFromCalendar) && (user == null || dp.User.Is(user)))
            .ToList();

        var disabledUsers = Database.Query<UserEntity>().Where(a => a.DisabledOn != null).Select(u => KeyValuePair.Create(u.ToLite(), u.DisabledOn!.Value)).ToDictionaryEx();

        var should = Database.Query<UserEntity>().Where(u => u.Mixin<UserWorkLogMixin>().Contract != null && u.State == UserState.Active && (user == null || u.Is(user)))
            .SelectMany(u => holidays.Select(h => new DayPlanEntity
            {
                User = u.ToLite(),
                Date = h,
                IsHolidayFromCalendar = true,
                AvailableTime = u.Mixin<UserWorkLogMixin>().Contract!.Entity.AverageWorkDay,
            })).ToList();

        using (Transaction tr = new Transaction())
        {
            Synchronizer.Synchronize(
                  newDictionary: should.ToDictionary(n => (n.Date, n.User)),
                  oldDictionary: current.ToDictionary(o => (o.Date, o.User)),

                  createNew: (k, n) =>
                  {
                      n.Execute(DayPlanOperation.Save);
                  },

                  removeOld: (k, o) =>
                  {
                      var disabled = disabledUsers.TryGetS(k.User);
                      if (disabled != null && k.Date < disabled.ToDateOnly())
                          return;

                      if (o.Date.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday)
                          o.Delete(DayPlanOperation.Delete);
                      else
                      {
                          o.IsHolidayFromCalendar = false;
                          o.Execute(DayPlanOperation.Save);
                      }
                  },

                  merge: (k, n, o) =>
                  {
                      o.IsHolidayFromCalendar = true;
                      o.ProjectPlans.Clear();
                      o.Execute(DayPlanOperation.Save);
                  });
            tr.Commit();
        }
    }

    public static async Task<string> SyncOutlookEvents(string reqToken, CancellationToken token)
    {
        if (UserADMixin.CurrentOID == null)
            return "Current user has no OID";

        var events = await MicrosoftGraphCalendar.SyncOutlookVacations(reqToken, token);
        var user = UserEntity.Current.Retrieve();

        var averageWorkDay = user.Mixin<UserWorkLogMixin>().Contract!.Retrieve().AverageWorkDay;

        using (AuthLogic.Disable())
        using (Transaction tr = new Transaction())
        {
            var vacations = events.Where(e => e.IsFullDay).Distinct().ToList();

            var vacationDates = vacations.SelectMany(a => a.Start.ToDateOnly().To(a.End.ToDateOnly()).Where(d => d.DayOfWeek != DayOfWeek.Saturday && d.DayOfWeek != DayOfWeek.Sunday)).ToList();

            var current = Database.Query<DayPlanEntity>()
                .Where(dp => dp.User.Is(user) && (dp.OutlookAbsenceTime > 0 || vacationDates.Contains(dp.Date)))
                .ToList();

            var should = vacationDates.Select(d => new DayPlanEntity
            {
                User = user.ToLite(),
                Date = d,
                OutlookAbsenceTime = averageWorkDay,
                AvailableTime = averageWorkDay,
            }).ToList();

            List<(DateOnly date, VacationChange change)> changes = new List<(DateOnly date, VacationChange change)>();

            Synchronizer.Synchronize(
                  newDictionary: should.ToDictionaryEx(n => n.Date),
                  oldDictionary: current.ToDictionaryEx(o => o.Date),

                  createNew: (k, n) =>
                  {
                      changes.Add((n.Date, VacationChange.Inserted));
                      n.Execute(DayPlanOperation.Save);
                  },

                  removeOld: (k, o) =>
                  {
                      changes.Add((o.Date, VacationChange.Deleted));
                      if (k < user.DisabledOn.ToDateOnly())
                          return;

                      if (o.Date.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday)
                          o.Delete(DayPlanOperation.Delete);
                      else
                      {
                          o.OutlookAbsenceTime = 0;
                          o.Execute(DayPlanOperation.Save);
                      }
                  },

                  merge: (k, n, o) =>
                  {
                      var oldValue = o.OutlookAbsenceTime;
                      o.OutlookAbsenceTime = n.OutlookAbsenceTime;
                      o.OtherAbsenceTime = 0;
                      if (o.IsGraphModified)
                      {
                          if (o.IsHolidayFromCalendar)
                              o.OutlookAbsenceTime = 0;
                          else if (oldValue == 0 && o.OutlookAbsenceTime > 0)
                              changes.Add((n.Date, VacationChange.Inserted));
                          else if (oldValue > 0 && o.OutlookAbsenceTime == 0)
                              changes.Add((n.Date, VacationChange.Deleted));
                          else
                              changes.Add((n.Date, VacationChange.Updated));
                          o.Execute(DayPlanOperation.Save);
                      }
                      else
                          changes.Add((n.Date, VacationChange.NoChange));
                  });

            var message = ResourcePlanMessage.OutlookVacationsAreSyncedWithYourPlan.NiceToString() + "\n" +
                changes.OrderBy(d => d.date).Select(d => $"{d.date.ToShortDateString()} {d.change.NiceToString()}").ToString("\n");

            return tr.Commit(message);
        }
    }

    public static byte[] CreateExcelByHours(SavePlansRequest request)
    {
        var projects = request.model.UserOrGroup is Lite<PlanningGroupEntity> pg ? pg.Retrieve().Projects.ToList() : null;
        var valueIsDay = request.model.ValueType == ResourcePlanValueType.TotalDays;
        var plans = request.plans
            .SelectMany(dp => dp.ProjectPlans, (dp, prj) => new { dp.User, dp.Date, prj.Project, prj.Label, prj.Time })
            .Where(p => projects == null ? true : projects.Any(prj => prj.Is(p.Project))).ToList();

        ExcelPermission.PlainExcel.AssertAuthorized();

        var pivot = plans.ToPivotTable(a => a.Date.MonthStart(), a => new { a.User, a.Project, a.Label }, valueIsDay ? a => a.Time / 8 : a => a.Time, a => a.ToString(), a => a.ToString()!);

        using (MemoryStream stream = new MemoryStream())
        {
            ExcelPermission.PlainExcel.AssertAuthorized();

            stream.WriteAllBytes(PlainExcelGenerator.Template);

            if (pivot.Rows == null)
                throw new ApplicationException(ExcelMessage.ThereAreNoResultsToWrite.NiceToString());

            if (pivot.Columns.Count() > 24)
                throw new ApplicationException("This report does not supports more than 24 monthes!");

            using (SpreadsheetDocument document = SpreadsheetDocument.Open(stream, true))
            {
                document.PackageProperties.Creator = "";
                document.PackageProperties.LastModifiedBy = "";

                WorkbookPart workbookPart = document.WorkbookPart!;

                WorksheetPart worksheetPart = document.GetWorksheetPartById("rId1");

                worksheetPart.Worksheet = new Worksheet();

                var header = new List<string>();
                header.Add(typeof(UserEntity).NiceName());
                header.Add(typeof(ProjectEntity).NiceName());
                header.AddRange(pivot.Columns.Select(a => a.ToString("MMMMM yyyy") + (valueIsDay ? " (days)" : " (hrs)")).ToArray());

                var columns = new List<Spreadsheet.Column>();

                columns.Add(new Spreadsheet.Column()
                {
                    Min = 1,
                    Max = 1,
                    Width = PlainExcelGenerator.GetColumnWidth(typeof(Lite<UserEntity>)),
                    BestFit = true,
                    CustomWidth = true
                });

                columns.Add(new Spreadsheet.Column()
                {
                    Min = 2,
                    Max = 2,
                    Width = PlainExcelGenerator.GetColumnWidth(typeof(Lite<ProjectEntity>)),
                    BestFit = true,
                    CustomWidth = true
                });

                int index = 3;
                foreach (var item in pivot.Columns)
                {
                    columns.Add(new Spreadsheet.Column()
                    {
                        Min = (uint)index,
                        Max = (uint)index,
                        Width = PlainExcelGenerator.GetColumnWidth(typeof(decimal)),
                        BestFit = true,
                        CustomWidth = true
                    });
                    index++;
                }

                worksheetPart.Worksheet.Append(columns.ToArray());

                var rows = new List<Row>();
                rows.Add(header.Select(h => PlainExcelGenerator.CellBuilder.Cell(h, DefaultStyle.Header)).ToRow());

                var c = new List<Cell>();
                pivot.Rows.ForEach(r =>
                {
                    c.Clear();
                    c.Add(PlainExcelGenerator.CellBuilder.Cell(r.Row.User.ToString(), PlainExcelGenerator.CellBuilder.GetDefaultStyle(typeof(string))));
                    c.Add(PlainExcelGenerator.CellBuilder.Cell(r.Row.Project.ToString() + (r.Row.Label == null ? "" : " - " + r.Row.Label.ToString()), PlainExcelGenerator.CellBuilder.GetDefaultStyle(typeof(string))));
                    foreach (var item in r.Values)
                    {
                        c.Add(PlainExcelGenerator.CellBuilder.Cell(item, PlainExcelGenerator.CellBuilder.GetDefaultStyle(typeof(decimal))));
                    }

                    rows.Add(new Row(c));
                });

                // add sum 
                c.Clear();
                c.Add(PlainExcelGenerator.CellBuilder.Cell("", PlainExcelGenerator.CellBuilder.GetDefaultStyle(typeof(string))));
                c.Add(PlainExcelGenerator.CellBuilder.Cell(valueIsDay ? ResourcePlanMessage.SumInDays.NiceToString() : ResourcePlanMessage.SumInHours.NiceToString(), PlainExcelGenerator.CellBuilder.GetDefaultStyle(typeof(string))));
                foreach (var item in pivot.Columns)
                {
                    c.Add(PlainExcelGenerator.CellBuilder.Cell(plans.Where(p => p.Date.MonthStart() == item).Sum(p => p.Time) / (valueIsDay ? 8 : 1), PlainExcelGenerator.CellBuilder.GetDefaultStyle(typeof(decimal))));
                }
                rows.Add(new Row(c));

                if (!valueIsDay)
                {
                    // add PD 
                    c.Clear();
                    c.Add(PlainExcelGenerator.CellBuilder.Cell("", PlainExcelGenerator.CellBuilder.GetDefaultStyle(typeof(string))));
                    c.Add(PlainExcelGenerator.CellBuilder.Cell(ResourcePlanMessage.PDInDays.NiceToString(), PlainExcelGenerator.CellBuilder.GetDefaultStyle(typeof(string))));
                    foreach (var item in pivot.Columns)
                    {
                        c.Add(PlainExcelGenerator.CellBuilder.Cell(plans.Where(p => p.Date.MonthStart() == item).Sum(p => p.Time) / 8, PlainExcelGenerator.CellBuilder.GetDefaultStyle(typeof(decimal))));
                    }
                    rows.Add(new Row(c));
                }

                worksheetPart.Worksheet.Append(rows.ToSheetDataWithIndexes());
                worksheetPart.Worksheet.Save();
                workbookPart.Workbook.Save();
            }
            return stream.ToArray();
        }
    }

    public static byte[] CreateExcelByAmounts(SavePlansRequest request)
    {        
        var projectsList = request.model.UserOrGroup is Lite<PlanningGroupEntity> pg ? pg.Retrieve().Projects.ToList() :
            request.plans.SelectMany(dp => dp.ProjectPlans, (dp, prj) => prj.Project).Distinct().ToList();

        var projectsDic = Database.Query<ProjectEntity>()
            .Where(p => projectsList.Contains(p.ToLite()))
            .ToDictionary(p => p.ToLite(), p => p.AverageDailyRate);

        var valueIsDay = request.model.ValueType == ResourcePlanValueType.TotalDays;

        var plans = request.plans
            .SelectMany(dp => dp.ProjectPlans, (dp, prj) => new { dp.User, dp.Date, prj.Project, prj.Label, Amount = (valueIsDay ? prj.Time : prj.Time / 8) * projectsDic.GetValueOrDefault(prj.Project) })
            .Where(p => projectsList.Contains(p.Project)).ToList();

        ExcelPermission.PlainExcel.AssertAuthorized();

        var pivot = plans.ToPivotTable(a => a.Date.MonthStart(), a => new { a.User, a.Project, a.Label }, a => a.Amount, a => a.ToString(), a => a.ToString()!);

        using (MemoryStream stream = new MemoryStream())
        {
            ExcelPermission.PlainExcel.AssertAuthorized();

            stream.WriteAllBytes(PlainExcelGenerator.Template);

            if (pivot.Rows == null)
                throw new ApplicationException(ExcelMessage.ThereAreNoResultsToWrite.NiceToString());

            if (pivot.Columns.Count() > 24)
                throw new ApplicationException("This report does not supports more than 24 monthes!");

            using (SpreadsheetDocument document = SpreadsheetDocument.Open(stream, true))
            {
                document.PackageProperties.Creator = "";
                document.PackageProperties.LastModifiedBy = "";

                WorkbookPart workbookPart = document.WorkbookPart!;

                WorksheetPart worksheetPart = document.GetWorksheetPartById("rId1");

                worksheetPart.Worksheet = new Worksheet();

                var header = new List<string>();
                header.Add(typeof(UserEntity).NiceName());
                header.Add(typeof(ProjectEntity).NiceName());
                header.AddRange(pivot.Columns.Select(a => a.ToString("MMMMM yyyy") + " (€)").ToArray());

                var columns = new List<Spreadsheet.Column>();

                columns.Add(new Spreadsheet.Column()
                {
                    Min = 1,
                    Max = 1,
                    Width = PlainExcelGenerator.GetColumnWidth(typeof(Lite<UserEntity>)),
                    BestFit = true,
                    CustomWidth = true
                });

                columns.Add(new Spreadsheet.Column()
                {
                    Min = 2,
                    Max = 2,
                    Width = PlainExcelGenerator.GetColumnWidth(typeof(Lite<ProjectEntity>)),
                    BestFit = true,
                    CustomWidth = true
                });

                int index = 3;
                foreach (var item in pivot.Columns)
                {
                    columns.Add(new Spreadsheet.Column()
                    {
                        Min = (uint)index,
                        Max = (uint)index,
                        Width = PlainExcelGenerator.GetColumnWidth(typeof(decimal)),
                        BestFit = true,
                        CustomWidth = true
                    });
                    index++;
                }

                worksheetPart.Worksheet.Append(columns.ToArray());

                var rows = new List<Row>();
                rows.Add(header.Select(h => PlainExcelGenerator.CellBuilder.Cell(h, DefaultStyle.Header)).ToRow());

                var c = new List<Cell>();
                pivot.Rows.ForEach(r =>
                {
                    c.Clear();
                    c.Add(PlainExcelGenerator.CellBuilder.Cell(r.Row.User.ToString(), PlainExcelGenerator.CellBuilder.GetDefaultStyle(typeof(string))));
                    c.Add(PlainExcelGenerator.CellBuilder.Cell(r.Row.Project.ToString() + (r.Row.Label == null ? "" : " - " + r.Row.Label.ToString()), PlainExcelGenerator.CellBuilder.GetDefaultStyle(typeof(string))));
                    foreach (var item in r.Values)
                    {
                        c.Add(PlainExcelGenerator.CellBuilder.Cell(item, PlainExcelGenerator.CellBuilder.GetDefaultStyle(typeof(decimal))));
                    }

                    rows.Add(new Row(c));
                });

                // add sum 
                c.Clear();
                c.Add(PlainExcelGenerator.CellBuilder.Cell("", PlainExcelGenerator.CellBuilder.GetDefaultStyle(typeof(string))));
                c.Add(PlainExcelGenerator.CellBuilder.Cell("Sum", PlainExcelGenerator.CellBuilder.GetDefaultStyle(typeof(string))));
                foreach (var item in pivot.Columns)
                {
                    c.Add(PlainExcelGenerator.CellBuilder.Cell(plans.Where(p => p.Date.MonthStart() == item).Sum(p => p.Amount), PlainExcelGenerator.CellBuilder.GetDefaultStyle(typeof(decimal))));
                }
                rows.Add(new Row(c));

                worksheetPart.Worksheet.Append(rows.ToSheetDataWithIndexes());
                worksheetPart.Worksheet.Save();
                workbookPart.Workbook.Save();
            }
            return stream.ToArray();
        }
    }
}

public class PivotTable<C, R, V>
{
    public readonly C[] Columns;

    public readonly List<PivotRow<R, V>> Rows;

    public PivotTable(C[] columns, List<PivotRow<R, V>> rows)
    {
        Columns = columns;
        Rows = rows;
    }
}

public class PivotRow<R, V>
{
    public readonly R Row;
    public readonly V[] Values;

    public PivotRow(R row, V[] values)
    {
        Row = row;
        Values = values;
    }
}

public static class PivotTableExtensions
{
    public static PivotTable<C, R, decimal?> ToPivotTable<C, R, T>(this IEnumerable<T> collection, Func<T, C> getColumn, Func<T, R> getRow, Func<T, decimal?> getValue,
        Func<C, IComparable> orderByColumns, Func<R, IComparable> orderByRows)
    {
        var columns = collection.Select(getColumn).OrderBy(orderByColumns).Distinct().ToArray();

        var rows = collection.GroupBy(getRow).OrderBy(g => orderByRows(g.Key))
            .Select(gr =>
            {
                var values = new decimal?[columns.Length];

                foreach (var group in gr.GroupBy(getColumn))
                {
                    values[columns.IndexOf(group.Key)] = group.Sum(a => getValue(a));
                }

                return new PivotRow<R, decimal?>(gr.Key, values);
            })
            .ToList();

        return new PivotTable<C, R, decimal?>(columns, rows);
    }
}

#pragma warning disable CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.
public class SavePlansRequest
{
    public ResourcePlanRequest model;
    public List<DayPlanEntity> plans;
}
#pragma warning restore CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.

