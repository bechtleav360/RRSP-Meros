using Microsoft.AspNetCore.Mvc.Filters;
using Signum.Authorization;
using Signum.Files;
using Microsoft.AspNetCore.Mvc;
using Signum.API;
using Meros.Project;
using Microsoft.AspNetCore.Http;
using System.Linq.Expressions;

namespace Meros.Tasks;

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
            .Where(t => t.Domain.Is(boardInfo.Domain) && t.Column != null && columns.Contains(t.Column.ToLite()))
            .Where(t => filter.Evaluate(t))
            .Select(t => new { t.Order, Column = t.Column!.ToLite(), Info = t.ToTaskInfo() })
            .ToList();

        var taskGroups = taskInfos.GroupAggregateToDictionary(a => a.Column, gr => gr.OrderBy(a => a.Order).Select(a => a.Info).ToList());

        boardInfo.Columns.ForEach(a => a.Tasks = taskGroups.TryGetC(a.Lite) ?? new List<TaskInfo>());

        boardInfo.TaskPool = Database.Query<TaskEntity>()
        .Where(t => t.Domain.Is(boardInfo.Domain) && t.Column == null && (t.State == TaskState.Open || t.State == TaskState.InProgress))
        .Select(t => t.ToTaskInfo())
        .OrderBy(t => t.Title)
        .ToList();

        return boardInfo;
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
