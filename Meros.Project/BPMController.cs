using Microsoft.AspNetCore.Mvc;
using Signum.Authorization.Rules;
using Signum.Authorization;
using System.ComponentModel.DataAnnotations;
using Signum.Utilities.ExpressionTrees;
using Signum.Utilities;
namespace Meros.Project;


public class BPMController : ControllerBase
{
    [HttpPost("api/Project/newProject/")]
    public ProjectRequestDTO NewProject([FromBody][Required] ProjectRequestDTO projectRequest)
    {
        var projectManager = Database.Query<UserEntity>().Where(u => u.Email == projectRequest.ProjectManagerEmail).Select( u => u.ToLite()).FirstOrDefault();

        var newProject = new ProjectEntity()
        {
            Name = projectRequest.ProjectTitel,
            ProjectManager = projectManager,
            PlannedStartDate = projectRequest.StartDate,
            PlannedEndDate = projectRequest.EndDate,
            Description = projectRequest.ProjectTarget,
        };

        newProject.Execute(ProjectOperation.Save);
        projectRequest.ProMTId = newProject.Id.ToString();

        if (projectRequest.ProjectMemberEmails != null)
        {
            var emails = projectRequest.ProjectMemberEmails.Split(";");
            var memberList = new MList<ProjectMemberEntity>();

            foreach (var email in emails)
            {
                var member = Database.Query<UserEntity>().Where(u => u.Email == email).Select(u => u.ToLite()).FirstOrDefault();

                if (member != null) 
                {
                    var newMember = new ProjectMemberEntity()
                    {
                        Project = newProject.ToLite(),
                        User = member,
                        ProtocolAccess = ProtocolAccess.None,
                        ProjectAccess = ProjectAccessType.Write,
                        HasBillingAccess = false,
                        OnlyForAccess =  false,
                        Deleted = false,
                        HideInMyProject = false,
                        DontDeleteOnSync = false,
                    };

                    memberList.Add(newMember);
                }
            }

            memberList.BulkInsert();
        }

        return projectRequest;
    }



    [HttpPost("api/Project/update/")]
    public ProjectRequestDTO? UpdateProject([FromBody][Required] ProjectRequestDTO projectRequest)
    {
        var project = Database.Query<ProjectEntity>().Where(p => p.Id.ToString() == projectRequest.ProMTId).FirstOrDefault();

        var projectManager = Database.Query<UserEntity>().Where(u => u.Email == projectRequest.ProjectManagerEmail).Select(u => u.ToLite()).FirstOrDefault();


        if (project == null)
            return null;
        
        project.Name = projectRequest.ProjectTitel;
        project.ProjectManager = projectManager;
        project.PlannedStartDate = projectRequest.StartDate;
        project.PlannedEndDate = projectRequest.EndDate;
        project.Description = projectRequest.ProjectTarget;

        project.Execute(ProjectOperation.Save);


        if (projectRequest.ProjectMemberEmails != null)
        {
            var emails = projectRequest.ProjectMemberEmails.Split(";");
            var memberList = new MList<ProjectMemberEntity>();

            foreach (var email in emails)
            {

                var member = Database.Query<UserEntity>().Where(u => u.Email == email).Select(u => u.ToLite()).FirstOrDefault();

                if (member != null && Database.Query<ProjectMemberEntity>().Any(pm => pm.User.Is(member)) == false)
                {
                    var newMember = new ProjectMemberEntity()
                    {
                        Project = project.ToLite(),
                        User = member,
                        ProtocolAccess = ProtocolAccess.None,
                        ProjectAccess = ProjectAccessType.Write,
                        HasBillingAccess = false,
                        OnlyForAccess = false,
                        Deleted = false,
                        HideInMyProject = false,
                        DontDeleteOnSync = false,
                    };

                    memberList.Add(newMember);
                }
            }

            memberList.BulkInsert();
        }

        return projectRequest;
    }



    [HttpGet("api/project/{projectId}")]
    public ProjectRequestDTO? GetProject(int projectId)
    {
        var project = Database.Query<ProjectEntity>().Where( p => p.Id == projectId).FirstOrDefault();

        if (project != null) 
        {
            

            var projectDTO = new ProjectRequestDTO
            {
                ProjectTitel = project.Name,
                ProjectManagerEmail = project.ProjectManager != null ? project.ProjectManager.Retrieve().Email : null,
                StartDate = project.PlannedStartDate!.Value,
                EndDate = project.PlannedEndDate!.Value,
                ProjectTarget = project.Description!,
            };

            return projectDTO;
        }
        else 
        { 
            return null; 
        }
    }


    public class ProjectRequestDTO()
    {
        public string ProjectRequestId { get; set; }

        public string? ProMTId { get; set; }

        public string ProjectTitel { get; set; }

        public string ProjectTarget { get; set; }

        public string? ProjectManagerEmail { get; set; }

        public string? ProjectMemberEmails { get; set; }

        public DateOnly ProjectRequestDate { get; set; }

        public DateOnly StartDate { get; set; }

        public DateOnly EndDate { get; set; }
    }
}
