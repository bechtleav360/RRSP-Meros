import * as React from 'react'
import { EntityAccordion, EntityDetail, EntityLine, EntityStrip, EntityTable, TypeContext, AutoLine } from '@framework/Lines'
import { getToString, is, Lite, MList, toLite } from '@framework/Signum.Entities';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useForceUpdate } from '@framework/Hooks';
import { Finder } from '@framework/Finder';
import { classes, softCast } from '@framework/Globals';
import BillingRule, { createTask } from './BillingRule';
import { EntityLink, FilterOption, SearchValueLine } from '@framework/Search';
import { AutoFocus } from '@framework/Components/AutoFocus';
import { LabelEntity, LabelLiteModel, TaskEntity } from '../../../Meros.Tasks/Meros.Tasks';
import { BillableUserGroupEntity, BillingRuleEntity, BillingRuleEvalEmbedded, BillingRuleEvalModel, BillingScriptEntity, BillingScriptMessage } from '../Meros.WorkLogs.Scripts';
import { ProjectEntity } from '../../../Meros.Project/Meros.Project';
import { WorkLogEntity } from '../../Meros.WorkLogs';
import { OrderPositionEntity } from '../../../Meros.Project/Orders/Meros.Project.Orders';


export const LabelWithNullType = "$$LWNT$$-";

export interface TestData {
  user: Lite<UserEntity>;
  task: Lite<TaskEntity>;
}

export interface MatchResult {
  match: {
    userGroup: boolean,
    labels: (boolean)[],
    task: boolean | "ancestors";
    isMatch: boolean;
  },
  isExecuted: boolean;
}

export default function BillingScript(p: { ctx: TypeContext<BillingScriptEntity>, test?: TestData, billableRule?: Lite<BillingRuleEntity> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  var ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  const [tableMode, setTableMode] = React.useState(Boolean(window.localStorage.getItem("BS_TableMode")) ?? false);

  const [showCandidateWL, setShowCandidateWL] = React.useState(false);

  const model = React.useMemo(() => {
    var m = BillingRuleEvalModel.New();
    if (p.test?.user || p.test?.task) {
      m.test = BillingRuleEvalEmbedded.New({ user: p.test.user, task: p.test.task });
    };
    return m;
  }, []);

  const modelCtx = TypeContext.root(model).subCtx({ formGroupStyle: 'Basic' });

  var userGroups = Finder.useInDBList<BillableUserGroupEntity>(model.test?.user ?? null, UserEntity.token(u => u.entity).expression<BillableUserGroupEntity>("BillableUserGroups").element());
  var ancestors = Finder.useInDBList<TaskEntity>(model.test?.task ?? null, TaskEntity.token(u => u.entity).expression<TaskEntity[]>("AncestorTasks").element());
  var inheritedLabelsWithoutType = Finder.useInDBList<LabelEntity>(model.test?.task ?? null, TaskEntity.token(u => u.entity).expression<LabelEntity[]>("InheritedLabelsWithoutType").element());
  var inheritedLabelsWithType = Finder.useInDBList<LabelEntity>(model.test?.task ?? null, TaskEntity.token(u => u.entity).expression<LabelEntity[]>("InheritedLabelsWithType").element());
  var labels = Finder.useInDBList<LabelEntity>(model.test?.task ?? null, TaskEntity.token(u => u.entity.labels).element());

  const scrolledRef = React.useRef(false);

  var group = {
    userGroups,
    task: model.test?.task,
    ancestors,
    inheritedLabelsWithoutType,
    inheritedLabelsWithType,
    labels,
  };

  var matchResults = group?.userGroups == null || group.ancestors == null || group.inheritedLabelsWithoutType == null || group.inheritedLabelsWithType == null || group.labels == null ? null :
    ctx.value.billingRules.map(mle => mle.element).map(br => softCast<MatchResult>({
    match: {
      labels: br.ifLabels.groupBy(l => (l.element.model as LabelLiteModel).type ? getToString((l.element.model as LabelLiteModel).type) : (LabelWithNullType + l.element.id))
        .map(gr => gr.elements.some(grl => group!.labels!.some(l => is(l, grl.element)) ||
          (gr.key.startsWith(LabelWithNullType) ? group!.inheritedLabelsWithoutType!.some(l => is(l, grl.element)) : group!.inheritedLabelsWithType!.some(l => is(l, grl.element))))),
      task: br.ifTask == null || is(group!.task, br.ifTask) || (group!.ancestors!.some(a => is(a, br.ifTask)) ? "ancestors" : false),
      userGroup: br.ifUserGroup == null || group!.userGroups!.some(l => is(l, br.ifUserGroup)),
      isMatch: false,
    },
    isExecuted: false,
  }));

  if (matchResults != null) {
    let isExecuted = true;
    matchResults.forEach(a => {
      a.match.isMatch = Boolean(a.match.labels.every(m => m != false)) && Boolean(a.match.task) && a.match.userGroup;
      a.isExecuted = isExecuted;

      if (a.match.isMatch)
        isExecuted = false;
    });
  }

  var project = ctx.value.project;
  var selected = React.useMemo(() => p.billableRule ?? ctx.value.billingRules.find(mle => mle.element.isNew)?.element, []);
  var alwaysTrueIndex = ctx.value.billingRules.findIndex(br => br.element.ifLabels.length == 0 && br.element.ifTask == null && br.element.ifUserGroup == null);
  return (
    <div>
      <EntityLine ctx={ctx.subCtx(c => c.project)} readOnly />

      <EntityDetail ctx={modelCtx.subCtx(c => c.test)}
        onChange={forceUpdate}
        formSize="xs"
        formGroupHtmlAttributes={{ style: { backgroundColor: "#fff8e9", marginTop: "0px" } }}
        getComponent={ectx =>
          <div className="row">
            <div className={classes(tableMode ? "col-sm-4" : "col-sm-8")} >
              <EntityLine ctx={ectx.subCtx(c => c.task)}
                helpText={ectx.value.task &&
                  <div className="row">
                    <div className="col-sm-6">
                      {group?.inheritedLabelsWithType?.map((l, i) => <div key={i}>{`${getToString((l.model as LabelLiteModel).type)}: `}<EntityLink lite={l} />{`${group?.labels?.some(tl => is(l, tl)) ? "" : "(inherited)"}`}</div>)}
                      <div>ExtraLabels: {group?.inheritedLabelsWithoutType?.map((l, i) => <span key={i}><EntityLink lite={l} className="me-2" />{`${group?.labels?.some(tl => is(l, tl)) ? "" : "(inherited)"}`}</span>)}</div>
                    </div>
                    <div className="col-sm-6">
                      {BillingScriptMessage.TaskAncestors.niceToString()}: {ancestors?.map((t, i) => <div key={i}><EntityLink lite={t} className="me-2" /></div>)}
                    </div>
                  </div>}
                onChange={forceUpdate}
                findOptions={{ queryName: TaskEntity, filterOptions: [{ token: TaskEntity.token(a => a.project), value: ctx.value.project }] }} />
            </div>
            <div className={classes("col-sm-4")}>
              <EntityLine ctx={ectx.subCtx(c => c.user)} onChange={forceUpdate} findOptions={{ queryName: UserEntity, filterOptions: [{ token: UserEntity.token(a => a.entity).expression<ProjectEntity[]>("Projects").any(), value: ctx.value.project }] }}
                helpText={ectx.value.user &&
                  <div>{BillingScriptMessage.BelongingUserGroups.niceToString()}: {userGroups?.map((u, i) => <div><EntityLink lite={u} key={i} className="me-2" /></div>)}</div>}
              />
            </div>
          </div>
        } />


      <div className="d-flex mt-3">
        <div>
          <h5 style={{ fontFamily: 'monospace' }}><span className="text-primary">function</span> getBillableResult(wl: WorkLog) {`{`}</h5>
        </div>
        <button className={classes("btn btn-xs btn-outline-primary mb-2 ms-auto", !tableMode && "active")} onClick={() => {
          window.localStorage.setItem("BS_TableMode", "");
          setTableMode(false);
        }
        }><FontAwesomeIcon icon="code-branch" rotation={180} flip="vertical" /> {BillingScriptMessage.ScriptMode.niceToString()}</button>
        <button className={classes("btn btn-xs btn-outline-primary mb-2 ms-2", tableMode && "active")} onClick={() => {
          window.localStorage.setItem("BS_TableMode", "true");
          setTableMode(true);
        }
        }><FontAwesomeIcon icon="table" /> {BillingScriptMessage.TableMode.niceToString()}</button>
      </div>
      <div className="ms-2">
        {tableMode ? <EntityTable ctx={ctx.subCtx(c => c.billingRules)}
          avoidFieldSet
          onChange={forceUpdate}
          onRowHtmlAttributes={(ectx: TypeContext<BillingRuleEntity>) => {
            return (
              {
                ref: is(selected, ectx.value) ? (r: HTMLTableRowElement | null) => {
                  if (r) {
                    if (!scrolledRef.current) {
                      setTimeout(() => {
                        r.scrollIntoView();
                        scrolledRef.current = true;
                      }, 300);
                    }
                  }
                } : undefined,
                style: {
                  backgroundColor: is(selected, ectx.value) ? "#e9f2fc" : undefined,
                  opacity: alwaysTrueIndex != -1 && ectx.index! > alwaysTrueIndex ? 0.6 : undefined,
                },
              });
          }}
          columns={[
            {
              property: ectx => ectx.ifLabels,
              template: (ectx, row) => <EntityStrip
                groupElementsBy={groupLabelsByType}
                renderGroupTitle={(a, i) => <div style={{ height: 20 }}>{a.startsWith(LabelWithNullType) ? "" : a} <MatchMessage result={matchResults?.[row.props.index]?.match.labels[i!]} label={a.startsWith(LabelWithNullType) ? "" : " "} /></div>}
                vertical
                ctx={ectx.subCtx(c => c.ifLabels)}
                onChange={forceUpdate}
                findOptions={{
                  queryName: LabelEntity,
                  filterOptions: [{ token: LabelEntity.token(a => a.project), value: project }],
                  orderOptions: [
                    {
                      token: LabelEntity.token(a => a.name),
                      orderType: "Ascending"
                    }
                  ]
                }} />,
              headerHtmlAttributes: { style: { width: "15%" } },
            },
            {
              property: ectx => ectx.ifTask,
              template: (ectx, row) => <div><AutoFocus disabled={!(is(selected, ectx.value) && ectx.value.isNew)} delay={600}>
                <EntityLine ctx={ectx.subCtx(c => c.ifTask)}
                  onChange={forceUpdate}
                  helpText={<MatchMessage result={matchResults?.[row.props.index]?.match.task} />}
                  findOptions={{
                    queryName: TaskEntity,
                    filterOptions: [{ token: TaskEntity.token(a => a.project), value: project }]
                  }} create onCreate={() => createTask(ectx.value, project!)}
                /></AutoFocus>
                {alwaysTrueIndex != -1 && ectx.index! > alwaysTrueIndex &&
                  <div className="text-warning"><FontAwesomeIcon icon="warning" /> {BillingScriptMessage.ThisRuleIsNotReachableBecauseAPreviousRuleIsAlwaysTrue.niceToString()}</div>}
              </div>,
              headerHtmlAttributes: { style: { width: "20%" } },
            },
            {
              property: ectx => ectx.ifUserGroup,
              template: (ectx, row) => <EntityLine ctx={ectx.subCtx(c => c.ifUserGroup)}
                onChange={forceUpdate}
                helpText={<MatchMessage result={matchResults?.[row.props.index]?.match.userGroup} />}
                findOptions={{
                  queryName: BillableUserGroupEntity,
                  filterOptions: [
                    {
                      token: BillableUserGroupEntity.token(a => a.entity.users).any().expression<ProjectEntity[]>("Projects").any(), value: project,
                      pinned: { active: "Checkbox_Checked", label: "Only groups with members of " + (getToString(project) ?? " - "), column: 2 }
                    }
                  ]
                }} />,
              headerHtmlAttributes: { style: { width: "15%" } },
            },
            {
              property: ectx => ectx.thenBehaviour,
              template: ectx => <AutoLine ctx={ectx.subCtx(c => c.thenBehaviour)} onChange={() => { ectx.value.thenOrderPosition = null; forceUpdate(); }} />,
              cellHtmlAttributes: ectx => ({ style: { width: "12%", borderLeft: "2px solid #baabab" } }),
              headerHtmlAttributes: { style: { width: "12%", borderLeft: "2px solid #baabab" } },
            },
            {
              property: ectx => ectx.thenOrderPosition,
              template: ectx => <div>
                {ectx.value.thenBehaviour != "NotWorkable" && <EntityLine ctx={ectx.subCtx(c => c.thenOrderPosition)} onChange={forceUpdate}
                    findOptions={{
                      queryName: OrderPositionEntity,
                      filterOptions: [
                        { token: OrderPositionEntity.token(a => a.order.entity!.projects).any(), value: project },
                      ]
                    }}
                />}
              </div>,
              headerHtmlAttributes: { style: { width: "25%" } },
            },
            {
              header: <label style={{ whiteSpace: "nowrap" }}><input type="checkbox" checked={showCandidateWL} className="form-check-input" onChange={() => {
                setShowCandidateWL(a => !a);
              }} /> {BillingScriptMessage.FindCandidateWorklogs.niceToString()} </label>,
              property: ectx => ectx.thenOrderPosition,
              headerHtmlAttributes: { style: { width: "40%" } },
              template: (ectx, row) => {
                const mr: MatchResult | null | undefined = matchResults?.[row.props.index];
                var svl = (<SearchValueLine
                  initialValue={!showCandidateWL ? 0 : undefined}
                  ctx={ectx}
                  findOptions={{
                    queryName: WorkLogEntity,
                    includeDefaultFilters: false,
                    filterOptions: [
                      { token: WorkLogEntity.token(a => a.entity.task!.entity!.project), value: ctx.value.project },
                      ectx.value.ifUserGroup && { token: WorkLogEntity.token(a => a.entity.user).expression<BillableUserGroupEntity[]>("BillableUserGroups").any(), value: ectx.value.ifUserGroup },
                      ectx.value.ifTask && { token: WorkLogEntity.token(a => a.entity.task).expression<TaskEntity[]>("AncestorTasks").any(), value: ectx.value.ifTask },
                      ...WorkLogLabelsFilterOptions(ectx.value.ifLabels)
                    ],
                    columnOptionsMode: "Add",
                    columnOptions: [
                      { token: WorkLogEntity.token(a => a.entity.billable?.orderPosition) }
                    ]
                  }} />);
                return (mr != null ?
                  <div className="row">
                    <div className="col-sm-8">
                      {svl}
                    </div>
                    <div className="col-sm-4 d-flex align-items-center justify-content-center">
                      {mr && <div style={{
                        opacity: mr.isExecuted ? undefined : 0.25,
                        fontSize: mr.isExecuted ? (mr.match.isMatch ? "30px" : "20px") : undefined,
                      }}>
                        {mr.match.isMatch ? <FontAwesomeIcon icon={"circle-check"} color="#2ECC71" /> :
                          <FontAwesomeIcon icon={"circle-xmark"} color="#C0392B" />
                        }
                      </div>}
                    </div>
                  </div> : svl);
              }
            }
          ]} /> :
          <EntityAccordion
            ctx={ctx.subCtx(c => c.billingRules)}
            onChange={forceUpdate}
            onCreate={() => Promise.resolve(BillingRuleEntity.New({ billingScript: toLite(ctx.value) }))}
            avoidFieldSet
            initialSelectedIndex={p.billableRule ? ctx.value.billingRules.findIndex(mle => is(mle.element, p.billableRule)) : ctx.value.billingRules.findIndex(mle => mle.element.isNew)}
            getTitle={(ctx: TypeContext<BillingRuleEntity>) => <BillingRuleScript entity={ctx.value} matchResult={matchResults?.[ctx.index!]} notReachable={alwaysTrueIndex != -1 && ctx.index! > alwaysTrueIndex} />}
            getComponent={ctx => <BillingRule ctx={ctx} onForceUpdate={forceUpdate}
              matchResult={matchResults?.[ctx.index!]} autoFocus={is(selected, ctx.value) && ctx.value.isNew} />}
          />}
      </div>
      <h5 style={{ fontFamily: 'monospace' }}>{`}`}</h5>
    </div>
  );
}

export function renderLabelGroupTitle(a: string): React.ReactElement<any, string | React.JSXElementConstructor<any>> {
  return <div style={{ height: 20 }}>{a.startsWith(LabelWithNullType) ? "" : a}</div>;
}

export function groupLabelsByType(e: Lite<LabelEntity>): string {
  var model = e.model as LabelLiteModel;
  if (model?.type)
    return getToString(model.type);
  return LabelWithNullType + e.id!.toString();
}

function BillingRuleScript(p: {
  entity: BillingRuleEntity,
  matchResult?: MatchResult,
  notReachable: boolean,
}) {
  var ifLabels = p.entity.ifLabels;
  var ifTask = p.entity.ifTask;
  var ifUserGroup = p.entity.ifUserGroup;
  var hasCondition = ifLabels.length > 0 || ifTask || ifUserGroup;
  return (
    <div className="w-100" style={{ opacity: p.notReachable ? 0.6 : undefined }}>
      {p.notReachable && <div className="my-1 text-warning"><FontAwesomeIcon icon="warning" />{BillingScriptMessage.ThisRuleIsNotReachableBecauseAPreviousRuleIsAlwaysTrue.niceToString()}</div>}
      <div className="d-flex align-items-center w-100" >
        <div style={{ fontFamily: 'monospace', flexGrow: 1 }}>
          {hasCondition ? <><span className="text-primary">IF </span>
            {ifLabels.length > 0 && renderIfLabelsScript()}
            {ifLabels.length > 0 && (ifTask != null || ifUserGroup != null) && <span className="text-primary"> AND </span>}
            {ifTask != null && <> <span className="text-dark">wl.Task = </span> <span className="text-muted">{`'${getToString(ifTask)}'`}</span><span className="text-dark"></span></>}
            {ifTask != null && ifUserGroup != null && < span className="text-primary"> AND </span>}
            {ifUserGroup != null && <><span className="text-dark">wl.User.UserGroups.Contains(</span><span className="text-muted">{`'${getToString(ifUserGroup)}'`}</span><span className="text-dark">)</span></>}
            {<span className="text-primary"> THEN </span>}
          </> : <span className="text-primary">ALWAYS </span>}
          {p.entity.thenBehaviour == 'Workable' && <><span className="text-success"><strong> Workable</strong></span><span className="text-dark">(</span><span className="text-muted">{`'${getToString(p.entity.thenOrderPosition)}'`}</span><span className="text-dark">)</span></>}
          {p.entity.thenBehaviour == 'NotWorkable' && <span className="text-danger"><strong> NotWorkable</strong></span>}
        </div>
        {p.matchResult && <div style={{}}>
          <div style={{
            opacity: p.matchResult.isExecuted ? undefined : 0.25,
            fontSize: p.matchResult.isExecuted ? (p.matchResult.match.isMatch ? "30px" : "20px") : undefined,
            margin: "-10px 10px",
          }}>
            {p.matchResult.match.isMatch ? <FontAwesomeIcon icon={"circle-check"} color="#2ECC71" /> :
              <FontAwesomeIcon icon={"circle-xmark"} color="#C0392B" />
            }
          </div>
        </div>}
      </div>
    </div>
  );

    function renderIfLabelsScript() {
      return (
        ifLabels.map(l => l.element)
          .groupBy(l => (l.model as LabelLiteModel).type != null ? getToString((l.model as LabelLiteModel).type!) : LabelWithNullType)
          .map((gr, i) => {
            if (gr.key == LabelWithNullType) {
              return gr.elements.map((l, j) =>
                <span key={j}>
                  {(j > 0 || i > 0) && <span className="text-primary"> AND </span>}
                  <span className="text-dark">wl.Task.Labels.Contains(</span>
                  <span className="text-muted">{`${"'" + getToString(l) + "'"}`}</span>
                  <span className="text-dark">)</span>
                </span>
              );
            } else {
              return (
                <span key={i}>
                  {i > 0 && <span className="text-primary"> AND </span>}
                  <span className="text-dark">wl.Task.Labels.{gr.elements.length == 1 ? "Contains" : "ContainsAny"}(</span>
                  <span className="text-muted">{`${gr.elements.map(l => "'" + getToString(l) + "'")}`}</span><span className="text-dark">)</span>
                </span>
              );
            }
          })
      );
    }
}

export function MatchMessage(p: { result?: boolean | "ancestors" | "group", label?: string}): React.JSX.Element | null {

  if (p.result == null)
    return null;

  if (p.result == false)
    return <span className="text-danger">{p.label ? BillingScriptMessage._0DoesNotMatch.niceToString(p.label) : BillingScriptMessage.DoesNotMatch.niceToString()} </span>;

  if (p.result == "ancestors")
    return <span className="text-success">{p.label ? BillingScriptMessage._0MatchesBecauseOfAncestor.niceToString(p.label) : BillingScriptMessage.MatchesBecauseOfAncestor.niceToString()} </span>;

  if (p.result == true)
    return <span className="text-success">{p.label ? BillingScriptMessage._0Matches.niceToString(p.label) : BillingScriptMessage.Matches.niceToString()} </span>;

  throw new Error("Unexpected value")
}

export function WorkLogLabelsFilterOptions(labels: MList<Lite<LabelEntity>>) : FilterOption[] {
  var f1 = labels.filter(l => (l.element.model as LabelLiteModel).type == null)
    .map(l => softCast<FilterOption>({
      token: WorkLogEntity.token(a => a.entity.task).expression<LabelEntity[]>("InheritedLabelsWithoutType").any(),
      value: l.element
    }));
  var f2 = labels.map(l => l.element).filter(l => (l.model as LabelLiteModel).type != null)
    .groupBy(l => getToString((l.model as LabelLiteModel).type!)).map(gr => softCast<FilterOption>({
      token: WorkLogEntity.token(a => a.entity.task).expression(`Inherited[${gr.key}]`),
      operation: "IsIn",
      value: gr.elements
    }));
  return [...f1, ...f2];
}
