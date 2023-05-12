using Microsoft.AspNetCore.Mvc.Filters;
using Signum.Authorization;
using Signum.Files;
using Microsoft.AspNetCore.Mvc;
using Signum.API;
using Meros.Project;
using Microsoft.AspNetCore.Http;
using System.Linq.Expressions;

namespace Meros.Working;

public class BoardController : ControllerBase
{
    public static Func<HttpContext, Expression<Func<TaskEntity, bool>>> GetFilter = ctx => t => true;

    [EmbeddedPropertyRoute<AttachmentFileResolver>]
    [HttpGet("api/board/{boardId}")]
    public BoardInfo BoardInfo(int boardId/*, bool? onlyBillable*/)
    {
        var boardInfo = Lite.Create<BoardEntity>(boardId).InDB(b => b.ToBoardInfo());

        var columns = boardInfo.Columns.Select(a => a.Lite).ToList();

        var filter = GetFilter(this.HttpContext);

        var taskInfos = Database.Query<TaskEntity>()
            .Where(t => t.Project.Is(boardInfo.Project) && t.Column != null && columns.Contains(t.Column.ToLite()))
            .Where(t => filter.Evaluate(t))
            .Select(t => new { t.Order, Column = t.Column!.ToLite(), Info = t.ToTaskInfo() })
            .ToList();

        var taskGroups = taskInfos.AgGroupToDictionary(a => a.Column, gr => gr.OrderBy(a => a.Order).Select(a => a.Info).ToList());

        boardInfo.Columns.ForEach(a => a.Tasks = taskGroups.TryGetC(a.Lite) ?? new List<TaskInfo>());

        return boardInfo;
    }

    [HttpGet("api/boards")]
    public List<Lite<BoardEntity>> GetBoards()
    {
        return Database.Query<BoardEntity>()
            .Where(a => a.Project.Entity.State == ProjectState.Active && a.Project.Entity.InvolvedUsers().Contains(UserEntity.Current.Retrieve()))
            .Where(a => a.State == BoardState.Active)
            .OrderBy(a => a.ToString())
            .Select(b => b.ToLite())
            .ToList();
    }

}

class AttachmentFileResolver : IEmbeddedPropertyRouteResolver
{
    public PropertyRoute GetPropertyRoute(EmbeddedEntity embedded, FilterContext filterContext)
    {
        if (embedded is FilePathEmbedded)
            return PropertyRoute.Construct((AttachmentEntity a) => a.File);

        throw new UnexpectedValueException(embedded);
    }
}
