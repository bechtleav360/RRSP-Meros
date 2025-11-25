using Signum.Authorization;
using Signum.Utilities.Reflection;
using Meros.Project;
using Signum.Utilities.NaturalLanguage;
using System.Security.Cryptography;
using Signum.Authorization.AzureAD.Authorizer;
using Signum.Authorization.AzureAD;
using Signum.Authorization.BaseAD;


namespace Meros.Tasks;

public partial class GitLabSynchronizer
{
    public int SyncMembers()
    {
        this.currentSyncState.SetState("SyncMembers...");
        var projectMembers = GetMembers().Result;

        var shouldUsers = projectMembers.Where(m => m.State == "active").Select(member => GetOrImportUser(member.UserName).ToLite()).ToList();

        var currentMembers = this.project.Members().ToList();

        using (OperationLogic.AllowSave<MemberEntity>())
        {
            var added = shouldUsers.Except(currentMembers.Select(pm=>pm.User)).Select(u => new MemberEntity
            {
                Domain = this.project.ToLite(),
                User = u,  
                Role = ProjectLogic.DefaultMemberRole!,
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
  

    private async Task<List<GitLabMember>> GetMembers()
    {
        List<GitLabMember> result = new List<GitLabMember>();

        int page = 1;
        while (true)
        {
            var members = await GetJson<List<GitLabMember>>($"{baseURL}/api/v4/groups/{this.GroupId}/members/all?per_page=100&page={page}");

            if (members.Count == 0)
                break;

            result.AddRange(members);

            page++;
        }
        return result;
    }

    private async Task<GitLabUser> GetGitLabUserByUserName(string userName)
    {
        List<GitLabUser> user = await GetJson<List<GitLabUser>>($"{baseURL}/api/v4/users?username={userName}");
        GitLabUser gitLabUser = await GetJson<GitLabUser>($"{baseURL}/api/v4/users/{user.Single().Id}");
        return gitLabUser;
    }

    public static Guid EncodeProjectAndUserId(int projectId, int gitLabUserId)
    {
        using (MD5 md5 = MD5.Create()) // MD5 ensures 16-byte output for GUID
        {
            string input = $"{projectId}:{gitLabUserId}";
            byte[] hash = md5.ComputeHash(Encoding.UTF8.GetBytes(input));
            return new Guid(hash);
        }
    }

    Dictionary<string, UserEntity> userByUserName = Database.Query<UserEntity>().ToDictionaryEx(a => a.UserName, StringComparer.CurrentCultureIgnoreCase);
    private UserEntity GetUserById(int Id)
    {
        var guid = EncodeProjectAndUserId((int)this.project.Id, Id);
        return userByGuid.GetOrThrow(guid);
    }

    Dictionary<Guid, UserEntity> userByGuid = Database.Query<UserEntity>().SelectMany(u => u.Mixin<UserSyncMixin>().LegacyIds, (u, lid) => KeyValuePair.Create(lid, u)).ToDictionaryEx();

    public static GermanDiacriticsRemover GermanCharacters = new GermanDiacriticsRemover();
    private UserEntity GetOrImportUser(string userName)
    {
        var glUser = GetGitLabUserByUserName(userName).Result;
        var guid = EncodeProjectAndUserId((int)this.project.Id, glUser.Id);

        return userByGuid.GetOrCreate(guid, () =>
        {
            var firstName = ( glUser.Name!.Contains(",") ? glUser.Name.After(",") : glUser.Name.Contains(" ") ? glUser.Name.Before(" ") : glUser.Name).Trim();

            var lastName = (glUser.Name!.Contains(",") ? glUser.Name.Before(",").Trim() : glUser.Name!.Contains(" ") ? glUser.Name.After(" ").Trim() : null);

            var username = new[] { firstName, lastName }.NotNull().ToString(".").Replace(" ", "").ToLower();
            var usernameDE = GermanCharacters.RemoveDiacritics(username);

            var user = userByUserName.TryGetC(username + "@" + this.Domain) ??
            userByUserName.TryGetC(usernameDE + "@" + this.Domain) ??
            userByUserName.TryGetC(username) ??
            userByUserName.GetOrCreate(usernameDE, uniqueName =>
            {
                var azure = (AzureADAuthorizer)AuthLogic.Authorizer!;
                UserEntity newUser = azure.OnCreateUser(new GitLabSyncroUserContext
                {
                    UserName = usernameDE,
                    EmailAddress = glUser.Email,
                    FirstName = firstName,
                    LastName = lastName ?? "Unknown",
                    Config = azure.GetConfig(null)!
                })!;

                if (newUser == null)
                    throw new InvalidOperationException($"Unable to create new users. Check {ReflectionTools.GetPropertyInfo((AzureADConfigurationEmbedded ac) => ac.AutoCreateUsers).NiceName()} in {SynchronizationMessage.ApplicationConfigurationEntity.NiceToString()}");

                newUser.Mixin<UserSyncMixin>().LegacyIds = new MList<Guid> { EncodeProjectAndUserId((int)this.project.Id, glUser.Id) };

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
#pragma warning disable CS8618 // Non-nullable field is uninitialized. Consider declaring as nullable.

    public class GitLabSyncroUserContext : IAutoCreateUserContext
    {
        public string UserName { get; set; }
        public string? EmailAddress { get; set; }

        public string FirstName { get; set; }
        public string LastName { get; set; }

        public Guid? OID => null;

        public string? SID => null;

        public BaseADConfigurationEmbedded Config { get; set; }
    }
}
