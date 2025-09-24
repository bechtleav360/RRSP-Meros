using Signum.Authorization;

namespace Meros.WorkLogs;

public class WorkDayModel : ModelEntity
{
    public bool ShowGitCommits { get; set; }
    public bool ShowEvents { get; set; }
    public bool ShowTeamsCalls { get; set; }
    //public bool ShowCalls { get; set; }
    public Lite<UserEntity>? CompareWithUser { get; set; }
}


public enum WorkDayModelMessage
{
    Import
}

