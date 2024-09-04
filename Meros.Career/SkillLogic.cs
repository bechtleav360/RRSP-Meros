using DocumentFormat.OpenXml.Packaging;
using SpreadSheet = DocumentFormat.OpenXml.Spreadsheet;
using DocumentFormat.OpenXml;
using Signum.Authorization;
using Signum.Authorization.Rules;
using Signum.DynamicQuery.Tokens;
using Signum.Files;
using System.IO;
using Signum.Excel;
using Microsoft.VisualStudio.Services.Common;
using DocumentFormat.OpenXml.Wordprocessing;
using System.Collections.Generic;
using DocumentFormat.OpenXml.Drawing.Diagrams;
using System.Text.RegularExpressions;

namespace Meros.Career;

public static class SkillLogic
{

    [AutoExpressionField]
    public static IQueryable<CareerPathEntity> CareerPaths(this SkillEntity practice) =>
        As.Expression(() => Database.Query<CareerPathEntity>().Where(a => a.SpecificSkills.Contains(practice.ToLite())));


    [AutoExpressionField]
    public static IQueryable<UserSkillEntity> UserSkills(this UserEntity e) =>
        As.Expression(() => Database.Query<UserSkillEntity>().Where(a => a.User.Is(e)));

    public static ResetLazy<HashSet<SkillEntity>> SkillCache;

    public static void Start(SchemaBuilder sb, IFileTypeAlgorithm skillCertificateFolder)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<SkillGroupEntity>()
                .WithLiteModel(sg => new SkillGroupLiteModel { IsGeneral = sg.IsGeneral, Name = sg.Name })
                .WithVirtualMList(a => a.Skills, s => s.Group, SkillOperation.Save, SkillOperation.Delete)
                .WithSave(SkillGroupOperation.Save)
                .WithDelete(SkillGroupOperation.Delete)
                .WithUniqueIndex(a => a.IsGeneral, a => a.IsGeneral)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name,
                    e.IsGeneral,
                });


            sb.Include<SkillEntity>()
                .WithUniqueIndex(s => new { s.Group, s.Name })
                .WithExpressionTo(s => s.CareerPaths())
                .WithLiteModel(sk => new SkillLiteModel { Group = sk.Group, Name = sk.Name })
                .WithSave(SkillOperation.Save)
                .WithDelete(SkillOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Name,
                    e.Description,
                    e.Group,
                    e.NumLevels,
                });

            SkillCache = sb.GlobalLazy(() => Database.Query<SkillEntity>().ToHashSet(), new InvalidateWith(typeof(SkillEntity)));

            sb.Include<UserSkillEntity>()
                .WithUniqueIndex(us => new { us.User, us.Skill })
                .WithSave(UserSkillOperation.Save)
                .WithDelete(UserSkillOperation.Delete)
                .WithExpressionFrom((UserEntity u) => u.UserSkills())
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.User,
                    e.Skill,
                    e.SkillLevel
                });



            new Graph<UserEntity>.Execute(UserSkillOperation.RestartSkillEstimation)
            {
                CanExecuteExpression = a => a.UserSkills().Any(a => a.State == UserSkillState.Confirmed) ? null : "No Confirmed",
                Execute = (e, _) =>
                {
                    e.UserSkills().Where(a => a.State == UserSkillState.Confirmed)
                        .UnsafeUpdate()
                        .Set(a => a.State, a => UserSkillState.Estimation)
                        .Set(a => a.SkillLevelFromPrincipal, a => null)
                        .Set(a => a.SkillLevelFromTalent, a => null)
                        .Execute();
                },
            }.SetMaxAutomaticUpgrade(OperationAllowed.None).Register();


            new Graph<UserEntity>.Execute(UserSkillOperation.FinishSkillEstimations)
            {
                CanExecuteExpression = a => a.UserSkills().Any(a => a.State == UserSkillState.Estimation) ? null : "No Estimation",
                Execute = (e, _) =>
                {
                    e.UserSkills().Where(a => a.State == UserSkillState.Estimation)
                        .UnsafeUpdate()
                        .Set(a => a.State, a => UserSkillState.Confirmed)
                        .Execute();
                },
            }.SetMaxAutomaticUpgrade(OperationAllowed.None).Register();

            QueryUtils.OrderAdapters.Add(qt =>
            {
                if (qt.Type.UnNullify() == typeof(UserSkillEntity))
                    return ctx =>
                    {
                        var exp = qt.BuildExpression(ctx);

                        return Expression.Property(exp, nameof(UserSkillEntity.SkillLevel));
                    };

                return null;
            });

            EntityPropertyToken.CustomIsAllowed += pr =>
            {
                if (pr.RootType == typeof(UserSkillEntity))
                {
                    if (pr.PropertyInfo!.Name == nameof(UserSkillEntity.SkillLevelFromPrincipal))
                    {
                        if (!UserCareerPermission.ShowAlwaysSkillLevelFromPrincipal.IsAuthorized())
                            return UserCareerPermission.ShowAlwaysSkillLevelFromPrincipal.Key + " is not authorized";
                    }

                    if (pr.PropertyInfo!.Name == nameof(UserSkillEntity.SkillLevelFromTalent))
                    {
                        if (!UserCareerPermission.ShowAlwaysSkillLevelFromTalent.IsAuthorized())
                            return UserCareerPermission.ShowAlwaysSkillLevelFromTalent.Key + " is not authorized";
                    }
                }

                return null;
            };

            QueryLogic.Expressions.RegisterWithParameter(
                (UserEntity u, Lite<SkillEntity> sk) => u.UserSkills().SingleOrDefaultEx(sl => sl.Skill.Is(sk)), "UserSkill",
                qt => SkillLogic.SkillCache.Value.Select(a => a.ToLite()));

            sb.Include<LearningEntity>()
                .WithSave(LearningOperation.Save)
                .WithDelete(LearningOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.User,
                    e.Skill,
                    e.Name,
                    e.Duration,
                    e.Date,
                    e.ExpireDate,
                });

            sb.Include<ExperienceEntity>()
                .WithSave(ExperienceOperation.Save)
                .WithDelete(ExperienceOperation.Delete)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.User,
                    e.ProjectName,
                    e.Company,
                    e.From,
                    e.To,
                });

            FileTypeLogic.Register(SkillCertificateFileType.Certificate, skillCertificateFolder);
        }
    }


    public static void ImportFromExcel(string fileName, Lite<OrganizationalUnitEntity> ou)
    {

        var skillsFromFile = new List<SkillData>();
        using (var fs = new FileStream(fileName, FileMode.Open))
        using (var document = SpreadsheetDocument.Open(fs, false))
        {
            WorkbookPart workbookPart = document.WorkbookPart!;


            ImportCareerPath("Technical Writer", document, skillsFromFile);
            ImportCareerPath("Software Architect", document, skillsFromFile);
            ImportCareerPath("Solution Architect", document, skillsFromFile);
            ImportCareerPath("Backend Developer (IBM BAW)", document, skillsFromFile);
            ImportCareerPath("Software Engineer Java", document, skillsFromFile);
            ImportCareerPath("Software Engineer .NET", document, skillsFromFile);
            ImportCareerPath("Enterprise Architect", document, skillsFromFile);
            ImportCareerPath("Frontend Developer (Windows)", document, skillsFromFile);
            ImportCareerPath("Web Developer", document, skillsFromFile);
            ImportCareerPath("UIUX Engineer", document, skillsFromFile);
            ImportCareerPath("Python Developer", document, skillsFromFile);
            ImportCareerPath("Data Engineer", document, skillsFromFile);
            ImportCareerPath("Automation Engineer ", document, skillsFromFile);
            ImportCareerPath("Machine Learning Expert", document, skillsFromFile);
            ImportCareerPath("Data Analyst", document, skillsFromFile);
        }

        var salaryLevels = Database.Query<SalaryLevelEntity>().ToDictionary(s => s.Id);
        var skillGroups = Database.Query<SkillGroupEntity>().ToDictionary(s => s.Name);
        var skills = Database.Query<SkillEntity>().ToDictionary(s => s.Name);
        var careerPaths = Database.Query<CareerPathEntity>().ToDictionary(s => s.Name);
        var careerPathLevels = Database.Query<CareerPathLevelEntity>().ToDictionary(s => $"{s.CareerPath.Id}L{s.SalaryLevel.Id}");

        using (var tr = new Transaction())
        {
            var list = skillsFromFile.GroupBy(s => new { s.Name, s.CareerPath })
           .Select(g => g.First())
           .GroupBy(s => s.Name)
           .SelectMany(gName =>
           {
               var hashes = gName.GroupBy(a => new { a.Name, a.HashCode }).ToList();
               return hashes.Select(gHash =>
               {
                   var s = gHash.First();

                   var entity = new SkillEntity
                   {
                       Group = skillGroups.GetOrCreate(s.GroupName, () => new SkillGroupEntity { Name = s.GroupName }.Save()).ToLite(),
                       Name = gName.Key + (hashes.Count == 1 ? "" : " / " + (gHash.Select(a => a.CareerPath.Trim()).Distinct().Only() ?? gHash.Key.HashCode.ToString())),
                       SkillLevel1 = s.Step1,
                       SkillLevel2 = s.Step2,
                       SkillLevel3 = s.Step3,
                       SkillLevel4 = s.Step4,
                       SkillLevel5 = s.Step5,
                       SkillLevel6 = s.Step6,
                       SkillLevel7 = s.Step7,
                   }.Save();

                   return new { Skill = entity, keys = gHash.Select(s => new { s.Name, s.CareerPath }).ToList() };
               });
           }).ToList();

            var dictionary = list.SelectMany(a => a.keys.Select(k => KeyValuePair.Create((name: k.Name, careerPath: k.CareerPath), a.Skill))).ToDictionary();

            Dictionary<string, string> fixNAme = new Dictionary<string, string>
            {
                { "Automation Engineer ", "Automation Engineer" }
            };

            bool? createNew = null;

            skillsFromFile.GroupBy(s => s.CareerPath).ForEach((newCareerPath, i) =>
            {
                var name = fixNAme.TryGetC(newCareerPath.Key) ?? newCareerPath.Key;
                var cp = careerPaths.TryGetC(name);
                if (cp == null && SafeConsole.Ask(ref createNew, $"Create new {name}?"))
                {
                    try
                    {
                        cp = new CareerPathEntity
                        {
                            Name = name,
                            OrganizationalUnit = ou,
                            SpecificSkills = newCareerPath.Where(s => s.Level == 1).Select(s => dictionary.GetOrThrow((name: s.Name, s.CareerPath)).ToLite()).ToMList()
                        }.Save();

                    }
                    catch (Exception)
                    {

                        throw;
                    }
                    careerPaths.Add(newCareerPath.Key, cp);
                }

                if (cp != null)
                {
                    newCareerPath.GroupBy(s => s.Level).ForEach((newLevel, i) =>
                    {
                        var cpl = careerPathLevels.TryGetC($"{cp.Id}L{newLevel.Key}");
                        if (cpl == null)
                        {
                            cpl = new CareerPathLevelEntity
                            {
                                CareerPath = cp.ToLite(),
                                SalaryLevel = salaryLevels.GetOrThrow(newLevel.Key),
                                SkillLevels = newLevel.Where(s => getSkillLevel(s) > 0).Select(s => new SkillLevelEmbedded
                                {
                                    Skill = dictionary.GetOrThrow((s.Name, s.CareerPath)),
                                    Level = getSkillLevel(s),
                                }).ToMList(),
                            }.Save();
                            careerPathLevels.Add($"{cp.Id}L{newLevel.Key}", cpl);
                        }
                    });
                }
            });
            tr.Commit();
        }
    }

    private static int getSkillLevel(SkillData s)
    {
        return s.Step1Color.HasText() ? 1 : s.Step2Color.HasText() ? 2 : s.Step3Color.HasText() ? 3 : s.Step4Color.HasText() ? 4 :
                                            s.Step5Color.HasText() ? 5 : s.Step6Color.HasText() ? 6 : s.Step7Color.HasText() ? 7 : 0;
    }

    private static void ImportCareerPath(string careerPathName, SpreadsheetDocument document, List<SkillData> skills)
    {
        string[] groupTitles = ["Core Technical Skills", "Core Power Skills", "Multidisciplinary Skills"];
        WorksheetPart wsPart = document.GetWorksheetPartBySheetName(careerPathName);
        var data = wsPart.Worksheet.Descendants<SpreadSheet.SheetData>().Single();

        Dictionary<string, string> fixNAme = new Dictionary<string, string>
            {
                { "Test-driven Development", "Test-Driven Development" }
            };

        var rows = data.Descendants<SpreadSheet.Row>().ToList();

        var currentSkill = new SkillData();
        string groupName = "";
        var level = 0;

        for (int i = 0; i < rows.Count; i++)
        {
            var row = rows[i];

            var a = document.GetCellValue(row, "A")?.Trim();
            if (a.IsNullOrEmpty())
            {
                if(i == 0) // Position is missed in A1
                    level++;
                continue;
            }

            if (groupTitles.Contains(a))
            {
                groupName = a;
                continue;
            }

            if (a == "Position")
            {
                level++;
                continue;
            }
            a = Regex.Replace(a, @"\r\n|\n|\r", " ");
            var name = fixNAme.TryGetC(a) ?? a;
            skills.Add(new SkillData { CareerPath = careerPathName, Level = level, GroupName = groupName, Name = name });
            currentSkill = skills.Last();

            var s1 = document.GetCellValue(row, "B")?.Trim();
            currentSkill.Step1 = s1.HasText() ? s1 : $"Skill step 1 is empty in {careerPathName} Position {currentSkill.Name} Skill {a}, cell B{i}";
            var color = document.GetCellFillColor(row, "B");
            currentSkill.Step1Color = color.HasValue ? color.Value.G.ToString() : null;

            var s2 = document.GetCellValue(row, "C")?.Trim();
            currentSkill.Step2 = s2.HasText() ? s2 : $"Skill step 2 is empty in {careerPathName} Position {currentSkill.Name} Skill {a}, cell C{i}";
            color = document.GetCellFillColor(row, "C");
            currentSkill.Step2Color = color.HasValue ? color.Value.G.ToString() : null;

            var s3 = document.GetCellValue(row, "D")?.Trim();
            currentSkill.Step3 = s3.HasText() ? s3 : $"Skill step 3 is empty in {careerPathName} Position {currentSkill.Name} Skill {a}, cell D{i}";
            color = document.GetCellFillColor(row, "D");
            currentSkill.Step3Color = color.HasValue ? color.Value.G.ToString() : null;

            var s4 = document.GetCellValue(row, "E")?.Trim();
            currentSkill.Step4 = s4.HasText() ? s4 : $"Skill step 4 is empty in {careerPathName} Position {currentSkill.Name} Skill {a}, cell E{i}";
            color = document.GetCellFillColor(row, "E");
            currentSkill.Step4Color = color.HasValue ? color.Value.G.ToString() : null;

            var s5 = document.GetCellValue(row, "F")?.Trim();
            currentSkill.Step5 = s5.HasText() ? s5 : $"Skill step 5 is empty in {careerPathName} Position {currentSkill.Name} Skill {a}, cell F{i}";
            color = document.GetCellFillColor(row, "F");
            currentSkill.Step5Color = color.HasValue ? color.Value.G.ToString() : null;
        }
    }

}

public class SkillData
{
    public string CareerPath { get; set; }
    public int Level { get; set; }
    public string GroupName { get; set; }
    public string Name { get; set; }

    public string? Step1 { get; set; }
    public string? Step1Color { get; set; }
    public string? Step2 { get; set; }
    public string? Step2Color { get; set; }
    public string? Step3 { get; set; }
    public string? Step3Color { get; set; }
    public string? Step4 { get; set; }
    public string? Step4Color { get; set; }
    public string? Step5 { get; set; }
    public string? Step5Color { get; set; }
    public string? Step6 { get; set; }
    public string? Step6Color { get; set; }
    public string? Step7 { get; set; }
    public string? Step7Color { get; set; }

    public override string ToString() => $"{CareerPath} {Level} {Name}";

    public int HashCode => ("" + Step1 + Step2 + Step3 + Step4 + Step5 + Step6 + Step7).GetHashCode();
}

