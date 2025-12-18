import * as React from 'react'
import { Navigator } from '@framework/Navigator'
import { useLocation, useParams } from 'react-router-dom'
import { BoardEntity, BoardMessage, DomainTaskMixin, TaskEntity, TaskState } from '../Meros.Tasks'
import { TypeContext, AutoLine, EntityLine } from '@framework/Lines'
import { SearchValue, EntityLink, FindOptions } from '@framework/Search'
import { useAPIWithReload } from '@framework/Hooks'
import { TasksClient } from '../TasksClient'
import { getMixin, getToString, JavascriptMessage, liteKey, SearchMessage } from '@framework/Signum.Entities'
import { BoardViewer } from './BoardViewer'
import { BoardFilterModel } from '../Meros.Tasks'
import { LabelCombo, ExtraLabelsStrip } from '../Templates/LabelBuilder'
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization'
import { useTitle } from '@framework/AppContext'
import { Finder } from '@framework/Finder'
import { BsColor } from '@framework/Components'
import { FilterConditionOption } from '@framework/FindOptions'
import { classes } from '@framework/Globals'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { newLite } from '@framework/Reflection'
import { WorkingNotificationConfigIcon } from '../Templates/WorkingNotificationConfigWidget'
import { useSignalRCallback, useSignalRConnection, useSignalRGroup } from '@framework/useSignalR'
import { IDomainEntity, ProjectEntity } from '../../Meros.Project/Meros.Project'
import { NotificationConfigIcon } from '../../Meros.Project/Templates/NotificationConfigWidget'
import { ProjectClient } from '../../Meros.Project/ProjectClient'


export default function BoardPage(): React.JSX.Element {
  const params = useParams() as { domainKey: string, boardId: string, boardName: string | undefined };
  const url = params;

  const [onlyBillable, setOnlyBillable] = React.useState<boolean | undefined>(undefined);

  let [boardInfo, reloadBoardInfo] = useAPIWithReload(() => TasksClient.API.board(url.boardId, onlyBillable), [url.boardId, onlyBillable], { avoidReset: true });
  if (boardInfo && boardInfo.lite.id!.toString().toLowerCase() != url.boardId!.toString().toLowerCase())
    boardInfo = undefined;

  const [boardNotificationConfig, reloadNotificationConfig] = useAPIWithReload(() => TasksClient.API.boardNotificationConfig(newLite(BoardEntity, url.boardId)), [url.boardId], { avoidReset: true });

  function reloadAll() {
    reloadBoardInfo();
    reloadNotificationConfig();
  }

  const conn = useSignalRConnection("/api/domainhub");

  useSignalRGroup(conn, {
    enterGroup: co => boardInfo == null ? Promise.resolve(undefined) : co.send("EnterDomain", liteKey(boardInfo.domain)),
    exitGroup: co => boardInfo == null ? Promise.resolve(undefined) : co.send("ExitDomain", liteKey(boardInfo.domain)),
    deps: [boardInfo?.domain]
  })

  useSignalRCallback(conn, "DomainChanged", () => {
    reloadBoardInfo();
  }, []);

  useTitle(boardInfo?.name ?? url.boardName ?? `Board ${url.boardId}`);

  const [_filterChanges, setFilterChanges] = React.useState(0);
  const bf = React.useMemo(() => BoardFilterModel.New({}), [url.boardId]);

  var proj = Navigator.useFetchInState(boardInfo && boardInfo.domain);

  if (boardInfo == null)
    return <h2 className="display-6">{url.boardName ?? `Board ${url.boardId}`} {JavascriptMessage.loading.niceToString()}</h2>;

  var ctx = TypeContext.root(bf, { formGroupStyle: "Basic" });


  var hasFilters = Boolean(bf.search) || bf.assignedTo != null || bf.parentTask != null || bf.labels.length > 0;

  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", flexDirection: "row" }}>
        <h2 className="display-6">
          <NotificationConfigIcon lite={boardInfo.domain} onClick={() => ProjectClient.API.changeNotificationConfig(boardInfo!.domain).then(() => reloadNotificationConfig())} result={boardNotificationConfig?.project}
            style={{ display: "inline-block", fontSize: "22px", marginRight: "10px", width: "28px", textAlign: "center" }} />
          <EntityLink lite={boardInfo.domain} onNavigated={reloadAll} />{" > "}<EntityLink lite={boardInfo.lite} onNavigated={reloadAll}>{getToString(boardInfo.lite)?.after(" > ")}</EntityLink>
        </h2>
      </div>
      <div className="row">
        <div className="col-sm-2">
          <div style={{ display: "flex", alignItems: "flex-end" }}>
            <button
              type="button"
              title={onlyBillable == null ? BoardMessage.AllTasks.niceToString() :
                onlyBillable == true ? BoardMessage.BillableTasks.niceToString() :
                                  BoardMessage.NotBillableTasks.niceToString()}
              className={classes("m-1 btn", onlyBillable == undefined ? "btn-tertiary" : onlyBillable == true ? "btn-warning" : "btn-info")} style={{ height: "35px" }}
              onClick={() => setOnlyBillable(onlyBillable == null ? true : onlyBillable ? false : undefined)}>
              <FontAwesomeIcon aria-hidden={true} icon={onlyBillable == false ? ["fab", "creative-commons-nc-eu"] : "euro-sign"} />
            </button>
            <AutoLine ctx={ctx.subCtx(a => a.search)}
              onChange={() => setFilterChanges(a => a + 1)} />
          </div>
 
        </div>
        <div className="col-sm-2">
          <EntityLine ctx={ctx.subCtx(a => a.assignedTo)}
            findOptions={{ queryName: UserEntity, filterOptions: [{ token: UserEntity.token(a => a.entity).expression<IDomainEntity[]>("Domains").any(), value: boardInfo.domain }] }}
            onChange={() => setFilterChanges(a => a + 1)} />
        </div>
        <div className="col-sm-2">
          <EntityLine ctx={ctx.subCtx(a => a.parentTask)}
            findOptions={{ queryName: TaskEntity, filterOptions: [{ token: TaskEntity.token(a => a.domain), value: boardInfo.domain }] }}
            onChange={() => {

              var routePromise = ctx.value.parentTask == null ? Promise.resolve<string | null>(null) :
                Finder.inDB(ctx.value.parentTask, TaskEntity.token(a => a.entity).expression<string>("Route.ToString"));

              routePromise.then(route => {
                ctx.value.parentTaskRoute = route;
                setFilterChanges(a => a + 1)
              });
            }} />
        </div>
        {proj && getMixin(proj, DomainTaskMixin).labelTypes.map(lt =>
          <div className={lt.element.kind == "Iteration" ? "col-sm-4" : "col-sm-2"} key={lt.element.id}>
            <LabelCombo ctx={ctx.subCtx(t => t.labels)} domain={boardInfo!.domain} labelType={lt.element} onChange={() => setFilterChanges(a => a + 1)} />
          </div>)}
        {proj &&
          <div className="col-sm-2">
            <ExtraLabelsStrip ctx={ctx.subCtx(t => t.labels)} domain={boardInfo.domain} onChange={() => setFilterChanges(a => a + 1)} />
          </div>
        }
      </div>
      <BoardViewer boardInfo={boardInfo} reloadBoardInfo={reloadBoardInfo} reloadNotificationConfig={reloadNotificationConfig} boardNotification={boardNotificationConfig} filter={bf} />
      <p className="text-muted mt-2 text-center">
        {BoardMessage.ThereAre0TasksArchivedAsDoneAnd1TaskArchivedAsDiscardedIn23.niceToString()
          .formatHtml(
            getSearchValue(bf, boardInfo, "ArchivedDone", "success", reloadBoardInfo),
            getSearchValue(bf, boardInfo, "Rejected", "warning", reloadBoardInfo),
            hasFilters ? <strong>{BoardMessage.MachingTheFilters.niceToString()}</strong> : "",
            <EntityLink lite={boardInfo.domain} />
          )}
      </p>
    </div>
  );
}

function getSearchValue(f: BoardFilterModel, boardInfo: TasksClient.BoardInfo, state: TaskState, color: BsColor, onChanged : ()=> void) {


  var fo: FindOptions = {
    queryName: TaskEntity,
    includeDefaultFilters: false,
    filterOptions: [
      { token: TaskEntity.token(a => a.domain), value: boardInfo.domain },
      {
        token: "Entity.ToString",
        operation: "Contains",
        value: f.search,
        pinned: { splitValue: true, active: "WhenHasValue", label: SearchMessage.Search.niceToString() },
      },
      f.assignedTo && { token: TaskEntity.token(a => a.entity.assignedTo), value: f.assignedTo },
      f.parentTask && { token: TaskEntity.token(a => a.entity).expression("AncestorTasks").any(), value: f.parentTask },
      {
        groupOperation: "And",
        filters: f.labels.map(mle => ({ token: TaskEntity.token(a => a.entity.labels).any(), value: mle.element }) as FilterConditionOption)
      },
      { token: TaskEntity.token(a => a.state), value: state },
    ],
    columnOptionsMode: "Add",
    columnOptions: [{ token: TaskEntity.token(a => a.entity.archivedOn) }],
    orderOptions: [{ token: TaskEntity.token(a => a.entity.archivedOn), orderType: "Descending" }]
  };

  return <SearchValue findOptions={fo} isBadge={"MoreThanZero"} badgeColor={color} isLink customClass="mx-0" deps={[boardInfo]} />;
}
