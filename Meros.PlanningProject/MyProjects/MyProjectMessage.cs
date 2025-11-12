namespace Meros.PlanningProject.MyProjects;

public enum MyProjectsMessage
{
    NeedsAttention,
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
}

