namespace Meros.PortfolioExt.MyProjects;

public enum MyProjectsMessage
{
    [Description("Needs Attention: {0} Element(s)")]
    NeedsAttention0,
    ShowDashboard,
    DashboardNotFound,
    ProjectDashboardNotFound,
    YourRole,
    Items,
    Progress,
    YourProjects,
    ViewDetail,

    [Description("Good morning, {0}!")]
    GoodMorning0,
    [Description("Good afternoon, {0}!")]
    GoodAfternoon0,

    [Description("Here's your work overview for today")]
    HeresYourWorkOverviewForToday,

    ExportToExcel,
    NoMilestonesFound,
    ProjectMilestones,
    ProgramMilestones,
    PortfolioMilestones,
}
