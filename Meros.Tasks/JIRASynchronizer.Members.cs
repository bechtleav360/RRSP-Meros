using Signum.Authorization.ActiveDirectory;
using Signum.Authorization;
using Signum.Utilities.Reflection;
using Meros.Project;
using static Meros.Tasks.TFSSynchronizer;
using Signum.Utilities.NaturalLanguage;

namespace Meros.Tasks;

public partial class JIRASynchronizer
{
    public int SyncMembers()
    {
        this.currentSyncState.SetState("SyncMembers...");
        var projectMembers = GetMembers().Result;

        var shouldUsers = projectMembers.Select(author => GetOrImportUser(author!).ToLite()).ToList();

        var currentMembers = this.project.ProjectMembers().ToList();

        using (OperationLogic.AllowSave<ProjectMemberEntity>())
        {
            var added = shouldUsers.Except(currentMembers.Select(pm=>pm.User)).Select(u => new ProjectMemberEntity
            {
                Project = this.project.ToLite(),
                User = u,
                ProjectAccess = ProjectAccessType.Write,
            }).SaveList().Count;

            var toDelete = currentMembers.Where(pm => !shouldUsers.Contains(pm.User) && !pm.DontDeleteOnSync).ToList();

            toDelete.ForEach(a =>
            {
                a.Deleted = true;
                a.Save();
            });

            return added + toDelete.Count;
        }
    }
  

    private async Task<List<JiraAuthor>> GetMembers()
    {
        JiraProjectRoles jiraProjectRoles = await GetJson<JiraProjectRoles>(baseURL + "/rest/api/2/project/" + this.JiraProject.Key);

        var jiraActors = jiraProjectRoles.Roles
            .Select(kvp => new
            {
                Role = kvp.Key,
                GetJson<JiraGroupRoles>(kvp.Value).Result.Actors,
            })
            .ToList();

        List<JiraAuthor> jiraAuthors = jiraActors.Where(a=>a.Role != "atlassian-addons-project-access").SelectMany(a=>a.Actors)
            .SelectMany<JiraActor, JiraAuthor>(ja =>
            {
                if (ja.ActorUser != null)
                    return new[] { GetJson<JiraAuthor>(baseURL + "/rest/api/3/user?accountId=" + ja.ActorUser.AccountId).Result };

                return GetJson<JiraGroup>(baseURL + "/rest/api/2/group?groupname=" + ja.DisplayName + "&expand=users").Result.Users.Items;
            }).ToList();

        return jiraAuthors.Distinct(ja => ja.AccountId).ToList();
    }

    Dictionary<string, UserEntity> userByUserName = Database.Query<UserEntity>().ToDictionaryEx(a => a.UserName, StringComparer.CurrentCultureIgnoreCase);
    Dictionary<Guid, UserEntity> userByGuid = Database.Query<UserEntity>().SelectMany(u => u.Mixin<UserSyncMixin>().LegacyIds, (u, lid) => KeyValuePair.Create(lid, u)).ToDictionaryEx();


    public static GermanDiacriticsRemover GermanCharacters = new GermanDiacriticsRemover();
    private UserEntity GetOrImportUser(JiraAuthor author)
    {
        var guid = CompleteGuid(author.AccountId!);

        return userByGuid.GetOrCreate(guid, () =>
        {
            var firstName = (
            author.DisplayName!.Contains(",") ? author.DisplayName.After(",") :
            author.DisplayName!.Contains(" ") ? author.DisplayName.Before(" ") :
            author.DisplayName
            ).Trim();

            var lastName = (
            author.DisplayName!.Contains(",") ? author.DisplayName.Before(",") :
            author.DisplayName!.Contains(" ") ? author.DisplayName.After(" ") :
            null
            );

            var username = new[] { firstName, lastName }.NotNull().ToString(".").Replace(" ", "").ToLower();
            var usernameDE = GermanCharacters.RemoveDiacritics(username);

            var user = userByUserName.TryGetC(username + "@" + this.Domain) ??
            userByUserName.TryGetC(usernameDE + "@" + this.Domain) ??
            userByUserName.TryGetC(username) ?? 
            userByUserName.GetOrCreate(usernameDE, uniqueName =>
            {
                UserEntity newUser = ((ActiveDirectoryAuthorizer)AuthLogic.Authorizer!).OnCreateUser(new TFSSyncroUserContext
                {
                    UserName = usernameDE,
                    EmailAddress = author.EmailAddress!,
                    FirstName = firstName,
                    LastName = lastName ?? "Unknown",
                })!;

                if (newUser == null)
                    throw new InvalidOperationException($"Unable to create new users. Check {ReflectionTools.GetPropertyInfo((ActiveDirectoryConfigurationEmbedded ac) => ac.AutoCreateUsers).NiceName()} in {SynchronizationMessage.ApplicationConfigurationEntity.NiceToString()}");

                newUser.Mixin<UserSyncMixin>().LegacyIds = new MList<Guid> { CompleteGuid(author.AccountId!) };

                using (OperationLogic.AllowSave<UserEntity>())
                {
                    newUser.Save();
                }

                return newUser;
            });


            if (!user.Mixin<UserSyncMixin>().LegacyIds.Contains(guid))
            {
                using (OperationLogic.AllowSave<UserEntity>())
                {
                    user.Mixin<UserSyncMixin>().LegacyIds.Add(guid);
                    user.Save();
                }
            }

            return user;
        });
    }

    private static Guid CompleteGuid(string accountId)
    {
        if (accountId.Contains(":"))
            accountId = accountId.AfterLast(":");

        return Guid.Parse(accountId.PadLeft(32, '0'));
    }
}


#pragma warning disable CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.
public class JiraProjectRoles
{
    public string Id { get; set; }
    public string Key { get; set; }
    public string Name { get; set; }
    public Dictionary<string, string> Roles { get; set; }
}

public class JiraGroupRoles
{
    public List<JiraActor> Actors { get; set; }
}

public class JiraActor
{
    public string? Id { get; set; }
    public string? DisplayName { get; set; }
    public string? Type { get; set; }
    public string? Name { get; set; }
    public ActorUser? ActorUser {get; set; }
}

public class ActorUser
{
    public string? AccountId { get; set; }
}

public class JiraGroup
{
    public JiraUsers Users { get; set; }
}


public class JiraUsers
{
    public List<JiraAuthor> Items { get; set; }
}
#pragma warning restore CS8618 // Non-nullable field must contain a non-null value when exiting constructor. Consider declaring as nullable.

