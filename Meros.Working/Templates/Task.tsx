import * as React from 'react'
import { TaskEntity, ColumnEntity, ProjectEntity, TaskMessage, TaskOperation, CommentEntity, CommentOperation, AttachmentEntity, AttachmentFileType, AttachmentOperation, WorkLogEntity, LabelEntity, TaskRelationshipEntity, TaskRelationshipType, TaskRelationshipOperation, ProjectMessage, TaskPriority, TaskAssignedLogEntity, DueDateState, TaskState, ProjectMemberEntity, LabelLiteModel } from '../Agile360.Working'
import { TypeContext, ValueLine, EntityLine, FormGroup, EntityBaseController, StyleContext } from '@framework/Lines'
import { SearchValue, SearchValueLine, EntityLink, FindOptions, SearchValueController, FilterOption, FilterOperation } from '@framework/Search'
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import * as AuthClient from '@extensions/Signum.Authorization/AuthClient';
import * as UserCircle from '@extensions/Signum.Authorization/Templates/UserCircle';
import * as Finder from '@framework/Finder';
import { Tabs, Tab } from 'react-bootstrap';
import { Binding } from '@framework/Reflection';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import * as WorkingClient from '../WorkingClient';
import { toLite, JavascriptMessage, ModifiableEntity, Lite, EntityControlMessage, getToString } from '@framework/Signum.Entities';
import TaskHistory from './TaskHistory';
import TaskHtmlEditor from './TaskHtmlEditor';
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks';
import './Task.css';
import * as Operations from '@framework/Operations';
import * as Navigator from '@framework/Navigator';
import { FileUploader } from '@extensions/Signum.Files/Files';
import { IFile, FilePathEmbedded } from '@extensions/Signum.Files/Signum.Files';
import { LabelCombo, ExtraLabelsStrip } from './LabelBuilder';
import { classes, softCast } from '@framework/Globals';
import SelectorModal from '@framework/SelectorModal';
import * as draftjs from 'draft-js';
import { BillingRuleEntity, BillingRuleMessage, BillingScriptEntity } from '../../Billing/Agile360.Billing';
import { PrioIcon } from '../Board/PrioritySelector';
import { DateTime } from 'luxon';
import { SmallProfilePhoto } from '@extensions/Signum.Authorization/Templates/ProfilePhoto';
import { FilterConditionOption, FilterGroupOption } from '@framework/FindOptions';


export default function Task(p: { ctx: TypeContext<TaskEntity> }) {

  const [taskHistory, reloadHistory] = useAPIWithReload(signal => p.ctx.value.isNew ? Promise.resolve(null) : WorkingClient.API.historyInfo(p.ctx.value.id as string), [p.ctx.value.id], { avoidReset: true });

  function reloadHistoryAndNotifyWidget() {
    reloadHistory();
    document.dispatchEvent(new Event("refresh-notify-config"));
  }

  const hidePriority = Finder.useInDB(p.ctx.value.project, ProjectEntity.token(a => a.entity.hidePriority), [], { avoidReset: true });

  const dueDateState = Finder.useInDB(p.ctx.value.dueDate == null ? null : p.ctx.value, TaskEntity.token(a => a.entity).expression<DueDateState>("DueDateState"), [p.ctx.value.ticks], { avoidReset: true });

  const [refreshCount, setRefreshCount] = React.useState<number>(0);

  var ctx = p.ctx.subCtx({ readOnly: p.ctx.value.state == "Active" ? undefined : true });

  var ctx4 = ctx.subCtx({ labelColumns: 4 });

  const newCommentRef = React.useRef<CommentEntity>(CommentEntity.New());

  const commentEditorRef = React.useRef<draftjs.Editor>(null);
  const forceUpdate = useForceUpdate();

  function handleCreateComment() {
    const newComment = newCommentRef.current!;

    newComment.task = toLite(ctx.value);
    newComment.user = toLite(AuthClient.currentUser());

    Operations.API.executeEntity(newComment, CommentOperation.Save)
      .then(() => {
        reloadHistoryAndNotifyWidget();
        newCommentRef.current = CommentEntity.New();
        forceUpdate();
      });
  }

  function handleFileLoaded(file: IFile & ModifiableEntity, index: number, count: number, htmlFile: File) {

    var newAttachment = AttachmentEntity.New({
      task: toLite(ctx.value),
      user: toLite(AuthClient.currentUser()),
      file: file as FilePathEmbedded,
      type: htmlFile.type.startsWith("image/") ? "Image" : "File",
    });

    Operations.API.executeEntity(newAttachment, AttachmentOperation.Save)
      .then(() => {
        reloadHistoryAndNotifyWidget();
      });
  }

  var relRef = React.useRef<SearchValueController>(null);


  return (
    <div>
      <div className="row">
        <div className="col-sm-8">
          <LabelsRow ctx={ctx4} onLabelsChanged={() => setRefreshCount(a => a + 1)} />
          <ValueLine ctx={ctx4.subCtx(t => t.title)} formGroupStyle="Basic" />
          {TaskEntity.tryPropertyRoute(t => t.description) && <>
            <label className={ctx4.labelClass}>{TaskEntity.nicePropertyName(t => t.description)}</label>
            <TaskHtmlEditor ctx={ctx.subCtx(t => t.description)} readonly={ctx.readOnly}  />
          </>}
        </div>
        <div className="col-sm-4 card-left">
          <Tabs id="appTabs">
            <Tab eventKey="basic" title="Basic" >
              <EntityLine ctx={ctx4.subCtx(t => t.project)} readOnly={true} onChange={forceUpdate} />
              <EntityLine ctx={ctx4.subCtx(t => t.column)} readOnly={!ctx.value.isNew} findOptions={{ queryName: ColumnEntity, filterOptions: [{ token: ColumnEntity.token(c => c.project), value: ctx.value.project }] }} />
              <ValueLine ctx={ctx4.subCtx(t => t.state)} readOnly />
              <EntityLine ctx={ctx4.subCtx(t => t.assignedTo)} mandatory={ctx4.value.column?.assignedToMandatory} findOptions={{ queryName: UserEntity, filterOptions: [{ token: UserEntity.token(a => a.entity).expression<ProjectEntity[]>("Projects").any(), value: ctx.value.project }] }} />
              {!hidePriority && <ValueLine ctx={ctx4.subCtx(t => t.priority)} optionItems={TaskPriority.values().clone().reverse()} onRenderDropDownListItem={oi => <span>{oi.value == null ? <FontAwesomeIcon icon="equals" className="prio-icon" /> : <PrioIcon prio={oi.value} />} {oi.label}</span>} />}
              <ValueLine ctx={ctx4.subCtx(t => t.dueDate)} onChange={forceUpdate} valueHtmlAttributes={{ className: dueDateState == null ? undefined : WorkingClient.dueDateStateClass(dueDateState) }}
                helpText={dueDateState && ctx4.value.dueDate && <span className={WorkingClient.dueDateStateClass(dueDateState)}>{DateTime.fromISO(ctx4.value.dueDate).toRelativeCalendar()} ({DueDateState.niceToString(dueDateState)})</span>} />
              {!ctx.value.isNew && <SearchValueLine ctx={ctx4} create
                findOptions={{ queryName: WorkLogEntity, filterOptions: [{ token: WorkLogEntity.token(a => a.task), value: ctx.value }] }}
                valueToken={WorkLogEntity.token(a => a.duration).sum()}
                label={() => WorkLogEntity.nicePluralName()}
              />}
              {BillingRuleEntity.tryTypeInfo() && <>
                <hr />
                <div className="lead">{ProjectMessage.Billing.niceToString()}</div>
                <CurrentBillableRulePickUser ctx={ctx4} task={ctx4.value} setRefreshCount={() => setRefreshCount(a => a + 1)} refreshCount={refreshCount} />
              </>
              }
            </Tab>
            {!ctx4.value.isNew && < Tab eventKey="extra" title="Extra">
              <ValueLine ctx={ctx4.subCtx(t => t.creationDate)} readOnly />
              <EntityLine ctx={ctx4.subCtx(t => t.createdBy)} readOnly />
              <ValueLine ctx={ctx4.subCtx(t => t.effort)} />
              <ValueLine ctx={ctx4.subCtx(t => t.avoidConsecutiveWorkLimit)} inlineCheckbox="block" />
              <ValueLine ctx={ctx4.subCtx(t => t.alwaysOnTop)} inlineCheckbox="block" />
              {!ctx.value.isNew && <TaskOwnerLogsCounter ctx={ctx4} />}
            </Tab>
            }
            {!ctx.value.isNew && <Tab eventKey="relationships" title={
              <SearchValue ref={relRef} findOptions={{ queryName: TaskRelationshipEntity, filterOptions: [{ token: TaskRelationshipEntity.token(a => a.fromTask), value: ctx4.value }] }}
                onRender={val => <>
                  <span className={classes("badge badge-pill", val ? "btn-secondary" : "btn-light")}>{val == undefined ? "…" : val}</span>
                  &nbsp;
                  {TaskMessage.Relationships.niceToString()}
                </>}
              />}>

              <TaskRelationships ctx={ctx4} onChanged={() => relRef.current!.refreshValue()} />
            </Tab>
            }
          </Tabs>
        </div>
      </div>

      {!ctx.value.isNew &&
        <>
          <hr />
          <div className="drop-here" style={{ display: "none" }}>
            {TaskMessage.DropHere.niceToString()}
          </div>
          <div className="drop-uploading" style={{ display: "none" }}>
            <img src="/Content/spinner.gif" />
            {TaskMessage.Uploading.niceToString()}...
          </div>
          {
            !ctx.readOnly &&
            <div className="comment row">
              <div className="col-sm-8 mb-3">
                <div>
                  <span className="d-inline-flex align-items-center">
                    <SmallProfilePhoto user={toLite(AuthClient.currentUser())} />
                    <strong style={{ color: UserCircle.Options.getUserColor(toLite(AuthClient.currentUser())) }} className=" history-user">&nbsp;{AuthClient.currentUser().toStr}</strong>
                  </span>
                  <TaskHtmlEditor ctx={new TypeContext(p.ctx, undefined, undefined, Binding.create(newCommentRef.current, t => t.text))} innerRef={commentEditorRef} readonly={ctx.readOnly} />                  
                </div>
                <div style={{ marginTop: "7px" }}>
                  <a className="btn btn-success list-create-card-button" href="#" onClick={e => { e.preventDefault(); handleCreateComment(); }}>{TaskMessage.Comment.niceToString()}</a>
                </div>
              </div>
              <div className="col-sm-4" style={{ paddingTop: "17px" }}>

                <FileUploader
                  multiple={true}
                  dragAndDrop={true}
                  fileType={AttachmentFileType.Attachment}
                  onFileLoaded={handleFileLoaded}
                  typeName={FilePathEmbedded.typeName}
                  buttonCss={ctx.buttonClass}
                  divHtmlAttributes={{ className: "sf-file-line-new" }} />
              </div>
            </div >
          }
          <div>
            {taskHistory ? <TaskHistory ctx={ctx} history={taskHistory} reload={reloadHistoryAndNotifyWidget} /> :
              taskHistory === undefined ? <div>{JavascriptMessage.loading.niceToString()}</div> :
                null
            }
          </div>
        </>
      }
    </div >
  );
}

export function LabelsRow(p: { ctx: TypeContext<TaskEntity>, onLabelsChanged: () => void }) {
  const forceUpdate = useForceUpdate();
  var ctx4 = p.ctx.subCtx({ formGroupStyle: "Basic" });
  var proj = Navigator.useFetchInState(p.ctx.value.project);
  const [refreshCount, setRefreshCount] = React.useState<number>(0);

  return (
    <div className="row" style={{ minHeight: "58px" }}>
      {proj == null && <div className="col-sm-12"><small>{JavascriptMessage.loading.niceToString()}</small></div>}
      {proj?.labelTypes.map(lt =>
        <div className={lt.element.kind == "Iteration" ? "col-sm-4" : "col-sm-2"} key = { lt.element.id } >
          <LabelCombo ctx={ctx4.subCtx(t => t.labels)} project={ctx4.value.project} labelType={lt.element} onChange={p.onLabelsChanged} />
        </div>)}
      {proj &&
        <div className={"col-sm-" + (proj.labelTypes!.length > 3 ? 12 : 12 - proj.labelTypes!.length * 2)}>
          <ExtraLabelsStrip ctx={ctx4.subCtx(t => t.labels)} project={ctx4.value.project} onChange={p.onLabelsChanged} />
        </div>
      }
    </div>
  );
}


export function CurrentBillableRulePickUser(p: { ctx: StyleContext, task: TaskEntity, setRefreshCount: () => void, refreshCount?: number; }) {

  var countUserGroup = useAPI(() => Finder.getQueryValue(BillingRuleEntity,
    [
      { token: BillingRuleEntity.token(br => br.billingScript.entity!.project), value: p.task.project },
    { token: BillingRuleEntity.token(br => br.ifUserGroup), operation: "DistinctTo", value: null },
  ]), [p.task]);

  const [user, setUser] = React.useState(() => toLite(AuthClient.currentUser()));

  return (
    <CurrentBillableRule ctx={p.ctx} task={p.task}
      setRefreshCount={p.setRefreshCount}
      user={user}
      refreshCount={p.refreshCount}
      extraHelpText={!countUserGroup ?
        TaskMessage.ThisRuleWillApplyToNewWorkLogs.niceToString() :
        TaskMessage.ThisRuleWillApplyToNewWorkLogsFrom01.niceToString().formatHtml(Navigator.renderLite(user), <a href="#"
          onClick={e => {
            e.preventDefault();
            Finder.find<UserEntity>({
              queryName: UserEntity,
              filterOptions: [{
                token: UserEntity.token(a => a.entity).expression<ProjectEntity[]>("Projects").any(),
                value: p.task.project,
                pinned: { active: "Checkbox_Checked", label: ProjectMemberEntity.nicePluralName() }
              }]
            }).then(u => u && setUser(u));
          }}
        >{TaskMessage.Change.niceToString()}</a>)}
    />
  );
}

export function CurrentBillableRule(p: { ctx: StyleContext, task: TaskEntity, user: Lite<UserEntity>, setRefreshCount: () => void, refreshCount?: number; extraHelpText?: React.ReactNode }) {

  var targetTask = (!p.task.isNew ? toLite(p.task) : p.task.fromTaskRelationship == "Child" ? p.task.fromTask : null);

  //Task : ["Bug", "Color:Green",   "Size:Big"]

  //Rule: ["Color:Orange"]


  var parentLabelsWithoutType = Finder.useInDBList(p.task, TaskEntity.token(t => t.entity).expression<TaskEntity>("ParentTask").expression<Lite<LabelEntity>[]>("InheritedLabelsWithoutType").element(), [p.task, p.refreshCount])?.notNull();
  var parentLabelsWithType = Finder.useInDBList(p.task, TaskEntity.token(t => t.entity).expression<TaskEntity>("ParentTask").expression<Lite<LabelEntity>[]>("InheritedLabelsWithType").element(), [p.task, p.refreshCount])?.notNull()
    .groupBy(l => (l.model as LabelLiteModel).type!, a => a.id!.toString());

  var labels = p.task.labels.map(mle => mle.element).map(a => toLite(a));

  var currentLabelsWithoutType = labels.filter(l => (l.model as LabelLiteModel).type == null);
  var currentLabelsWithType = labels.filter(l => (l.model as LabelLiteModel).type != null).groupBy(l => (l.model as LabelLiteModel).type!, a => a.id!.toString());

  var labelsWithoutType = [...currentLabelsWithoutType, ...(parentLabelsWithoutType ?? [])].distinctBy(a => a.id!.toString());
  var labelsWithType = [...currentLabelsWithType, ...(parentLabelsWithType ?? [])].distinctBy(a => a.key.id!.toString()); //Get first the current then the inherited

  var findOptions: FindOptions = {
    queryName: BillingRuleEntity,
    filterOptions: [
      { token: BillingRuleEntity.token(a => a.billingScript.entity!.project), value: p.task.project },
      {
        groupOperation: "Or",
        filters: [
          { token: BillingRuleEntity.token(a => a.entity.ifUserGroup), operation: "EqualTo", value: null },
          { token: BillingRuleEntity.token(a => a.entity.ifUserGroup!.entity!.users).any(), operation: "EqualTo", value: p.user }
        ]
      },
      {
        groupOperation: "Or",
        filters: [
          { token: BillingRuleEntity.token(a => a.entity.ifTask), operation: "EqualTo", value: null },
          { token: BillingRuleEntity.token(a => a.entity.ifTask).expression<TaskEntity[]>("DescendantTasks").any(), operation: "EqualTo", value: targetTask }
        ]
      },
      {
        groupOperation: "Or",
        token: BillingRuleEntity.token(a => a.entity.ifLabels).all(),
        filters: [
          { token: BillingRuleEntity.token(a => a.entity.ifLabels).all(), operation: "IsIn", value: labelsWithoutType },
          {
            groupOperation: "And",
            filters: [
              { token: BillingRuleEntity.token(a => a.entity.ifLabels).all().append(l => l.entity?.type), operation: "DistinctTo", value: null },
              { token: BillingRuleEntity.token(a => a.entity.ifLabels).all().append(l => l.entity?.type), operation: "IsIn", value: labelsWithType.map(a => a.key) },
            ]
          },
        ]
      },
      ...(labelsWithType.map(gr => softCast<FilterGroupOption>({
        groupOperation: "Or",
        filters: [
          { token: BillingRuleEntity.token(a => a.entity.ifLabels).noOne().append(a => a.entity!.type), operation: "EqualTo", value: gr.key },
          { token: BillingRuleEntity.token(a => a.entity.ifLabels).any(), operation: "IsIn", value: gr.elements },
        ]
      })) ?? [])
    ],
    orderOptions: [
      { token: BillingRuleEntity.token(a => a.entity.order), orderType: "Ascending" }
    ],
  };

  var query = Finder.useQuery(labelsWithoutType == null ? null : {
    ...findOptions,
    columnOptionsMode: "ReplaceAll",
    columnOptions: [
      { token: BillingRuleEntity.token(a => a.entity) },
      { token: BillingRuleEntity.token(a => a.billingScript) }
    ],
    pagination: { mode: "Firsts", elementsPerPage: 1 }
  }, [p.refreshCount], { avoidReset: true });

  var billingScript = Finder.useInDB(p.task, TaskEntity.token(t => t.project).expression<BillingScriptEntity>("BillingScript"), [p.task]);

  var result = query === null ? undefined : ({ rule: query?.rows[0]?.entity ?? null, billingScript: query?.rows[0]?.columns[1]});
  return (
    <FormGroup ctx={p.ctx}
      label={BillingRuleEntity.niceName()}
      helpText={p.extraHelpText} >
      {inputId => result == undefined || billingScript == undefined ?
        <div className={classes(p.ctx.formControlClass, "sf-entity-line-entity")}>…</div> :
        <a id={inputId}
          href="#" onClick={e => {

            Finder.explore(findOptions);

            e.preventDefault();
            Navigator
              .view(billingScript!, { extraProps: { test: { user: p.user, task: toLite(p.task) }, billableRule: result!.rule } })
              .then(() => p.setRefreshCount());
          }}
          className={classes(p.ctx.formControlClass, "sf-entity-line-entity")}
          title={p.ctx.titleLabels ? JavascriptMessage.navigate.niceToString() : undefined}>
          {result.rule ? getToString(result.rule) : BillingRuleMessage.NoRuleFound.niceToString()}
        </a>
      }
    </FormGroup>
  );
}

export function TaskOwnerLogsCounter(p: { ctx: TypeContext<TaskEntity> }) {

  const trackTaskAssignedLogs = Finder.useInDB(p.ctx.value, TaskEntity.token(t => t.project.entity!.trackTaskAssignedLogs));
  return trackTaskAssignedLogs ? (<SearchValueLine ctx={p.ctx}
    findOptions={{ queryName: TaskAssignedLogEntity, filterOptions: [{ token: TaskAssignedLogEntity.token(a => a.task), value: p.ctx.value }]}}
    deps={[p.ctx.frame?.refreshCount]}
  />) : null;
}

export function TaskRelationships(p: { ctx: TypeContext<TaskEntity>, onChanged: () => void }) {

  const [refreshKey, setRefreshKey] = React.useState<number>(0)

  function handleChanged() {
    setRefreshKey(a => a + 1);
    p.onChanged();

  }

  var table = Finder.useQuery({
    queryName: TaskRelationshipEntity,
    filterOptions: [{ token: TaskRelationshipEntity.token(a => a.fromTask), value: p.ctx.value}],
    columnOptions: [
      { token: TaskRelationshipEntity.token(a => a.type), },
      { token: TaskRelationshipEntity.token(a => a.toTask) },
      { token: TaskRelationshipEntity.token(a => a.toTask.entity?.state) },
      { token: TaskRelationshipEntity.token(a => a.toTask.entity?.column) },
      { token: TaskRelationshipEntity.token(a => a.toTask.entity?.column?.archiveTasksOlderThan) },
    ],
    columnOptionsMode: "ReplaceAll",
    pagination: { mode: "All" },
  }, [refreshKey], { avoidReset: true });

  function handleCreateRelatedTask() {
    SelectorModal.chooseEnum(TaskRelationshipType)
      .then(tr => {
        tr && Operations.API.constructFromEntity(p.ctx.value, TaskOperation.CreateTaskFromTask, tr)
          .then(ep => Navigator.view(ep!))
          .then(() => {
            handleChanged();
          })
      });
  }

  function handleCreateRelationship() {
    SelectorModal.chooseEnum(TaskRelationshipType)
      .then(type => type && Finder.find<TaskEntity>({
        queryName: TaskEntity,
        filterOptions: [
          {
            token: TaskEntity.token(a => a.entity.project), operation: "EqualTo", value: p.ctx.value.project,
            frozen: type == "Child" || type == "Parent",
            pinned: type == "Child" || type == "Parent" ? undefined : {
              active: "Checkbox_Checked",
              column: 0,
              label: TaskMessage.OnlyFrom0.niceToString(getToString(p.ctx.value.project)),
            }
          },
          { token: TaskEntity.token(a => a.entity), operation: "DistinctTo", value: p.ctx.value },
          { token: TaskEntity.token(a => a.entity).expression<TaskRelationshipEntity[]>("Relationships").all().append(a => a.toTask), operation: "DistinctTo", value: p.ctx.value }
        ]
      }).then(task => task && Operations.API.executeEntity(TaskRelationshipEntity.New({ fromTask: toLite(p.ctx.value), toTask: task, type: type }), TaskRelationshipOperation.Save)
        .then(pack => {
          Operations.notifySuccess();
          handleChanged();
        })));
  }

  function handleRemoveRelationship(rel: Lite<TaskRelationshipEntity>) {
    Operations.API.executeLite(rel, TaskRelationshipOperation.Delete)
      .then(pack => {
        Operations.notifySuccess();
        handleChanged();
      });
  }

  if (table == null)
    return <h4>{JavascriptMessage.loading.niceToString()}</h4>


  var groups = table.rows
    .groupBy(row => row.columns[0] as TaskRelationshipType, rel => rel,
      row => ({
        rel: row.entity as Lite<TaskRelationshipEntity>,
        task: row.columns[1] as Lite<TaskEntity>,
        state: row.columns[2] as TaskState,
        column: row.columns[3] as Lite<ColumnEntity>,
        inDoneColumn: row.columns[4] != null,
      }))
    .orderBy(a => TaskRelationshipType.values().indexOf(a.key));

  return (
    <div>
      {
        !p.ctx.readOnly &&
        <div className="btn-toolbar">
          {Operations.EntityOperationContext.fromTypeContext(p.ctx, TaskOperation.CreateTaskFromTask) && <button className="btn btn-light btn-sm" onClick={handleCreateRelatedTask}>
            <FontAwesomeIcon icon="plus" /> {TaskEntity.nicePluralName()}
          </button>}
          {Navigator.isCreable(TaskRelationshipEntity, { isSearch: true }) && <button className="btn btn-light btn-sm" onClick={handleCreateRelationship}>
            <FontAwesomeIcon icon="link" /> {TaskRelationshipEntity.nicePluralName()}
          </button>}
        </div>
      }
      {groups.map(gr => <div key={gr.key}>
        <span className="lead" style={{ fontSize: "1.05rem" }}>{TaskRelationshipType.niceToString(gr.key)} {gr.elements.length > 1 ? `(${gr.elements.length})` : ""}</span>
        <ul className="task-rels">
          {gr.elements.map(row => <li key={row.rel!.id} style={{ opacity: row.state == "ArchivedDiscarded" ? .5 : undefined }}>
            <input type="checkbox" disabled checked={row.state == "ArchivedDone" || row.inDoneColumn} className="form-check-input me-2" title={row.inDoneColumn ? getToString(row.column) : TaskState.niceToString(row.state)} style={{ pointerEvents: "initial" }} />
            <EntityLink className="task-link" lite={row.task} onNavigated={() => handleChanged()} />
            {!p.ctx.readOnly && <a href="#" className={classes("sf-line-button", "sf-remove")}
              onClick={e => { e.preventDefault(); handleRemoveRelationship(row.rel); }}
              title={p.ctx.titleLabels ? EntityControlMessage.Remove.niceToString() : undefined}>
              {EntityBaseController.getRemoveIcon()}
            </a>}
          </li>)}
        </ul>
      </div>
      )}
    </div>
  );
}

