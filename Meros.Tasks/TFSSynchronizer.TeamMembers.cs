using Microsoft.TeamFoundation.Core.WebApi;
using Microsoft.VisualStudio.Services.WebApi;
using Signum.Authorization.ActiveDirectory;
using Signum.Authorization;
using Signum.Utilities.Reflection;
using Meros.Project;

namespace Meros.Tasks;

public partial class TFSSynchronizer
{
    private int SyncMembers()
    {
        string baseUri;

        if (connection.Uri.Authority == "dev.azure.com")
        {
            baseUri = "https://vssps.dev.azure.com" + connection.Uri.AbsolutePath;
        }
        else
        {
            baseUri = connection.Uri.AbsoluteUri;
        }

        this.currentSyncState.SetState("SyncMembers...");
        var projectTFS = this.GetTeamProject();

        TeamHttpClient teamClient = connection.GetClient<TeamHttpClient>(this.currentSyncState.CancellationToken);

        var teams = CallService("GetTeamsAsync", ()=> teamClient.GetTeamsAsync(projectTFS.Id.ToString()));

        var shouldUsers = new HashSet<Lite<UserEntity>>();
        foreach (var team in teams)
        {
            var teamMembers = CallService("GetTeamMembersWithExtendedPropertiesAsync", () => teamClient.GetTeamMembersWithExtendedPropertiesAsync(projectTFS.Id.ToString(), team.Id.ToString()));

            var teamUsers = teamMembers.Where(t => !t.Identity.IsContainer).Select(teamMember => GetOrImportUser(teamMember.Identity)).ToList();

            shouldUsers.AddRange(teamUsers.Select(a => a.ToLite()));
        }
  
        var currentMembers = this.project.ProjectMembers().ToList();

        using (OperationLogic.AllowSave<ProjectMemberEntity>())
        {
            var added = shouldUsers.Except(currentMembers.Select(pm => pm.User)).Select(u => new ProjectMemberEntity
            {
                Project = this.project.ToLite(),
                User = u,
                ProjectAccess = ProjectAccessType.Write,
            }).SaveList().Count;

            this.project.ProjectMembers().Where(pm => pm.Deleted && shouldUsers.Contains(pm.User)).UnsafeUpdate(pm => pm.Deleted, pm => false);
            var recovered = this.project.ProjectMembers().Count(pm => pm.Deleted && shouldUsers.Contains(pm.User));

            var toDelete = currentMembers.Where(pm => !shouldUsers.Contains(pm.User) && !pm.DontDeleteOnSync).ToList();

            toDelete.ForEach(a =>
            {
                if (ProjectLogic.memberIsUsed(a))
                {
                    a.Deleted = true;
                    a.Save();
                }
                else
                {
                    a.Delete();
                }
            });

            return added + toDelete.Count + recovered;
        }
    }

    Dictionary<string, UserEntity> userByUserName = Database.Query<UserEntity>().ToDictionaryEx(a => a.UserName, StringComparer.CurrentCultureIgnoreCase);

    Dictionary<Guid, UserEntity> userByGuid = Database.Query<UserEntity>().SelectMany(u => u.Mixin<UserSyncMixin>().LegacyIds, (u, lid) => KeyValuePair.Create(lid, u)).ToDictionaryEx();


    private UserEntity GetOrImportUser(IdentityRef identityRef)
    {
        var guid = Guid.Parse(identityRef.Id);

        return userByGuid.GetOrCreate(guid, () =>
        {
            var user = userByUserName.GetOrCreate(identityRef.UniqueName, uniqueName =>
            {
                var displayName = identityRef.DisplayName;

                UserEntity newUser = ((ActiveDirectoryAuthorizer)AuthLogic.Authorizer!).OnCreateUser(new TFSSyncroUserContext
                {
                    UserName = identityRef.UniqueName,
                    EmailAddress = identityRef.UniqueName,
                    FirstName = displayName.Contains(",") ? displayName.After(",").Trim() : displayName.TryBefore(" ") ?? displayName,
                    LastName = displayName.Contains(",") ? displayName.Before(",").Trim() : displayName.TryAfter(" ") ?? "Unknown",
                })!;

                if (newUser == null)
                    throw new InvalidOperationException($"Unable to create new users. Check {ReflectionTools.GetPropertyInfo((ActiveDirectoryConfigurationEmbedded ac) => ac.AutoCreateUsers).NiceName()} in {SynchronizationMessage.ApplicationConfigurationEntity.NiceToString()}");

                newUser.Mixin<UserSyncMixin>().LegacyIds = new MList<Guid> { Guid.Parse(identityRef.Id) };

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

    public class UserDTO
    {
        public Guid Id { get; set; }
        public string DisplayName { get; set; }
        public UserPropertiesDTO Properties { get; set; }
    }

    public class UserPropertiesDTO
    {
        public string Domain { get; set; }
        public string Account { get; set; }
        public string DN { get; set; }
        public string Mail { get; set; }
    }

    public class TFSSyncroUserContext : IAutoCreateUserContext
    {
        public string UserName { get; set; }
        public string? EmailAddress { get; set; }

        public string FirstName { get; set; }
        public string LastName { get; set; }

        public Guid? OID => null;

        public string? SID => null;
    }
}
