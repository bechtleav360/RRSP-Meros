using Microsoft.AspNetCore.Mvc;
using Signum.Authorization.Rules;
using Signum.Authorization;
using System.ComponentModel.DataAnnotations;
namespace Meros.Project;


public class BPMController : ControllerBase
{
    [HttpPost("api/Project/newProject/")]
    public void NewProject([FromBody][Required] ProjectRequestDTO projectRequest)
    {
        var newProject = new ProjectEntity()
        {
            Name = projectRequest.ProjectTitel,
            ProjectManager = projectRequest.ProjectManager,
            PlannedStartDate = projectRequest.StartDate,
            PlannedEndDate = projectRequest.EndDate,
            Description = projectRequest.ProjectTarget,
        };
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
