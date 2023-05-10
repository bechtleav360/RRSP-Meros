using Signum.Authorization;

namespace Agile360.Working;

public class WorkDayModel : ModelEntity
{
    public bool ShowGitCommits { get; set; }
    public bool ShowEvents { get; set; }
    //public bool ShowCalls { get; set; }
    public Lite<UserEntity>? CompareWithUser { get; set; }
}

