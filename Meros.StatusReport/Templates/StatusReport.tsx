import * as React from 'react'
import { AutoLine, EntityLine, TypeContext, EntityTable, EntityCombo, EnumLine, CheckboxLine, TextAreaLine, FontAwesomeIcon, TextBoxLine } from '@framework/Lines'
import { Finder } from '@framework/Finder';
import { Navigator } from '@framework/Navigator'
import { toAbsoluteUrl } from '@framework/AppContext'
import { FileLine } from '@extensions/Signum.Files/Files';
import { SearchValueLine } from '@framework/Search';
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks';
import { EntityControlMessage, getToString, JavascriptMessage, Lite, liteKey, newMListElement, toLite } from '@framework/Signum.Entities';
import { StatusReportEntity, StatusReportMessage, ConsumedTimeStatisticsEmbedded, ConsumedCostStatisticsEmbedded, ProjectOverallProgressEmbedded, ProjectProgressStatusEmbedded, MilestoneEmbedded, ProjectStatusReportEmbedded, PendingDecisionEmbedded, NextActivityEmbedded } from '../Meros.StatusReport';
import { CustomerEntity } from '../../Meros.Project/Customers/Meros.Project.Customers';
import { ExternalMemberEntity, IDomainMember, ProjectEntity, MemberEntity, ProgressType, IDomainEntity } from '../../Meros.Project/Meros.Project';
import { OrderPositionEntity, OrderPositionState, OrderPositionType } from '../../Meros.Project/Orders/Meros.Project.Orders';
import StackedProgressBar from '../../Meros.Project/Templates/StackedProgressBar';
import { ColorCircle, StatusReportClient } from '../StatusReportClient';
import { classes } from '@framework/Globals';
import { IconProp } from '@fortawesome/fontawesome-svg-core'
import SelectorModal from '@framework/SelectorModal';
import { AccessibleTable, AccessibleRow } from '@framework/Basics/AccessibleTable';
import { LinkButton } from '@framework/Basics/LinkButton';
import OrderPosition from '../../Meros.Project/Orders/Templates/OrderPosition';
import { getTypeInfos, toNumberFormat, typeAllowedInDomain } from '@framework/Reflection';
import { ProjectClient } from '../../Meros.Project/ProjectClient';
import { MilestoneEntity, ProtocolPointEntity } from '../../Meros.Protocol/Meros.Protocol';
import { ProgramEntity } from '../../Meros.Project/Program/Meros.Project.Program';


export default function StatusReport(p: { ctx: TypeContext<StatusReportEntity>, parentCtx?: TypeContext<StatusReportEntity>, childReports?: StatusReportEntity[] }): React.JSX.Element | string {
  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });
  const forceUpdate = useForceUpdate();
  const hasCustomer = StatusReportEntity.tryPropertyRoute(a => a.customer) != null && getTypeInfos(StatusReportEntity.propertyRouteAssert(a => a.customer).typeReference()!).length > 0;
  const [isFull, setIsFull] = React.useState(false);

  const orderPositionAllowed = typeAllowedInDomain(OrderPositionEntity.typeName, ctx.value.domain);
  const shouldRenderFinancialColumn = isFull || !orderPositionAllowed;
  const shouldRenderFinancialPlaceholder = !orderPositionAllowed;

  var responsibles = useAPI(() => ctx.value.domain && getResponsibles(ctx.value.domain), [ctx.value.domain]);
  const [milestones, reloadMilestones] = useAPIWithReload(() => Finder.getResultTableTyped({
    queryName: MilestoneEntity,
    filterOptions: [
      { token: MilestoneEntity.token(m => m.domain), value: ctx.value.domain },
      { token: MilestoneEntity.token(m => m.entity), operation: 'IsIn', value: ctx.value.recentMilestones.map(m => m.element.linkedMilestone).notNull() },
    ]
  }, {
    milestone: MilestoneEntity.token(m => m.entity),
    progress: MilestoneEntity.token(m => m.progress)
  }).then(list => list.toMap(l => l.milestone.id!, l => l.progress)),
    [ctx.value.domain], { avoidReset: true });

  const avgProgress = React.useMemo(() => {
    var list = ctx.value.recentMilestones.map(m => m.element.linkedMilestone).notNull();
    return list.length ? list.sum(m => milestones?.get(m.id!)!) / list.length : 0;
  }, [milestones, ctx.value.recentMilestones.map(m => m.element.linkedMilestone).notNull().map(m => m.id?.toString()).join()]);

  if (milestones === undefined || responsibles === undefined)
    return JavascriptMessage.loading.niceToString();

  return (
    <div>
      <div className="row" >
        <div className="col-sm-2">
          <div className="d-flex align-items-center gap-2" aria-live="polite">
            <span className="fw-semibold">{StatusReportMessage.Simple.niceToString()}</span>
            <div className="form-check form-switch m-0">
              <input
                className="form-check-input"
                type="checkbox"
                role="switch"
                id={"viewModeSelector"}
                checked={isFull}
                onChange={(e) => setIsFull(e.target.checked)}
                aria-label="Toggle between Simple and Full mode"
              />
            </div>
            <label className="fw-semibold" htmlFor={"viewModeSelector"}>{StatusReportMessage.Full.niceToString()}</label>
          </div>
        </div>
        <div className="col-sm-2 text-start">
          <PreviousProjectStatusReport psr={ctx.value} hasCustomer={hasCustomer ?? false} />
        </div>
        <div className="col-sm-4 text-end">
          <NextProjectStatusReport psr={ctx.value} hasCustomer={hasCustomer ?? false} />
        </div>
      </div>
      <div className="row bg-tertiary" >
        <div className="col-sm-3">
          <EntityLine ctx={ctx.subCtx(p => p.domain)} readOnly />
          <AutoLine ctx={ctx.subCtx(p => p.reportDate)} />
          {hasCustomer && <EntityCombo ctx={ctx.subCtx(w => w.customer)} findOptions={{
              queryName: CustomerEntity,
              filterOptions: [{ token: CustomerEntity.token(a => a.entity).expression<ProjectEntity[]>("Domains").any(), value: ctx.value.domain }]
            }} onChange={forceUpdate} />}
        </div>
        {shouldRenderFinancialColumn && <div className="col-sm-6">
          {isFull && orderPositionAllowed && (ctx.value.consumedTime || ctx.value.consumedCost) && <div>
            <ConsumedTime ctx={ctx.subCtx(p => p.consumedTime)} />
            <br />
            {ctx.value.consumedCost && < ConsumedCost ctx={ctx.subCtx(p => p.consumedCost!)} />}
          </div>}
          {shouldRenderFinancialPlaceholder && StatusReportClient.Options.Financial && StatusReportClient.Options.Financial(ctx)}
        </div>}
        <div className="col-sm-3">
          <FileLine ctx={ctx.subCtx(p => p.generatedFile)} readOnly hideIfNull />
          {isFull && ProjectEntity.isLite(ctx.value.domain) && typeAllowedInDomain(OrderPositionEntity.typeName, ctx.value.domain) && <div>
            <SearchValueLine ctx={ctx}
              findOptions={{
                queryName: OrderPositionEntity,
                includeDefaultFilters: false,
                filterOptions: [
                  { token: OrderPositionEntity.token(a => a.order.entity!.domains).any(), value: ctx.value.domain },
                  { token: OrderPositionEntity.token(a => a.order.entity?.customer), value: ctx.value.customer },
                  { token: OrderPositionEntity.token(a => a.state), value: OrderPositionState.value("Active") },
                  !ctx.value.includeNonBillableOrderPositions ? { token: OrderPositionEntity.token(a => a.entity.type.type), value: OrderPositionType.value('Billable') } : undefined,
                ],
              }}
            />
            <CheckboxLine ctx={ctx.subCtx(p => p.addOrderPositionsToReport)} inlineCheckbox={'block'} />
            <CheckboxLine ctx={ctx.subCtx(p => p.includeNonBillableOrderPositions)} inlineCheckbox={'block'} onChange={forceUpdate} />
          </div>}
        </div>
      </div>

      <div className="row">
        <div className="col-sm-3">
          <fieldset>
            <legend>{StatusReportMessage.ProjectStatusOverview.niceToString()}</legend>
            <fieldset>
              <legend>{StatusReportEntity.nicePropertyName(a => a.lastOverallProgress)}</legend>
              <OveralProgress ctx={ctx.subCtx(p => p.lastOverallProgress, { readOnly: true })} />
            </fieldset>
            <fieldset>
              <legend>{StatusReportEntity.nicePropertyName(a => a.overallProgress)}</legend>
              <OveralProgress ctx={ctx.subCtx(p => p.overallProgress)} childReports={p.childReports} />
            </fieldset>
          </fieldset>
        </div>
        <div className="col-sm-9">
          <fieldset>
            <legend>{StatusReportMessage.KeyProjectIndicators.niceToString()} (KPI)</legend>
            <AccessibleTable
              aria-label={StatusReportMessage.KeyProjectIndicators.niceToString()}
              className="table "
              mapCustomComponents={new Map([[KeyIndicator, "tr"]])}
              multiselectable={false}>
              <thead>
                <tr>
                  <th>{StatusReportMessage.KeyIndicator.niceToString()}</th>
                  <th>{StatusReportEntity.nicePropertyName(a => a.budget.lastStatus)}</th>
                  <th style={{ minWidth: "76px" }}>{StatusReportEntity.nicePropertyName(a => a.budget.status)}</th>
                  <th></th>
                  <th>{StatusReportEntity.nicePropertyName(a => a.budget.comment)}</th>
                </tr>
              </thead>
              <tbody>
                <KeyIndicator ctx={ctx.subCtx(p => p.budget)} childReports={p.childReports} hasParent={p.parentCtx != null} />
                <KeyIndicator ctx={ctx.subCtx(p => p.scope)} childReports={p.childReports} hasParent={p.parentCtx != null} />
                <KeyIndicator ctx={ctx.subCtx(p => p.timeLine)} childReports={p.childReports} hasParent={p.parentCtx != null} />
                <KeyIndicator ctx={ctx.subCtx(p => p.resources)} childReports={p.childReports} hasParent={p.parentCtx != null} />
                <KeyIndicator ctx={ctx.subCtx(p => p.risksAndIssues)} childReports={p.childReports} hasParent={p.parentCtx != null} />
                <KeyIndicator ctx={ctx.subCtx(p => p.dependencies)} childReports={p.childReports} hasParent={p.parentCtx != null} />
              </tbody>
            </AccessibleTable>
          </fieldset>
        </div>
      </div>

      {isFull && <div className="row">
        <div className={"col-sm-12"}>
          <EntityTable ctx={ctx.subCtx(p => p.topRisksAndIssues)}
            label={<span>
              {StatusReportEntity.nicePropertyName(sr => sr.topRisksAndIssues)}
              {StatusReportClient.Options.RiskLink?.(ctx)}
            </span>}
            columns={[
              {
                property: p => p.type,
                template: (ectx, row) => <EnumLine ctx={ectx.subCtx(p => p.type)} initiallyFocused />,
                headerHtmlAttributes: { style: { width: "15%" } },
              },
              {
                property: p => p.riskOrIssue,
                template: (ectx, row) => <TextAreaLine ctx={ectx.subCtx(p => p.riskOrIssue)} />,
                headerHtmlAttributes: { style: { width: "45%" } },
              },
              {
                property: p => p.mitigationMeasure,
                template: (ectx, row) => <TextAreaLine ctx={ectx.subCtx(p => p.mitigationMeasure)} />,
                headerHtmlAttributes: { style: { width: "20%" } },
              },
              {
                property: p => p.probability,
                template: (ectx, row) => <AutoLine ctx={ectx.subCtx(p => p.probability)} />,
                headerHtmlAttributes: { style: { width: "10%" } },
              },
              {
                property: p => p.impact,
                template: (ectx, row) => <AutoLine ctx={ectx.subCtx(p => p.impact)} />,
                headerHtmlAttributes: { style: { width: "10%" } },
              },
            ]}
          />
          <EntityTable ctx={ctx.subCtx(p => p.recentMilestones)}
            create={false}
            onChange={forceUpdate}
            label={<span>
              {StatusReportEntity.nicePropertyName(sr => sr.recentMilestones)}
              {ctx.readOnly ? null : <LinkButton className="ms-2" title={StatusReportMessage.ImportFromMilestones.niceToString()}
                onClick={async e => {
                  var lites = await Finder.findMany({
                    queryName: MilestoneEntity,
                    filterOptions:
                      [
                        { token: MilestoneEntity.token(m => m.domain), value: ctx.value.domain, frozen: true },
                        { token: MilestoneEntity.token(m => m.entity), operation: 'IsNotIn', value: ctx.value.recentMilestones.map(m => m.element.linkedMilestone).notNull() }
                      ]
                  });
                  if (lites == null)
                    return;

                  var milestones = await Finder.getResultTable({
                    queryName: MilestoneEntity,
                    filterOptions: [
                      { token: MilestoneEntity.token(m => m.entity), operation: 'IsIn', value: lites }
                    ],
                    columnOptionsMode: "ReplaceAll",
                    columnOptions: [
                      { token: MilestoneEntity.token(m => m.entity.name) },
                      { token: MilestoneEntity.token(m => m.entity.targetDate) },
                    ],
                  });

                  if (milestones == null)
                    return;

                  milestones.rows.map(r => ctx.value.recentMilestones.push(newMListElement(MilestoneEmbedded.New({
                    milestone: r.columns[0],
                    targetDate: r.columns[1],
                    linkedMilestone: r.entity as Lite<MilestoneEntity>,
                  }))));
                  reloadMilestones();
                }}
                style={{ color: "gray" }}>
                <FontAwesomeIcon icon="magnifying-glass" />
              </LinkButton>}
            </span>}

            columns={[
              {
                property: p => p.milestone,
                template: (ectx, row) => <TextAreaLine ctx={ectx.subCtx(p => p.milestone)} initiallyFocused />,
                headerHtmlAttributes: { style: { width: "30%" } },
              },
              {
                property: p => p.targetDate,
                template: (ectx, row) => <AutoLine ctx={ectx.subCtx(p => p.targetDate)} />,
                headerHtmlAttributes: { style: { width: "10%" } },
              },
              {
                property: p => p.actualDate,
                template: (ectx, row) => <AutoLine ctx={ectx.subCtx(p => p.actualDate)} />,
                headerHtmlAttributes: { style: { width: "10%" } },
              },
              {
                property: p => p.comment,
                template: (ectx, row) => <AutoLine ctx={ectx.subCtx(p => p.comment)} />,
                headerHtmlAttributes: { style: { width: "30%" } },
              },
              {
                property: p => p.priority,
                template: (ectx, row) => <AutoLine ctx={ectx.subCtx(p => p.priority)} />,
                headerHtmlAttributes: { style: { width: "10%" } },
              },
              {
                property: p => p.linkedMilestone,
                header: MilestoneEntity.nicePropertyName(m => m.progress),
                template: (ectx, row) => ectx.value.linkedMilestone && <MilestoneProgress progress={milestones.get(ectx.value.linkedMilestone.id!)} />,
                headerHtmlAttributes: { style: { width: "10%" } },
                footer: <div>
                  <strong>{toNumberFormat("p").format(avgProgress)}</strong>
                  {!ctx.readOnly && (ctx.value.isNew || ctx.value.isLast) && ctx.value.overallProgress.progress != avgProgress && <LinkButton className="ms-2"
                    title={StatusReportMessage.UpdateOverallProgress.niceToString()} href='#'
                    onClick={e => {
                      e.preventDefault();
                      ctx.value.overallProgress.progress = avgProgress;
                      ctx.value.overallProgress.modified = true;
                      forceUpdate();
                    }}><FontAwesomeIcon icon='upload'></FontAwesomeIcon></LinkButton>}
                </div>
              },
            ]}

          />

          <EntityTable ctx={ctx.subCtx(p => p.lastImportantActivities)}
            columns={[
              {
                property: p => p.activity,
                template: (ectx, row) => <TextAreaLine ctx={ectx.subCtx(p => p.activity)} initiallyFocused />,
                headerHtmlAttributes: { style: { width: "75%" } },
              },
              {
                property: p => p.completedOn,
                template: (ectx, row) => <AutoLine ctx={ectx.subCtx(p => p.completedOn)} />,
                headerHtmlAttributes: { style: { width: "25%" } },
              },
            ]}
          />

          <EntityTable ctx={ctx.subCtx(p => p.nextImportantActivities)}
            label={<span>
              {StatusReportEntity.nicePropertyName(sr => sr.nextImportantActivities)}
              {!ctx.readOnly && <LinkButton className="ms-2" title={StatusReportMessage.ImportFromProtocolPoints.niceToString()}
                onClick={async e => {
                  var lites = await Finder.findMany({
                    queryName: ProtocolPointEntity,
                    filterOptions: [
                      { token: ProtocolPointEntity.token(pp => pp.domain), value: ctx.value.domain, frozen: true },
                      { token: ProtocolPointEntity.token(pp => pp.state), value: "Open" }
                    ]
                  });
                  if (lites == null)
                    return;

                  var protocolPoints = await Finder.getResultTable({
                    queryName: ProtocolPointEntity,
                    filterOptions: [{ token: ProtocolPointEntity.token(pp => pp.entity), operation: 'IsIn', value: lites }],
                    columnOptionsMode: "ReplaceAll",
                    columnOptions: [
                      { token: ProtocolPointEntity.token(pp => pp.entity.description) },
                      { token: ProtocolPointEntity.token(pp => pp.entity.deadline) },
                    ],
                  });

                  if (protocolPoints == null)
                    return;

                  protocolPoints.rows.map(r => ctx.value.nextImportantActivities.push(newMListElement(NextActivityEmbedded.New({
                    activity: ProjectClient.stripHtml(r.columns[0]),
                    targetDate: r.columns[1],
                  }))));

                  forceUpdate();
                }}
                style={{ color: "gray" }}>
                <FontAwesomeIcon icon="magnifying-glass" />
              </LinkButton>}
            </span>}
            columns={[
              {
                property: p => p.activity,
                template: (ectx, row) => <TextAreaLine ctx={ectx.subCtx(p => p.activity)} initiallyFocused />,
                headerHtmlAttributes: { style: { width: "75%" } },
              },
              {
                property: p => p.targetDate,
                template: (ectx, row) => <AutoLine ctx={ectx.subCtx(p => p.targetDate)} />,
                headerHtmlAttributes: { style: { width: "25%" } },
              },
            ]}
          />
          <EntityTable ctx={ctx.subCtx(p => p.pendingDecisions)}
            label={<span>
              {StatusReportEntity.nicePropertyName(sr => sr.pendingDecisions)}
              {ctx.readOnly ? null : <LinkButton className="ms-2" title={StatusReportMessage.ImportFromProtocolPoints.niceToString()}
                onClick={async e => {
                  var lites = await Finder.findMany({
                    queryName: ProtocolPointEntity,
                    filterOptions: [
                      { token: ProtocolPointEntity.token(pp => pp.domain), value: ctx.value.domain, frozen: true },
                      { token: ProtocolPointEntity.token(pp => pp.state), value: "Open" }
                    ]
                  });
                  if (lites == null)
                    return;

                  var protocolPoints = await Finder.getResultTable({
                    queryName: ProtocolPointEntity,
                    filterOptions: [{ token: ProtocolPointEntity.token(pp => pp.entity), operation: 'IsIn', value: lites }],
                    columnOptionsMode: "ReplaceAll",
                    columnOptions: [
                      { token: ProtocolPointEntity.token(pp => pp.entity.description) },
                      { token: ProtocolPointEntity.token(pp => pp.entity.responsible) },
                      { token: ProtocolPointEntity.token(pp => pp.entity.deadline) },
                    ],
                  });

                  if (protocolPoints == null)
                    return;

                  protocolPoints.rows.map(r => ctx.value.pendingDecisions.push(newMListElement(PendingDecisionEmbedded.New({
                    description: ProjectClient.stripHtml(r.columns[0]),
                    responsible: r.columns[1],
                    date: r.columns[2],
                  }))));
                  forceUpdate();
                }}
                style={{ color: "gray" }}>
                <FontAwesomeIcon icon="magnifying-glass" />
              </LinkButton>}
            </span>}
            columns={[
              {
                property: p => p.description,
                template: (ectx, row) => <TextAreaLine ctx={ectx.subCtx(p => p.description)} initiallyFocused />,
                headerHtmlAttributes: { style: { width: "30%" } },
              },
              {
                property: p => p.responsible,
                template: (ectx, row) => <EntityCombo ctx={ectx.subCtx(p => p.responsible)} data={responsibles ?? []} toStringFromData />,
                headerHtmlAttributes: { style: { width: "20%" } },
              },
              {
                property: p => p.date,
                template: (ectx, row) => <AutoLine ctx={ectx.subCtx(p => p.date)} />,
                headerHtmlAttributes: { style: { width: "20%" } },
              },
              {
                property: p => p.comment,
                template: (ectx, row) => <TextAreaLine ctx={ectx.subCtx(p => p.comment)} />,
                headerHtmlAttributes: { style: { width: "30%" } },
              },
            ]}
          />

          {ProgramEntity.isLite(ctx.value.domain) && <EntityTable ctx={ctx.subCtx(p => p.projectStatusReports)}
            create={false}
            label={<span>
              {StatusReportEntity.nicePropertyName(sr => sr.projectStatusReports)}
              {ctx.readOnly ? null : <LinkButton className="ms-2" title={StatusReportEntity.nicePropertyName(sr => sr.projectStatusReports)}
                onClick={async e => {
                  var lites = await Finder.findMany<StatusReportEntity>({
                    queryName: StatusReportEntity,
                    filterOptions:
                      [
                        { token: StatusReportEntity.token(m => m.domain).expression("Parent"), value: ctx.value.domain, frozen: true },
                        { token: StatusReportEntity.token(m => m.entity.isLast), value: true, frozen: true },
                        { token: StatusReportEntity.token(m => m.entity), operation: 'IsNotIn', value: ctx.value.projectStatusReports.map(m => m.element.projectStatusReport).notNull() }
                      ]
                  });
                  if (lites == null)
                    return;

                  lites.forEach(r => ctx.value.projectStatusReports.push(newMListElement(ProjectStatusReportEmbedded.New({ projectStatusReport: r }))));
                  forceUpdate();
                }}
                style={{ color: "gray" }}>
                <FontAwesomeIcon icon="magnifying-glass" />
              </LinkButton>}
            </span>}
            columns={[
              {
                property: p => p.comment,
                template: (ectx, row) => <TextAreaLine ctx={ectx.subCtx(p => p.comment)} initiallyFocused />,
                headerHtmlAttributes: { style: { width: "75%" } },
              },
              {
                property: p => p.projectStatusReport,
                template: (ectx, row) => <AutoLine ctx={ectx.subCtx(p => p.projectStatusReport)} readOnly />,
                headerHtmlAttributes: { style: { width: "25%" } },
              },
            ]}
          />}
        </div>
      </div>}
    </div>
  );
}



function ConsumedTime(p: { ctx: TypeContext<ConsumedTimeStatisticsEmbedded> }) {
  var ctx = p.ctx;
  return (
    <>
      <div className="row">
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(p => p.billedTime)} />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(p => p.consumedTime)} />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(p => p.maxTime)} />
        </div>
      </div>
      <StackedProgressBar maxValue={ctx.value.maxTime} values={[{ forgroundValue: ctx.value.billedTime, backgroundValue: ctx.value.consumedTime, color: "primary" }]}
      />
    </>
  );
}

function ConsumedCost(p: { ctx: TypeContext<ConsumedCostStatisticsEmbedded> }) {
  var ctx = p.ctx;
  return (
    <>
      <div className="row">
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(p => p.billedCost)} />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(p => p.consumedCost)} />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(p => p.maxCost)} />
        </div>
      </div>
      <StackedProgressBar maxValue={ctx.value.maxCost} values={[{ forgroundValue: ctx.value.billedCost, backgroundValue: ctx.value.consumedCost, color: "success" }]} />
    </>
  );
}

function AggegateButton(p: { onClick: () => void }) {
  return <LinkButton
    className={classes("sf-line-button", "sf-view", "input-group-text")}
    title={StatusReportMessage.AggregateChildrens.niceToString()}
    onClick={e => {
      p.onClick();
    }}>
    <FontAwesomeIcon aria-hidden={true} icon="list-tree" />
  </LinkButton>
}

function weightSum(children: StatusReportEntity[], val: (p: StatusReportEntity) => number) {
  var result = children.sum(a => val(a) * (a.consumedCost?.maxCost ?? 0)) / children.sum(a => (a.consumedCost?.maxCost ?? 0));
  if (isNaN(result) || !isFinite(result))
    return 0;

  return result;
}

function OveralProgress(p: { ctx: TypeContext<ProjectOverallProgressEmbedded>, childReports?: StatusReportEntity[] }) {
  var ctx = p.ctx;
  const forceUpdate = useForceUpdate();
  return (
    <div data-property-path={ctx.propertyPath}>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(p => p.progress)}
            extraButtons={() => p.childReports && <AggegateButton onClick={() => {

              ctx.value.progress = weightSum(p.childReports!, c => c.overallProgress.progress);
              var indexStatus = weightSum(p.childReports!, c => ProgressType.index(c.overallProgress.status));
              ctx.value.status = ProgressType.values()[Math.round(indexStatus)];
              ctx.value.modified = true;
              forceUpdate();

            }} />}
          />
        </div>
        <div className="col-sm-6 ">
          {ctx.readOnly ?
            <label>
              {StatusReportEntity.nicePropertyName(a => a.overallProgress.status)}
              <div className="rounded-circle mt-1"
                aria-label={`${StatusReportEntity.nicePropertyName(a => a.overallProgress.status)}: ${ctx.value.status}`}
                aria-readonly={true}
                style={{
                  width: "20px",
                  height: "20px",
                  backgroundColor: ProjectClient.getStatusColor(ctx.value.status)
                }}
              />
            </label> :
            <EnumLine ctx={ctx.subCtx(p => p.status)} onRenderDropDownListItem={op => <ColorCircle inCombo={!ctx.readOnly} status={op.value as ProgressType | undefined} />} />
          }
        </div>
      </div>
      <AutoLine ctx={ctx.subCtx(p => p.comment)} />
    </div>
  );
}

function KeyIndicator(p: { ctx: TypeContext<ProjectProgressStatusEmbedded>, childReports?: StatusReportEntity[], hasParent: boolean }) {
  var ctx = p.ctx.subCtx({ formGroupStyle: "None", placeholderLabels: true });

  const forceUpdate = useForceUpdate();


  const hasFicticious = Boolean(p.ctx.value.tempReportingComment || p.ctx.value.tempReportingLastStatus || p.ctx.value.tempReportingStatus);
  const [forceShow, setForceShow] = React.useState<boolean>(hasFicticious);
  return (
    <>
      <AccessibleRow>
        <th style={{ whiteSpace: "nowrap" }}>{ctx.niceName()}</th>
        <td style={{ verticalAlign: "middle" }}>
          <ColorCircle status={ctx.value.lastStatus} />
        </td>
        <td className={hasFicticious ? "opacity-50" : undefined}>
          <EnumLine ctx={ctx.subCtx(p => p.status, { readonlyAsPlainText: true })}
            onRenderDropDownListItem={op => <ColorCircle status={op.value as ProgressType | undefined} inCombo={!ctx.readOnly} />}
            extraButtons={() => p.childReports && <AggegateButton onClick={() => {

              var member = p.ctx.propertyRoute!.member!.name.firstLower() as keyof StatusReportEntity;

              var indexStatus = weightSum(p.childReports!, c => {
                const pro = (c[member] as ProjectProgressStatusEmbedded)
                return ProgressType.index(pro.tempReportingStatus ?? pro.status);
              });
              ctx.value.status = ProgressType.values()[Math.round(indexStatus)];
              ctx.value.modified = true;
              forceUpdate();

            }}
            />} />
        </td>
        <td className={hasFicticious ? "opacity-50" : undefined}>
          {!forceShow && !hasFicticious && !ctx.readOnly && <LinkButton tabIndex={0} className="opacity-75" onClick={e => { setForceShow(true); }} title={p.ctx.niceName(a => a.tempReportingStatus)}>
            <FontAwesomeIcon aria-hidden={true} icon="hand-fingers-crossed" />
          </LinkButton>}
        </td>
        <td className={hasFicticious ? "opacity-50" : undefined}> <TextBoxLine ctx={ctx.subCtx(p => p.comment)} extraButtons={() => p.childReports && <AggegateButton onClick={async () => {

          var member = p.ctx.propertyRoute!.member!.name.firstLower() as keyof StatusReportEntity;

          var texts = p.childReports!.map(c => {
            const pro = (c[member] as ProjectProgressStatusEmbedded)
            return ({ comment: pro.tempReportingComment ?? pro.comment, project: c.domain });
          });

          ctx.value.comment = (await SelectorModal.chooseManyElement(texts, {
            size: "lg",
            minElements: 1,
            buttonDisplay: a => <span>
              {a.comment}
              <br />
              <small className="text-muted ms-4">{getToString(a.project)}</small>
            </span>,
          }))?.map(a => a.comment).join("/") ?? null;
          ctx.value.modified = true;
          forceUpdate();

        }} />} />
        </td>
      </AccessibleRow>
      {(forceShow || hasFicticious) && !p.hasParent && <AccessibleRow>
        <td className="bg-tertiary py-1 ps-3 text-" >{ctx.niceName(a => a.tempReportingStatus)}</td>
        <td className="bg-tertiary" style={{ verticalAlign: "middle" }}> {ctx.value.tempReportingLastStatus && <div className="rounded-circle"
          style={{
            width: "20px",
            height: "20px",
            backgroundColor: ProjectClient.getStatusColor(ctx.value.tempReportingLastStatus)
          }}
        />} </td>
        <td className="bg-tertiary py-1">
          <EnumLine ctx={ctx.subCtx(p => p.tempReportingStatus)} formSize="xs" onRenderDropDownListItem={op => <ColorCircle status={op.value as ProgressType | undefined} />} onChange={forceUpdate} />
        </td>
        <td className="bg-tertiary py-1">
          {!hasFicticious && <LinkButton tabIndex={0} className="sf-line-button sf-remove" onClick={e => { setForceShow(false); }} title={`${p.ctx.niceName(a => a.tempReportingStatus)} ${EntityControlMessage.Remove.niceToString()}`} aria-label={`${p.ctx.niceName(a => a.tempReportingStatus)} ${EntityControlMessage.Remove.niceToString()}`}><FontAwesomeIcon icon="xmark" aria-hidden={true} /></LinkButton>}
        </td>
        <td className="bg-tertiary py-1">
          <TextBoxLine ctx={ctx.subCtx(p => p.tempReportingComment)} label={StatusReportMessage.Comment.niceToString()} mandatory={ctx.value.tempReportingStatus != null} formSize="xs" onChange={forceUpdate} />
          <TextBoxLine ctx={ctx.subCtx(p => p.tempReportingReason)} formGroupStyle="LabelColumns" label={StatusReportMessage.Reason.niceToString()} labelColumns={2} mandatory={ctx.value.tempReportingStatus != null} formSize="xs" onChange={forceUpdate} />
        </td>
      </AccessibleRow>}
    </>
  );
}

export function NextProjectStatusReport(p: { psr: StatusReportEntity, hasCustomer: boolean }): React.JSX.Element | null {
  const nextPSR = Finder.useQuery(p.psr.isNew ? null : {
    queryName: StatusReportEntity,
    filterOptions: [
      { token: StatusReportEntity.token(a => a.domain), value: p.psr.domain },
      { token: StatusReportEntity.token(a => a.reportDate), operation: 'GreaterThan', value: p.psr.reportDate },
      p.hasCustomer ? { token: StatusReportEntity.token(a => a.customer), value: p.psr.customer } : undefined,
    ],
    orderOptions: [{ token: StatusReportEntity.token(a => a.reportDate), orderType: "Ascending" }],
    columnOptions: [],
    columnOptionsMode: "ReplaceAll"
  });

  if (nextPSR == null || nextPSR.rows.length == 0)
    return <span>&nbsp;</span>; //To keep hight

  var lite = nextPSR.rows[0].entity!;
  return <a href={toAbsoluteUrl(Navigator.navigateRoute(lite))} target="_blank"><strong>{StatusReportMessage.Next.niceToString()}</strong> </a>
}

export function PreviousProjectStatusReport(p: { psr: StatusReportEntity, hasCustomer: boolean }): React.JSX.Element | null {

  const previousPSR = Finder.useQuery(p.psr.isNew ? null : {
    queryName: StatusReportEntity,
    filterOptions: [
      { token: StatusReportEntity.token(a => a.domain), value: p.psr.domain },
      { token: StatusReportEntity.token(a => a.reportDate), operation: 'LessThan', value: p.psr.reportDate },
      p.hasCustomer ? { token: StatusReportEntity.token(a => a.customer), value: p.psr.customer } : undefined,
    ],
    orderOptions: [{ token: StatusReportEntity.token(a => a.reportDate), orderType: "Descending" }],
    columnOptions: [],
    columnOptionsMode: "ReplaceAll"
  });

  if (previousPSR == null || previousPSR.rows.length == 0)
    return <span>&nbsp;</span>; //To keep hight

  var lite = previousPSR.rows[0].entity!;

  return <a href={toAbsoluteUrl(Navigator.navigateRoute(lite))} target="_blank"><strong>{StatusReportMessage.Previous.niceToString()}</strong> </a>
}

async function getResponsibles(project: Lite<IDomainEntity>): Promise<Lite<IDomainMember>[]> {
  var members: IDomainMember[] = await Finder.fetchEntities({
    queryName: MemberEntity,
    filterOptions: [
      { token: MemberEntity.token(e => e.domain), value: project },
    ],
  });
  var externalMembers: IDomainMember[] = await Finder.fetchEntities({
    queryName: ExternalMemberEntity,
    filterOptions: [
      { token: ExternalMemberEntity.token(e => e.domain), value: project },
    ],
  });

  var result: Lite<IDomainMember>[] = [];
  if (members && members.length > 0)
    result.push(...members.map(m => toLite(m, false, m.abbreviation || undefined)));

  if (externalMembers && externalMembers.length > 0)
    result.push(...externalMembers.map(m => toLite(m, false, m.abbreviation || undefined)));
  return result.orderBy(m => getToString(m));
}

function MilestoneProgress(p: { progress: number | undefined }) {
  return <div>{p.progress && toNumberFormat("p").format(p.progress)}</div>;
}
