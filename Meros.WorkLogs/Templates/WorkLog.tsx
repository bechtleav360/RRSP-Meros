import * as React from 'react'
import { DropdownButton, Dropdown } from 'react-bootstrap'
import * as d3 from 'd3'
import { TypeContext, AutoLine, EntityLine, FormGroup, EntityBaseController, FormControlReadonly, EntityDetail, EntityCombo, DateTimeLine, EnumLine, TextBoxLine, CheckboxLine } from '@framework/Lines'
import { FindOptions, OrderOption, EntityLink } from '@framework/Search'
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient';
import { toLite, getMixin, is, JavascriptMessage, Lite, SaveChangesMessage, EntityControlMessage, getToString } from '@framework/Signum.Entities';
import { useForceUpdate, useAPI, useAPIWithReload, useSize, Size, useVersion } from '@framework/Hooks';
import { DateTime, Duration } from 'luxon'
import { Rule } from '@extensions/Signum.Chart/D3Scripts/Components/Rule';
import { translate, scale } from '@extensions/Signum.Chart/D3Scripts/Components/ChartUtils'
import { Finder } from '@framework/Finder'
import { Navigator } from '@framework/Navigator'
import { Constructor } from '@framework/Constructor'
import { Operations, EntityOperationContext } from '@framework/Operations'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import * as SolidSVG from '@fortawesome/free-solid-svg-icons'
import * as RegularSVG from '@fortawesome/free-regular-svg-icons'
import './WorkLog.css'
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization'
import { GraphExplorer, QueryTokenString, toNumberFormat, typeAllowedInDomain } from '@framework/Reflection'
import MessageModal from '@framework/Modals/MessageModal'
import TextEllipsis from '@extensions/Signum.Chart/D3Scripts/Components/TextEllipsis'
import { classes, Dic, softCast } from '@framework/Globals'
import { useDayDragAndDrop } from '../useDragAndDropDay'
import { OperationButton } from '@framework/Operations/EntityOperations'
import DurationLine from './DurationLine'
import { useDoubleTap } from '../useDoubleTap'
import { DomainWorkLogMixin, OulookEventInfoEmbedded, SortTasksBy, TaskBudgetMessage, TaskWorkLogMixin, WorkDayModel, WorkDayModelMessage, WorkDayRequestModel, WorkLocation, WorkLocationLogEntity, WorkLocationLogMessage, WorkLocationLogOperation, WorkLogEntity, WorkLogMessage, WorkLogOperation } from '../Meros.WorkLogs'
import { DomainState, IDomainEntity, ProjectEntity } from '../../Meros.Project/Meros.Project'
import { DomainTaskMixin, TaskEntity, TaskMessage } from '../../Meros.Tasks/Meros.Tasks'
import { TasksClient } from '../../Meros.Tasks/TasksClient'
import { CurrentBillableRule, getOrderPositionTypeToColor, RenderWorkLogState, WorkLogsClient } from '../WorkLogsClient'
import { BillingRuleEntity } from '../Scripts/Meros.WorkLogs.Scripts'
import { UserWorkLogMixin, TypicalDayEmbedded } from '../Meros.WorkLogs'
import { OrderPositionInfo } from './OrderPositionInfo'
import { OrderPositionEntity, OrderProjectEntity, OrderTimeCategoryEntity } from '../../Meros.Project/Orders/Meros.Project.Orders'
import { ProjectClient } from '../../Meros.Project/ProjectClient'
import { LocalStorageCall, TeamsImporterModal } from './TeamCallsImporter'
import SelectorModal from '@framework/SelectorModal'
import { LinkButton } from '@framework/Basics/LinkButton'
import { AzureADAuthenticator } from '../../../Framework/Extensions/Signum.Authorization.AzureAD/AzureADAuthenticator'
import { UserAzureADMixin } from '@extensions/Signum.Authorization.AzureAD/Signum.Authorization.AzureAD'

export default function WorkLog(p: { ctx: TypeContext<WorkLogEntity> }): React.JSX.Element {

  const [refreshCount, setRefreshCount] = React.useState<number>(0)

  var ctx = p.ctx.subCtx({ labelColumns: 2, readOnly: Boolean(p.ctx.frame!.pack.canExecute[WorkLogOperation.Save.key]) });
  var ctx2 = ctx.subCtx({ labelColumns: 4 })
  const forceUpdate = useForceUpdate();

  const task = Navigator.useFetchInState(ctx.value.task);

  const workedHours = Finder.useInDB(ctx.value.task, TaskEntity.token(t => t.entity).expression<number>("WorkedHours"), [ctx.value.task]);

  const domain = task?.domain;
  const workLogCommentMandatory = Finder.useInDB(domain ?? null, ProjectEntity.token(a => a.entity).mixin(DomainWorkLogMixin).append(p => p.workLogCommentMandatory));

  const tfsProjects = useAPI(() => p.ctx.value.user == null ? Promise.resolve(null) : TasksClient.TFS_API.tfsProjects(p.ctx.value.user).then(res => res ?? null), [p.ctx.value.user?.id]);

  function handleUpdateDuration() {
    var bh = ctx.value;
    ctx.subCtx(w => w.durationMinutes).value = (bh.startTime == null || bh.endTime == null) ? null! :
      from0To24(Duration.fromISOTime(bh.endTime)).minus(Duration.fromISOTime(bh.startTime)).as("minutes");
    forceUpdate();
  }

  function handleUpdateEndDate() {
    var bh = ctx.value;
    ctx.subCtx(w => w.endTime).value = (bh.startTime == null || bh.durationMinutes == null) ? null! :
      from24To0(Duration.fromISOTime(bh.startTime).plus({ minute: bh.durationMinutes })).shiftTo("hours", "minutes", "seconds").set({ seconds: 0 }).toISOTime()!;
    forceUpdate();
  }

  function translateComment() {

    ctx.value.commentOriginal = ctx.value.comment;

    WorkLogsClient.API.translateComment(ctx.value.comment).then(tr => {
      ctx.value.comment = tr ?? ctx.value.comment;
      ctx.value.modified = true;
      forceUpdate();
    });
  }

  const { size, setContainer } = useSize({ initialTimeout: 100, resizeTimeout: 100});

  const workDayModel = React.useMemo(() => WorkDayModel.New({ showEvents: AzureADAuthenticator.getCurrentMsalAccount() != null && is(ctx.value.user, AuthClient.currentUser()) }), []);
  const ctxOtherWorkday = TypeContext.root(workDayModel, { formGroupStyle: "Basic" });

  React.useEffect(() => {
    if ((!is(ctx.value.user, AuthClient.currentUser()) || AzureADAuthenticator.getCurrentMsalAccount() == null) && workDayModel.showEvents) {
      workDayModel.showEvents = false;
      forceUpdate();
    }
  }, [ctx.value.user]);

  React.useEffect(() => {
    if (is(ctx.value.user, AuthClient.currentUser()) && ctx.value.date)
      Finder.fetchLites({
        queryName: WorkLocationLogEntity,
        filterOptions: [
          { token: WorkLocationLogEntity.token(e => e.user), value: ctx.value.user },
          { token: WorkLocationLogEntity.token(e => e.date), value: ctx.value.date }
        ],
      }).then(wll => {
        var date = ctx.value.date;

        if (wll.length == 0) {
          var today = DateTime.now().startOf("day");

          var diff = today.diff(DateTime.fromISO(date)).shiftTo("days").days;
          if (diff >= 14)
            return;

          if (diff < -2)
            return;

          MessageModal.show({
            shouldSelect: true,
            title: WorkLocation.niceTypeName()!,
            message: diff > 0 ? WorkLocationLogMessage.WhereDidYouWork0.niceToString(DateTime.fromISO(date).toRelative({base : today }) + " (" + date + ")") :
              diff == 0 ? WorkLocationLogMessage.WhereDoYouWorkToday.niceToString() :
                WorkLocationLogMessage.WhereWillYouBeWorking0.niceToString(DateTime.fromISO(date).toRelative({ base: today }) + " (" + date + ")"),
            style: "info",
            icon: "question",
            buttons: "yes_no_cancel",
            buttonHtmlAttributes: b => b == "yes" || b == "no" || b == "cancel" ? { className: "btn-tertiary" } : undefined,
            buttonContent: b => <span>
              {renderWorkLocationIcon(b == "cancel" ? "Customer" : b == "no" ? "Office" : "Home")} &nbsp;
              {b == "cancel" ? WorkLocation.niceToString("Customer") : b == "no" ? WorkLocation.niceToString("Office") : WorkLocation.niceToString("Home")}
            </span>
          }).then(ans => Constructor.construct(WorkLocationLogEntity, { date: ctx.value.date, user: ctx.value.user, workLocation: ans == "cancel" ? "Customer" : ans == 'no' ? "Office" : "Home"})
            .then((wll) => wll && Operations.API.executeEntity(wll, WorkLocationLogOperation.Save)));
        }
      });
  }, [ctx.value.user, ctx.value.date]);

  let sortTasksBy = window.localStorage.getItem("SortTasksBy") as SortTasksBy;
  if (sortTasksBy == null || !SortTasksBy.isDefined(sortTasksBy))
    sortTasksBy = "SortByMyLastWorkLogs";

  var eocCloneUsers = EntityOperationContext.fromTypeContext(ctx, WorkLogOperation.CloneForUsers);
  var eocCloneDates = EntityOperationContext.fromTypeContext(ctx, WorkLogOperation.CloneForDates);
  var eocSetOrderPosition = EntityOperationContext.fromTypeContext(ctx, WorkLogOperation.SetOrderPosition);
  var eocRecalculate = EntityOperationContext.fromTypeContext(ctx, WorkLogOperation.RecalculateBillable);

  var dateToken = TaskEntity.token(a => a.entity).expression(sortTasksBy == "SortByMyLastWorkLogs" ? "MyLastWorkLog" : "MyLastTransition");

  const user = useRetrieveUser(ctx.value.user);
  const fo: (p: { withAlwaysOnTop: boolean }) => FindOptions = p => ({
    queryName: TaskEntity,
    filterOptions: [
      { token: TaskEntity.token(a => a.entity.domain!.entity).expression<DomainState>("State"), value: DomainState.value("Active") },
    ],
    orderOptions: ([
      p.withAlwaysOnTop ? { token: TaskEntity.token(a => a.entity).mixin(TaskWorkLogMixin).append(a => a.alwaysOnTop), orderType: "Descending" } as OrderOption : undefined,
      {
        token: dateToken.hasValue(),
        orderType: "Descending"
      },
      {
        token: dateToken,
        orderType: "Descending"
      },
      { token: TaskEntity.token(a => a.entity.title), orderType: "Descending" }
    ] as (OrderOption | undefined)[]).notNull(),
  });

  var [teamsVersion, updateTeamsVersion] = useVersion();

  var teamCalls = React.useMemo(() => {
    var str = localStorage.getItem("teamsCalls-" + p.ctx.value.date);

    return str ? JSON.parse(str) as LocalStorageCall[] : undefined;
  }, [p.ctx.value.date, teamsVersion]);

  var tm = task && getMixin(task, TaskWorkLogMixin);

  return (
    <div style={{ width: "fint-content" }} >
      <div className="row">
        <div className="col-sm-2">
          {WorkLogEntity.nicePropertyName(w => w.state)}
        </div>
        <div className="col-sm-4">
          <RenderWorkLogState state={ctx.value.state} />
        </div>
      </div>
      {ctx.value.rejectComment && <div className="alert alert-warning mt-1 mb-0">{getToString(ctx.value.assessedBy)}: {ctx.value.rejectComment}</div>}

      <EntityLine ctx={ctx.subCtx(w => w.user)} onChange={forceUpdate} extraButtons={() => eocCloneUsers &&
        <OperationButton eoc={eocCloneUsers} outline={false} variant={null!} className="sf-line-button btn input-group-text sf-create">
          <FontAwesomeIcon aria-hidden={true} icon="clone" />
        </OperationButton>} />
      <EntityLine ctx={ctx.subCtx(w => w.task)}        
        onChange={async (e) => {

          var info = !ctx.value.task ? null : await Finder.inDBMany(ctx.value.task, {
            align15Mins: TaskEntity.token(a => a.entity.domain.entity).mixin(DomainWorkLogMixin).append(p => p.alignNewWorklogsToSlotsOf15Mins),
            commentMandatory: TaskEntity.token(a => a.entity.domain.entity).mixin(DomainWorkLogMixin).append(p => p.workLogCommentMandatory),
            title: TaskEntity.token(a => a.entity.title),
            hasCommentList: TaskEntity.token(a => a.entity).mixin(TaskWorkLogMixin).append(a=>a.selectWorkLogCommentFromList)
          });

          ctx.value.align15Mins = Boolean(info?.align15Mins);

          if(info?.hasCommentList)
            ctx.value.comment = null!;

          if (!ctx.value.eventInfo) {
            var me = e.originalEvent as MouseEvent | undefined;
            ctx.value.comment =
              (me && (me.shiftKey || me.ctrlKey || me.altKey)) ? ctx.value.comment :
                info?.commentMandatory ? null! :
                  ctx.value.task == null ? null! :
                    info?.title!;
          }

          forceUpdate();
        }}
        create
        onCreate={() => Constructor.construct(TaskEntity, { title: ctx.value.eventInfo?.subject })}
        onFind={() => Finder.find<TaskEntity>(fo({ withAlwaysOnTop: true }), {
          searchControlProps: {
            onCreate: scl => Finder.getPropsFromFilters(TaskEntity, scl.props.findOptions.filterOptions)
              .then(props => Constructor.constructPack(TaskEntity, { title: ctx.value.eventInfo?.subject, ...props }).then(pack => pack && Navigator.view(pack)))
          }
        })}
        findOptions={fo({ withAlwaysOnTop: true })}
        autocomplete={TasksClient.getTaskAutocompleteConfig(fo({ withAlwaysOnTop: false }), 0)}
        helpText={
          <div className="d-flex flex-row-reverse justify-content-between">
            <div>
              <DropdownButton id={ctx.getUniqueId("sortCombo")} variant="" size="sm" style={{ margin: "-4px", marginLeft: "auto", height: "22px" }} title={SortTasksBy.niceToString(sortTasksBy)}>
                {SortTasksBy.values().map(stb => <Dropdown.Item key={stb}
                  active={stb == sortTasksBy}
                  onClick={() => {
                    window.localStorage.setItem("SortTasksBy", stb);
                    forceUpdate();
                  }}>{SortTasksBy.niceToString(stb)}</Dropdown.Item>)}
              </DropdownButton>
            </div>
            <div>
              {task && tm && tm.budget && workedHours != null && <div style={{ color: workedHours / tm.budget.hours >= 0.8 ? "orange" : "green" }}>
                {TaskBudgetMessage.Consumed0Of1TaskBudget2Rmaining.niceToString(workedHours, tm.budget.hours, toNumberFormat("0.00").format(tm.budget.hours - (workedHours ?? 0)))}
              </div>}
              <OrderPositionInfo task={ctx.value.task} user={ctx.value.user} deps={[ctx.value.ticks]} />
            </div>
          </div>} />

      <div className="row">
        <div className="col-sm-6">
          <DateTimeLine ctx={ctx2.subCtx(w => w.date)} onChange={forceUpdate} extraButtons={() => eocCloneDates &&
            <OperationButton eoc={eocCloneDates} outline={false} variant={null!} className="sf-line-button btn input-group-text sf-create">
              <FontAwesomeIcon aria-hidden={true} icon="clone" />
            </OperationButton>} />
        </div>
      </div>

      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx2.subCtx(w => w.startTime)} onChange={handleUpdateEndDate} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx2.subCtx(w => w.endTime)} onChange={handleUpdateDuration} />
        </div>
      </div>

      <div className="row">
        <div className="col-sm-6">
          <DurationLine ctx={ctx2.subCtx(w => w.durationMinutes)} label={ctx2.niceName(a => a.duration)} onChange={handleUpdateEndDate} />
        </div>
        <div className="col-sm-6">
        </div>
      </div>
      {task && getMixin(task, TaskWorkLogMixin).selectWorkLogCommentFromList ? <EnumLine ctx={ctx.subCtx(w => w.comment)} onChange={forceUpdate}
        optionItems={getMixin(task, TaskWorkLogMixin).commentList?.split('\n').map(l => l)}
        extraButtons={() =>
          <button type="button" onClick={e => { e.preventDefault(); translateComment() }} className="sf-line-button input-group-text" title={WorkLogMessage.TranslateToGerman.niceToString()}>
            <FontAwesomeIcon aria-hidden={true} icon={"language"} />
          </button>}
        helpText={workLogCommentMandatory && WorkLogMessage.CommentIsMandatoryIn0.niceToString(getToString(domain))}
      /> : <TextBoxLine ctx={ctx.subCtx(w => w.comment)} onChange={forceUpdate}
        extraButtons={() =>
          <button type="button" onClick={e => { e.preventDefault(); translateComment() }} className="sf-line-button input-group-text" title={WorkLogMessage.TranslateToGerman.niceToString()}>
            <FontAwesomeIcon aria-hidden={true} icon={"language"} />
          </button>}
        helpText={workLogCommentMandatory && WorkLogMessage.CommentIsMandatoryIn0.niceToString(getToString(domain))}
      /> }
      {ctx.value.commentOriginal && <AutoLine ctx={ctx.subCtx(w => w.commentOriginal)} />}
      {ctx.value.eventInfo && <FormGroup ctx={ctx.subCtx(a => a.eventInfo)}>
        {inputId => <div className={p.ctx.inputGroupClass}>
          <FormControlReadonly id={inputId} ctx={ctx.subCtx(a => a.eventInfo)}>
            <a href={ctx.value.eventInfo?.webUrl} target="_blank">{ctx.value.eventInfo?.subject}</a>
          </FormControlReadonly>
          {!ctx.readOnly &&
            <LinkButton className={classes("sf-line-button", "sf-remove", "btn input-group-text")}
              onClick={e => { ctx.value.eventInfo = null; ctx.value.modified = true; forceUpdate(); }}
              title={ctx.titleLabels ? EntityControlMessage.Remove.niceToString() : undefined}>
              {EntityBaseController.getRemoveIcon()}
            </LinkButton>
          }
        </div>}
      </FormGroup>
      }
      <EnumLine ctx={ctx.subCtx(w => w.warning)} hideIfNull valueHtmlAttributes={{ className: ctx.value.warning == "Overlapping" ? "text-danger" : "text-warning" }} readOnly />
      {task && typeAllowedInDomain(BillingRuleEntity, task.domain) && <CurrentBillableRule ctx={ctx.subCtx({ labelColumns: 2 })} task={task} user={ctx.value.user} setRefreshCount={() => setRefreshCount(a => a + 1)} refreshCount={refreshCount} />}
      {(ctx.value.billable || !ctx.value.isNew) && task && typeAllowedInDomain(OrderPositionEntity, task.domain) &&
        <EntityDetail ctx={ctx.subCtx(wl => wl.billable, { formGroupStyle: 'Basic', formSize: 'xs' })}
          create={false}
          remove={false}
          showAsCheckBox={true}
          getComponent={ectx =>
            <>
              <div className="row">
                <div className="col-sm-9">
                  <EntityLine ctx={ectx.subCtx(b => b.orderPosition)} readOnly
                    helpText={<small>{OrderProjectEntity.niceName()}: <EntityLink lite={ectx.value.order} /></small>} />
                </div>
                <div className="col-sm-3">
                  <EntityCombo ctx={ectx.subCtx(b => b.timeCategory)}
                    findOptions={{ queryName: OrderTimeCategoryEntity, filterOptions: [{ token: OrderTimeCategoryEntity.token(t => t.order), value: ectx.value.order }] }}
                    readOnly={ectx.value.document ? true : undefined} />
                </div>
              </div>
                  <EntityLine ctx={ectx.subCtx(b => b.document)} readOnly hideIfNull />
            </>
          }
          extraButtons={ebc => <>
            {eocSetOrderPosition && <OperationButton eoc={eocSetOrderPosition} size={"xs" as any} className="ms-3"></OperationButton>}
            {eocRecalculate && <OperationButton eoc={eocRecalculate} size={"xs" as any} className="ms-3"></OperationButton>}
            {Options.eocWorkLogExtension && <OperationButton eoc={Options.eocWorkLogExtension} size={"xs" as any} className="ms-3"></OperationButton>}
          </>}
        />}

      <div ref={setContainer} style={{ minHeight: 12 * hourHeight }}>
        {size && user && <WorkDayDiagram ctx={ctx} size={size} domain={domain} forceUpdate={forceUpdate} workDayModel={workDayModel} tfsProjects={tfsProjects} user={user} teamCalls={teamCalls} />}
      </div>
      <div className="row mt-2">
        <div className="col-sm-5 offset-sm-1 pt-1 pb-1">
          {AzureADAuthenticator.getCurrentMsalAccount() != null && <CheckboxLine ctx={ctxOtherWorkday.subCtx(w => w.showEvents)}
            readOnly={!is(ctx.value.user, AuthClient.currentUser())}
            label={<span>Show {<FontAwesomeIcon aria-hidden={true} icon={"calendar-days"} style={{ fontSize: "16px", color: "#1177cf" }} />} Outlook Events</span>}
            onChange={() => { workDayModel.compareWithUser = null; workDayModel.showGitCommits = false; workDayModel.showTeamsCalls = false; forceUpdate(); }} inlineCheckbox />
          }
          {tfsProjects === null ? null :
            <div className="pt-1">
            <CheckboxLine ctx={ctxOtherWorkday.subCtx(w => w.showGitCommits)}
                label={<span>Show {<FontAwesomeIcon aria-hidden={true} icon={["fab", "git"]} style={{ fontSize: "20px" }} />} commits {tfsProjects === undefined ? <small className="text-muted"> {JavascriptMessage.loading.niceToString()}</small> : <small className="text-muted">{Dic.getKeys(tfsProjects.projectGuids).length} projects, {Dic.getValues(tfsProjects.projectGuids).sum()} repos</small>}</span>}
                onChange={() => { workDayModel.compareWithUser = null; workDayModel.showEvents = false; workDayModel.showTeamsCalls = false; forceUpdate(); }} inlineCheckbox />
            </div>
          }
          {<div className="pt-1">
            <CheckboxLine ctx={ctxOtherWorkday.subCtx(w => w.showTeamsCalls)}
              label={<span>Show {<FontAwesomeIcon aria-hidden={true} icon={["fas", "users"]} style={{ color: "#4e56bd" }} />} Teams Calls <small className="text-muted">({teamCalls?.length ?? 0} calls)</small>
                <small className="text-muted ms-1"><LinkButton title={undefined} onClick={async e => {
                  if (await TeamsImporterModal.show())
                    updateTeamsVersion();
                  forceUpdate();
                }}>{WorkDayModelMessage.Import.niceToString()}</LinkButton></small></span>}
                onChange={async () => {
                  workDayModel.compareWithUser = null; workDayModel.showEvents = false; workDayModel.showGitCommits = false;
                  forceUpdate();
                  if (!teamCalls) {
                    if (await TeamsImporterModal.show())
                      updateTeamsVersion();
                    forceUpdate();
                  }
                }} inlineCheckbox />
            </div>
          }
        </div>
        <div className="col-sm-6">
          <EntityLine ctx={ctxOtherWorkday.subCtx(w => w.compareWithUser)} onChange={() => {
            workDayModel.showGitCommits = false; workDayModel.showEvents = false; workDayModel.showTeamsCalls = false;
            forceUpdate();
          }} />
        </div>
      </div>
    </div>
  );


}

const marginHours = 2;
const hourHeight = 40;


function useRetrieveUser(user: Lite<UserEntity> | undefined | null): UserEntity | undefined | null {

  return useAPI(() =>
    (user == null) ? Promise.resolve(null) :
      is(user, AuthClient.currentUser()) ? Promise.resolve(AuthClient.currentUser()) : Navigator.API.fetch(user), [user?.id]);
}

export function minMaxHours(margin: number, array: ({ startTime: string; endTime: string; } | undefined | null)[]): { minHour: number, maxHour: number } {

  return {
    minHour: Math.max(0, Math.floor(array.notNull().filter(a => a.startTime).min(a => Duration.fromISOTime(a.startTime).as("hour")) ?? 8) - margin),
    maxHour: Math.min(24, Math.floor(array.notNull().filter(a => a.endTime).max(a => Duration.fromISOTime(a.endTime).as("hour")) ?? 18) + margin),
  };
}

export function WorkDayDiagram(p: {
  ctx: TypeContext<WorkLogEntity>;
  size: Size;
  domain?: Lite<IDomainEntity>;
  user: UserEntity;
  teamCalls: LocalStorageCall[] | undefined;
  forceUpdate: () => void;
  workDayModel: WorkDayModel;
  tfsProjects?: TasksClient.TFSProjects | null;
}): React.JSX.Element {

  const log = p.ctx.value;


  var otherUser = useRetrieveUser(p.workDayModel.compareWithUser);

  var [otherWorkDay, reload] = useAPIWithReload<WorkLogsClient.WorkLogDomain[] | null>(() => p.workDayModel.compareWithUser == null || log.date == null ? Promise.resolve(null) : WorkLogsClient.API.workDay(WorkDayRequestModel.New({ user: p.workDayModel.compareWithUser, date: log.date })),
    [log.date, p.workDayModel.compareWithUser, log.ticks], { avoidReset: true });

  var [allWorkDay, reload] = useAPIWithReload<WorkLogsClient.WorkLogDomain[]>(() => log.date == null ? Promise.resolve([]) : WorkLogsClient.API.workDay(WorkDayRequestModel.New({ user: log.user, date: log.date })), [log.date, log.user, log.ticks], { avoidReset: true });

  var workDay = allWorkDay?.filter(wp => !is(wp.workLog, p.ctx.value));

  const splitContent = p.workDayModel.compareWithUser || p.workDayModel.showGitCommits && p.tfsProjects || p.workDayModel.showEvents || p.workDayModel.showTeamsCalls;

  var xRule = Rule.create({
    hours: 40,
    content: '*',
    otherContent: splitContent ? '*' : 0
  }, p.size.width - 20);

  const typicalDay = getMixin(p.user, UserWorkLogMixin).typicalDay;

  var typicalOtherDay = otherUser && getMixin(otherUser, UserWorkLogMixin).typicalDay;

  var { maxHour, minHour } = minMaxHours(marginHours, [
    typicalDay && { startTime: typicalDay.startWorkTime, endTime: typicalDay.endWorkTime },
    typicalOtherDay && { startTime: typicalOtherDay.startWorkTime, endTime: typicalOtherDay.endWorkTime },
    ...workDay?.map(a => a.workLog) || [],
    ...otherWorkDay?.map(a => a.workLog) || [],
    log
  ]);

  var height = (maxHour - minHour) * hourHeight;

  var y = d3.scaleLinear()
    .domain([minHour, maxHour])
    .range([0, height]);

  var yInverse = d3.scaleLinear()
    .domain([0, height])
    .range([minHour, maxHour]);

  var yRule = Rule.create({
    header: 10,
    content: height,
  });


  function yTime(timeSpan: string) {
    return y(Duration.fromISOTime(timeSpan).as("hours"))
  }

  var taskMargin = splitContent ? 8 : 16;

  const dd = useDayDragAndDrop({
    log,
    forceUpdate: () => {
      p.forceUpdate();
      p.ctx.frame!.revalidate()
    },
    isReadonly: p.ctx.readOnly,
    xRule,
    yInverse,
    yRule,
    yTime
  });

  const doubleTap = useDoubleTap<SVGElement>(handleDoubleClick)

  function handleOtherWorkClick(event: React.MouseEvent | React.KeyboardEvent, wh: WorkLogEntity) {

    if (event.ctrlKey || (event as React.MouseEvent).button == 1) {
      Navigator.view(toLite(wh))
        .then(() => reload());
    }
    else {
      GraphExplorer.propagateAll(log);

      if (log.modified) {
        MessageModal.show({
          title: SaveChangesMessage.ThereAreChanges.niceToString(),
          message: JavascriptMessage.loseCurrentChanges.niceToString() + "\n\n" + WorkLogMessage.NoteYouCanOpenTheWorkLogInModalByPressingCtrlClick.niceToString(),
          buttons: "yes_no",
          icon: "warning",
          style: "warning"
        }).then(result => {
          if (result != "yes")
            return;

          Navigator.toEntityPack(wh)
            .then(ep => p.ctx.frame!.onReload(ep));

        });
      }
      else {
        Navigator.toEntityPack(wh)
          .then(ep => p.ctx.frame!.onReload(ep));
      }
    }
  }

  function handleOnClickClone(e: React.MouseEvent | React.KeyboardEvent, workLog: WorkLogEntity) {

    if (log.isNew) {
      log.startTime = workLog.startTime;
      log.endTime = workLog.endTime;
      log.date = workLog.date;
      log.comment = workLog.comment;
      log.task = workLog.task;
      log.durationMinutes = workLog.durationMinutes;
      log.modified = true;
      p.forceUpdate();
    }
    else {
      var newWorkLog = WorkLogEntity.New({
        user: log.user,
        startTime: workLog.startTime,
        endTime: workLog.endTime,
        date: workLog.date,
        comment: workLog.comment,
        task: workLog.task,
        durationMinutes: workLog.durationMinutes
      });

      Navigator.toEntityPack(newWorkLog)
        .then(ep => p.ctx.frame!.onReload(ep));
    }
  }


  async function getLastTask(token: QueryTokenString<string | null>, value: string | null): Promise<Lite<TaskEntity> | undefined> {

    if (!value)
      return undefined;

    return Finder.getResultTableTyped({
      queryName: WorkLogEntity,
      includeDefaultFilters: false,
      filterOptions: [{ token: token, value }],
      orderOptions: [{ token: WorkLogEntity.token(a => a.date), orderType: "Descending" }],
      pagination: { mode: "Firsts", elementsPerPage: 1 },
    }, {
      task: WorkLogEntity.token(a => a.task)
    }).then(a => a[0]?.task);
  }

  

  async function getTakFromTitle(subject: string): Promise<{ task: Lite<TaskEntity>, title: string } | undefined> {

    var regex = / *[\[\(]? *(?<code>\w{2,5}-\d{1,10}) *[\]\)]? */g;

    var matches = [...subject.matchAll(regex)];

    if (matches.length == 0)
      return undefined;

    var task = await Finder.find<TaskEntity>({
      queryName: TaskEntity,
      filterOptions: [{ token: TaskEntity.token("TaskCode"), operation: "IsIn", value: matches.map(a => a.groups!["code"].toString()) }],
      pagination: { mode: "Firsts", elementsPerPage: 1 },
    }, { autoSelectIfOne: true });

    if (task == null)
      return undefined;

    return ({ task: task, title: subject.replace(regex, "") });
  }

  async function handleOnClickEventClone(e: React.MouseEvent<SVGGElement>, oe: ProjectClient.OutlookEvent) {

    var pair = await getTakFromTitle(oe.subject);

    var task = pair?.task ??
      await getLastTask(WorkLogEntity.token(a => a.entity.eventInfo!.eventID), oe.id) ??
      await getLastTask(WorkLogEntity.token(a => a.entity.eventInfo!.eventSeriesMasterID), oe.seriesMasterId) ??
      await getLastTask(WorkLogEntity.token(a => a.entity.eventInfo!.iCalUId), oe.iCalUId);

    var ei = OulookEventInfoEmbedded.New({
      eventID: oe.id?.trim(),
      eventSeriesMasterID: oe.seriesMasterId?.trim(),
      webUrl: oe.webLink?.trim(),
      subject: oe.subject?.trim(),
    });

    var d = DateTime.fromISO(log.date);

    var start = oe.isFullDay ? typicalDay.startWorkTime : getStartTime(DateTime.fromISO(oe.start), d);
    var end = oe.isFullDay ? typicalDay.endWorkTime : getEndTime(DateTime.fromISO(oe.end), d);
    var durationMinutes = from0To24(Duration.fromISOTime(end)).minus(Duration.fromISOTime(start)).as("minute");


    var comment = (pair?.title.trim() ?? oe.subject?.trim()) || null;

    if (log.isNew || log.eventInfo?.eventID == ei.eventID) {
      log.startTime = start;
      log.endTime = end;
      log.durationMinutes = durationMinutes;
      log.task = task!;
      log.comment = comment!;
      log.eventInfo = ei;
      log.modified = true;
      p.forceUpdate();
    }
    else {
      var newWorkLog = WorkLogEntity.New({
        user: log.user,
        date: log.date,

        startTime: start,
        endTime: end,
        durationMinutes: durationMinutes,
        task: task,
        comment: comment!,
        eventInfo: ei,
      });

      Navigator.toEntityPack(newWorkLog)
        .then(ep => p.ctx.frame!.onReload(ep));
    }

  }

  function roundToNearest15(time: string): string {

    var dt = DateTime.fromISO(log.date).plus(Duration.fromISOTime(time));

    const minutes = dt.minute;
    const rounded = Math.round(minutes / 15) * 15;

    var dt2 = dt.set({
      minute: rounded % 60,
      second: 0,
      millisecond: 0,
      hour: dt.hour + Math.floor(rounded / 60),
    });

    return dt2.toFormat("HH:mm:ss");
  }

  async function handleOnClickCallClone(e: React.MouseEvent<SVGGElement>, call: LocalStorageCall, users: Lite<UserEntity>[]) {

    var d = DateTime.fromISO(log.date);
    var start = getStartTime(DateTime.fromISO(call.startTime), d);
    var end = getEndTime(DateTime.fromISO(call.endTime), d);

    var workLogs = users.length == 0 ? [] : await Finder.fetchEntities({
      queryName: WorkLogEntity,
      filterOptions: [
        { token: WorkLogEntity.token(a => a.user), operation: "IsIn", value: users },
        { token: WorkLogEntity.token(a => a.date), value: log.date },
        { token: WorkLogEntity.token(a => a.startTime), operation: "LessThanOrEqual", value: end },
        { token: WorkLogEntity.token(a => a.endTime), operation: "GreaterThan", value: start },
      ]
    });
    
    var workLogIntervals = workLogs.map(wl => {

      var startTime = wl.startTime > start ? wl.startTime : start;
      var endTime = wl.endTime < end ? wl.endTime : end;
      var durationMinutes = from0To24(Duration.fromISOTime(endTime)).minus(Duration.fromISOTime(startTime)).as("minute");

      return ({ wl, startTime, endTime, durationMinutes });
    });

    var wli = await SelectorModal.chooseElement(workLogIntervals, {
      size: "md",
      buttonDisplay: a => <div>
        {Navigator.renderLite(a.wl.user)} <span className="text-muted">{Navigator.renderLite(a.wl.task)}</span> ({Math.round(a.durationMinutes)} mins)
        <br />
        <small>{a.wl.comment}</small>
      </div>
    });

    var startTime = roundToNearest15(wli?.startTime ?? start);
    var endTime = roundToNearest15(wli?.endTime ?? end);

    if (startTime == endTime) {
      var diffStart = from0To24(Duration.fromISOTime(wli?.startTime ?? start)).minus(Duration.fromISOTime(startTime)).as("minute");
      var diffEnd = from0To24(Duration.fromISOTime(wli?.endTime ?? end)).minus(Duration.fromISOTime(endTime)).as("minute");

      if (Math.abs(diffStart) > Math.abs(diffEnd))
        startTime = DateTime.fromISO(log.date).plus(Duration.fromISOTime(startTime).plus({ minutes: -15 })).toFormat("HH:mm:ss");
      else
        endTime = DateTime.fromISO(log.date).plus(from0To24(Duration.fromISOTime(endTime)).plus({ minutes: 15 })).toFormat("HH:mm:ss");
    }

    var durationMinutes = from0To24(Duration.fromISOTime(endTime)).minus(Duration.fromISOTime(startTime)).as("minute");

    if (log.isNew) {
      log.startTime = startTime;
      log.endTime = endTime;
      log.durationMinutes = durationMinutes;
      log.task = wli?.wl.task!;
      log.comment = wli?.wl.comment!;
      log.eventInfo = null;
      log.modified = true;
      p.forceUpdate();
    }
    else {
      var newWorkLog = WorkLogEntity.New({
        user: log.user,
        date: log.date,

        startTime: startTime,
        endTime: endTime,
        durationMinutes: durationMinutes,
        task: wli?.wl.task,
        comment: wli?.wl.comment,
        eventInfo: null,
      });

      Navigator.toEntityPack(newWorkLog)
        .then(ep => p.ctx.frame!.onReload(ep));
    }
  }

  function handleOnClickCommitClone(e: React.MouseEvent<SVGGElement>, c: TasksClient.TFSGitCommit) {
    e.preventDefault();
    e.stopPropagation();

    var matches = Array.from(c.comment.matchAll(/\w+-\d+/g)).map(a => a[0]);

    var promise = matches.length == 0 ? MessageModal.show({
      title: "No Task Code found",
      style: "warning",
      message: "Your GIT Commit contain no Task Code in the comment (example TFS-1234) to automatically find the task. Try it next time!",
      buttons: "ok",
    }).then(() => undefined) :
      Finder.find<TaskEntity>({
        queryName: TaskEntity,
        filterOptions: [
          {
            token: TaskEntity.token(a => a.entity).expression<string>("TaskCode"),
            operation: "IsIn",
            value: matches
          }
        ],
        includeDefaultFilters: true,
      }, { autoSelectIfOne: true, message: "More than one Task Code found" });

    promise.then(task => {

      var mandatory = task == null ? Promise.resolve(true) :
        Finder.inDB(task, TaskEntity.token(a => a.entity.domain.entity).mixin(DomainWorkLogMixin).append(p => p.workLogCommentMandatory));

      var comment = (c.comment.tryBefore("\n") ?? c.comment)?.trim();

      return mandatory.then(m => {

        if (log.isNew) {
          log.task = task!;
          log.comment = m ? comment : null!;
          log.modified = true;
          p.forceUpdate();
        }
        else {
          var newWorkLog = WorkLogEntity.New({
            user: log.user,
            date: log.date,

            task: task,
            comment: m ? comment : null!,
          });

          Navigator.toEntityPack(newWorkLog)
            .then(ep => p.ctx.frame!.onReload(ep));
        }
      });
    });
  }

  function handleDoubleClick(e: React.MouseEvent<SVGGElement>) {
    if (!e.isDefaultPrevented() && e.button == 0 && !p.ctx.readOnly) {

      var time = Duration.fromObject({ hour: dd.toHour(e) });

      var insideSome = workDay?.some(wd => Duration.fromISOTime(wd.workLog.startTime) <= time && time < Duration.fromISOTime(wd.workLog.endTime));
      if (insideSome)
        return;

      var startEnd =
        Duration.fromISOTime(typicalDay.startWorkTime) <= time && time < Duration.fromISOTime(typicalDay.startLunchTime) ? { start: typicalDay.startWorkTime, end: typicalDay.startLunchTime } :
          Duration.fromISOTime(typicalDay.endLunchTime) <= time && time < Duration.fromISOTime(typicalDay.endWorkTime) ? { start: typicalDay.endLunchTime, end: typicalDay.endWorkTime } : null;

      if (startEnd == null)
        return null;

      var startTime = workDay?.filter(a => Duration.fromISOTime(startEnd!.start) <= Duration.fromISOTime(a.workLog.endTime) &&
        Duration.fromISOTime(a.workLog.endTime) < time).max(a => Duration.fromISOTime(a.workLog.endTime) as any) as any as Duration ?? Duration.fromISOTime(startEnd.start);
      var endTime = workDay?.filter(a => time <= Duration.fromISOTime(a.workLog.startTime) &&
        Duration.fromISOTime(a.workLog.startTime) <
        Duration.fromISOTime(startEnd!.end)).min(a => Duration.fromISOTime(a.workLog.startTime) as any) as any as Duration ?? Duration.fromISOTime(startEnd.end);

      dd.fixDurationFlipHours(startTime.as("hour"), endTime.as("hour"));
    }
  }

  var allWorkLogs = [
    ...workDay?.map(a => a.workLog) ?? [],
    ...log.startTime == null || log.endTime == null ? [] : [log]
  ];

  function overlaps(workLog: WorkLogEntity): boolean {

    return !WorkLogsClient.isExtension(workLog) && workLog.startTime != null && workLog.endTime != null &&
      allWorkLogs.some(wl => is(wl, workLog) == false && !WorkLogsClient.isExtension(workLog) &&
        !(Duration.fromISOTime(wl.endTime).as("hour") <= Duration.fromISOTime(workLog.startTime).as("hour") ||
          Duration.fromISOTime(workLog.endTime).as("hour") <= Duration.fromISOTime(wl.startTime).as("hour")));
  }
  const svgRef = React.useRef<SVGSVGElement>(null);

  React.useEffect(() => {
    if (svgRef.current) {
      svgRef.current.addEventListener("touchmove", dd.handleTouchMove, { passive: false });

      return () => {
        svgRef.current?.removeEventListener("touchmove", dd.handleTouchMove);
      }
    }
  }, []);

 

  var logType = allWorkDay?.filter(w => is(w.workLog, log)).firstOrNull()?.orderPositionType;

  return (

    <svg ref={svgRef} width={xRule.totalSize} height={yRule.totalSize} className="work-log"
      onPointerDown={dd.handlePointerDown}
      onPointerMove={dd.handlePointerMove}
      onPointerUp={dd.handlePointerUp}
      onClick={doubleTap.onClick}
      role="img">

      <TypicalDay x={xRule.start('content')} width={xRule.size('content')} baseY={yRule.start('content')} maxY={y(maxHour)} typicalDay={typicalDay} yTime={yTime} />

      {typicalOtherDay && <TypicalDay x={xRule.start('otherContent')} width={xRule.size('otherContent')} baseY={yRule.start('content')} maxY={y(maxHour)} typicalDay={typicalOtherDay} yTime={yTime} />}

      {Array.range(minHour, maxHour).map(h => <HourGroup key={h} h={h} baseY={yRule.start('content')} x1={xRule.start('content')} x2={xRule.end('otherContent')} y={y} />)}
      {
        workDay && workDay.map(wh =>
          <HourBlock key={wh.workLog.id} title={getToString(wh.workLog.task) ?? "-"} comment={wh.workLog.comment || undefined} className="other-work-hour" domain={wh.domain}
            x={xRule.start('content') + taskMargin}
            width={xRule.size('content') - taskMargin * 2}
            y={yRule.start('content') + yTime(wh.workLog.startTime)}
            height={yTime(wh.workLog.endTime) - yTime(wh.workLog.startTime)}
            onClick={(e) => handleOtherWorkClick(e, wh.workLog)}
            overlaps={overlaps(wh.workLog)}
            leftColor={getOrderPositionTypeToColor(wh.orderPositionType)}
            isExtension={WorkLogsClient.isExtension(wh.workLog)}
          />)
      }

      {
        log.startTime && log.endTime &&
        <HourBlock title={getToString(log.task) || " - "} comment={log.comment || undefined} className={classes("current-work-hour", dd.isDragging ? "dragging" : null)} domain={p.domain}
          showCircleButtons={window.screen.width <= 768}
          x={xRule.start('content') + taskMargin}
          width={xRule.size('content') - taskMargin * 2}
          y={yRule.start('content') + yTime(log.startTime)}
          height={yTime(log.endTime) - yTime(log.startTime)}
          overlaps={overlaps(log)}
          leftColor={getOrderPositionTypeToColor(logType)}
          isExtension={WorkLogsClient.isExtension(log)}
        />
      }

      {
        otherWorkDay && otherWorkDay.map(wh =>
          <HourBlock key={wh.workLog.id} title={getToString(wh.workLog.task) ?? " - "} comment={wh.workLog.comment || undefined} domain={wh.domain} className="other-user-work-hour"
            x={xRule.start('otherContent') + taskMargin}
            width={xRule.size('otherContent') - 2 * taskMargin}
            y={yRule.start('content') + yTime(wh.workLog.startTime)}
            height={yTime(wh.workLog.endTime) - yTime(wh.workLog.startTime)}
            button={"regular"}
            onButtonClick={e => handleOnClickClone(e, wh.workLog)}
            leftColor={getOrderPositionTypeToColor(wh.orderPositionType)}
            isExtension={WorkLogsClient.isExtension(wh.workLog)}
          />)
      }

      {
        p.workDayModel.showGitCommits && p.tfsProjects &&
        <g transform={translate(0, yRule.start('content'))}>
          <GitCommits date={log.date} projects={p.tfsProjects} yTime={yTime} x={xRule.start('otherContent') + taskMargin} width={xRule.size('otherContent') - 2 * taskMargin}
            onCommitButtonClick={(e, oe) => handleOnClickCommitClone(e, oe)} />
        </g>
      }

      {
        p.workDayModel.showEvents &&
        <g transform={translate(0, yRule.start('content'))}>
          <OutlookEvents date={log.date} yTime={yTime} x={xRule.start('otherContent') + taskMargin} width={xRule.size('otherContent') - 2 * taskMargin}
            typicalDay={typicalDay}
            onEventButtonClick={(e, oe) => handleOnClickEventClone(e, oe)} />
        </g>
      }

      {
        p.workDayModel.showTeamsCalls &&
        <g transform={translate(0, yRule.start('content'))}>
          <TeamCalls date={log.date} yTime={yTime} x={xRule.start('otherContent') + taskMargin} width={xRule.size('otherContent') - 2 * taskMargin}
              typicalDay={typicalDay}
              calls={p.teamCalls}
              onEventButtonClick={(e, call, users) => handleOnClickCallClone(e, call, users)} />
        </g>
      }
    </svg>
  );
}

export function GitCommits({ projects, date, x, width, yTime, onCommitButtonClick }:
  {
    projects: TasksClient.TFSProjects, date: string, x: number; width: number,
    yTime: (date: string) => number,
    onCommitButtonClick: (me: React.MouseEvent<SVGGElement>, c: TasksClient.TFSGitCommit) => void,
  }): React.JSX.Element {

  const commitsByProject = React.useMemo<{ [project: string]: TasksClient.TFSGitCommit[] | undefined }>(() =>
    Dic.map(projects.projectGuids, (key, value) => Array.range(0, Math.ceil(value / 50.0)).map(a => key + "/" + a)).flatMap(as => as).toObject(a => a, a => undefined), [date, projects]);
  const forceUpdate = useForceUpdate();

  React.useEffect(() => {
    var ac = new AbortController();
    Dic.getKeys(commitsByProject).forEach(projGuid => {

      TasksClient.TFS_API.tfsCommits({ commiterEmail: projects.emailAddress, date: date, projectGuid: projGuid.before("/"), fromRepo: parseInt(projGuid.after("/")) * 50, numRepos: 50 }, ac.signal)
        .then(commits => {
          if (!ac.signal.aborted) {
            commitsByProject[projGuid] = commits;
            forceUpdate();
          }
        });
    });

    return () => ac.abort();
  }, [date, commitsByProject]);

  const allRequests = Dic.getKeys(commitsByProject).length;
  const finishedRequests = Dic.getValues(commitsByProject).filter(cs => cs != null).length;
  var allCommits = Dic.getValues(commitsByProject).filter(cs => cs != null).flatMap(cs => cs!).map(c => ({ commit: c, y: yTime(DateTime.fromISO(c.date).toFormat("HH:mm:ss")), yAvg: 0, yMin: 0, yMax: 0 }));

  arrange(allCommits.orderBy(a => a.y));
  const marginChanges = 40;
  const marginLine = 10;
  const iconSize = 10;

  return (
    <>
      {finishedRequests < allRequests && <TextEllipsis maxWidth={width} transform={translate(x, 15)} textAnchor="start" style={{ fontSize: "15px" }}>
        {`${JavascriptMessage.loading.niceToString()} [${finishedRequests}/${allRequests}]`}
      </TextEllipsis>}
      {allCommits.map(c => {
        return (
          <g key={c.commit.remoteUrl} className="commit" onClick={() => window.open(c.commit.remoteUrl)}>
            <line x1={x - 10} y1={c.y}
              x2={x + marginLine} y2={c.yAvg} stroke="gray"
            />
            {<g className="copy">
              <rect x={x + marginLine} width={iconSize} y={c.yAvg - iconSize / 2} height={iconSize} onClick={e => onCommitButtonClick(e, c.commit)} />
              <path transform={translate(x + marginLine, c.yAvg - iconSize / 2) + scale(.05 * (iconSize / 24), .05 * (iconSize / 24))}
                d={RegularSVG["faCaretSquareLeft"].icon[4] as string} onClick={e => onCommitButtonClick(e, c.commit)} fill="var(--bs-body-color)"/>
            </g>}
            <text transform={translate(x + marginLine + iconSize, c.yAvg + 2)} fill="var(--bs-body-color)">
              <tspan>[</tspan>
              {Dic.getKeys(c.commit.changes).map((key, i, list) => <React.Fragment key={key}>
                <tspan fill={getChangeColor(key)} fontWeight="bold">{c.commit.changes[key]}</tspan>
                {i < list.length - 1 && <tspan >/</tspan >}
              </React.Fragment>)}
              <tspan>]</tspan>
            </text>
            <TextEllipsis maxWidth={width - marginChanges - marginLine - iconSize} transform={translate(x + marginChanges + marginLine + iconSize, c.yAvg + 2)} fill={getRepositoryColor(c.commit.repository)}>
              {c.commit.comment}
            </TextEllipsis>
            <title>
              {DateTime.fromISO(c.commit.date).toFormat("HH:mm:ss")} {c.commit.comment}{"\n"}
              {c.commit.project} {"/"} {c.commit.repository}{"\n"}
              {Dic.map(c.commit.changes, (key, value) => value + " " + key).joinComma(", ")}{"\n"}
            </title>
          </g>
        );
      })}
    </>
  );
}

function arrange(array: { y: number, yMin: number, yMax: number, yAvg: number }[]) {

  var spacing = 15;

  var current: number = 0;
  array.forEach(c => {
    c.yMax = Math.max(c.y, current + spacing);
    current = c.yMax;
  });

  var current: number = 1000;
  array.clone().reverse().forEach(c => {
    c.yMin = Math.min(c.y, current - spacing);
    current = c.yMin;
  });

  array.forEach(c => {
    c.yAvg = (c.yMin + c.yMax) / 2;
  });
}

const colors = "#750b1c #a4262c #d13438 #ca5010 #986f0b #498205 #0b6a0b #038387 #005b70 #0078d4 #004e8c #4f6bed #5c2e91 #8764b8 #881798 #c239b3 #e3008c #8e562e #7a7574 #69797e".split(" ");

function getRepositoryColor(name: string) {
  var num = hashCode(name);

  if (num < 0)
    num = -num;

  return colors[num % colors.length];
}

function hashCode(str: string) {
  var hash = 0, i, chr;
  if (str.length === 0) return hash;
  for (i = 0; i < str.length; i++) {
    chr = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + chr;
    hash |= 0; // Convert to 32bit integer
  }
  return hash;
};


function getChangeColor(key: string) {
  return key == "Add" ? "#1D8348" :
    key == "Edit" ? "#9A7D0A" :
      key == "Delete" ? "#7B241C" :
        "#515A5A";
}

function getStartTime(start: DateTime, date: DateTime) {
  return start < date ? "00:00:00" : start.toFormat("HH:mm:ss");
}

function getEndTime(end: DateTime, date: DateTime) {
  return date < end.startOf("day") ? "23:59:00" : end.toFormat("HH:mm:ss");
}

interface OutlookEventInfo {
  oe: ProjectClient.OutlookEvent;
  yStart: number;
  yEnd: number;
}

export function OutlookEvents({ date, x, width, yTime, onEventButtonClick, typicalDay }:
  {
    date: string, x: number; width: number, yTime: (date: string) => number,
    onEventButtonClick: (me: React.MouseEvent<SVGGElement>, oe: ProjectClient.OutlookEvent) => void,
    typicalDay: TypicalDayEmbedded
  }): React.JSX.Element | null {

  const events = useAPI(signal => AzureADAuthenticator.getAccessToken().then(at => TasksClient.MS_API.getEvents({ date, authToken: at }, signal)), [date]);

  if (events == null)
    return null;

  const fullDayEvents = events.filter(a => a.isFullDay);

  var d = DateTime.fromISO(date);

  const normalEvents = events.filter(a => !a.isFullDay).map((oe, i) => {

    var startTime = getStartTime(DateTime.fromISO(oe.start), d);
    var endTime = getEndTime(DateTime.fromISO(oe.end), d);

    return softCast<OutlookEventInfo>({ oe, yStart: yTime(startTime), yEnd: yTime(endTime) });
  }).orderByDescending(a => a.yEnd - a.yStart);

  const eventGroups: OutlookEventInfo[][] = [];
  normalEvents.forEach(a => {
    let bestGroup = eventGroups.firstOrNull(g => g.every(b => (a.yEnd <= b.yStart || b.yEnd <= a.yStart)));

    if (!bestGroup) {
      bestGroup = [];
      eventGroups.push(bestGroup);
    }

    bestGroup.push(a);
  });

  var fullDayWidth = 14;
  var fullDaysMargin = fullDayEvents.length * fullDayWidth;
  var normalDayWidth = eventGroups.length == 0 ? 0 : ((width - fullDaysMargin) / eventGroups.length);
  return (
    <>
      {fullDayEvents.map((oe, i, array) => {
        return (
          <EventBlock className="outlook-event-hour" key={oe.id} oe={oe}
            x={x + i * fullDayWidth + 2}
            width={fullDayWidth - 4}
            y={yTime(typicalDay.startWorkTime)}
            height={yTime(typicalDay.endWorkTime) - yTime(typicalDay.startWorkTime)}
            onClick={e => { e.preventDefault(); window.open(oe.webLink); }}
            onButtonClick={e => onEventButtonClick(e, oe)}
          />
        );
      })}

      {normalEvents.map((a, i, array) => {
        return (
          <EventBlock className="outlook-event-hour" key={a.oe.id} oe={a.oe}
            x={x + fullDaysMargin + eventGroups.findIndex(gr => gr.contains(a)) * (normalDayWidth) + 2}
            width={normalDayWidth - 4}
            y={a.yStart}
            height={a.yEnd - a.yStart}
            onClick={e => { e.preventDefault(); window.open(a.oe.webLink); }}
            onButtonClick={e => onEventButtonClick(e, a.oe)}
          />
        );
      })}
    </>
  );
}


export function EventBlock({ className, oe, x, y, width, height, onClick, onButtonClick }: {
  className: string, oe: ProjectClient.OutlookEvent,
  x: number, y: number, width: number, height: number,
  onClick: (e: React.MouseEvent<SVGGElement>) => void;
  onButtonClick: (e: React.MouseEvent<SVGGElement>) => void;
}): React.JSX.Element {

  var textXMargin = 20;

  var start = DateTime.fromISO(oe.start);
  var end = DateTime.fromISO(oe.end);

  var timeMessage = !oe.isFullDay ?
    start.toFormat("HH:mm") + " - " + end.toFormat("HH:mm") :
    start.startOf('day').toLocaleString(DateTime.DATETIME_SHORT) + " - " + end.startOf('day').toLocaleString(DateTime.DATETIME_SHORT);


  var iconHight = Math.min(height - 2, width - 2, 16);
  var iconHight2 = Math.min(height - 2, width - 2, 12);

  var iconY2 = oe.isFullDay ? y + iconHight + 4 : y;

  return (
    <g className={className}>
      <rect x={x} width={width} y={y} height={height} />
      {height > 12 && !oe.isFullDay && <TextEllipsis className="task" transform={translate(x, y - 4)} x={textXMargin} y={16} maxWidth={width - textXMargin - iconHight2} style={{ fontSize: "12px", fill: "var(--bs-body-color)" }}>{oe.subject}</TextEllipsis>}
      {onButtonClick && <>
        <path transform={translate(x + 1, y + 1) + scale(.05 * (iconHight / 24), .05 * (iconHight / 24))}
          d={RegularSVG["faCaretSquareLeft"].icon[4] as string} onClick={onButtonClick} fill="var(--bs-body-color)" />
        <rect className="copy" x={x + 1} width={iconHight} y={y} height={iconHight} onClick={onButtonClick} />
      </>}

      <>
        <path className="link" transform={translate(x + width - iconHight2 - 1, iconY2 + 1) + scale(.05 * (iconHight2 / 24), .05 * (iconHight2 / 24))}
          d={SolidSVG["faExternalLinkAlt"].icon[4] as string} onClick={onClick} fill="var(--bs-body-color)"/>
        <rect className="link" x={x + width - iconHight2 - 1} width={iconHight2} y={iconY2} height={iconHight2} onClick={onClick} />
      </>
      <title>{oe.subject +
        ("\n" + timeMessage) +
        ("\n" + oe.attendees.map(a => a.name + " <" + a.emailAddress + ">").join("\n"))}</title>
    </g>
  );
}

interface TeamCallInfo {
  call: LocalStorageCall;
  yStart: number;
  yEnd: number;
}

export function TeamCalls({ date, x, width, yTime, calls, onEventButtonClick, typicalDay }:
  {
    date: string, x: number; width: number, yTime: (date: string) => number,
    calls: LocalStorageCall[] | undefined,
    onEventButtonClick: (me: React.MouseEvent<SVGGElement>, call: LocalStorageCall, users: Lite<UserEntity>[]) => void,
    typicalDay: TypicalDayEmbedded
  }): React.JSX.Element | null {

  if (calls == null)
    return null;

  var d = DateTime.fromISO(date);

  const normalEvents = calls.map((call, i) => {

    var startTime = getStartTime(DateTime.fromISO(call.startTime), d);
    var endTime = getEndTime(DateTime.fromISO(call.endTime), d);

    return softCast<TeamCallInfo>({ call: call, yStart: yTime(startTime), yEnd: yTime(endTime) });
  }).orderByDescending(a => a.yEnd - a.yStart);

  const eventGroups: TeamCallInfo[][] = [];
  normalEvents.forEach(a => {
    let bestGroup = eventGroups.firstOrNull(g => g.every(b => (a.yEnd <= b.yStart || b.yEnd <= a.yStart)));

    if (!bestGroup) {
      bestGroup = [];
      eventGroups.push(bestGroup);
    }

    bestGroup.push(a);
  });

  var normalDayWidth = eventGroups.length == 0 ? 0 : (width / eventGroups.length);
  return (
    <>
      {normalEvents.map((a, i, array) => {
        return (
          <CallBlock className="teams-call-hour" key={a.call.callId} call={a.call}
            x={x + eventGroups.findIndex(gr => gr.contains(a)) * (normalDayWidth) + 2}
            width={normalDayWidth - 4}
            y={a.yStart}
            height={a.yEnd - a.yStart}
            onButtonClick={(e, users) => onEventButtonClick(e, a.call, users)}
          />
        );
      })}
    </>
  );
}


export function CallBlock({ className, call, x, y, width, height, onButtonClick }: {
  className: string, call: LocalStorageCall,
  x: number, y: number, width: number, height: number,
  onButtonClick: (e: React.MouseEvent<SVGGElement>, users: Lite<UserEntity>[]) => void;
}): React.JSX.Element {

  var textXMargin = 20;

  var start = DateTime.fromISO(call.startTime);
  var end = DateTime.fromISO(call.endTime);

  var timeMessage = start.toFormat("HH:mm") + " - " + end.toFormat("HH:mm");

  var iconHight = Math.max(2, Math.min(height - 2, width - 2, 16));
  var iconHight2 = Math.max(2, Math.min(height - 2, width - 2, 12));

  var oid = getMixin(AuthClient.currentUser(), UserAzureADMixin).oID;

  const users = useAPI(() => Promise.all(call.participants.notNull().filter(p => !p.endsWith(oid!)).map(p => getUserLite(p))), [call]);

  var usersText = (users?.map(a => typeof a == "string" ? a : getToString(a)).join("\n") ?? JavascriptMessage.loading.niceToString()); 

  const cleanUsers = users?.map(a => typeof a == "string" ? null : a).notNull() ?? [];

  return (
    <g className={className}>
      <rect x={x} width={width} y={y} height={height} />
      {height > 12 && <TextEllipsis className="task" transform={translate(x, y - 4)} x={textXMargin} y={16} maxWidth={width - textXMargin - iconHight2} style={{ fontSize: "12px" }} fill="var(--bs-body-color)">{usersText}</TextEllipsis>}
      {onButtonClick && <>
        <path transform={translate(x + 1, y + 1) + scale(.05 * (iconHight / 24), .05 * (iconHight / 24))}
          d={RegularSVG["faCaretSquareLeft"].icon[4] as string} onClick={e => onButtonClick(e, cleanUsers)} fill="var(--bs-body-color)"/>
        <rect className="copy" x={x + 1} width={iconHight} y={y} height={iconHight} onClick={e => onButtonClick(e, cleanUsers)} />
      </>}

      <title>
      {
          timeMessage + "\n" +
          usersText
      }
      </title>
    </g>
  );
}

const oidPromise: Record<string, Promise<Lite<UserEntity> | string>> = {};

function getUserLite(dityOid: string): Promise<Lite<UserEntity> | string> {

  const oid = dityOid.tryAfterLast(":");

  if (oid == null)
    throw new Error("Unexpected!");

  return oidPromise[oid] ??= Finder.fetchLites<UserEntity>({
    queryName: UserEntity,
    filterOptions: [{
      token: UserEntity.token(a => a.entity).mixin(UserAzureADMixin).append(a => a.oID),
      value: oid
    }]
  }).then(lites => lites.firstOrNull() ?? oid);
}

export function HourBlock({ className, title, x, y, width, height, button, onClick, onButtonClick, overlaps, buttonAlignment, comment, domain, showCircleButtons, leftColor, isExtension }: {
  className: string, title: string, domain?: Lite<IDomainEntity>, comment?: string,
  x: number, y: number, width: number, height: number,
  onClick?: (e: React.MouseEvent | React.KeyboardEvent) => void;
  overlaps?: boolean,
  button?: "regular" | "solid",
  buttonAlignment?: "right" | "left" | undefined,
  onButtonClick?: (e: React.MouseEvent | React.KeyboardEvent) => void;
  showCircleButtons?: boolean;
  leftColor?: string;
  isExtension?: boolean;
}): React.JSX.Element {

  var textXMargin = button ? 30 : 4;
  var xOffset = buttonAlignment == "left" ? width - 25 : 0;
  var iconButton = buttonAlignment == "left" ? (button == "regular" ? RegularSVG["faCaretSquareRight"].icon[4] : SolidSVG["faCaretSquareRight"].icon[4])
    : (button == "regular" ? RegularSVG["faCaretSquareLeft"].icon[4] : SolidSVG["faCaretSquareLeft"].icon[4])
  if (isExtension) {
    x += 20;
    width -= 5;
  }

  const handleKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick?.(e);
    }
  };

  const handleButtonKeyDown = (e: React.KeyboardEvent<SVGPathElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onButtonClick?.(e);
    }
  };

  return (
    <g className={className} role="button" tabIndex={0} cursor="pointer" onClick={onClick} onKeyDown={handleKeyDown}>
      <rect x={x} width={width} y={y} height={height} stroke-dasharray={isExtension ? "10 5" : undefined} style={{ stroke: overlaps ? "red" : undefined }} />
      {leftColor && <rect x={x - 2} width={2} y={y} height={height} fill={leftColor} stroke={leftColor} className="billable" />}
      {height > 12 && <TextEllipsis className="task" transform={translate(x, y - 4)} x={textXMargin} y={16} maxWidth={width - textXMargin - 40} style={{ fontSize: "12px" }}>{title}</TextEllipsis>}
      {height > 12 && domain &&
        <TextEllipsis className="project" maxWidth={40} transform={buttonAlignment == "left" ? translate(x + width - 40, y - 4) : translate(x + width - 5, y - 4)} y={16} textAnchor="end" style={{ fontSize: "12px" }}>
          {getToString(domain)}
        </TextEllipsis>}
      {comment && height > 31 && <TextEllipsis style={{ fill: "var(--bs-body-color)", fontSize: "12px" }} transform={translate(x, y - 4)} x={textXMargin} y={31} maxWidth={width - textXMargin}>{comment}</TextEllipsis>}
      {button && <>
        <path transform={translate(x + xOffset + 1, y) + scale(.05, .05)} enableBackground="true"
          d={iconButton as string} onClick={onButtonClick} role="button" tabIndex={0} cursor="pointer" onKeyDown={handleButtonKeyDown} fill="var(--bs-body-color)"/>
        <rect className="copy" x={x + xOffset + 1} width={24} y={y} height={24} onClick={onButtonClick} role="button" tabIndex={0} cursor="pointer" onKeyDown={handleButtonKeyDown} />
      </>}
      <title>{title + (comment ? "\n" + comment : "")}</title>
      {showCircleButtons ?
        <><circle cx={x + width / 2} cy={y + height + 16} r="16" style={{ stroke: overlaps ? "red" : undefined }} />
          <circle cx={x + width / 2} cy={y - 16} r="16" style={{ stroke: overlaps ? "red" : undefined }} /></>
        : null
      }
    </g>
  );
}

export function TypicalDay({ x, width, baseY, typicalDay, yTime, maxY }:
  { x: number, width: number, baseY: number, typicalDay: TypicalDayEmbedded, maxY: number, yTime: (time: string) => number }): React.JSX.Element {
  return <>
    <rect
      x={x} width={width}
      y={baseY} height={yTime(typicalDay.startWorkTime)}
      style={{ fill: "var(--bs-secondary-bg)" }} />
    <rect
      x={x} width={width}
      y={baseY + yTime(typicalDay.startLunchTime)} height={yTime(typicalDay.endLunchTime) - yTime(typicalDay.startLunchTime)}
      style={{ fill: "var(--bs-secondary-bg)" }} />
    <rect
      x={x} width={width}
      y={baseY + yTime(typicalDay.endWorkTime)} height={maxY - yTime(typicalDay.endWorkTime)}
      style={{ fill: "var(--bs-secondary-bg)" }} />
  </>;
}

export function HourGroup({ h, baseY, y, x1, x2 }: { h: number, x1: number, x2: number, baseY: number, y: (hour: number) => number }): React.JSX.Element {
  return (
    <g className="y-hour-group" transform={translate(0, baseY)}>
      <line className="y-hour-line" y1={y(h)!} y2={y(h)!} x1={x1} x2={x2} stroke="LightGray" />
      <line className="y-half-hour-line" y1={y(h + 0.5)} y2={y(h + 0.5)} x1={x1} x2={x2} stroke="#e5e5e5" />
      <text transform={translate(0, y(h)!)} y="5" className="sf-pointer" style={{ fontSize: "14.5px", fill: "var(--bs-body-color)"}}>{hourMinutes(Duration.fromObject({ hour: h }))}</text>
    </g>
  );
}

export function hourMinutes(d: Duration): string {
  return d.toFormat("hh:mm");
}

export function from0To24(duration: Duration): Duration {
  if (duration.valueOf() == 0)
    return Duration.fromObject({ day: 1 });

  return duration
}

export function from24To0(duration: Duration): Duration {
  if (duration.as("days") == 1)
    return Duration.fromObject({});

  return duration
}

export function renderWorkLocationIcon(wl?: WorkLocation): React.ReactNode {
  return <FontAwesomeIcon icon={wl == "Customer" ? "briefcase" : wl == "Office" ? "building" : "house"} color={wl == null ? "#D5DBDB" : wl == "Customer" ? "#0d0074" : wl == "Office" ? "#007400" : "#8f9aff"} />
}

export namespace Options {
  export var eocWorkLogExtension: EntityOperationContext<WorkLogEntity> | undefined = undefined;
}
