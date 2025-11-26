using Microsoft.TeamFoundation.Core.WebApi;
using Microsoft.TeamFoundation.SourceControl.WebApi;
using Microsoft.VisualStudio.Services.Common;
using Microsoft.VisualStudio.Services.WebApi;
using Signum.Authorization;

namespace Meros.Tasks;

public static class TFSGitExplorer
{
#pragma warning disable CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.
    public class TFSProject
    {
        public TeamProjectReference Project;
        public List<IdentityRef> Identities; 
        
        public List<GitRepository> Repositories;

        public override string ToString() => $"{Project.Id} - {Project.Name}";
    }

    public class TFsCache
    {
        public DateTime DateTime;
        public Dictionary<Guid, TFSProject> Projects;
        public Dictionary<Lite<UserEntity>, List<TFSProject>> ProjectByUser;
    }
#pragma warning restore CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.

    static ResetLazy<TFsCache> Cache = null!;

    public static void Start(SchemaBuilder sb)
    {
        Cache = GlobalLazy.WithoutInvalidations(() =>
        {
            var connection = GetVssConnection()!;

            var gitClient = connection.GetClient<GitHttpClient>();
            var repost = gitClient.GetRepositoriesAsync(false, null);

            var projectsClient = connection.GetClient<ProjectHttpClient>();
            var teamClient = connection.GetClient<TeamHttpClient>();
            var projects = projectsClient.GetProjects().Result
                .Select(p => new TFSProject
                {
                    Project = p,
                    Repositories = gitClient.GetRepositoriesAsync(p.Id).Result,
                    Identities = teamClient.GetTeamsAsync(p.Id.ToString()!).Result
                    .SelectMany(t => teamClient.GetTeamMembersWithExtendedPropertiesAsync(p.Id.ToString()!, t.Id.ToString()!).Result).Select(a => a.Identity).Distinct(a => a.Id).ToList()
                }).ToList();

            var users = Database.Query<UserEntity>().Where(a => a.State == UserState.Active && a.Email.HasText()).ToDictionary(a => a.Email!, a => a.ToLite(), StringComparer.InvariantCultureIgnoreCase);

            return new TFsCache
            {
                DateTime = Clock.Now,
                Projects = projects.ToDictionary(a => a.Project.Id),
                ProjectByUser = projects.SelectMany(p => p.Identities.Select(id => users.TryGetC(id.UniqueName)).NotNull().ToList(), (p, u) => new { p, u }).GroupToDictionary(a => a.u, a => a.p),
            };
        });
    }


    public static TFSProjects? GetProjects(Lite<UserEntity> user)
    {
        var connection = GetVssConnection();
        if (connection == null)
            return null;

        var email = user.InDB(a => a.Email);
        if (email == null)
            return null;

        var cache = GetCache();
        var projects = cache.ProjectByUser.TryGetC(user) ?? new List<TFSProject>();

        return new TFSProjects
        {
            ProjectGuids = projects.ToDictionary(a=>a.Project.Id, a=>a.Repositories.Count),
            EmailAddress = email
        };
    }

    static TFsCache GetCache()
    {
        var val = Cache.Value!;
        if(val.DateTime.AddHours(TaskLogic.TaskConfig.CacheReposAndTeams) < Clock.Now)
        {
            Cache.Reset();
            val = Cache.Value!;
        }

        return val;
    }

    public static List<TFSGitCommit>? GetCommits(string commiterEmail, Guid projectGuid, int fromRepo, int numRepos, DateOnly date, CancellationToken token)
    {
        var connection = GetVssConnection();
        if (connection == null)
            return null;

        var cache = GetCache();

          var gitClient = connection.GetClient<GitHttpClient>(token);

        var project = cache.Projects.GetOrThrow(projectGuid);

        var criteria = new GitQueryCommitsCriteria
        {
            FromDate = date.ToIsoString(),
            ToDate = date.AddDays(1).ToIsoString(),
            Author = commiterEmail,
        };

        var commits = project.Repositories.Skip(fromRepo).Take(numRepos).Where(a=> a.IsDisabled != true).SelectMany(rep => gitClient.GetCommitsAsync(rep.Id, criteria).Result.Select(c => new TFSGitCommit
        {
            Date = c.Author.Date,
            Comment = c.Comment,
            Project = project.Project.Name,
            Repository = rep.Name,
            RemoteUrl =c.RemoteUrl,
            Changes = c.ChangeCounts.ToDictionary(a => a.Key.ToString()!, a => a.Value)
        })).ToList();

        return commits;
    }

    static VssConnection? GetVssConnection()
    {
        var config = TaskLogic.TaskConfig;
        if (string.IsNullOrEmpty(config.TFSGitUrl) || string.IsNullOrEmpty(config.TFSAccessToken))
            return null;

        VssCredentials creds = new VssBasicCredential(string.Empty, config.TFSAccessToken /* "gzoj434dpmjizndidrji75hrdvnrufqykfvdfgyd3wqkpy6dlqdq"*/);
        VssConnection connection = new VssConnection(new Uri(config.TFSGitUrl! /* "https://dev.azure.com/av360"*/), creds);
        return connection;
    }
}

#pragma warning disable CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.
public class TFSProjects
{
    public Dictionary<Guid, int> ProjectGuids;
    public string EmailAddress; 
}

public class TFSGitCommit
{
    public string Comment;
    public string Project;
    public string Repository;
    public DateTime Date;
    public string RemoteUrl;
    public Dictionary<string, int> Changes;
}
#pragma warning restore CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.
