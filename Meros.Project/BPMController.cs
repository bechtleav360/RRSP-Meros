using Microsoft.AspNetCore.Mvc;
using Signum.Authorization.Rules;
using Signum.Authorization;
using System.ComponentModel.DataAnnotations;
using Signum.Utilities.ExpressionTrees;
namespace Meros.Project;


public class BPMController : ControllerBase
{
    [HttpPost("api/Project/newProject/")]
    public string NewProject([FromBody][Required] ProjectRequestDTO projectRequest)
    {
        var newProject = new ProjectEntity()
        {
            Name = projectRequest.ProjectTitel,
            ProjectManager = projectRequest.ProjectManager,
            PlannedStartDate = projectRequest.StartDate,
            PlannedEndDate = projectRequest.EndDate,
            Description = projectRequest.ProjectTarget,
        };

        newProject.Save();

        return newProject.Id.ToString();
    }

    [HttpPost("api/Project/Project/{projectId}")]
    public ProjectRequestDTO? GetProject(int projectId)
    {
        var project = Database.Query<ProjectEntity>().Where( p => p.Id == projectId).FirstOrDefault();

        if (project != null) 
        {
            var projectDTO = new ProjectRequestDTO
            {
                ProjectTitel = project.Name,
                ProjectManager = project.ProjectManager!,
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

        public string ProjectTitel { get; set; }

        public string ProjectTarget { get; set; }

        public Lite<UserEntity> ProjectManager { get; set; }

        public DateOnly ProjectRequestDate { get; set; }

        public DateOnly StartDate { get; set; }

        public DateOnly EndDate { get; set; }
    }
}
